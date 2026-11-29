/**
 * Offline regression tests: quota folding, account admission, document
 * tolerance. Run with `node --test test/`.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { normalize, fetchQuota, QuotaError, CNB_API_BASE } from '../src/quota.mjs'
import {
  AccountError, publicAccount, readAccountList, sortAccounts, validateAccount, ACCOUNT_ID_MAX,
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

test('fetchQuota refuses an empty org or token before any request', async () => {
  const stub = stubFetch({ quota: QUOTA, volume: VOLUME })
  await assert.rejects(fetchQuota({ org: '', token: 'tok', fetchImpl: stub }), QuotaError)
  await assert.rejects(fetchQuota({ org: 'x', token: '', fetchImpl: stub }), QuotaError)
  assert.equal(stub.calls.length, 0)
})

test('fetchQuota turns an HTTP failure into a readable message', async () => {
  const stub = stubFetch({ quota: QUOTA, volume: VOLUME }, { status: 403 })
  await assert.rejects(
    fetchQuota({ org: 'x', token: 'tok', fetchImpl: stub }),
    error => error instanceof QuotaError && error.status === 403
      && /令牌无效|无权/.test(error.message),
  )
})

test('fetchQuota reports a transport failure without a stack in the message', async () => {
  const failing = async () => { throw Object.assign(new Error('boom'), { cause: { code: 'ECONNREFUSED' } }) }
  await assert.rejects(
    fetchQuota({ org: 'x', token: 'tok', fetchImpl: failing }),
    error => error instanceof QuotaError && error.message.includes('ECONNREFUSED'),
  )
})

test('fetchQuota rejects a non-object payload', async () => {
  const stub = async url => new Response(JSON.stringify([1, 2]), { status: 200 })
  await assert.rejects(fetchQuota({ org: 'x', token: 'tok', fetchImpl: stub }), QuotaError)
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

test('validateAccount refuses a bad id, org, token and repo', () => {
  const base = { id: 'primary', org: 'dawn2766', token: 'tokentokentoken' }
  assert.throws(() => validateAccount({ ...base, id: 'Primary' }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount({ ...base, id: '1abc' }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount({ ...base, id: 'a'.repeat(ACCOUNT_ID_MAX + 1) }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount({ ...base, id: 'a_b' }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount({ ...base, org: '' }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount({ ...base, org: 'has space' }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount({ ...base, token: '' }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount({ ...base, token: 'short' }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount({ ...base, repo: 'no-slash' }, { requireToken: true }), AccountError)
  assert.throws(() => validateAccount(undefined, { requireToken: true }), AccountError)
})

test('validateAccount lets an edit keep the stored token', () => {
  const account = validateAccount({ id: 'primary', org: 'dawn2766', token: '' }, { requireToken: false })
  assert.equal(account.token, '')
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

test('sortAccounts is stable and non-mutating', () => {
  const input = [{ id: 'z' }, { id: 'a' }]
  assert.deepEqual(sortAccounts(input).map(a => a.id), ['a', 'z'])
  assert.deepEqual(input.map(a => a.id), ['z', 'a'])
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
        { id: 'primary', org: 'dawn2766', repo: '', token: 'aaa' },
        { id: 'ghw', org: 'Jarlic12', repo: 'Jarlic12/cnb2dsh', token: 'bbb' },
        { id: 'bad id', org: 'x', token: 'ccc' },
      ],
    },
  })
  assert.equal(document.base, 'https://api.cnb.cool')
  assert.deepEqual(document.accounts.map(a => [a.id, a.token]), [['ghw', 'bbb'], ['primary', 'aaa']])
})
