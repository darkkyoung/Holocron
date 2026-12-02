"""Run counterfactual deployment models in SQLite memory. No Sites service is used."""
import argparse
from contextlib import closing, contextmanager
import hashlib
import json
from pathlib import Path
import sqlite3

FIXTURE = Path(__file__).with_name('fixtures') / 'core-4d1-synthetic.sql'


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, separators=(',', ':')).encode()).hexdigest()


def snapshot(db):
    schema = db.execute("SELECT type,name,tbl_name,sql FROM sqlite_schema "
                        "WHERE name NOT GLOB 'sqlite_*' ORDER BY type,name").fetchall()
    rows = {}
    for kind, name, _, _ in schema:
        if kind == 'table':
            quoted = name.replace('"', '""')
            rows[name] = sorted(db.execute(f'SELECT * FROM "{quoted}"'), key=repr)
    require(db.execute('PRAGMA integrity_check').fetchall() == [('ok',)], 'integrity')
    require(not db.execute('PRAGMA foreign_key_check').fetchall(), 'foreign keys')
    return schema, rows


@contextmanager
def database(seed, files, count):
    with closing(sqlite3.connect(':memory:', isolation_level=None)) as db:
        db.execute('PRAGMA foreign_keys=ON')
        seed.backup(db)
        for path in files[20:count]:
            db.executescript(path.read_text())
        yield db


def plan(files, installed):
    # Model contract: an external registry keys applied migrations by filename.
    return [path for path in files if path.name not in installed]


@contextmanager
def expect_error(error_type, message):
    try:
        yield
    except error_type as error:
        require(message in str(error), f'unexpected error: {error}')
    else:
        raise AssertionError(f'expected error containing {message}')


def apply_last(db, statements, atomic, fail_after=None):
    if atomic:
        db.execute('BEGIN')
    try:
        for index, sql in enumerate(statements, 1):
            db.execute(sql)
            if index == fail_after:
                raise InterruptedError('simulated interruption')
        if atomic:
            db.commit()
    except (sqlite3.Error, InterruptedError):
        if atomic:
            db.rollback()
        raise


def run(directory):
    files = sorted(directory.glob('*.sql'))
    journal = json.loads((directory / 'meta/_journal.json').read_text())['entries']
    require([p.name for p in files] == [item['tag'] + '.sql' for item in journal], 'input journal')
    require(len(files) == 21 and files[-1].name == '0020_account_assistant_access.sql', 'input range')
    with closing(sqlite3.connect(':memory:', isolation_level=None)) as seed:
        seed.execute('PRAGMA foreign_keys=ON')
        for path in files[:20]:
            seed.executescript(path.read_text())
        seed.executescript(FIXTURE.read_text())
        scenarios(seed, files)


def scenarios(seed, files):
    names = [p.name for p in files]
    statements = [s.strip() for s in files[-1].read_text().split('--> statement-breakpoint') if s.strip()]
    results = {}

    with database(seed, files, 21) as db:
        expected, baseline = snapshot(db)
        require(baseline['credit_wallets'][0][1:3] == (5, 1) and len(baseline['credit_ledger']) == 1,
                'fixture ledger trigger')
        require(plan(files, names) == [], 'normal pending')
        results['aligned_0020'] = '0 files planned'
        # Every source SQL file is present but the model loses the installed registry.
        missing = plan(files, [])
        require(missing == files, 'lost registry pending')
        with expect_error(sqlite3.OperationalError, 'already exists'):
            db.executescript(missing[0].read_text())
        require(snapshot(db) == (expected, baseline), 'first-file replay changed DB')
        results['absent_registry_replay'] = '21 planned; 0000 rejected; snapshot equal'
        require(plan(files, names[:-1]) == [files[-1]], 'lost final entry')
        with expect_error(sqlite3.OperationalError, 'duplicate column name'):
            apply_last(db, statements, atomic=True)
        require(snapshot(db) == (expected, baseline), '0020 replay changed DB')
        results['missing_last_receipt'] = '0020 replay rejected; snapshot equal'

        db.execute('DROP TRIGGER assistant_search_debit_guard')
        observed, rows = snapshot(db)
        require(not plan(files, names) and observed != expected and rows == baseline, 'false clean')
        results['stale_registry'] = '0 planned; missing trigger detected by DDL comparison'

    for atomic in [True, False]:
        with database(seed, files, 20) as db:
            initial = snapshot(db)
            require(plan(files, names[:-1]) == [files[-1]], 'expected pending 0020')
            with expect_error(InterruptedError, 'simulated interruption'):
                apply_last(db, statements, atomic, fail_after=2)
            partial = snapshot(db)
            if atomic:
                require(partial == initial, 'atomic failure changed DB')
                apply_last(db, statements, True)
                require(snapshot(db) == (expected, baseline), 'atomic retry mismatch')
                results['atomic_failure'] = '2 statements rolled back; retry reached reference 0020'
            else:
                require(partial[0] not in (initial[0], expected) and partial[1] == initial[1],
                        'partial commit not observed')
                with expect_error(sqlite3.OperationalError, 'duplicate column name'):
                    apply_last(db, statements, False)
                require(snapshot(db) == partial, 'retry altered partial state')
                results['partial_commit'] = 'column and index persisted; retry rejected'
    with database(seed, files, 20) as db:
        initial = snapshot(db)
        apply_last(db, statements, True)
        # Worker upload fails after schema commit. Selecting old code issues no SQL here.
        after_upload_failure = snapshot(db)
        require(after_upload_failure == (expected, baseline) and after_upload_failure != initial,
                'expected committed DDL to survive failed publish')
        results['worker_upload_failure'] = '0020 persists with old Worker selected'
    print(json.dumps({'sqlite': sqlite3.sqlite_version, 'input_files': len(files),
                      'schema_sha256': fingerprint(expected), 'fixture_wallet_balance': baseline['credit_wallets'][0][1],
                      'scenarios': results}, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('drizzle', type=Path, help='extracted candidate dist/.openai/drizzle')
    run(parser.parse_args().drizzle)
