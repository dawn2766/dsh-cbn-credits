/**
 * Offline regression tests: quota folding, account admission, document
 * tolerance. Run with `node --test test/`.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { normalize, fetchQuota, discoverOrgs, QuotaError, CNB_API_BASE, QUOTA_ERRORS } from '../src/quota.mjs'
import {
  ACCOUNT_ERRORS, AccountError, publicAccount, readAccountList, sameOrg, sortAccounts, validateAccount,
} from '../src/accounts.mjs'
import { readDocument } from '../src/store.mjs'
import { isConfigured, normalizePool, PoolStore, readPool } from '../src/pool.mjs'

/** The real `/charge/quota` shape captured from a live account. */
const QUOTA = {
  ci_in_sec: { total: 576000, free: 576000 },
  dev_in_sec: { total: 63360000, free: 5760000 },
  ci_gpu_in_sec: { total: 0, free: 0 },
  dev_gpu_in_sec: { total: 0, free: 0 },
  object_in_byte: { total: 107374182400, free: 107374182400 },
  git_in_byte: { total: 107374182400, free: 107374182400 },
  credit_in_milli: { total: 7166000, free: 500000 },
}

/** The real `/charge/volume` shape, one busy account. */
const VOLUME = {
  ci_in_sec: 391454,
  dev_in_sec: 4188868,
  ci_gpu_in_sec: 0,
  dev_gpu_in_sec: 0,
  object_in_byte: 0,
  git_in_byte: 968704,
  credit_in_milli: 5546550,
  freeze_dev_in_sec: 75604,
  freeze_credit_in_milli: 222930,
}

test('normalize folds milli-credits and seconds into human units', () => {
  const snapshot = normalize('ExampleOrg', QUOTA, VOLUME)
  assert.equal(snapshot.org, 'ExampleOrg')
  // 7166000 milli = 7166 credits; 5546550 milli = 5546.55 credits.
  assert.equal(snapshot.credits.total, 7166)
  assert.equal(snapshot.credits.used, 5546.55)
  assert.equal(snapshot.credits.remaining, 1619.45)
  assert.equal(snapshot.credits.freeze, 222.93)
  // dev: 63360000 s = 17600 h; 4188868 s = 1163.574 h (rounded to 3 decimals).
  assert.equal(snapshot.dev.total, 17600)
  assert.equal(snapshot.dev.used, 1163.574)
  // ci: 576000 s = 160 h.
  assert.equal(snapshot.ci.total, 160)
  assert.equal(snapshot.ci.used, 108.737)
  assert.ok(Math.abs(snapshot.credits.percent - 77.4) < 0.1)
})

test('normalize degrades missing resources to zero instead of throwing', () => {
  const snapshot = normalize('x', {}, {})
  assert.equal(snapshot.credits.total, 0)
  assert.equal(snapshot.credits.used, 0)
  assert.equal(snapshot.credits.remaining, 0)
  assert.equal(snapshot.credits.percent, 0)
  assert.equal(snapshot.dev.total, 0)
  assert.equal(snapshot.ci.total, 0)
})

test('normalize survives a zero allowance without dividing by zero', () => {
  const snapshot = normalize('x', { credit_in_milli: { total: 0 } }, { credit_in_milli: 5000 })
  assert.equal(snapshot.credits.remaining, -5)
  assert.equal(snapshot.credits.percent, 0)
})

test('in-flight credits never leak into used or remaining', () => {
  // CNB keeps unsettled charges in `freeze_credit_in_milli` until they settle:
  // they are neither used nor available, so the three numbers must stay
  // disjoint or the page would double-count them.
  const snapshot = normalize('SecondOrg', { credit_in_milli: { total: 7166000 } }, {
    credit_in_milli: 0, freeze_credit_in_milli: 245520,
  })
  assert.equal(snapshot.credits.used, 0)
  assert.equal(snapshot.credits.remaining, 7166)
  assert.equal(snapshot.credits.freeze, 245.52)
  assert.equal(snapshot.credits.used + snapshot.credits.remaining, snapshot.credits.total)
})

/**
 * Build a fetch stub that answers the two charge endpoints.
 * @param {Record<string, unknown>} bodies - payload per `quota`/`volume`.
 * @param {{ status?: number }} [options] - forced failure status.
 * @returns {typeof fetch} the stub.
 */
function stubFetch(bodies, options = {}) {
  const calls = []
  const impl = async url => {
    calls.push(String(url))
    if (options.status !== undefined) {
      return new Response('nope', { status: options.status })
    }
    const kind = url.endsWith('/quota') ? 'quota' : 'volume'
    return new Response(JSON.stringify(bodies[kind]), {
      status: 200, headers: { 'content-type': 'application/json' },
    })
  }
  impl.calls = calls
  return impl
}

