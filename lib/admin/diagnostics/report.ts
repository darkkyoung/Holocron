export type Severity = 'info' | 'warning' | 'error' | 'unknown';
const findings = {
  DB_OK: ['db', 'info', 'D1 읽기 응답을 받았습니다.', 'DB 연결', '조치 필요 없음'],
  DB_READ_FAILED: ['db', 'error', 'D1 연결 확인 쿼리가 실패했습니다.', 'DB를 사용하는 요청', 'Sites 배포 로그와 DB 바인딩을 확인하세요.'],
  SCHEMA_OK: ['schema', 'info', '본체 필수 열을 읽을 수 있습니다.', '읽기 호환성', '조치 필요 없음'],
  SCHEMA_READ_FAILED: ['schema', 'error', '필수 열 확인 쿼리가 실패했습니다.', '본체 데이터 조회', '설치 스키마와 후보를 읽기 전용으로 비교하세요.'],
  CREDIT_OK: ['credit', 'info', '지갑과 원장 대조에서 이상이 발견되지 않았습니다.', '조회 시점 Credit', '조치 필요 없음'],
  CREDIT_INCONSISTENT: ['credit', 'error', '지갑 잔액·순번 또는 원장 연결이 어긋난 행을 발견했습니다.', 'Credit 정합성', '일관 백업에서 validate/plan을 실행하고 변경 이력을 확인하세요.'],
  CREDIT_READ_FAILED: ['credit', 'error', 'Credit 정합성 쿼리가 실패했습니다.', 'Credit 진단', 'DB 연결과 필수 열 결과를 먼저 확인하세요.'],
  NEWS_OK: ['news', 'info', '활성 소스의 저장된 수집 상태가 정상입니다.', '뉴스 수집', '조치 필요 없음'],
  NEWS_DEGRADED: ['news', 'warning', '활성 소스에 주의 또는 위험 상태가 기록돼 있습니다.', '일부 뉴스 소스', '수집 및 운영에서 해당 소스의 마지막 실행을 확인하세요.'],
  NEWS_UNKNOWN: ['news', 'unknown', '수집 상태 기록이 충분하지 않습니다.', '뉴스 수집 관측', '수집 및 운영에서 마지막 실행 시각을 확인하세요.'],
  NEWS_READ_FAILED: ['news', 'error', '저장된 수집 상태를 읽지 못했습니다.', '뉴스 수집 관측', '수집 설정 조회와 DB 연결을 확인하세요.'],
  ADMIN_OK: ['auth', 'info', '이번 요청에서 관리자 세션을 검증했습니다.', '관리자 인증', '조치 필요 없음'],
  ACCOUNT_CONFIGURED: ['account', 'info', '회원 인증에 필요한 설정이 있습니다.', '회원 인증 구성', '실제 OAuth 로그인은 별도로 확인하세요.'],
  ACCOUNT_UNCONFIGURED: ['account', 'warning', '회원 인증에 필요한 설정이 부족합니다.', '회원 로그인', '관리자가 인증 구성을 검토하세요.'],
  API_OK: ['api', 'info', '진단 API가 관리자 요청을 처리했습니다.', '이 API 요청', '조치 필요 없음'],
  AI_OFF: ['ai', 'info', 'AI 공급자 호출이 비활성 상태입니다.', 'AI 공개 대기', '정책에 따른 정상 상태입니다.'],
  AI_ON: ['ai', 'info', '승인과 공급자 호출 설정이 활성 상태입니다.', 'AI 이용 구성', '실제 공급자 가용성은 별도로 확인하세요.'],
  AI_POLICY_DRIFT: ['ai', 'warning', '환경의 AI 활성화 요청이 승인 상태와 다릅니다.', 'AI 운영 구성', '환경과 공개 승인 상태를 확인하세요.'],
  RACING_OFF: ['racing', 'info', '일반 방문자에게 Racing은 COMING SOON입니다.', 'Racing 공개 대기', '정책에 따른 정상 상태입니다.'],
  BUILD_KNOWN: ['build', 'info', '빌드 소스 SHA를 확인했습니다.', '현재 Worker 빌드', '해당 SHA를 Sites 버전 이력과 대조하세요.'],
  BUILD_UNKNOWN: ['build', 'unknown', '빌드 소스 SHA가 제공되지 않았습니다.', '현재 Worker 빌드', 'Sites 버전 이력에서 확인하세요.'],
  HOST_UNKNOWN: ['hosting', 'unknown', 'Worker에서 플랫폼 배포 상태를 조회할 수 없습니다.', '배포 이벤트와 Worker 시작 전 실패', 'Sites 외부 배포 로그를 확인하세요.'],
} as const;
export type Code = keyof typeof findings;
export type ReportContext = {observedAt:string; requestId:string; buildSha:string|null};
export function validBuildSha(value:unknown):string|null {
  return typeof value==='string' && /^[0-9a-f]{40}$/.test(value) ? value : null;
}
export function createReport(context:ReportContext,codes:Code[]) {
  return {version:1,observedAt:context.observedAt,requestId:context.requestId,buildSha:context.buildSha,
    findings:codes.map(code=>{
      const [module,severity,observedCause,impact,recommendedAction]=findings[code];
      return {...context,severity,code,module,observedCause,impact,recommendedAction};
    })};
}
export type DiagnosticsReport=ReturnType<typeof createReport>;
