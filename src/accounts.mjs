/**
 * Account admission and redaction: the one place a stored account is turned
 * into something the browser may see. Secrets (the CNB personal access token)
 * never leave the Host.
 *
 * An account id is also the credential-record id, so it must satisfy the
 * credential seam's segment grammar (`[a-z][a-z0-9-]*`). Refusing an invalid id
 * here keeps a bad edit from becoming a crash deeper in the record store.
 *
 * @module dsh-cbn-credits/accounts
 */

/** Record-key grammar for one account id (a credential-key segment). */
const ACCOUNT_ID = /^[a-z][a-z0-9-]*$/

/** A CNB organization slug as it appears in an `org/repo` path. */
const ORG = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/

/** Longest accepted id, so a display name stays a label and not a paragraph. */
export const ACCOUNT_ID_MAX = 32

/** A validated account edit refused by {@link validateAccount}. */
export class AccountError extends Error {
  /**
   * @param {string} message - why the edit was refused, shown to the user.
   */
  constructor(message) {
    super(message)
    this.name = 'AccountError'
  }
}

/**
 * Trim a user-typed value.
 * @param {unknown} value - raw input.
 * @returns {string} the trimmed string, or `''` for a non-string.
 */
export const text = value => (typeof value === 'string' ? value.trim() : '')

/**
 * Validate one account as the Settings page submits it.
 * @param {{
 *   id?: unknown,
 *   org?: unknown,
 *   token?: unknown,
 *   repo?: unknown,
 * }} input - the submitted fields.
 * @param {{ requireToken: boolean }} options - whether a token must be present (create) or may be inherited (update).
 * @returns {{ id: string, org: string, token: string, repo: string }} the normalized account.
 * @throws {AccountError} when a field is missing or malformed.
 */
export function validateAccount(input, { requireToken }) {
  const id = text(input?.id)
  if (!ACCOUNT_ID.test(id)) {
    throw new AccountError('账号 ID 只能是小写字母开头，由小写字母、数字和连字符组成')
  }
  if (id.length > ACCOUNT_ID_MAX) throw new AccountError(`账号 ID 最长 ${ACCOUNT_ID_MAX} 个字符`)
  const org = text(input?.org)
  if (!ORG.test(org)) throw new AccountError('请填写 CNB 组织标识（如 dawn2766）')
  const token = text(input?.token)
  if (requireToken && token.length === 0) throw new AccountError('请填写 CNB 个人访问令牌')
  if (token.length > 0 && !/^[A-Za-z0-9_-]{8,512}$/.test(token)) {
    throw new AccountError('令牌格式不正确')
  }
  const repo = text(input?.repo)
  if (repo.length > 0 && !/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(repo)) {
    throw new AccountError('仓库需写成 组织/仓库 的形式')
  }
  return { id, org, token, repo }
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
 * Order accounts by a stable, human-predictable key: the id.
 * @param {Array<{ id: string }>} accounts - stored accounts.
 * @returns {Array<{ id: string }>} a new, sorted array.
 */
export function sortAccounts(accounts) {
  return [...accounts].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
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