test('fetchQuota reads both endpoints concurrently and normalizes', async () => {
  const stub = stubFetch({ quota: QUOTA, volume: VOLUME })
  const snapshot = await fetchQuota({ org: 'ExampleOrg', token: 'tok', fetchImpl: stub })
  assert.equal(snapshot.credits.used, 5546.55)
  assert.equal(stub.calls.length, 2)
  assert.ok(stub.calls[0].startsWith(`${CNB_API_BASE}/ExampleOrg/-/charge/`))
})

test('fetchQuota reports an empty org or token as its own code', async () => {
  const stub = stubFetch({ quota: QUOTA, volume: VOLUME })
  await assert.rejects(
    fetchQuota({ org: '', token: 'tok', fetchImpl: stub }),
    error => error instanceof QuotaError && error.code === QUOTA_ERRORS.ORG_MISSING,
  )
  await assert.rejects(
    fetchQuota({ org: 'x', token: '', fetchImpl: stub }),
    error => error instanceof QuotaError && error.code === QUOTA_ERRORS.TOKEN_MISSING,
  )
  assert.equal(stub.calls.length, 0)
})

test('fetchQuota reports an authorization failure as a stable code', async () => {
  const stub = stubFetch({ quota: QUOTA, volume: VOLUME }, { status: 403 })
  await assert.rejects(
    fetchQuota({ org: 'x', token: 'tok', fetchImpl: stub }),
    error => error instanceof QuotaError
      && error.code === QUOTA_ERRORS.FORBIDDEN && error.status === 403,
  )
})

test('fetchQuota reports a transport failure with a bounded detail tag', async () => {
  const failing = async () => { throw Object.assign(new Error('boom'), { cause: { code: 'ECONNREFUSED' } }) }
  await assert.rejects(
    fetchQuota({ org: 'x', token: 'tok', fetchImpl: failing }),
    error => error instanceof QuotaError
      && error.code === QUOTA_ERRORS.NETWORK && error.detail === 'ECONNREFUSED',
  )
})

test('fetchQuota rejects a non-object payload as a bad body', async () => {
  const stub = async () => new Response(JSON.stringify([1, 2]), { status: 200 })
  await assert.rejects(
    fetchQuota({ org: 'x', token: 'tok', fetchImpl: stub }),
    error => error instanceof QuotaError && error.code === QUOTA_ERRORS.BAD_BODY,
  )
})

test('validateAccount accepts a well-formed create', () => {
  const account = validateAccount(
    { org: 'ExampleOrg', token: 'test-token-not-a-secret' },
    { requireToken: true },
  )
  assert.deepEqual(account, { org: 'ExampleOrg', token: 'test-token-not-a-secret' })
})

test('validateAccount names the field and code it refused', () => {
  const base = { org: 'ExampleOrg', token: 'tokentokentoken' }
  /** @param {Record<string, unknown>} input - override. */
  const check = (input, code, field) => assert.throws(
    () => validateAccount({ ...base, ...input }, { requireToken: true }),
    error => error instanceof AccountError && error.code === code && error.field === field,
  )
  check({ org: 'has space' }, ACCOUNT_ERRORS.ORG_INVALID, 'org')
  check({ org: '-leading' }, ACCOUNT_ERRORS.ORG_INVALID, 'org')
  check({ token: '' }, ACCOUNT_ERRORS.TOKEN_REQUIRED, 'token')
  check({ token: 'short' }, ACCOUNT_ERRORS.TOKEN_INVALID, 'token')
  check({ token: 'has space here' }, ACCOUNT_ERRORS.TOKEN_INVALID, 'token')
  assert.throws(() => validateAccount(undefined, { requireToken: true }), AccountError)
})

test('a token alone is enough to create an account', () => {
  // Only the token: the organization is discovered by the Host.
  const account = validateAccount({ token: 'tokentokentoken' }, { requireToken: true })
  assert.deepEqual(account, { org: '', token: 'tokentokentoken' })
})

test('validateAccount lets an edit keep the stored token', () => {
  const account = validateAccount({ org: 'ExampleOrg', token: '' }, { requireToken: false })
  assert.equal(account.token, '')
})

test('sameOrg compares organization slugs without regard to case', () => {
  assert.equal(sameOrg('ExampleOrg', 'ExampleOrg'), true)
  assert.equal(sameOrg('ExampleOrg', 'ExampleOrg'), true)
  assert.equal(sameOrg('ExampleOrg', 'SecondOrg'), false)
  assert.equal(sameOrg('', ''), false)
  assert.equal(sameOrg(undefined, 'x'), false)
})

