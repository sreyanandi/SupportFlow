"""SupportFlow Phase 16A: snapshot and isolated recovery drill; no live restore."""
import argparse
import hashlib
import json
import re
import sqlite3
import time
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def read_only(path):
    if not path.is_file():
        raise ValueError('Source database does not exist.')
    return sqlite3.connect(path.resolve().as_uri() + '?mode=ro', uri=True, timeout=5)


def validate(db):
    if db.execute('PRAGMA integrity_check').fetchall() != [('ok',)]:
        raise ValueError('SQLite integrity check failed.')
    scopes = db.execute('SELECT name FROM scope').fetchall()
    if len(scopes) != 1 or not scopes[0][0]:
        raise ValueError('Expected one ownership namespace.')
    count = 0
    for ticket, uid in db.execute('SELECT ticket, uid FROM owner'):
        if not isinstance(ticket, str) or not re.fullmatch(r'SF-[A-F0-9]{16}', ticket) or not isinstance(uid, str) or not uid.strip():
            raise ValueError('Unexpected ownership record.')
        count += 1
    return count


def snapshot(source, output):
    # Open read-only first, then reserve a fresh destination directory.
    with closing(read_only(source)) as src:
        output.mkdir(parents=False, exist_ok=False)
        target = output / 'ownership.sqlite3'
        deadline = time.monotonic() + 60
        def progress(status, remaining, total):
            if time.monotonic() > deadline:
                raise TimeoutError('Backup timed out. Keep live data unchanged.')
        try:
            with closing(sqlite3.connect(target)) as dst:
                src.backup(dst, pages=128, progress=progress, sleep=.1)
                count = validate(dst)
            info = {'format': 1, 'created_utc': datetime.now(timezone.utc).isoformat(),
                    'owners': count, 'sha256': digest(target)}
            (output / 'manifest.json').write_text(json.dumps(info, indent=2), encoding='utf-8')
        except Exception:
            # Preserve failed folder for inspection, never delete or overwrite source.
            raise
    return info


def drill(backup, output):
    manifest = json.loads((backup / 'manifest.json').read_text(encoding='utf-8'))
    src = backup / 'ownership.sqlite3'
    if manifest.get('format') != 1 or digest(src) != manifest.get('sha256'):
        raise ValueError('Backup manifest or checksum mismatch.')
    with closing(read_only(src)) as db:
        if validate(db) != manifest.get('owners'):
            raise ValueError('Ownership count mismatch.')
    result = snapshot(src, output)
    if result['owners'] != manifest['owners']:
        raise ValueError('Recovery drill owner count mismatch.')
    with closing(read_only(src)) as a, closing(read_only(output / 'ownership.sqlite3')) as b:
        for query in ('SELECT name FROM scope ORDER BY name', 'SELECT ticket, uid FROM owner ORDER BY ticket'):
            if a.execute(query).fetchall() != b.execute(query).fetchall():
                raise ValueError('Recovery drill records differ.')
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    for name in ('backup', 'drill'):
        s = sub.add_parser(name)
        s.add_argument('--source', required=True, type=Path)
        s.add_argument('--output', required=True, type=Path)
    args = p.parse_args()
    try:
        result = (snapshot if args.command == 'backup' else drill)(args.source, args.output)
    except (OSError, ValueError, sqlite3.Error) as exc:
        print(f'FAIL: {type(exc).__name__}: {exc}')
        print('No live database was replaced. Do not use any incomplete output.')
        return 1
    print(f'PASS {args.command}: integrity checked, {result["owners"]} ownership records preserved.')
    print('No live database replaced. This covers ownership only, not Salesforce, JMS or Object Store.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
