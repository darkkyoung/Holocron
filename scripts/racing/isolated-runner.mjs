// Local workerd fixtures. No remote account, configuration or signer.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),wr=require('wrangler');
const {Miniflare}=createRequire(require.resolve('wrangler'))('miniflare');
export async function isolatedRunner(cryptoApi,verify){
 const runtime=new Miniflare({modules:true,compatibilityDate:'2026-05-15',script:'export default {fetch(){return new Response()}}',
   d1Databases:['DB'],r2Buckets:['VAULT'],kvNamespaces:['BEACON']});
 try{
  const db=await runtime.getD1Database('DB'),vault=await runtime.getR2Bucket('VAULT'),beacon=await runtime.getKVNamespace('BEACON');
  for(const file of ['0001_foundation','0002_admin_grants','0003_custom_seasons']){
   const sql=await readFile('db/racing-phase3a/migrations/'+file+'.sql','utf8');
   await db.batch(wr.unstable_splitSqlQuery(sql).map(s=>db.prepare(s)));
  }
  const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const env={RACING_ISOLATED_DB:db,RACING_PRIVATE_OBJECTS:vault,RACING_SEAL_KEY:cryptoApi.secret(),RACING_BEACON:beacon,
    RACING_BEACON_PUBLIC_JWK:JSON.stringify(await crypto.subtle.exportKey('jwk',pair.publicKey))};
  async function signRace(race,checkSignature=false){
   for(const stage of ['qualifying','main']){
    const ref='isolated-external-v1:'+race+':'+stage,value=await cryptoApi.digest('fixture:'+ref);
    const signature=cryptoApi.hex(new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode(cryptoApi.canonical({ref,value})))));
    if(checkSignature){await beacon.put(ref,JSON.stringify({ref,value:'0'.repeat(64),signature}));await assert.rejects(verify(env,ref));}
    await beacon.put(ref,JSON.stringify({ref,value,signature}));
   }
  }
  return {runtime,db,vault,env,signRace};
 }catch(error){await runtime.dispose();throw error;}
}
