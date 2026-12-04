// Measure serialized private input size with reproducible, disposable synthetic records.
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=await mkdtemp(join(tmpdir(),'holocron-synthetic-week-'));
try{
 const hash=value=>createHash('sha256').update('h3-synthetic-'+value).digest('hex');
 const recipe={version:2,firstDay:'2090-01-02',seeds:Array.from({length:7},(_,i)=>[hash(i+'q'),hash(i+'m')])};
 const path=join(root,'recipe.json'),output=join(root,'week');
 await writeFile(path,JSON.stringify(recipe),{mode:0o600});
 execFileSync(process.execPath,['scripts/prepare-manual-premiere.mjs','--rebuild',path,output]);
 const raw=await readFile(join(output,'pack.json')),pack=JSON.parse(raw);
 const prefixes=pack.races.map((_,i)=>Buffer.byteLength(JSON.stringify({...pack,races:pack.races.slice(0,i+1)})));
 console.log(JSON.stringify({mode:pack.mode,firstDay:recipe.firstDay,limitBytes:6*1024*1024,prefixBytes:prefixes,
  packBytes:raw.length,sha256:createHash('sha256').update(raw).digest('hex')},null,2));
}finally{await rm(root,{recursive:true,force:true});}
