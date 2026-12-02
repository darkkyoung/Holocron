import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { loadTestModules } from './test-module-loader.mjs';
import { backupModuleUrls } from './backup-modules.mjs';

const require = createRequire(import.meta.url);
const { unstable_splitSqlQuery } = require('wrangler');
const { Miniflare } = createRequire(require.resolve('wrangler'))('miniflare');
const root = resolve('dist/server');
const config = JSON.parse(await readFile(join(root, 'wrangler.json'), 'utf8'));
const modules = (await readdir(root, { recursive: true }))
  .filter(path => path.endsWith('.js') && path !== config.main);
const repositoryPath = 'lib/identity/repository.ts';
const sessionPath = 'lib/identity/account-session.ts';
const adminPath = 'lib/admin/session-crypto.ts';
const fixtures = await loadTestModules([repositoryPath, sessionPath, adminPath]);
const secret = crypto.randomUUID();
const origin = 'https://test.invalid';
let outbound = 0;

const worker = new Miniflare({
  modulesRoot: root,
  modules: [config.main, ...modules].map(path => ({ type: 'ESModule', path: join(root, path) })),
  compatibilityDate: config.compatibility_date,
  compatibilityFlags: config.compatibility_flags,
  d1Databases: ['DB'],
  bindings: {
    HOLOCRON_ACCOUNT_SESSION_SECRET: secret,
    HOLOCRON_GUEST_SIGNING_SECRET: secret,
    HOLOCRON_ADMIN_SESSION_SECRET: secret,
    HOLOCRON_ASSISTANT_ENABLED: 'false',
  },
  outboundService() {
    outbound++;
    throw new Error('Unexpected outbound request from fixture');
  },
});

function request(path, method = 'GET', cookie = '', body) {
  return worker.dispatchFetch(origin + path, {
    method,
    headers: { origin, cookie, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

try {
  const db = await worker.getD1Database('DB');
  const migrationDir = 'dist/.openai/drizzle';
  const migrations = (await readdir(migrationDir)).filter(path => path.endsWith('.sql')).sort();
  for (const filename of migrations) {
    const sql = await readFile(join(migrationDir, filename), 'utf8');
    await db.batch(unstable_splitSqlQuery(sql).map(statement => db.prepare(statement)));
  }

  const now = new Date().toISOString();
  await db.prepare('INSERT INTO quizzes(id,title,question,status,created_at,updated_at) VALUES(?,?,?,?,?,?)')
    .bind('q', 'Fixture', 'Question?', 'published', now, now).run();
  for (const [position, option] of ['a', 'b'].entries()) {
    await db.prepare('INSERT INTO quiz_options(id,quiz_id,position,label,is_correct) VALUES(?,?,?,?,?)')
      .bind(option, 'q', position + 1, option, Number(position === 0)).run();
  }

  const account = await fixtures.modules[repositoryPath].createAccount(db);
  const session = await fixtures.modules[sessionPath].issueAccountSession(account.userId, secret);
  const accountCookie = session.split(';')[0];
  const adminToken = await fixtures.modules[adminPath].createAdminSessionToken(secret);
  // Seed the account link in isolated D1 so no identity provider is contacted.
  await db.prepare('INSERT INTO auth_accounts(provider,provider_subject,user_id,created_at) VALUES(?,?,?,?)')
    .bind('google', 'synthetic-only', account.userId, now).run();
  const visit = await request('/api/credit/visit', 'POST', accountCookie, {});
  assert.equal(visit.status, 200);
  const start = await visit.json();
  assert.equal(start.ownerType, 'account');
  const guestCookie = visit.headers.getSetCookie().find(value => value.startsWith('holocron_beta_session='));
  assert.ok(guestCookie);
  const cookies = [accountCookie, guestCookie.split(';')[0]].join('; ');

  const quiz = await request('/api/quiz?quizId=q', 'GET', cookies);
  assert.equal(quiz.status, 200);
  assert.equal((await quiz.json()).result, null);
  const vote = () => request('/api/quiz', 'POST', cookies, { quizId: 'q', optionId: 'a' });
  const wallet = () => db.prepare('SELECT balance,version FROM credit_wallets WHERE principal_id=?')
    .bind(account.owner.principalId).first();
  const ledger = async () => (await db.prepare('SELECT * FROM credit_ledger WHERE wallet_id=? ORDER BY sequence')
    .bind(account.owner.principalId).all()).results;

  assert.equal((await vote()).status, 200);
  const rewardedWallet = await wallet();
  const rewardedLedger = await ledger();
  assert.ok(rewardedWallet.balance > start.balance);
  assert.equal((await vote()).status, 200);
  assert.deepEqual(await wallet(), rewardedWallet);
  assert.deepEqual(await ledger(), rewardedLedger);
  for (const path of ['/api/assistant/free', '/api/assistant/retrieve', '/api/assistant/generate']) {
    assert.equal((await request(path, 'POST', cookies, {})).status, 503);
  }
  assert.deepEqual(await wallet(), rewardedWallet);
  assert.deepEqual(await ledger(), rewardedLedger);

  assert.equal((await request('/api/admin/backup', 'POST', cookies)).status, 401);
  const response = await request('/api/admin/backup', 'POST', 'holocron_admin_session=' + adminToken);
  assert.equal(response.status, 200);
  const { validator } = await backupModuleUrls();
  const { validateBackup } = await import(validator);
  const backup = validateBackup(await response.text());
  assert.equal(backup.version, 10);
  assert.equal(backup.schema.latestMigration, '0020_account_assistant_access.sql');
  assert.equal(Object.keys(backup.tables).length, 16);
  assert.equal(backup.counts.quiz_responses, 1);
  assert.equal(backup.tables.credit_wallets[0].balance, rewardedWallet.balance);
  assert.equal(backup.counts.auth_accounts, 1);
  assert.equal((await request('/api/news')).status, 200);
  assert.equal(outbound, 0);
  console.log('PASS packaged account, quiz, wallet/ledger, AI OFF, admin v10/16 backup and zero outbound');
} finally {
  await worker.dispose();
  await fixtures.dispose();
}
