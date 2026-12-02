import {recordRuntimeError} from '../observability/runtime-signals';
import {recoverAutomaticSwnnImages,AUTO_SWNN_IMAGE_BUDGET_MS} from './image-recovery';
import {collect,type CollectionResult} from '@/lib/collect';
import {acquireCollectionLock,releaseCollectionLock,saveCollectionRun} from './run-repository';
import {updateCollectionHealth} from './health-repository';

export type CollectionTrigger='manual'|'scheduled';
export type CollectionRunStatus='running'|'success'|'partial'|'failed'|'skipped';
export type CollectionRunMetadata={
  at:string;trigger:CollectionTrigger;startedAt:string;finishedAt:string|null;status:CollectionRunStatus;
  count:number;duplicateCount:number;activeSources:number;sources:CollectionResult['sources'];
  localization:CollectionResult['localization']|null;report:string[];error:string;
};
export type CollectionRunResult=CollectionRunMetadata&{ok:boolean;reason?:'collection_in_progress'};

export const COLLECTION_LOCK_LEASE_MS=20*60*1000;

export type CollectionRunDependencies={
  collect:()=>Promise<CollectionResult>;
  recoverImages:(deadline:number,priorityIds?:readonly string[],skipIds?:readonly string[])=>Promise<{report:string[]}>;
  acquire:(owner:string,trigger:CollectionTrigger,acquiredAt:string,expiresAt:string)=>Promise<boolean>;
  release:(owner:string)=>Promise<void>;
  save:(metadata:CollectionRunMetadata)=>Promise<void>;
  updateHealth:(result:CollectionResult,checkedAt:string)=>Promise<unknown>;
  now:()=>Date;
  createOwner:()=>string;
};

const dependencies:CollectionRunDependencies={collect,recoverImages:(deadline,priorityIds,skipIds)=>recoverAutomaticSwnnImages(deadline,Date.now,priorityIds,skipIds),acquire:acquireCollectionLock,release:releaseCollectionLock,save:saveCollectionRun,updateHealth:updateCollectionHealth,now:()=>new Date(),createOwner:()=>crypto.randomUUID()};

function emptyMetadata(trigger:CollectionTrigger,startedAt:string,status:CollectionRunStatus):CollectionRunMetadata{
  return {at:startedAt,trigger,startedAt,finishedAt:null,status,count:0,duplicateCount:0,activeSources:0,sources:[],localization:null,report:[],error:''};
}

function resultStatus(result:CollectionResult):'success'|'partial'|'failed'{
  const active=result.sources.filter(source=>!source.disabled);
  if(active.length&&active.every(source=>Boolean(source.sourceFailure)))return 'failed';
  const sourceFailure=result.sources.some(source=>Boolean(source.sourceFailure)||Boolean(source.primaryFailure)||source.backfillFailures>0||source.aiFailure>0||source.processingFailure>0||source.persistenceFailure>0);
  return sourceFailure||result.localization.failed>0?'partial':'success';
}

function errorMessage(error:unknown){
  const message=error instanceof Error?error.message:'알 수 없는 오류';
  return message.slice(0,500);
}

export async function runCollectionWith(trigger:CollectionTrigger,deps:CollectionRunDependencies):Promise<CollectionRunResult>{
  const startedAt=deps.now().toISOString();
  const owner=deps.createOwner();
  const expiresAt=new Date(Date.parse(startedAt)+COLLECTION_LOCK_LEASE_MS).toISOString();
  let acquired:boolean;
  try { acquired = await deps.acquire(owner,trigger,startedAt,expiresAt); }
  catch (error) { recordRuntimeError('COLLECTION_FAILED'); throw error; }
  if(!acquired){
    const finishedAt=deps.now().toISOString();
    const skipped={...emptyMetadata(trigger,startedAt,'skipped'),finishedAt,report:['현재 다른 수집 작업이 진행 중입니다.']};
    await deps.save(skipped);
    return {...skipped,ok:true,reason:'collection_in_progress'};
  }

  try{
    await deps.save(emptyMetadata(trigger,startedAt,'running'));
    console.info(`[collection] ${trigger} run started`);
    const result=await deps.collect();
    if(result.sources.some(source=>source.sourceId==='swnn'&&!source.disabled)){
      const swnn=result.sources.find(source=>source.sourceId==='swnn');
      // Leave 15 seconds for D1 bookkeeping/health/save/release; never race detached work.
      const deadline=Math.min(deps.now().getTime()+AUTO_SWNN_IMAGE_BUDGET_MS,Date.parse(expiresAt)-15_000);
      if(deadline-deps.now().getTime()<1000)result.report.push('SWNN 누락 이미지 자동 복구: Lock 잔여 시간 부족으로 다음 수집에 이월');
      else try{result.report.push(...(await deps.recoverImages(deadline,swnn?.imageRecoveryPriorityIds,swnn?.imageRecoveryBlockedIds)).report);}
      catch{result.report.push('SWNN 누락 이미지 자동 복구: 복구 단계 실패 (다음 수집에서 재조회)');}
    }
    const finishedAt=deps.now().toISOString();
    const metadata:CollectionRunMetadata={
      at:finishedAt,trigger,startedAt,finishedAt,status:resultStatus(result),count:result.count,
      duplicateCount:result.sources.reduce((sum,source)=>sum+source.duplicate,0),activeSources:result.activeSources,
      sources:result.sources,localization:result.localization,report:result.report,error:'',
    };
    try{await deps.updateHealth(result,finishedAt);}catch{recordRuntimeError('COLLECTION_STATE_FAILED');}
    await deps.save(metadata);
    if (metadata.status === 'partial') recordRuntimeError('COLLECTION_PARTIAL');
    if (metadata.status === 'failed') recordRuntimeError('COLLECTION_FAILED');
    console.info(`[collection] ${trigger} run finished with ${metadata.status}`);
    return {...metadata,ok:metadata.status!=='failed'};
  }catch(error){
    const finishedAt=deps.now().toISOString();
    const message=errorMessage(error);
    const failed={...emptyMetadata(trigger,startedAt,'failed'),at:finishedAt,finishedAt,report:['수집 실행에 실패했습니다.'],error:message};
    try{await deps.save(failed);}catch{recordRuntimeError('COLLECTION_STATE_FAILED');}
    recordRuntimeError('COLLECTION_FAILED');
    throw error;
  }finally{
    try{await deps.release(owner);}catch{recordRuntimeError('COLLECTION_STATE_FAILED');}
  }
}

export function runCollection(trigger:CollectionTrigger){return runCollectionWith(trigger,dependencies);}
