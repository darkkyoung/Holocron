import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { loadTestModules } from './test-module-loader.mjs';

const require = createRequire(import.meta.url);
const { unstable_splitSqlQuery } = require('wrangler');
const { Miniflare } = createRequire(require.resolve('wrangler'))('miniflare');
const [baselineDist, candidateDist] = process.argv.slice(2);
assert.ok(baselineDist && candidateDist, 'pass the v97 dist and the extracted #12 dist');
const sessionPath = 'lib/admin/session-crypto.ts';
const fixtures = await loadTestModules([sessionPath]);
const secret = crypto.randomUUID();
const token = await fixtures.modules[sessionPath].createAdminSessionToken(secret);
const directory = await mkdtemp(join(tmpdir(), 'holocron-core-rollback-'));
let outbound = 0;

async function loadWorker(dist) {
  const root = resolve(dist, 'server');
  const config = JSON.parse(await readFile(join(root, 'wrangler.json'), 'utf8'));
  const modules = (await readdir(root, { recursive: true }))
    .filter(path => path.endsWith('.js') && path !== config.main);
  return new Miniflare({
    modulesRoot: root,
    modules: [config.main, ...modules].map(path => ({ type: 'ESModule', path: join(root, path) })),
    compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags,
    d1Databases: ['DB'],
    d1Persist: directory,
    bindings: { HOLOCRON_ASSISTANT_ENABLED: 'false', HOLOCRON_ADMIN_SESSION_SECRET: secret },
    outboundService() { outbound++; throw new Error('Unexpected external request'); },
  });
}

async function snapshot(db) {
  const schema = (await db.prepare(
    "SELECT type,name,tbl_name,sql FROM sqlite_schema WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY type,name"
  ).all()).results;
  const rows = {};
  for (const { type, name } of schema) {
    if (type !== 'table') continue;
    const quoted = name.replaceAll('"', '""');
    const result = await db.prepare('SELECT * FROM "' + quoted + '"').all();
    rows[name] = result.results.map(row => JSON.stringify(row)).sort();
  }
  return { schema, rows };
}

async function seed(db) {
  const migrations = join(baselineDist, '.openai/drizzle');
  for (const file of (await readdir(migrations)).filter(path => path.endsWith('.sql')).sort()) {
    const sql = await readFile(join(migrations, file), 'utf8');
    assert.equal(sql, await readFile(join(candidateDist, '.openai/drizzle', file), 'utf8'));
    await db.batch(unstable_splitSqlQuery(sql).map(statement => db.prepare(statement)));
  }
  const sql = await readFile(new URL('./fixtures/core-4d1-synthetic.sql', import.meta.url), 'utf8');
  await db.batch(unstable_splitSqlQuery(sql).map(statement => db.prepare(statement)));
}

try {
  let baseline;
  for (const [stage, dist] of [['v97', baselineDist], ['#12', candidateDist], ['v97 rollback', baselineDist]]) {
    const worker = await loadWorker(dist);
    try {
      const db = await worker.getD1Database('DB');
      if (!baseline) {
        await seed(db);
        baseline = await snapshot(db);
        assert.equal(Object.keys(baseline.rows).length, 21);
      }
      assert.deepEqual(await snapshot(db), baseline);
      const news = await worker.dispatchFetch('https://qa.invalid/api/news');
      assert.equal(news.status, 200);
      const response = await worker.dispatchFetch('https://qa.invalid/api/admin/backup', {
        method: 'POST',
        headers: { origin: 'https://qa.invalid', cookie: 'holocron_admin_session=' + token },
      });
      assert.equal(response.status, 200);
      const backup = await response.json();
      assert.equal(backup.version, 10);
      assert.equal(backup.counts.credit_ledger, 1);
      assert.equal(backup.tables.credit_wallets[0].balance, 5);
      assert.deepEqual(await snapshot(db), baseline);
      console.log(stage, 'news 200, admin export 200, persistent DDL and all user rows identical');
    } finally {
      await worker.dispose();
    }
  }
  assert.equal(outbound, 0);
  console.log('PASS three local Worker starts on one synthetic D1, zero outbound');
} finally {
  await fixtures.dispose();
  await rm(directory, { recursive: true, force: true });
}
