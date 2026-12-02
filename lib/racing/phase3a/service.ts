import {generationWindow,PREMIERE,STRICT,QUALIFYING_LEAD,MAIN_LEAD,type GenerationPolicy} from './generation-window';
import type {SealKey} from './keyring';
import {racingOperations} from './operations';
import {RacingRepository,type GenerationRow} from './repository';
import {authorize,clock,type Role,type Stage} from './domain';
import {canonical,decrypt,digest,encrypt} from './crypto';
import {descriptor,qualify,main} from './engine';
import {SOURCE_HASH} from './source-manifest';
import type {QualifyingRecord} from '../v2/types';
import type {Meeting} from '../v2/types';
// Ports are trusted server capabilities. Never instantiate with caller-supplied roles,
// clock, keys, entropy or object stores. Phase 3-B will provide authenticated adapters.
export interface PrivateArtifacts {put(hash:string,ciphertext:string):Promise<void>;get(hash:string):Promise<string>}
export type GenerationMark='job-started'|'seed-verified'|'engine-finished'|'encrypted'|'stored'|'verified'|'committed';
export interface Dependencies {generationPolicy?:GenerationPolicy;mark?:(stage:Stage,name:GenerationMark)=>void;db:D1Database;key:SealKey;artifacts:PrivateArtifacts;now:()=>number;role:()=>Role;entropy:(reference:string)=>Promise<string>}
export function racingService(d:Dependencies){
 const repo=new RacingRepository(d.db);
 const now=()=>clock(d.now());
 async function readArtifact(g:GenerationRow){
  if(!g.output_hash||!g.output_ref)throw Error('MISSING_ARTIFACT');
  const text=await decrypt(d.key,await d.artifacts.get(g.output_ref),g.output_hash);
  if(await digest(text)!==g.output_hash)throw Error('ARTIFACT_HASH_MISMATCH');
  const envelope=JSON.parse(text);
  if(envelope.contract!=='phase3a-separated-entropy-v1'||envelope.inputHash!==g.input_hash||envelope.stage!==g.stage)throw Error('ARTIFACT_MANIFEST_MISMATCH');
  return envelope.value;
 }
 async function generate(id:string,stage:Stage){
  authorize(d.role(),'generator');if(!['qualifying','main'].includes(stage))throw Error('INVALID_STAGE');
  d.mark?.(stage,'job-started');
  const at=now(),race=await repo.race(id);if(!race)throw Error('NOT_FOUND');
  if(['CANCELLED','QUARANTINED'].includes(race.state))throw Error('RACE_UNAVAILABLE');
  const g=await repo.generation(id,stage);if(!g)throw Error('NOT_FOUND');
  if(g.state==='READY')return {hash:g.output_hash};
  const season=await repo.season(race.season_id);if(!season)throw Error('NOT_FOUND');
  const manifest=JSON.parse(season.manifest);
  if(await digest(season.manifest)!==season.input_hash||canonical(manifest.engine)!==canonical(await descriptor(manifest.engine.laps))||manifest.sourceHash!==SOURCE_HASH)throw Error('ENGINE_MISMATCH');
  const window=generationWindow(manifest.generationPolicy,stage,race);
  if(at<window.opens)throw Error('NOT_DUE');
  if(at>=window.closes)throw Error(manifest.generationPolicy===PREMIERE?'PREPARATION_MISSED':'QUALIFYING_MISSED');
  const q=await repo.generation(id,'qualifying');
  if(stage==='main'&&q?.state!=='READY')throw Error('GRID_NOT_READY');
  const owner=crypto.randomUUID();if(!await repo.claim(id,stage,owner,at))throw Error('IN_PROGRESS');
  try{
   if(stage==='main'&&race.state==='SEALED')await repo.transition(race,'GENERATING','generator',at);
   const seedSecret=await decrypt(d.key,g.secret_cipher,g.input_hash);
   if(await digest(canonical({secret:seedSecret,inputHash:g.input_hash}))!==g.commitment)throw Error('COMMITMENT_MISMATCH');
   const contribution=await d.entropy(g.entropy_ref);if(!/^[0-9a-f]{64}$/.test(contribution))throw Error('ENTROPY_UNAVAILABLE');
   const entropyHash=await digest(contribution);
   // Bind the independent contribution once, before computation; retries cannot substitute it.
   await d.db.batch([repo.statement('UPDATE racing_generations SET entropy_hash=? WHERE race_id=? AND stage=? AND owner=? AND state=\'GENERATING\' AND lease_until>? AND (entropy_hash IS NULL OR entropy_hash=?)',entropyHash,id,stage,owner,now(),entropyHash),repo.guard('changes()=1')]);
   const seed=await digest(canonical({seedSecret,contribution,inputHash:g.input_hash}));
   d.mark?.(stage,'seed-verified');
   const output=stage==='qualifying'?qualify(seed,manifest.engine.laps):main(seed,manifest.engine.laps,await readArtifact(q!) as QualifyingRecord);
   d.mark?.(stage,'engine-finished');
   const text=canonical({contract:manifest.engine.contract,stage,inputHash:g.input_hash,sourceHash:SOURCE_HASH,engine:manifest.engine,qualifyingHash:stage==='main'?q!.output_hash:null,value:output}),hash=await digest(text);
   if(text.length>32*1024*1024)throw Error('ARTIFACT_TOO_LARGE');
   const current=await repo.generation(id,stage);
   if(current?.candidate_hash&&current.candidate_hash!==hash){
    await d.db.batch([repo.statement("UPDATE racing_generations SET state='QUARANTINED' WHERE race_id=? AND stage=? AND owner=? AND state='GENERATING' AND lease_until>?",id,stage,owner,now()),repo.guard('changes()=1'),repo.statement("UPDATE racing_races SET state='QUARANTINED',revision=revision+1 WHERE id=? AND state IN ('SEALED','GENERATING')",id),repo.guard('changes()=1'),repo.audit(id,'generator','quarantine',now(),'OUTPUT_CONFLICT')]);
    throw Error('OUTPUT_CONFLICT');
   }
   await d.db.batch([repo.statement("UPDATE racing_generations SET candidate_hash=? WHERE race_id=? AND stage=? AND owner=? AND state='GENERATING' AND lease_until>?",hash,id,stage,owner,now()),repo.guard('changes()=1')]);
   const cipher=await encrypt(d.key,text,hash);d.mark?.(stage,'encrypted');await d.artifacts.put(hash,cipher);d.mark?.(stage,'stored');
   if(await digest(await decrypt(d.key,await d.artifacts.get(hash),hash))!==hash)throw Error('ARTIFACT_HASH_MISMATCH');
   d.mark?.(stage,'verified');
   const finished=now();
   if(manifest.generationPolicy===PREMIERE&&finished>=window.closes)throw Error('PREPARATION_MISSED');
   const statements=[repo.statement("UPDATE racing_generations SET state='READY',output_hash=?,output_ref=? WHERE race_id=? AND stage=? AND owner=? AND state='GENERATING' AND lease_until>?",hash,hash,id,stage,owner,finished),repo.guard('changes()=1')];
   if(stage==='main'){
    const meeting=output as Meeting;
    statements.push(repo.statement('INSERT INTO racing_results(race_id,output_hash,official) VALUES(?,?,?)',id,hash,canonical(meeting.official)),repo.statement("UPDATE racing_races SET state='READY',revision=revision+1,finish_at=?,final_at=? WHERE id=? AND state='GENERATING'",race.starts_at+meeting.race.durationTicks*meeting.race.config.tickMs,race.starts_at+meeting.durationMs-meeting.raceStartMs,id),repo.guard('changes()=1'));
   }
   statements.push(repo.audit(id,'generator','complete',finished,stage+':'+hash));await d.db.batch(statements);d.mark?.(stage,'committed');
   return {hash};
  }catch(error){
   // Preserve commitments/entropy and only relinquish our own lease. A committed
   // success followed by response loss cannot be changed by this UPDATE.
   await repo.statement("UPDATE racing_generations SET state='FAILED' WHERE race_id=? AND stage=? AND owner=? AND state='GENERATING' AND lease_until>?",id,stage,owner,now()).run();throw error;
  }
 }
 async function dueWork(){
  authorize(d.role(),'scheduler');const at=now();
  const rows=await repo.statement(`WITH pending AS (
    SELECT g.race_id AS raceId,g.stage,r.qualifying_at,r.starts_at,
      json_extract(s.manifest,'$.generationPolicy') AS policy
    FROM racing_generations g JOIN racing_races r ON r.id=g.race_id
    JOIN racing_seasons s ON s.id=r.season_id
    WHERE r.state IN ('SEALED','GENERATING') AND
      (g.state IN ('SEALED','FAILED') OR (g.state='GENERATING' AND g.lease_until<=?1))
   ), windows AS (
    SELECT *, CASE WHEN stage='qualifying' THEN qualifying_at ELSE starts_at END -
      CASE WHEN policy<>?2 THEN 0 WHEN stage='qualifying' THEN ?3 ELSE ?4 END AS dueAt
    FROM pending WHERE policy IN (?2,?5)
   ) SELECT raceId,stage,dueAt FROM windows WHERE dueAt<=?1
    AND (stage<>'qualifying' OR ?1<CASE WHEN policy=?2 THEN qualifying_at ELSE starts_at END)
    AND (stage<>'main' OR ((policy<>?2 OR ?1<starts_at) AND
      (EXISTS(SELECT 1 FROM racing_generations q WHERE q.race_id=raceId AND q.stage='qualifying' AND q.state='READY')
       OR (policy=?2 AND ?1<qualifying_at AND EXISTS(SELECT 1 FROM pending q WHERE q.raceId=windows.raceId AND q.stage='qualifying')))))
    ORDER BY dueAt,raceId LIMIT 14`,at,PREMIERE,QUALIFYING_LEAD,MAIN_LEAD,STRICT).all<{raceId:string;stage:Stage;dueAt:number}>();
  return rows.results;
 }
 return {...racingOperations(d),generate,dueWork};
}
