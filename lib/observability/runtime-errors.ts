import {AsyncLocalStorage} from 'node:async_hooks';
import {validBuildSha} from '../admin/diagnostics/report';
import {installRuntimeSignals} from './runtime-signals';

const descriptions = {
  HTTP_API_5XX: ['api', 'error', 'API 처리기가 서버 오류 응답을 반환했습니다.', '해당 API 요청', '같은 시각의 DB 및 기능별 오류를 확인하세요.'],
  DB_OPERATION_FAILED: ['db', 'error', 'DB 연결 또는 명령 실행이 실패했습니다.', '해당 DB 작업', '수동 진단에서 연결과 스키마 호환성을 확인하세요.'],
  CREDIT_TRANSACTION_FAILED: ['credit', 'error', 'Credit 거래를 완료하지 못했습니다.', '해당 Credit 거래', '백업 및 지갑·원장의 정합성을 확인하세요.'],
  COLLECTION_PARTIAL: ['collection', 'warning', '뉴스 수집이 일부 실패했습니다.', '해당 수집 회차의 일부 작업', '관리자 수집 현황에서 소스별 상태를 확인하세요.'],
  COLLECTION_FAILED: ['collection', 'error', '뉴스 수집 회차가 실패했습니다.', '해당 수집 회차', '수집 기록과 외부 소스 상태를 확인하세요.'],
  COLLECTION_STATE_FAILED: ['collection', 'warning', '수집 상태 기록 또는 잠금 해제에 실패했습니다.', '해당 회차의 상태 기록 또는 잠금', '최근 수집 상태와 잠금 만료 시각을 확인하세요.'],
  AUTH_SYSTEM_FAILED: ['auth', 'error', '인증 서버 처리 또는 구성이 실패했습니다.', '해당 인증 요청', '인증 구성과 외부 제공자 상태를 확인하세요.'],
  AI_API_5XX: ['ai', 'error', 'AI 요청 처리 중 서버 오류가 관측되었습니다.', '해당 AI 요청', '수동 진단에서 AI 승인·구성 상태를 확인하세요.'],
  RACING_API_5XX: ['racing', 'error', 'Racing 요청 처리 중 서버 오류가 관측되었습니다.', '해당 Racing 요청', 'Racing 공개 상태와 해당 빌드를 확인하세요.'],
  WORKER_UNHANDLED: ['worker', 'error', 'Worker 요청 처리가 예외로 종료되었습니다.', '해당 요청', 'Sites Worker 로그와 배포 이력을 확인하세요.'],
} as const;

export type RuntimeErrorCode = keyof typeof descriptions;
type MinuteSample = {count:number; first:number; last:number; requestId:string; firstRequestId:string};
type MinuteBucket = {minute:number; samples: Map<RuntimeErrorCode, MinuteSample>};
const retentionMinutes = 1440;
// Router and Worker entry chunks may independently evaluate this module in one isolate.
type RuntimeState = {
  buckets:Array<MinuteBucket | undefined>;
  context:AsyncLocalStorage<{id?:string; disabled:boolean}>;
};
const stateKey = Symbol.for('holocron.runtime.error.store.v1');
const workerGlobal = globalThis as typeof globalThis & {[stateKey]?:RuntimeState};
const {buckets,context} = workerGlobal[stateKey] ??= {
  buckets:new Array<MinuteBucket | undefined>(retentionMinutes),
  context:new AsyncLocalStorage<{id?:string; disabled:boolean}>(),
};
declare const __HOLOCRON_BUILD_SHA__: string | null;
const buildSha = validBuildSha(typeof __HOLOCRON_BUILD_SHA__ === 'undefined' ? null : __HOLOCRON_BUILD_SHA__);
const iso = (time:number) => new Date(time).toISOString();

export type RuntimeErrorGroup = {
  code:RuntimeErrorCode; module:(typeof descriptions)[RuntimeErrorCode][0]; severity:'warning'|'error';
  observedCause:string; impact:string; recommendedAction:string; firstSeen:string; lastSeen:string;
  requestId:string; buildSha:string|null; count:number; activeMinutes:number; pattern:'isolated'|'repeated'|'persistent';
};

function details(code:RuntimeErrorCode) {
  const [module,severity,observedCause,impact,recommendedAction] = descriptions[code];
  return {code,module,severity,observedCause,impact,recommendedAction};
}

