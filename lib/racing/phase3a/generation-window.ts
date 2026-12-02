import type {Stage} from './domain';

export const PREMIERE='premiere-v1';
export const STRICT='strict-scheduled-start-v1';
export type GenerationPolicy=typeof PREMIERE|typeof STRICT;
export const QUALIFYING_LEAD=3600000;
export const MAIN_LEAD=5400000;

export function generationWindow(policy:unknown,stage:Stage,race:{qualifying_at:number;starts_at:number}){
 const release=stage==='qualifying'?race.qualifying_at:race.starts_at;
 if(policy===PREMIERE)return {opens:release-(stage==='qualifying'?QUALIFYING_LEAD:MAIN_LEAD),closes:release};
 if(policy===STRICT)return {opens:release,closes:stage==='qualifying'?race.starts_at:Infinity};
 throw Error('UNKNOWN_GENERATION_POLICY');
}
