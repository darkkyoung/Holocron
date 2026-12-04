// Offline only. The private recipe reproduces the sealed broadcast with this engine revision.
import {createHash, randomBytes} from 'node:crypto';
import {mkdir, readFile, realpath, writeFile} from 'node:fs/promises';
import {basename, dirname, resolve, sep} from 'node:path';
import {gzipSync} from 'node:zlib';
import {loadTestModules} from './test-module-loader.mjs';

const hash = data => createHash('sha256').update(data).digest('hex');
const hour = 3600000;
const day = 24 * hour;
const [dateOrReplay, countOrRecipe, destination] = process.argv.slice(2);
if (!destination) throw Error('Expected YYYY-MM-DD COUNT NEW_PRIVATE_DIRECTORY or --rebuild PRIVATE_RECIPE NEW_PRIVATE_DIRECTORY');
const root = await realpath('.');
const dir = resolve(await realpath(dirname(resolve(destination))), basename(resolve(destination)));
if (dir === root || dir.startsWith(root + sep)) throw Error('Choose a private directory outside the checkout');

let recipe;
if (dateOrReplay === '--rebuild') {
  recipe = JSON.parse(await readFile(countOrRecipe, 'utf8'));
} else {
  const count = Number(countOrRecipe);
  if (!Number.isInteger(count) || count < 1 || count > 7) throw Error('Expected 1 to 7 consecutive days');
  recipe = {version:2, firstDay:dateOrReplay, seeds:Array.from({length:count}, () =>
    [randomBytes(32).toString('hex'),randomBytes(32).toString('hex')])};
}
const midnight = Date.parse(recipe.firstDay + 'T00:00:00Z');
if (![1,2].includes(recipe.version) || !Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0,10) !== recipe.firstDay ||
    !Array.isArray(recipe.seeds) || recipe.seeds.length < 1 || recipe.seeds.length > 7 ||
    !recipe.seeds.every(pair => Array.isArray(pair) && pair.length === 2 && pair.every(s => /^[a-f0-9]{64}$/.test(s)))) throw Error('Invalid manual recipe');

const paths = ['lib/racing/phase3a/engine.ts','lib/racing-broadcast/projection.ts','lib/racing/phase3a/domain.ts','lib/racing-manual/presentation.ts'];
const loaded = await loadTestModules(paths);
try {
  const [engine, projector, domain, presentation] = paths.map(path => loaded.modules[path]);
  const entries = domain.roster().map(({id,name,color}) => ({slot:id,id,name,color}));
  const races = [];
  for (const [i,[qSeed,mSeed]] of recipe.seeds.entries()) {
    const start = midnight + i * day + 12 * hour; // 21:00 KST
    const id = 'manual:' + new Date(start).toISOString().slice(0,10);
    const q = engine.qualify(qSeed,10);
    const m = engine.main(mSeed,10,q);
    const end = m.durationMs - m.raceStartMs;
    const step = m.race.config.tickMs;
    const blocks = [];
    let rows = [], previous;
    function flush() {
      const data = gzipSync(JSON.stringify(rows)).toString('base64');
      blocks.push({at:rows[0][0], data});
      rows = [];
    }
    function append(at,shot) {
      const encoded = JSON.stringify(shot);
      if (encoded === previous) return;
      rows.push([at,shot]);
      previous = encoded;
      if (rows.length === 32) flush();
    }
    const qualifyAt=t=>recipe.version===2?presentation.qualifyingShot(q,t):projector.qualifying(q,t,false);
    const mainAt=(t,official)=>recipe.version===2?presentation.raceShot(m,t,official):projector.mainShot(m,t,official);
    for (let t = 0; t < Math.min(q.durationMs,hour-120000); t += step)
      append(t-hour,qualifyAt(t));
    append(Math.min(q.durationMs,hour-120000)-hour,projector.qualifying(q,Math.min(q.durationMs,hour-120000),false));
    if(recipe.version===2){
      for(let t=-120000;t<0;t+=step)append(t,presentation.preshowShot(m,t));
    }else append(-120000,projector.qualifying(q,hour-120000,true));
    for (let t = 0; t < end; t += step) append(t,mainAt(t,false));
    append(end,mainAt(end,true));
    if (rows.length) flush();
    races.push({id,start,end,recordHash:hash(JSON.stringify([q,m])),blocks});
  }
  const bytes = JSON.stringify({mode:'manual-premiere-v'+recipe.version,engine:engine.ENGINE_VERSION,entries,races});
  if (Buffer.byteLength(bytes) > 6 * 1024 * 1024) throw Error('Pack exceeds the manual build budget: '+Buffer.byteLength(bytes)+' bytes / '+(6*1024*1024)+' bytes');
  await mkdir(dir,{mode:0o700}); // Never overwrite a sealed race or its recipe.
  const save = (name,value) => writeFile(resolve(dir,name),value,{mode:0o600,flag:'wx'});
  await save('recipe.json',JSON.stringify(recipe));
  await save('pack.json',bytes);
  await save('pack.sha256',hash(bytes)+'\n');
  console.log(races.length+' manual race(s); pack SHA-256 '+hash(bytes)+'; '+Buffer.byteLength(bytes)+' bytes');
} finally { await loaded.dispose(); }