test('discoverOrgs reads the orgs a token can see', async () => {
  const stub = async url => {
    assert.ok(String(url).endsWith('/user/groups'))
    return new Response(JSON.stringify([
      { name: 'Zeta', path: 'Zeta' },
      { name: 'ExampleOrg', path: 'ExampleOrg' },
      { name: 'ExampleOrg', path: 'ExampleOrg' },
      null,
    ]), { status: 200 })
  }
  const groups = await discoverOrgs({ token: 'tok', fetchImpl: stub })
  assert.deepEqual(groups.map(g => g.path), ['ExampleOrg', 'Zeta'])
})

test('discoverOrgs reports a rejected token as forbidden', async () => {
  const stub = async () => new Response('nope', { status: 401 })
  await assert.rejects(
    discoverOrgs({ token: 'tok', fetchImpl: stub }),
    error => error instanceof QuotaError && error.code === QUOTA_ERRORS.FORBIDDEN,
  )
})

test('discoverOrgs reports a non-list payload as a bad body', async () => {
  const stub = async () => new Response(JSON.stringify({ groups: [] }), { status: 200 })
  await assert.rejects(
    discoverOrgs({ token: 'tok', fetchImpl: stub }),
    error => error instanceof QuotaError && error.code === QUOTA_ERRORS.BAD_BODY,
  )
})

test('publicAccount carries only the organization and whether a token exists', () => {
  const view = publicAccount(
    { org: 'ExampleOrg', token: 'secret-secret-secret' },
    { hasToken: true },
  )
  assert.deepEqual(view, { org: 'ExampleOrg', hasToken: true })
  assert.equal(JSON.stringify(view).includes('secret'), false)
})

test('readAccountList drops malformed and duplicate organizations', () => {
  const accounts = readAccountList([
    { org: 'Zeta', token: 'zeta-token' },
    { org: 'ExampleOrg', token: 'first' },
    // The same account retyped in another case is still one account, and the
    // first entry's token is the one that survives.
    { org: 'ExampleOrg', token: 'second' },
    { org: 'has space', token: 'x' },
    { org: '', token: 'x' },
    { org: 'BareOrg' },
    null,
    'nope',
    { org: 'SecondOrg', token: 'jarlic-token' },
  ])
  assert.deepEqual(accounts, [
    { org: 'BareOrg', token: '' },
    { org: 'ExampleOrg', token: 'first' },
    { org: 'SecondOrg', token: 'jarlic-token' },
    { org: 'Zeta', token: 'zeta-token' },
  ])
})

test('sortAccounts orders by organization, case-insensitively', () => {
  const input = [
    { org: 'SecondOrg' },
    { org: 'ExampleOrg' },
    { org: 'zeta' },
    { org: 'Zeta' },
  ]
  assert.deepEqual(sortAccounts(input).map(a => a.org), ['ExampleOrg', 'SecondOrg', 'Zeta', 'zeta'])
  // Non-mutating.
  assert.equal(input[0].org, 'SecondOrg')
})

test('readDocument tolerates a missing, malformed, or api-key record', () => {
  assert.deepEqual(readDocument(undefined), { base: '', accounts: [] })
  assert.deepEqual(readDocument({ kind: 'api-key', key: 'x' }), { base: '', accounts: [] })
  assert.deepEqual(readDocument({ kind: 'grant', payload: null }), { base: '', accounts: [] })
  assert.deepEqual(readDocument({ kind: 'grant', payload: { accounts: 'nope' } }), { base: '', accounts: [] })
})

test('readDocument keeps tokens attached to their own account', () => {
  const document = readDocument({
    kind: 'grant',
    payload: {
      base: 'https://api.cnb.cool',
      accounts: [
        { org: 'SecondOrg', token: 'bbb' },
        { org: 'ExampleOrg', token: 'aaa' },
        { org: 'bad org', token: 'ccc' },
      ],
    },
  })
  assert.equal(document.base, 'https://api.cnb.cool')
  assert.deepEqual(document.accounts.map(a => [a.org, a.token]), [['ExampleOrg', 'aaa'], ['SecondOrg', 'bbb']])
})

test('readDocument keeps only the fields the model defines', () => {
  const document = readDocument({
    kind: 'grant',
    payload: {
      base: '',
      accounts: [
        { org: 'ExampleOrg', token: 'aaa', label: 'primary', note: 'ExampleOrg/cnb2dsh' },
      ],
    },
  })
  assert.deepEqual(document.accounts, [{ org: 'ExampleOrg', token: 'aaa' }])
})

/* ------------------------------------------------------------- pool storage */

test('readPool tolerates a missing, malformed, or foreign record', () => {
  for (const record of [
    undefined,
    null,
    {},
    { kind: 'api-key', payload: { baseUrl: 'https://a.example', key: 'k' } },
    { kind: 'grant' },
    { kind: 'grant', payload: [] },
    { kind: 'grant', payload: { baseUrl: 42, key: { nested: true } } },
  ]) {
    assert.deepEqual(readPool(record), { baseUrl: '', key: '' })
  }
})

