import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';

// Independently obtained by matching the full published v97 tree to canonical Git.
const baseline='8c9caa20f6da2fa031612aea65fa0d4c6bd89793';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
assert.equal(git('rev-parse',baseline+'^{tree}'),'e2cbfb110d07dfee324e65981145521fb53d103d');
git('diff','--exit-code',baseline,'--','drizzle','db','lib/backup','drizzle.config.ts',
  '.openai/hosting.json','build/sites-vite-plugin.ts','package.json','pnpm-lock.yaml','.github/workflows/scheduled-collection.yml');
// This candidate adds one request observer inside the v97 visibility boundary.
const baselineWorker=execFileSync('git',['show',baseline+':worker.ts'],{encoding:'utf8'});
const previousDelegate='withNetworkObservation(request,env,()=>handler.fetch(request,env,ctx))';
const observer="import {withRuntimeErrors} from './lib/observability/runtime-errors';";
assert.ok(baselineWorker.includes(previousDelegate));
const expectedWorker=observer+'\n'+baselineWorker
  .replace(previousDelegate,'withRuntimeErrors(request,()=>'+previousDelegate+')');
assert.equal(await readFile('worker.ts','utf8'),expectedWorker);
const migrations=(await readdir('drizzle')).filter(f=>f.endsWith('.sql')).sort();
const journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8')).entries;
assert.deepEqual(migrations,journal.map(e=>e.tag+'.sql'));
assert.equal(migrations.length,21);
assert.equal(migrations.at(-1),'0020_account_assistant_access.sql');
console.log('PASS v97 source inputs, 21 ordered migrations, unchanged exporter, D1 binding, reviewed Worker observation hook and collection schedule');
