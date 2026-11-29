"""Seed the two existing CBN accounts into the DSH credential store.

Edits `$DSH_HOME/.credentials.yaml` by inserting one `records:` entry, leaving
every other line byte-for-byte intact so the store's comment preservation and
formatting survive. Verifies the result parses before committing anything.

Usage:
    python seed_accounts.py <credentials.yaml> <accounts.json> [--dry-run]
"""

import json
import os
import shutil
import sys
import tempfile

RECORD_KEY = 'dsh-cbn-credits/accounts'


def yaml_scalar(value):
    """Render a string as a single-quoted YAML scalar (backslash is literal)."""
    return "'" + str(value).replace("'", "''") + "'"


def build_block(accounts):
    lines = ['  ' + RECORD_KEY + ':', '    kind: grant', '    payload:',
             '      version: 1', "      base: ''", '      accounts:']
    for account in accounts:
        lines.append('        - id: ' + yaml_scalar(account['id']))
        lines.append('          org: ' + yaml_scalar(account['org']))
        lines.append('          repo: ' + yaml_scalar(account['repo']))
        lines.append('          token: ' + yaml_scalar(account['token']))
    return [line + '\n' for line in lines]


def main(argv):
    if len(argv) < 3:
        print(__doc__, file=sys.stderr)
        return 2
    path, accounts_path = argv[1], argv[2]
    dry_run = '--dry-run' in argv

    with open(accounts_path, encoding='utf-8-sig') as handle:
        raw = json.load(handle)
    accounts = sorted(
        ({'id': item['id'], 'org': item['org'], 'repo': item.get('repo', ''),
          'token': item['token']} for item in raw),
        key=lambda item: (item['org'].lower(), item['id']),
    )
    for account in accounts:
        if not account['token']:
            print('error: %s has an empty token' % account['id'], file=sys.stderr)
            return 2

    with open(path, encoding='utf-8') as handle:
        text = handle.read()
    if RECORD_KEY in text:
        print('error: %s already present in %s' % (RECORD_KEY, path), file=sys.stderr)
        return 2

    lines = text.splitlines(keepends=True)
    index = next((i for i, line in enumerate(lines) if line.rstrip('\n') == 'records:'), None)
    if index is None:
        print('error: no top-level "records:" in %s' % path, file=sys.stderr)
        return 2

    block = build_block(accounts)
    updated = ''.join(lines[:index + 1] + block + lines[index + 1:])

    # Validate before writing: the store refuses a malformed document, and a
    # live reload that fails keeps the last good snapshot while warning.
    try:
        import yaml
    except ImportError:
        print('note: PyYAML unavailable; skipping structural re-parse', file=sys.stderr)
    else:
        document = yaml.safe_load(updated)
        record = (document.get('records') or {}).get(RECORD_KEY)
        if not isinstance(record, dict) or record.get('kind') != 'grant':
            print('error: produced document has no usable record', file=sys.stderr)
            return 2
        payload = record.get('payload') or {}
        seeds = payload.get('accounts') or []
        if len(seeds) != len(accounts):
            print('error: round trip lost accounts', file=sys.stderr)
            return 2
        ids = sorted(item['id'] for item in seeds)
        if ids != sorted(item['id'] for item in accounts):
            print('error: round trip changed ids', file=sys.stderr)
            return 2
        remaining = len(document.get('refs') or {})
        print('parsed ok: %d accounts, %d refs preserved' % (len(seeds), remaining))

    if dry_run:
        print(updated)
        return 0

    backup = path + '.seed-backup'
    shutil.copyfile(path, backup)
    directory = os.path.dirname(os.path.abspath(path))
    handle, temporary = tempfile.mkstemp(prefix='.credentials-', dir=directory)
    try:
        with os.fdopen(handle, 'w', encoding='utf-8', newline='\n') as stream:
            stream.write(updated)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    print('wrote %s (%d accounts); backup at %s' % (path, len(accounts), backup))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