test('readPool keeps only a safe origin and a string key', () => {
  // A plaintext or credential-bearing origin must not survive a read: the key
  // would then be sent there on the next request.
  assert.deepEqual(
    readPool({ kind: 'grant', payload: { baseUrl: 'http://evil.example', key: 'sk-x' } }),
    { baseUrl: '', key: 'sk-x' })
  assert.deepEqual(
    readPool({ kind: 'grant', payload: { baseUrl: 'https://u:p@a.example', key: 'sk-x' } }),
    { baseUrl: '', key: 'sk-x' })
  assert.deepEqual(
    readPool({ kind: 'grant', payload: { baseUrl: 'https://relay.example.com', key: 'sk-x', extra: 1 } }),
    { baseUrl: 'https://relay.example.com', key: 'sk-x' })
})

test('normalizePool reduces a pasted API root to the relay origin', () => {
  // A relay serves /pool/state beside /v1, so both spellings must mean one pool.
  for (const input of ['https://relay.example.com', 'https://relay.example.com/', 'https://relay.example.com/v1',
    'https://relay.example.com/v1/']) {
    const document = normalizePool({ baseUrl: input, key: 'sk-abc12345' })
    assert.equal(document.baseUrl, 'https://relay.example.com')
    assert.equal(document.key, 'sk-abc12345')
  }
})

test('normalizePool refuses an address it would have to guess about', () => {
  for (const baseUrl of ['', '   ', 'relay.example.com', 'ftp://a.example', 'http://a.example',
    'https://a.example/deeper/path', 'https://a.example?x=1']) {
    assert.throws(() => normalizePool({ baseUrl, key: 'sk-abc12345' }), /base-url/, baseUrl)
  }
})

test('normalizePool refuses a missing or unusable key', () => {
  assert.throws(() => normalizePool({ baseUrl: 'https://a.example', key: '' }), /key-required/)
  assert.throws(() => normalizePool({ baseUrl: 'https://a.example', key: 'short' }), /key-invalid/)
  assert.throws(() => normalizePool({ baseUrl: 'https://a.example', key: 'sk-has space' }), /key-invalid/)
  assert.throws(() => normalizePool({ baseUrl: 'https://a.example', key: `sk-${'a'.repeat(600)}` }), /key-invalid/)
})

test('isConfigured needs both coordinates', () => {
  assert.equal(isConfigured({ baseUrl: 'https://a.example', key: 'sk-abc' }), true)
  assert.equal(isConfigured({ baseUrl: '', key: 'sk-abc' }), false)
  assert.equal(isConfigured({ baseUrl: 'https://a.example', key: '' }), false)
})

test('PoolStore.publicState never carries the key', () => {
  const state = PoolStore.publicState({ baseUrl: 'https://relay.example.com', key: 'sk-secret-value' })
  assert.deepEqual(state, { baseUrl: 'https://relay.example.com', hasKey: true, configured: true })
  assert.ok(!JSON.stringify(state).includes('sk-secret-value'))
})

test('the patch entry keeps its row id apart from its module name', () => {
  // The plugin page renders the row id and the module name as two separate
  // lines, each suppressed only when it equals the *title*. Setting both to the
  // package name therefore printed that name twice under the description. Every
  // shipped bundle keeps them apart (`id: session`, `name: @deepseek-ai/dsh-…`),
  // and this pins the same split for this bundle.
  //
  // The reader is a scanner rather than `mini-yaml`, which is deliberately
  // limited to the credential document's shape: the patch file starts with a
  // root-level list of layers, and widening that reader to cover it would weaken
  // the check it exists for. Comments are skipped, so the documented example in
  // the header cannot satisfy this test.
  const source = readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')
  const rows = []
  let pendingId
  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    const id = /^-\s+id:\s*(\S+)$/.exec(trimmed)
    if (id !== null) { pendingId = id[1]; continue }
    const name = /^name:\s*(\S+)$/.exec(trimmed)
    if (name !== null && pendingId !== undefined) {
      rows.push({ id: pendingId, name: name[1].replace(/^['"]|['"]$/g, '') })
      pendingId = undefined
    }
  }
  assert.equal(rows.length, 1, `expected one inserted row, read ${JSON.stringify(rows)}`)
  const [row] = rows
  assert.equal(row.name, 'dsh-cbn-credits', 'the module name is the package name')
  assert.notEqual(row.id, row.name, 'a row id equal to the module name repeats it on the page')
  // A row id is a short identity, not a package specifier: no scope, no prefix.
  assert.doesNotMatch(row.id, /^@|^dsh-/, `row id ${row.id} reads like a package name`)
})
