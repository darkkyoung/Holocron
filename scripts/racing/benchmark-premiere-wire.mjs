// Isolated wire-size experiment, separate from the timed browser benchmark.
// A public deterministic fixture is generated with the real offline pack builder.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {loadTestModules} from '../test-module-loader.mjs';

const output=process.argv[2];
const temporary=await mkdtemp(join(tmpdir(),'holocron-premiere-wire-'));
const hash=data=>createHash('sha256').update(data).digest('hex');
async function fixture() {
  const recipe=join(temporary,'recipe.json'), packDir=join(temporary,'fixture');
  await writeFile(recipe,JSON.stringify({version:1,firstDay:'2090-01-02',
    seeds:[[hash('qa-6g1-qualifying'),hash('qa-6g1-main')]]}));
  execFileSync(process.execPath,['scripts/prepare-manual-premiere.mjs','--rebuild',recipe,packDir]);
  const json=await readFile(join(packDir,'pack.json'));
  return {...JSON.parse(json),packId:hash(json)};
}
const totals=()=>({responses:0,frames:0,bodyBytes:0,estimatedGzipBytes:0,maxBodyBytes:0});
function count(out,raw,frames) {
  out.responses++;
  out.frames+=frames;
  const bytes=Buffer.byteLength(raw);
  out.bodyBytes+=bytes;
  out.maxBodyBytes=Math.max(out.maxBodyBytes,bytes);
  out.estimatedGzipBytes+=gzipSync(raw).length;
}
let loaded;
try {
  const pack=await fixture(), race=pack.races[0];
  globalThis.__MANUAL_PREMIERE__=null;
  const source='lib/racing-manual/reader.ts';
  loaded=await loadTestModules([source]);
  let clock=race.start;
  const reader=loaded.modules[source].manualReader(pack,()=>clock);
  async function fetchQuery(query) {
    const response=await reader.fetch(new Request('http://localhost/watch?'+query));
    assert.equal(response.status,200);
    const raw=await response.text();
    return {raw,data:JSON.parse(raw)};
  }
  const live=[];
  // Exactly one minute per interval, deterministic 2 s logical cadence.
  for(const [stage,start] of [['qualifying',-3600000+15000],['preshow',-120000],['main',5000]]){
    const total=totals();
    for(let t=start;t<start+60000;t+=2000){
      clock=race.start+t;
      const {raw,data}=await fetchQuery('segment=live&race='+race.id);
      assert.equal(data.kind,'live');
      assert(data.through<=t&&data.frames.every(([at])=>at<=t));
      count(total,raw,data.frames.length);
    }
    live.push({stage,offsetMs:start,virtualElapsedMs:60000,...total});
  }
  clock=race.start+race.end;
  const replay=totals();
  let from=-3600000;
  for(;;){
    const {data,raw}=await fetchQuery('segment=replay&from='+from+'&race='+race.id);
    assert.equal(data.kind,'replay');
    assert(data.through>=from&&data.through<=race.end);
    count(replay,raw,data.frames.length);
    if(data.through===race.end)break;
    assert(data.through>from,'Non-advancing replay range');
    from=data.through;
  }
  const result={fixtureDigest:pack.packId,raceEndOffsetMs:race.end,live,
    replayFullJournal:{from:-3600000,through:race.end,...replay}};
  const json=JSON.stringify(result,null,2)+'\n';
  if(output)await writeFile(output,json);
  else process.stdout.write(json);
}finally{
  if(loaded)await loaded.dispose();
  await rm(temporary,{recursive:true,force:true});
}
