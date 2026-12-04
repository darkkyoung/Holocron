'use client';
import {useSyncExternalStore} from 'react';

const sessionFallback=new Map<string,string>();
function subscribe(notify:()=>void){
 window.addEventListener('storage',notify);window.addEventListener('racingpreferences',notify);
 return ()=>{window.removeEventListener('storage',notify);window.removeEventListener('racingpreferences',notify);};
}

// Only display preferences are saved. Never store a stream, cursor or viewer identity.
export function useViewingPreference<T extends string>(key:string,initial:T,allowed:readonly T[]){
 const storageKey='holocron.racing.'+key;
 const value=useSyncExternalStore(subscribe,()=>{
  let raw:string|null=sessionFallback.get(storageKey)??null;
  if(raw===null){try{raw=localStorage.getItem(storageKey);}catch{/* Storage unavailable. */}}
  return allowed.includes(raw as T)?raw as T:initial;
 },()=>initial);
 function choose(next:T){
  if(!allowed.includes(next))return;
  try{localStorage.setItem(storageKey,next);sessionFallback.delete(storageKey);}
  catch{sessionFallback.set(storageKey,next);}
  window.dispatchEvent(new Event('racingpreferences'));
 }
 return [value,choose] as const;
}
export const qualities=['auto','low','medium','high'] as const;
export const sizes=['small','normal','large'] as const;
export const switches=['on','off'] as const;
export const angles=['auto','front','chase','wide','trackside'] as const;