export function recordRuntimeError(code:RuntimeErrorCode) {
  if (!Object.hasOwn(descriptions, code)) return;
  const now = Date.now();
  const minute = Math.floor(now / 60000);
  const slot = minute % retentionMinutes;
  let bucket = buckets[slot];
  if (bucket?.minute !== minute) buckets[slot] = bucket = {minute,samples:new Map()};
  const request = context.getStore();
  const requestId = request ? (request.id ??= crypto.randomUUID()) : crypto.randomUUID();
  let sample = bucket.samples.get(code);
  if (!sample) {
    sample = {count:0,first:now,last:now,requestId,firstRequestId:requestId};
    bucket.samples.set(code,sample);
  }
  sample.count++;
  sample.last = now;
  sample.requestId = requestId;
  // Cumulative snapshots at 1,2,4,... per code per minute. Never sum successive console samples.
  if (Number.isInteger(Math.log2(sample.count))) {
    const event = {event:'HOLOCRON_RUNTIME_ERROR_V1',...details(code),observedAt:iso(now),
      minute:iso(minute*60000),firstRequestId:sample.firstRequestId,requestId,buildSha,count:sample.count};
    try {
      if (event.severity === 'error') console.error(JSON.stringify(event));
      else console.warn(JSON.stringify(event));
    } catch { /* Logging must not change the caller's result. */ }
  }
}

installRuntimeSignals({
  record:recordRuntimeError,
  disabled() { const request = context.getStore(); if (request) request.disabled = true; },
});

export function getRuntimeErrors(windowMinutes = 60) {
  const now = Date.now();
  const end = Math.floor(now / 60000);
  windowMinutes = Number.isFinite(windowMinutes) ? Math.min(retentionMinutes, Math.max(1, Math.floor(windowMinutes))) : 60;
  const groups = new Map<RuntimeErrorCode, RuntimeErrorGroup>();
  const streaks = new Map<RuntimeErrorCode, {minute:number; length:number}>();
  // Iterate chronological slots, excluding stale samples after inactivity or isolate reuse.
  for (let minute = end - windowMinutes + 1; minute <= end; minute++) {
    const bucket = buckets[minute % retentionMinutes];
    if (!bucket || bucket.minute !== minute) continue;
    for (const [code,sample] of bucket.samples) {
      let group = groups.get(code);
      if (!group) {
        group = {...details(code),firstSeen:iso(sample.first),lastSeen:iso(sample.last),requestId:sample.requestId,
          buildSha,count:0,activeMinutes:0,pattern:'isolated'};
        groups.set(code,group);
      }
      const before = streaks.get(code);
      const length = before?.minute === minute-1 ? before.length+1 : 1;
      streaks.set(code,{minute,length});
      group.count += sample.count;
      group.activeMinutes++;
      group.lastSeen = iso(sample.last);
      group.requestId = sample.requestId;
      if (length >= 3) group.pattern = 'persistent';
      else if (group.pattern === 'isolated' && group.count > 1) group.pattern = 'repeated';
    }
  }
  return {observedAt:iso(now),windowMinutes,scope:'worker-isolate' as const,retentionMinutes,
    groups:[...groups.values()].sort((a,b)=>b.lastSeen.localeCompare(a.lastSeen)||a.code.localeCompare(b.code))};
}

function serverErrorCode(path:string): RuntimeErrorCode | null {
  if (/^\/api\/assistant(?:\/|$)/.test(path)) return 'AI_API_5XX';
  if (/^\/(?:api\/)?racing(?:\/|$)/.test(path)) return 'RACING_API_5XX';
  if (/^\/api\/(?:auth(?:\/|$)|admin\/login\/?$)/.test(path)) return 'AUTH_SYSTEM_FAILED';
  return path.startsWith('/api/') ? 'HTTP_API_5XX' : null;
}

export function withRuntimeErrors(request:Request, next:()=>Promise<Response>): Promise<Response> {
  return context.run({disabled:false},async()=>{
    try {
      const response = await next();
      if (response.status >= 500 && !(response.status === 503 && context.getStore()?.disabled)) {
        const code = serverErrorCode(new URL(request.url).pathname);
        if (code) recordRuntimeError(code);
      }
      return response;
    } catch (error) {
      const code = serverErrorCode(new URL(request.url).pathname);
      recordRuntimeError(code === 'AI_API_5XX' || code === 'RACING_API_5XX' ? code : 'WORKER_UNHANDLED');
      throw error;
    }
  });
}
