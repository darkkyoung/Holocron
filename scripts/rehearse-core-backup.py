"""Replay a validated v10 export in an empty in-memory SQLite database only."""
import json
import sqlite3
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def schema(db):
    return db.execute(
        "SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL "
        "AND name NOT LIKE 'sqlite_%' ORDER BY rowid"
    ).fetchall()


def insert(db, table, row):
    # Names come from the v10 validator and are also constrained by SQLite's DDL.
    columns = ','.join('"' + col.replace('"', '""') + '"' for col in row)
    params = ','.join('?' for _ in row)
    db.execute(f'INSERT INTO "{table}" ({columns}) VALUES ({params})', tuple(row.values()))


def compare_rows(db, name, rows):
    keys = sorted(rows[0]) if rows else []
    if not keys:
        check(db.execute(f'SELECT count(*) FROM "{name}"').fetchone()[0] == 0, name)
        return
    cols = ','.join('"' + key + '"' for key in keys)
    actual = db.execute(f'SELECT {cols} FROM "{name}"').fetchall()
    expected = [tuple(row[k] for k in keys) for row in rows]
    check(sorted(map(repr, actual)) == sorted(map(repr, expected)), name + ' row mismatch')


def rehearse(path):
    # Validate the exact bytes used below. The file never leaves this process tree.
    raw = path.read_bytes()
    verify = "import {backupModuleUrls} from './scripts/backup-modules.mjs';" \
             "import {readFileSync} from 'node:fs';" \
             "const u=await backupModuleUrls();(await import(u.validator)).validateBackup(readFileSync(0,'utf8'));"
    subprocess.run(['node', '--input-type=module', '-e', verify], cwd=ROOT, input=raw,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    backup = json.loads(raw)
    check(backup['version'] == 10 and backup['schema']['latestMigration'] == '0020_account_assistant_access.sql', 'v10/0020 required')
    tables = backup['tables']
    reference = sqlite3.connect(':memory:')
    target = sqlite3.connect(':memory:')
    for db in (reference, target):
        db.execute('PRAGMA foreign_keys=ON')
    for file in sorted((ROOT / 'drizzle').glob('*.sql')):
        reference.executescript(file.read_text())
    definitions = schema(reference)
    # Start with empty final tables. Bootstrap the original policy revision once,
    # just as migration 0019 does before installing its append guard.
    guards = {}
    for kind, name, sql in definitions:
        if kind == 'trigger':
            guards[name] = sql
        else:
            target.execute(sql)
    policies = sorted(tables['credit_policy_revisions'], key=lambda row: row['version'])
    insert(target, 'credit_policy_revisions', policies[0])
    for name, sql in guards.items():
        if name != 'assistant_search_debit_guard':
            target.execute(sql)
    for row in policies[1:]:
        insert(target, 'credit_policy_revisions', row)
    order = ['works', 'articles', 'article_work_relations', 'quizzes', 'quiz_options',
             'quiz_responses', 'beta_analytics_daily_sessions', 'feedback_sessions',
             'settings', 'users', 'auth_accounts', 'assistant_monthly_costs']
    for name in order:
        for row in tables[name]:
            insert(target, name, row)
    for row in tables['credit_principals']:
        insert(target, 'credit_principals', dict(row, retired_at=None))
    for row in tables['credit_wallets']:
        insert(target, 'credit_wallets', dict(row, balance=0, version=0, updated_at=row['created_at']))
    ledger = sorted(tables['credit_ledger'], key=lambda row: (row['wallet_id'], row['sequence']))
    for row in ledger:
        # Historical searches are deliberately absent from v10. Preserve only
        # their already validated -1 debit, never synthesize an operational row.
        if row['reference_type'] == 'assistant_search':
            check(row['kind'] == 'ai_spend' and row['operation'] == 'debit' and
                  row['requested_amount'] == row['applied_amount'] == -1 and
                  row['idempotency_key'] == 'assistant:search:' + row['reference_id'], 'invalid historical search')
        insert(target, 'credit_ledger', row)
    for row in tables['credit_principals']:
        if row['retired_at'] is not None:
            target.execute('UPDATE credit_principals SET retired_at=? WHERE id=?', (row['retired_at'], row['id']))
    target.execute(guards['assistant_search_debit_guard'])
    for name, rows in tables.items():
        compare_rows(target, name, rows)
    check(sorted(schema(target)) == sorted(definitions), 'schema mismatch')
    check(not target.execute('PRAGMA foreign_key_check').fetchall(), 'foreign key mismatch')
    check(target.execute('PRAGMA integrity_check').fetchall() == [('ok',)], 'integrity check')
    search = next((row for row in ledger if row['reference_type'] == 'assistant_search'), None)
    if search:
        try:
            insert(target, 'credit_ledger', search)
        except sqlite3.IntegrityError as error:
            check(str(error) == 'invalid_search_debit', 'unexpected search guard')
        else:
            raise RuntimeError('missing search guard')
    target.close()
    reference.close()
    print('PASS isolated SQLite replay:', len(tables), 'datasets,', len(ledger), 'ledger entries,',
          sum(map(len, tables.values())), 'rows; final schema, FK and integrity verified')


if __name__ == '__main__':
    rehearse(Path(sys.argv[1]))
