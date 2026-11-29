/**
 * Offline regression tests: quota folding, account admission, document
 * tolerance. Run with `node --test test/`.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { normalize, fetchQuota, discoverOrgs, QuotaError, CNB_API_BASE, QUOTA_ERRORS } from '../src/quota.mjs'
import {
  ACCOUNT_ERRORS, ACCOUNT_ID_MAX, AccountError, deriveId, publicAccount, readAccountList, sortAccounts,
  validateAccount,
} from '../src/accounts.mjs'
import { readDocument } from '../src/store.mjs'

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
  const snapshot = normalize('dawn2766', QUOTA, VOLUME)
  assert.equal(snapshot.org, 'dawn2766')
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

test('a brand-new account reports zero used credits', () => {
  const snapshot = normalize('ghw', { credit_in_milli: { total: 7166000 } }, {
    credit_in_milli: 0, dev_in_sec: 616, ci_in_sec: 494,
    freeze_credit_in_milli: 14280, freeze_dev_in_sec: 7800,
  })
  assert.equal(snapshot.credits.used, 0)
  assert.equal(snapshot.credits.remaining, 7166)
  assert.equal(snapshot.credits.freeze, 14.28)
})

test('in-flight credits never leak into used or remaining', () => {
  // CNB keeps unsettled charges in `freeze_credit_in_milli` until they settle:
  // they are neither used nor available, so the three numbers must stay
  // disjoint or the page would double-count them.
  const snapshot = normalize('Jarlic12', { credit_in_milli: { total: 7166000 } }, {
    credit_in_milli: 0, freeze_credit_in_milli: 245520,
  })
  assert.equal(snapshot.credits.used, 0)
  assert.equal(snapshot.credits.remaining, 7166)
  assert.equal(snapshot.credits.freeze, 245.52)
  assert.equal(snapshot.credits.used + snapshot.credits.remaining, snapshot.credits.total)
  // The percent describes settled usage only, so a page reading 0% is correct
  // while credits are still in flight.
  assert.equal(snapshot.credits.percent, 0)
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
  const snapshot = await fetchQuota({ org: 'dawn2766', token: 'tok', fetchImpl: stub })
  assert.equal(snapshot.credits.used, 5546.55)
  assert.equal(stub.calls.length, 2)
  assert.ok(stub.calls[0].startsWith(`${CNB_API_BASE}/dawn2766/-/charge/`))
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
    { id: 'primary', org: 'dawn2766', token: 'test-token-not-a-secret', repo: 'Dawn2766/cnb2dsh' },
    { requireToken: true },
  )
  assert.deepEqual(account, {
    id: 'primary', org: 'dawn2766', token: 'test-token-not-a-secret', repo: 'Dawn2766/cnb2dsh',
  })
})

test('validateAccount names the field and code it refused', () => {
  const base = { id: 'primary', org: 'dawn2766', token: 'tokentokentoken' }
  /** @param {Record<string, unknown>} input - override. */
  const check = (input, code, field) => assert.throws(
    () => validateAccount({ ...base, ...input }, { requireToken: true }),
    error => error instanceof AccountError && error.code === code && error.field === field,
  )
  check({ id: 'Primary' }, ACCOUNT_ERRORS.ID_FORMAT, 'id')
  check({ id: '1abc' }, ACCOUNT_ERRORS.ID_FORMAT, 'id')
  check({ id: 'a_b' }, ACCOUNT_ERRORS.ID_FORMAT, 'id')
  check({ id: 'a'.repeat(ACCOUNT_ID_MAX + 1) }, ACCOUNT_ERRORS.ID_TOO_LONG, 'id')
  check({ org: 'has space' }, ACCOUNT_ERRORS.ORG_INVALID, 'org')
  check({ token: '' }, ACCOUNT_ERRORS.TOKEN_REQUIRED, 'token')
  check({ token: 'short' }, ACCOUNT_ERRORS.TOKEN_INVALID, 'token')
  check({ repo: 'no-slash' }, ACCOUNT_ERRORS.REPO_INVALID, 'repo')
  assert.throws(() => validateAccount(undefined, { requireToken: true }), AccountError)
})

test('a token alone is enough to create an account', () => {
  // Only the token: org and id are discovered/derived by the Host.
  const account = validateAccount({ token: 'tokentokentoken' }, { requireToken: true })
  assert.deepEqual(account, { id: '', org: '', token: 'tokentokentoken', repo: '' })
})

test('validateAccount lets an edit keep the stored token', () => {
  const account = validateAccount({ id: 'primary', org: 'dawn2766', token: '' }, { requireToken: false })
  assert.equal(account.token, '')
})

