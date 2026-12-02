import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';

const require = createRequire(import.meta.url);
const {build} = createRequire(require.resolve('wrangler'))('esbuild');
const entry = [
  "export * from './lib/observability/runtime-errors';",
  "export {observeDatabase} from './lib/observability/runtime-database';",
  "export {markExpectedUnavailable} from './lib/observability/runtime-signals';",
  "export {mutateCredit} from './lib/credit/repository';",
].join('\n');
const bundle = await build({
  stdin: {contents: entry, resolveDir: process.cwd()},
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  define: {__HOLOCRON_BUILD_SHA__: JSON.stringify('a'.repeat(40))},
});
const source = 'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64');
const clockStart = Date.parse('2026-12-02T00:00:00Z');
const minute = 60_000;
const canary = 'PRIVATE_SYNTHETIC_CREDENTIAL';
let isolateId = 0;

async function isolate(t) {
  const logs = [];
  for (const method of ['info', 'warn', 'error', 'log']) {
    t.mock.method(console, method, (...values) => logs.push(values));
  }
  t.mock.timers.enable({apis: ['Date'], now: clockStart});
  // A fresh Cloudflare isolate starts with an empty global object.
  delete globalThis[Symbol.for('holocron.runtime.error.store.v1')];
  const runtime = await import(source + '#' + (++isolateId));
  return {runtime, logs};
}
function request(path) {
  return new Request('https://fixture.invalid' + path + '?token=' + canary, {
    method: 'POST',
    headers: {'X-Request-ID': canary, Authorization: 'Bearer ' + canary, Cookie: canary},
    body: canary,
  });
}
const group = (runtime, code, minutes = 60) =>
  runtime.getRuntimeErrors(minutes).groups.find(item => item.code === code);

test('API errors are sanitized and ordinary denials and missing routes are ignored', async t => {
  const {runtime, logs} = await isolate(t);
  for (const status of [200, 401, 403, 404, 409, 429]) {
    const response = new Response(canary, {status});
    assert.equal(await runtime.withRuntimeErrors(request('/api/news'), async () => response), response);
  }
  assert.deepEqual(runtime.getRuntimeErrors().groups, []);
  const response = new Response(canary, {status: 502});
  assert.equal(await runtime.withRuntimeErrors(request('/api/news'), async () => response), response);
  const item = group(runtime, 'HTTP_API_5XX');
  assert.equal(item.count, 1);
  assert.equal(item.buildSha, 'a'.repeat(40));
  assert.match(item.requestId, /^[a-f\d-]{36}$/i);
  assert.ok(item.observedCause && item.impact && item.severity && item.module && item.recommendedAction);
  assert.ok(!JSON.stringify([runtime.getRuntimeErrors(), logs]).includes(canary));
  assert.equal(await response.text(), canary, 'observing an error preserves the API payload');
});

test('failures count by code and distinguish bursts from sustained minute-by-minute errors', async t => {
  const {runtime} = await isolate(t);
  const emit = () => runtime.withRuntimeErrors(request('/api/news'), async () => new Response(null, {status: 500}));
  for (let index = 0; index < 100; index++) await emit();
  let item = group(runtime, 'HTTP_API_5XX');
  assert.equal(item.count, 100);
  assert.equal(item.activeMinutes, 1);
  assert.equal(item.pattern, 'repeated');
  t.mock.timers.setTime(clockStart + minute);
  await emit();
  t.mock.timers.setTime(clockStart + 2 * minute);
  await emit();
  item = group(runtime, 'HTTP_API_5XX');
  assert.equal(item.count, 102);
  assert.equal(item.activeMinutes, 3);
  assert.equal(item.pattern, 'persistent');
  t.mock.timers.setTime(clockStart + 300 * minute);
  assert.deepEqual(runtime.getRuntimeErrors(60).groups, []);
  assert.equal(group(runtime, 'HTTP_API_5XX', 1440).count, 102);
  t.mock.timers.setTime(clockStart + 1443 * minute);
  assert.deepEqual(runtime.getRuntimeErrors(1440).groups, []);
});

test('unhandled exceptions preserve their identity and request IDs stay separate under concurrency', async t => {
  const {runtime, logs} = await isolate(t);
  const error = new Error(canary);
  await assert.rejects(runtime.withRuntimeErrors(request('/admin'), async () => { throw error; }), cause => cause === error);
  const unhandled = group(runtime, 'WORKER_UNHANDLED');
  assert.equal(unhandled.count, 1);
  assert.equal(unhandled.pattern, 'isolated');
  let unblock;
  const resume = new Promise(resolve => { unblock = resolve; });
  let ready;
  const started = new Promise(resolve => { ready = resolve; });
  const first = runtime.withRuntimeErrors(request('/api/news'), async () => {
    runtime.recordRuntimeError('DB_OPERATION_FAILED');
    ready();
    await resume;
    return new Response(null, {status: 500});
  });
  await started;
  await runtime.withRuntimeErrors(request('/api/racing/fixture'), async () => new Response(null, {status: 502}));
  unblock();
  await first;
  const database = group(runtime, 'DB_OPERATION_FAILED');
  assert.equal(database.requestId, group(runtime, 'HTTP_API_5XX').requestId);
  assert.notEqual(database.requestId, group(runtime, 'RACING_API_5XX').requestId);
  assert.ok(!JSON.stringify([runtime.getRuntimeErrors(), logs]).includes(canary));
});

