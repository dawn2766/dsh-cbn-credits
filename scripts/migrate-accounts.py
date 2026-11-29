"""Upgrade the account record from document version 1 to version 2.

Version 1 stored a local `id` label and a free-form `repo` note per account.
Both are gone: an account *is* a CNB organization, because CNB meters the
allowance per organization. This rewrites one `dsh-cbn-credits/accounts` record
in place — dropping `id` and `repo`, keeping `org` and `token`, bumping
`version` — and leaves every other line of the credential file alone.

The plugin itself already ignores the two fields, so running this is cleanup
rather than repair: without it the stale keys would sit in the file until the
next edit rewrote the record.

Usage:
    python migrate-accounts.py <credentials.yaml> [--dry-run]
"""

import os
import re
import shutil
import sys
import tempfile

RECORD_KEY = 'dsh-cbn-credits/accounts'

# The first line of one list item inside the record block, whatever field it
# happens to start with — a version-1 item begins `- id:`, a version-2 one
# begins `- org:`.
ITEM_RE = re.compile(r"^\s*- (\w+): (.*)$")


def scalar(raw):
    """Read back one single-quoted YAML scalar."""
    return raw.strip().strip("'").replace("''", "'")


def parse_entries(block):
    """Read `org`/`token` pairs out of the record block, in file order.

    Every other field the block holds is ignored, which is the whole point of
    the migration.
    """
    entries = []
    current = None
    for line in block.splitlines():
        item = ITEM_RE.match(line)
        if item is not None:
            current = {}
            entries.append(current)
            field, value = item.group(1), item.group(2)
        else:
            if current is None:
                continue
            field, _, raw = line.strip().partition(':')
            value = raw
        if field in ('org', 'token'):
            current[field] = scalar(value)
    return [entry for entry in entries if entry.get('org') or entry.get('token')]


def quoted(value):
    """Render a string as a single-quoted YAML scalar (backslash is literal)."""
    return "'" + str(value).replace("'", "''") + "'"


def build_block(entries):
    lines = ['  ' + RECORD_KEY + ':', '    kind: grant', '    payload:',
             '      version: 2', "      base: ''", '      accounts:']
    for entry in sorted(entries, key=lambda item: item['org'].lower()):
        lines.append('        - org: ' + quoted(entry['org']))
        lines.append('          token: ' + quoted(entry['token']))
    return [line + '\n' for line in lines]


def record_span(text, marker):
    """Return `(start, end)` of the record block, or `(None, None)`.

    Every record sits at one indent level under `records:`, so the block ends at
    the next line that is either flush left (a new top-level key such as `refs:`)
    or a sibling record at the same two-space indent. Both must end the span:
    stopping only at a flush-left key would swallow the records after this one.
    """
    start = text.find(marker)
    if start < 0:
        return None, None
    rest = text[start + len(marker):]
    match = re.search(r'^(?:\S| {2}\S)', rest, re.MULTILINE)
    end = start + len(marker) + (match.start() if match else len(rest))
    return start, end


def main(argv):
    if len(argv) < 2:
        print(__doc__, file=sys.stderr)
        return 2
    path = argv[1]
    dry_run = '--dry-run' in argv

    with open(path, encoding='utf-8') as handle:
        text = handle.read()
    start, end = record_span(text, '  ' + RECORD_KEY + ':')
    if start is None:
        print('error: no %s record in %s' % (RECORD_KEY, path), file=sys.stderr)
        return 2
    block = text[start:end]

    if re.search(r'^\s+version: 2$', block, re.MULTILINE):
        print('already version 2; nothing to do')
        return 0

    entries = parse_entries(block)
    if not entries:
        print('error: found no accounts in the record', file=sys.stderr)
        return 2
    for entry in entries:
        if not entry['org'] or not entry['token']:
            print('error: an entry is missing org or token', file=sys.stderr)
            return 2

    updated = text[:start] + ''.join(build_block(entries)) + text[end:]

    try:
        import yaml
    except ImportError:
        print('note: PyYAML unavailable; skipping structural re-parse', file=sys.stderr)
    else:
        document = yaml.safe_load(updated)
        record = (document.get('records') or {}).get(RECORD_KEY) or {}
        payload = record.get('payload') or {}
        seeds = payload.get('accounts') or []
        if payload.get('version') != 2:
            print('error: produced document is not version 2', file=sys.stderr)
            return 2
        if sorted(item['org'] for item in seeds) != sorted(item['org'] for item in entries):
            print('error: round trip changed the organization list', file=sys.stderr)
            return 2
        for item in seeds:
            if set(item) != {'org', 'token'}:
                print('error: entry still carries extra fields: %s' % sorted(item), file=sys.stderr)
                return 2
        print('parsed ok: %d accounts at version 2, %d refs preserved'
              % (len(seeds), len(document.get('refs') or {})))

    if dry_run:
        print(re.sub(r"(token: ')[^']+(')", r'\g<1><masked>\g<2>', updated))
        return 0

    backup = path + '.migrate-backup'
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
    print('wrote %s (%d accounts at version 2); backup at %s' % (path, len(entries), backup))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