test('deriveId turns an org slug into an accepted account id', () => {
  assert.equal(deriveId('Dawn2766'), 'dawn2766')
  assert.equal(deriveId('Jarlic12'), 'jarlic12')
  assert.equal(deriveId('my_org.name'), 'my-org-name')
  assert.equal(deriveId('  Spaced  '), 'spaced')
  // A leading digit is prefixed so the grammar's first-character rule holds.
  assert.equal(deriveId('12abc'), 'a-12abc')
  assert.equal(deriveId(''), '')
  assert.equal(deriveId('!!!'), '')
  assert.ok(deriveId('a'.repeat(80)).length <= ACCOUNT_ID_MAX)
  // Whatever it returns for a real slug must satisfy the validator.
  for (const org of ['Dawn2766', 'Jarlic12', 'my_org', '12abc', 'a.b-c']) {
    const derived = deriveId(org)
    if (derived.length > 0) {
      assert.doesNotThrow(() => validateAccount({ id: derived, org, token: 'tokentokentoken' }, { requireToken: true }))
    }
  }
})

test('discoverOrgs reads the orgs a token can see', async () => {
  const stub = async url => {
    assert.ok(String(url).endsWith('/user/groups'))
    return new Response(JSON.stringify([
      { name: 'Zeta', path: 'Zeta' },
      { name: 'Dawn2766', path: 'Dawn2766' },
      { name: 'Dawn2766', path: 'Dawn2766' },
      null,
    ]), { status: 200 })
  }
  const groups = await discoverOrgs({ token: 'tok', fetchImpl: stub })
  assert.deepEqual(groups.map(g => g.path), ['Dawn2766', 'Zeta'])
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

test('publicAccount never carries the token', () => {
  const view = publicAccount(
    { id: 'primary', org: 'dawn2766', repo: '', token: 'secret-secret-secret' },
    { hasToken: true, base: 'https://api.cnb.cool' },
  )
  assert.equal(view.hasToken, true)
  assert.equal(view.base, 'https://api.cnb.cool')
  assert.equal(JSON.stringify(view).includes('secret'), false)
})

test('readAccountList drops malformed and duplicate entries', () => {
  const accounts = readAccountList([
    { id: 'b', org: 'org' },
    { id: 'a', org: 'org' },
    { id: 'a', org: 'other-org' },
    { id: 'Bad', org: 'org' },
    { id: 'c', org: '' },
    null,
    'nope',
    { id: 'd', org: 'org', repo: 'o/r' },
  ])
  assert.deepEqual(accounts.map(a => a.id), ['a', 'b', 'd'])
  assert.equal(accounts[2].repo, 'o/r')
})

test('sortAccounts orders by organization, then label', () => {
  const input = [
    { id: 'ghw', org: 'Jarlic12' },
    { id: 'dawn2766', org: 'Dawn2766' },
  ]
  // Dawn2766 precedes Jarlic12: the organization is the account's identity.
  assert.deepEqual(sortAccounts(input).map(a => a.org), ['Dawn2766', 'Jarlic12'])
  // Non-mutating.
  assert.deepEqual(input.map(a => a.org), ['Jarlic12', 'Dawn2766'])
})

test('sortAccounts compares organizations case-insensitively and breaks ties by label', () => {
  const input = [
    { id: 'b', org: 'zeta' },
    { id: 'y', org: 'Dawn2766' },
    { id: 'a', org: 'Zeta' },
    { id: 'x', org: 'dawn2766' },
  ]
  assert.deepEqual(sortAccounts(input).map(a => a.id), ['x', 'y', 'a', 'b'])
})

test('readDocument tolerates a missing, malformed, or api-key record', () => {
  assert.deepEqual(readDocument(undefined), { version: 1, base: '', accounts: [] })
  assert.deepEqual(readDocument({ kind: 'api-key', key: 'x' }), { version: 1, base: '', accounts: [] })
  assert.deepEqual(readDocument({ kind: 'grant', payload: null }), { version: 1, base: '', accounts: [] })
  assert.deepEqual(readDocument({ kind: 'grant', payload: { accounts: 'nope' } }), { version: 1, base: '', accounts: [] })
})

test('readDocument keeps tokens attached to their own account', () => {
  const document = readDocument({
    kind: 'grant',
    payload: {
      version: 1,
      base: 'https://api.cnb.cool',
      accounts: [
        { id: 'ghw', org: 'Jarlic12', repo: 'Jarlic12/cnb2dsh', token: 'bbb' },
        { id: 'dawn2766', org: 'Dawn2766', repo: '', token: 'aaa' },
        { id: 'bad id', org: 'x', token: 'ccc' },
      ],
    },
  })
  assert.equal(document.base, 'https://api.cnb.cool')
  // Ordered by organization: Dawn2766 precedes Jarlic12, and each keeps its own token.
  assert.deepEqual(document.accounts.map(a => [a.org, a.token]), [['Dawn2766', 'aaa'], ['Jarlic12', 'bbb']])
})