test('disabled policy is request-local and genuine AI and authentication failures are reported', async t => {
  const {runtime} = await isolate(t);
  await runtime.withRuntimeErrors(request('/api/assistant/free'), async () => {
    runtime.markExpectedUnavailable();
    return new Response(null, {status: 503});
  });
  assert.deepEqual(runtime.getRuntimeErrors().groups, []);
  await runtime.withRuntimeErrors(request('/api/assistant/free'), async () => new Response(null, {status: 503}));
  assert.equal(group(runtime, 'AI_API_5XX').count, 1);
  await runtime.withRuntimeErrors(request('/api/auth/google/start'), async () => new Response(null, {status: 500}));
  assert.equal(group(runtime, 'AUTH_SYSTEM_FAILED').count, 1);
});

test('D1 proxy preserves bind, batch, session, and rejection behavior while recording only reviewed codes', async t => {
  const {runtime, logs} = await isolate(t);
  const failure = new Error(canary);
  const bound = {
    async first(key) { assert.equal(this, bound); assert.equal(key, 'payload'); return canary; },
    async raw(options) { assert.equal(this, bound); return options.columnNames ? [['payload'], [canary]] : [[canary]]; },
    async run() { assert.equal(this, bound); return {success: false, error: canary}; },
    async all() { throw failure; },
  };
  const plain = {bind(value) { assert.equal(this, plain); assert.equal(value, canary); return bound; }};
  const native = {
    prepare(sql) {
      assert.equal(this, native);
      if (sql === 'bad') throw failure;
      return plain;
    },
    async batch(statements) {
      assert.equal(this, native);
      assert.deepEqual(statements, [plain, bound]);
      return [{success: true, results: []}, {success: true, results: []}];
    },
    withSession(bookmark) { assert.equal(bookmark, canary); return native; },
    getBookmark() { return canary; },
  };
  const db = runtime.observeDatabase(native);
  assert.equal(runtime.observeDatabase(native), db, 'binding reuses the wrapper');
  const session = db.withSession(canary);
  assert.equal(session.getBookmark(), canary);
  const prepared = session.prepare('SELECT ?');
  const statement = prepared.bind(canary);
  assert.equal(await statement.first('payload'), canary);
  assert.deepEqual(await statement.raw({columnNames: true}), [['payload'], [canary]]);
  assert((await session.batch([prepared, statement])).every(row => row.success));
  assert.deepEqual(runtime.getRuntimeErrors().groups, []);
  const response = await runtime.withRuntimeErrors(request('/api/credit/visit'), async () => {
    await assert.rejects(statement.all(), cause => cause === failure);
    assert.deepEqual(await statement.run(), {success: false, error: canary});
    assert.throws(() => db.prepare('bad'), cause => cause === failure);
    return new Response(null, {status: 503});
  });
  assert.equal(response.status, 503);
  const recorded = group(runtime, 'DB_OPERATION_FAILED');
  assert.equal(recorded.count, 3);
  assert.equal(recorded.requestId, group(runtime, 'HTTP_API_5XX').requestId);
  assert.ok(!JSON.stringify([logs, runtime.getRuntimeErrors()]).includes(canary));
});

test('the ring evicts old minutes and rejects unregistered codes; console snapshots remain sparse', async t => {
  const {runtime, logs} = await isolate(t);
  runtime.recordRuntimeError(canary);
  assert.deepEqual(runtime.getRuntimeErrors().groups, []);
  for (let i = 0; i < 1024; i++) runtime.recordRuntimeError('COLLECTION_FAILED');
  assert.equal(logs.length, 11, 'console emits at powers of two for each code/minute');
  assert.deepEqual(logs.map(([line]) => JSON.parse(line).count), [1,2,4,8,16,32,64,128,256,512,1024]);
  for (let i = 1; i <= 1440; i++) {
    t.mock.timers.setTime(clockStart + i * minute);
    runtime.recordRuntimeError('COLLECTION_PARTIAL');
  }
  const report = runtime.getRuntimeErrors(99999);
  assert.equal(report.scope, 'worker-isolate');
  assert.equal(report.retentionMinutes, 1440);
  assert.equal(report.windowMinutes, 1440);
  assert.equal(report.groups.length, 1);
  assert.equal(group(runtime, 'COLLECTION_PARTIAL', 1440).count, 1440);
  assert.equal(group(runtime, 'COLLECTION_PARTIAL', 15).count, 15);
  assert.ok(!JSON.stringify(report).includes(canary));
});


test('failing credit transactions emit a linked DB and business event without exposing inputs', async t => {
  const {runtime, logs} = await isolate(t);
  const statement = {bind() { return this; }};
  const failingDB = runtime.observeDatabase({
    prepare() { return statement; },
    async batch() { throw Error(canary); },
  });
  const command = {owner: {principalId: canary}, operation: 'credit', amount: 1, kind: 'reward', idempotencyKey: canary};
  await runtime.withRuntimeErrors(request('/api/credit/visit'), async () => {
    await assert.rejects(runtime.mutateCredit(failingDB, command), error => error.code === 'UNAVAILABLE');
    return new Response(null, {status: 503});
  });
  const transaction = group(runtime, 'CREDIT_TRANSACTION_FAILED');
  assert.equal(transaction.count, 1);
  assert.equal(transaction.requestId, group(runtime, 'DB_OPERATION_FAILED').requestId);
  assert.equal(transaction.requestId, group(runtime, 'HTTP_API_5XX').requestId);
  assert.ok(!JSON.stringify([runtime.getRuntimeErrors(), logs]).includes(canary));
});
