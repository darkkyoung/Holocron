import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {loadTestModules} from './test-module-loader.mjs';

globalThis.__MANUAL_PREMIERE__ = null; // The build normally injects the immutable pack.
const path = 'lib/racing-manual/reader.ts';
const loaded = await loadTestModules([path]);
const {manualReader} = loaded.modules[path];
const shot = phase => ({phase, riders:[]});
const block = rows => ({at:rows[0][0], data:gzipSync(JSON.stringify(rows)).toString('base64')});
const hour = 3600000;
const race = {id:'manual:2099-01-01', start:4070900000000, end:60000, podiumAt:59000,
  blocks:[
    block([[-hour,shot('QUALIFYING INTRO')],[-120000,shot('PRESHOW')]]),
    block([[0,shot('RACE')],[750,shot('RACE A')]]),
    block([[1000,shot('RACE B')],[5250,shot('RACE C')],[6999,shot('RACE D')]]),
    block([[7000,shot('RACE E')],[59000,shot('PODIUM AWARDS')],[60000,shot('FINAL')]]),
  ]};
const pack = {packId:'synthetic-only', mode:'manual-premiere-v1', entries:[], races:[race]};
let elapsed = 0;
const read = async (query, options, input=pack) => {
  const reader = manualReader(input, () => race.start + elapsed, options);
  const response = await reader.fetch(new Request('https://test.invalid/?'+query));
  assert.match(response.headers.get('cache-control'), /private.*no-store/);
  return [response.status, await response.json()];
};

try {
  // A synthetic block getter counts core decode misses with no added production telemetry.
  let decodes = 0;
  const counted = race.blocks[2], compressed = counted.data;
  Object.defineProperty(counted, 'data', {get() { decodes++; return compressed; }});
  elapsed = 7000;
  const viewers = await Promise.all(Array.from({length:16}, () => read('segment=live')));
  const [status, segment] = viewers[0];
  assert.equal(status, 200);
  for (const viewer of viewers) assert.deepEqual(viewer, viewers[0]);
  assert.equal(decodes, 1);
  assert.deepEqual(segment.frames, [
    [1000,shot('RACE B')],[5250,shot('RACE C')],[6999,shot('RACE D')],[7000,shot('RACE E')],
  ]);
  assert.equal(segment.replayEnd, undefined);
  assert.equal(segment.podiumAt,undefined);

  // Earlier independent preview clocks must still filter a warm cache at the exact release edge.
  elapsed = 6998;
  const [, earlier] = await read('segment=live');
  assert.equal(earlier.from,998);
  assert.equal(earlier.frames[0][1].phase, 'RACE A');
  assert.equal(earlier.frames.at(-1)[1].phase, 'RACE C');
  assert.equal(decodes, 1);

  elapsed = -500000;
  const [, sparse] = await read('segment=live');
  assert.deepEqual(sparse.frames, [[-506000,shot('QUALIFYING INTRO')]]);
  assert.equal(sparse.through, -500000);

  elapsed = race.end - 1;
  assert.equal((await read('segment=replay&from=0'))[0], 409);
  assert.equal((await read('segment=live'))[1].replayEnd, undefined);
  elapsed = race.end + 100;
  const [, final] = await read('segment=live');
  assert.equal(final.offset, race.end + 100);
  assert.equal(final.through, race.end);
  assert.equal(final.replayEnd, race.end);
  assert.equal(final.podiumAt,race.podiumAt);
  assert.equal(final.frames.at(-1)[1].phase, 'FINAL');
  const [, chunk] = await read('segment=replay&from=5251');
  assert.equal(chunk.through, 35251);
  assert.deepEqual(chunk.frames[0], [5251,shot('RACE C')]);
  const [, tail] = await read('segment=replay&from='+race.end);
  assert.deepEqual(tail.frames, [[race.end,shot('FINAL')]]);
  assert.equal((await read('segment=replay&from=60001'))[0],400);

  // A signed single-stage trial cannot open Replay even when its clock reaches the podium end.
  const trial = {segmentFloor:race.podiumAt, segmentCeiling:race.end, allowReplay:false};
  const [, podium] = await read('segment=live', trial);
  assert.deepEqual(podium.frames, [[59000,shot('PODIUM AWARDS')],[60000,shot('FINAL')]]);
  assert.equal(podium.replayEnd, undefined);
  assert.equal(podium.podiumAt,undefined);
  for (const query of ['offset=0','segment=replay&from=0','archive=1']) {
    assert.equal((await read(query, trial))[0], 409);
  }
  const [, clipped] = await read('segment=live', {segmentFloor:0,segmentCeiling:6998,allowReplay:false});
  assert.equal(clipped.through, 6998);
  assert.equal(clipped.frames.at(-1)[1].phase, 'RACE C');

  // Evict old private block identities. A failed decode is retriable, never served from cache.
  elapsed = 100;
  for (let i=0; i<17; i++) {
    const fresh = {...race,blocks:[block([[0,shot('RACE')]])]};
    assert.equal((await read('',{}, {...pack,races:[fresh]}))[0],200);
  }
  elapsed = 7000;
  await read('segment=live');
  assert.equal(decodes, 2);
  const corrupt = block([[0,shot('RACE')]]);
  const valid = corrupt.data;
  corrupt.data = 'invalid';
  const broken = {...pack,races:[{...race,blocks:[corrupt]}]};
  assert.deepEqual(await read('segment=live',{},broken),[503,{phase:'WAITING'}]);
  corrupt.data = valid;
  assert.equal((await read('segment=live',{},broken))[0],200);
  console.log('PASS sealed segment cross-block projection, sparse carry, independent clocks, concurrent reads, cache eviction/retry and authorized FINAL replay.');
} finally {
  delete globalThis.__MANUAL_PREMIERE__;
  await loaded.dispose();
}
