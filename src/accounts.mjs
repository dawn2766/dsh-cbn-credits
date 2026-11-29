/**
 * Account admission and redaction: the one place a stored account is turned
 * into something the browser may see. Secrets (the CNB personal access token)
 * never leave the Host.
 *
 * An account id is also the credential-record id, so it must satisfy the
 * credential seam's segment grammar (`[a-z][a-z0-9-]*`). Refusing an invalid id
 * here keeps a bad edit from becoming a crash deeper in the record store.
 *
 * Failures carry a stable `code`; the page owns the wording, so one Host can
 * serve every locale without hard-coding a sentence.
 *
 * @module dsh-cbn-credits/accounts
 */

/** Record-key grammar for one account id (a credential-key segment). */
const ACCOUNT_ID = /^[a-z][a-z0-9-]*$/

/** A CNB organization slug as it appears in an `org/repo` path. */
const ORG = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/

/** A `org/repo` pair. */
const REPO = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/

/** A CNB personal access token as this plugin accepts it. */
const TOKEN = /^[A-Za-z0-9_-]{8,512}$/

/** Longest accepted id, so a display name stays a label and not a paragraph. */
export const ACCOUNT_ID_MAX = 32

/**
 * Stable refusal codes for {@link validateAccount}. The page maps each to
 * localized copy.
 * @type {Readonly<Record<string, string>>}
 */
export const ACCOUNT_ERRORS = Object.freeze({
  ID_FORMAT: 'id-format',
  ID_TOO_LONG: 'id-too-long',
  ORG_INVALID: 'org-invalid',
  TOKEN_REQUIRED: 'token-required',
  TOKEN_INVALID: 'token-invalid',
  REPO_INVALID: 'repo-invalid',
})

/** A validated account edit refused by {@link validateAccount}. */
export class AccountError extends Error {
  /**
   * @param {string} code - one of {@link ACCOUNT_ERRORS}.
   * @param {string} [field] - the field the refusal names, for form focus.
   */
  constructor(code, field) {
    super(`account rejected: ${code}`)
    this.name = 'AccountError'
    this.code = code
    this.field = field
  }
}

/**
 * Trim a user-typed value.
 * @param {unknown} value - raw input.
 * @returns {string} the trimmed string, or `''` for a non-string.
 */
export const text = value => (typeof value === 'string' ? value.trim() : '')

/**
 * Derive a display id from an organization slug: lowercase, and only the
 * characters the id grammar allows. An org whose derived id starts with a digit
 * gets a letter prefix so the result is always accepted.
 * @param {string} org - the organization slug.
 * @returns {string} a valid, best-effort account id.
 */
export function deriveId(org) {
  const base = text(org)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, ACCOUNT_ID_MAX)
  if (base.length === 0) return ''
  return /^[a-z]/.test(base) ? base : `a-${base}`.slice(0, ACCOUNT_ID_MAX)
}

/**
 * Validate one account as the Settings page submits it.
 *
 * Only the token is strictly required to create an account: the organization
 * is discovered from the token, and the id is derived from the organization.
 * Both may still be given explicitly, and an edit inherits whatever it omits.
 *
 * @param {{
 *   id?: unknown,
 *   org?: unknown,
 *   token?: unknown,
 *   repo?: unknown,
 * }} input - the submitted fields.
 * @param {{ requireToken: boolean }} options - whether a token must be present (create) or may be inherited (update).
 * @returns {{ id: string, org: string, token: string, repo: string }} the normalized account; `id`/`org` may be `''` when omitted, which the caller resolves.
 * @throws {AccountError} when a supplied field is malformed, or a required one is absent.
 */
export function validateAccount(input, { requireToken }) {
  const rawId = text(input?.id)
  if (rawId.length > 0) {
    if (!ACCOUNT_ID.test(rawId)) throw new AccountError(ACCOUNT_ERRORS.ID_FORMAT, 'id')
    if (rawId.length > ACCOUNT_ID_MAX) throw new AccountError(ACCOUNT_ERRORS.ID_TOO_LONG, 'id')
  }
  const org = text(input?.org)
  if (org.length > 0 && !ORG.test(org)) throw new AccountError(ACCOUNT_ERRORS.ORG_INVALID, 'org')
  const token = text(input?.token)
  if (token.length === 0) {
    if (requireToken) throw new AccountError(ACCOUNT_ERRORS.TOKEN_REQUIRED, 'token')
  } else if (!TOKEN.test(token)) {
    throw new AccountError(ACCOUNT_ERRORS.TOKEN_INVALID, 'token')
  }
  const repo = text(input?.repo)
  if (repo.length > 0 && !REPO.test(repo)) throw new AccountError(ACCOUNT_ERRORS.REPO_INVALID, 'repo')
  return { id: rawId, org, token, repo }
}

/**
 * The browser-safe view of one account. The token is replaced by a boolean so
 * a page can say "configured" without ever holding the secret.
 * @param {{ id: string, org: string, repo?: string }} account - one stored account.
 * @param {{ hasToken: boolean, base?: string }} state - credential state read at call time.
 * @returns {{
 *   id: string,
 *   org: string,
 *   repo: string,
 *   hasToken: boolean,
 *   base: string,
 * }} the redacted account.
 */
export function publicAccount(account, state) {
  return {
    id: account.id,
    org: account.org,
    repo: typeof account.repo === 'string' ? account.repo : '',
    hasToken: state.hasToken === true,
    base: typeof state.base === 'string' ? state.base : '',
  }
}

/**
 * Order accounts by organization, then id.
 *
 * The organization is the account's real identity — the id is only a local
 * label — so sorting by it keeps the list stable and meaningful even when a
 * label says nothing about which CBN account it points at. Comparison is
 * case-insensitive so `Dawn2766` and `dawn2766` do not sort apart, with the id
 * breaking ties.
 * @param {Array<{ id: string, org?: string }>} accounts - stored accounts.
 * @returns {Array<{ id: string, org?: string }>} a new, sorted array.
 */
export function sortAccounts(accounts) {
  const key = value => (typeof value === 'string' ? value.toLowerCase() : '')
  return [...accounts].sort((a, b) => {
    const byOrg = key(a.org) < key(b.org) ? -1 : key(a.org) > key(b.org) ? 1 : 0
    if (byOrg !== 0) return byOrg
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  })
}

/**
 * Normalize a stored account list into the shape the client reads.
 * @param {unknown} raw - whatever the record held.
 * @returns {Array<{ id: string, org: string, repo: string }>} valid entries only.
 */
export function readAccountList(raw) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const accounts = []
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object') continue
    const id = text(entry.id)
    const org = text(entry.org)
    if (!ACCOUNT_ID.test(id) || !ORG.test(org) || seen.has(id)) continue
    seen.add(id)
    accounts.push({ id, org, repo: text(entry.repo) })
  }
  return sortAccounts(accounts)
}
