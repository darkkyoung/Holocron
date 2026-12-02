import type {DiagnosticsReport} from './report';
export async function handleDiagnostics(request:Request,authorized:()=>Promise<boolean>,run:()=>Promise<DiagnosticsReport>){
  const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}});
  if(!await authorized())return json({error:'UNAUTHORIZED'},401);
  if(request.method!=='POST')return json({error:'METHOD_NOT_ALLOWED'},405);
  if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'INVALID_ORIGIN'},403);
  try {
    return json(await run());
  } catch {
    return json({error:'DIAGNOSTICS_UNAVAILABLE'},503);
  }
}
