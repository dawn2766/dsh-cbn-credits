"""Rename the local account label of a stored CBN account.

The label is the plugin's own record key, not the account's identity: the
organization is. This rewrites one entry's `id` in place, leaving the org, the
repository, the token, and every other credential record untouched.

Usage:
    python rename_account.py <credentials.yaml> <old-id> <new-id> [--dry-run]
"""

import os
import re
import shutil
import sys
import tempfile

RECORD_KEY = 'dsh-cbn-credits/accounts'
ID_RE = re.compile(r'^[a-z][a-z0-9-]*$')


def main(argv):
    if len(argv) < 4:
        print(__doc__, file=sys.stderr)
        return 2
    path, old, new = argv[1], argv[2], argv[3]
    dry_run = '--dry-run' in argv
    if not ID_RE.fullmatch(new):
        print('error: %r is not a valid account label' % new, file=sys.stderr)
        return 2

    with open(path, encoding='utf-8') as handle:
        text = handle.read()
    if RECORD_KEY not in text:
        print('error: no %s record in %s' % (RECORD_KEY, path), file=sys.stderr)
        return 2

    # Target only the one list item that belongs to this record: find the record
    # block, then the item whose id matches.
    start = text.index('  ' + RECORD_KEY + ':')
    end = text.index('refs:', start) if 'refs:' in text[start:] else len(text)
    block = text[start:end]
    pattern = re.compile(r"(\n        - id: ')" + re.escape(old) + r"(')")
    if not pattern.search(block):
        print('error: %r not found under %s' % (old, RECORD_KEY), file=sys.stderr)
        return 2
    updated_block, count = pattern.subn(r'\g<1>' + new + r'\g<2>', block)
    if count != 1:
        print('error: expected exactly one match, found %d' % count, file=sys.stderr)
        return 2
    updated = text[:start] + updated_block + text[end:]

    if dry_run:
        for line in updated.splitlines():
            print(re.sub(r"(token: ')[^']+(')", r'\g<1><masked>\g<2>', line))
        return 0

    backup = path + '.rename-backup'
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
    print('renamed %r -> %r; backup at %s' % (old, new, backup))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
