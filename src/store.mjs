/**
 * Durable account storage for the CBN credits plugin.
 *
 * One credential record holds the whole document, so an edit is one atomic
 * write and a read never sees a half-written list. The record lives in the
 * Harness credential store (owner-only file), which is where a personal access
 * token belongs — never in plugin configuration, which is world-readable and
 * lands in the profile directory.
 *
 * The token stays on the Host: {@link AccountStore#publicState} is the only
 * shape that crosses into the browser.
 *
 * @module dsh-cbn-credits/store
 */

import { publicAccount, readAccountList, sortAccounts } from './accounts.mjs'

/** Credential-record scope: the plugin's own registered name. */
const SCOPE = 'dsh-cbn-credits'

/** Record id holding the account document. */
const RECORD_ID = 'accounts'

/** Document version written by this build. */
const VERSION = 1

/**
 * Build the credential key for the document.
 * @param {(value: string) => unknown} credentialKey - the seam's key brand.
 * @returns {unknown} the branded key.
 */
const recordKey = credentialKey => credentialKey(SCOPE, RECORD_ID)

/**
 * Read the document out of a stored record, tolerating anything malformed.
 * @param {unknown} record - the record as stored, or undefined.
 * @returns {{ version: number, base: string, accounts: Array<{ id: string, org: string, repo: string, token: string }> }} the document.
 */
export function readDocument(record) {
  const empty = { version: VERSION, base: '', accounts: [] }
  if (record === null || typeof record !== 'object' || record.kind !== 'grant') return empty
  const payload = record.payload
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return empty
  const base = typeof payload.base === 'string' ? payload.base : ''
  const rawAccounts = Array.isArray(payload.accounts) ? payload.accounts : []
  const tokens = new Map()
  for (const entry of rawAccounts) {
    if (entry === null || typeof entry !== 'object') continue
    const id = typeof entry.id === 'string' ? entry.id : ''
    const token = typeof entry.token === 'string' ? entry.token : ''
    if (id) tokens.set(id, token)
  }
  const accounts = readAccountList(rawAccounts).map(account => ({
    ...account,
    token: tokens.get(account.id) ?? '',
  }))
  return { version: VERSION, base, accounts }
}

/**
 * A store over one credential record.
 */
export class AccountStore {
  /**
   * @param {import('@deepseek-ai/cordis').Context} ctx - Host context carrying `credentials`.
   */
  constructor(ctx) {
    /** @type {import('@deepseek-ai/cordis').Context} */
    this.ctx = ctx
    this.key = undefined
  }

  /**
   * Resolve the branded record key once, tolerating a seam without the brand
   * helper (a bare `<scope>/<id>` string is all a provider needs).
   * @returns {unknown} the key.
   */
  keyFor() {
    if (this.key !== undefined) return this.key
    const brand = this.ctx.credentials.credentialKey
    this.key = typeof brand === 'function' ? recordKey(brand) : `${SCOPE}/${RECORD_ID}`
    return this.key
  }

  /**
   * @returns {Promise<{ version: number, base: string, accounts: Array<{ id: string, org: string, repo: string, token: string }> }>} the current document.
   */
  async read() {
    const record = await this.ctx.credentials.readRecord(this.keyFor())
    return readDocument(record)
  }

  /**
   * Apply one mutation under the seam's exclusive write path.
   * @param {(document: ReturnType<typeof readDocument>) => ReturnType<typeof readDocument>} mutate - pure document edit.
   * @returns {Promise<ReturnType<typeof readDocument>>} the document after the write.
   */
  async update(mutate) {
    const next = await this.ctx.credentials.modifyRecord(this.keyFor(), async current => ({
      kind: 'grant',
      payload: mutate(readDocument(current)),
    }))
    return readDocument(next)
  }

  /**
   * The browser-safe view: accounts, each reduced to facts a page may hold.
   * @param {{ version: number, base: string, accounts: Array<{ id: string, org: string, repo: string, token: string }> }} document - stored document.
   * @param {string} defaultBase - API origin used when the document names none.
   * @returns {{
   *   base: string,
   *   accounts: Array<{ id: string, org: string, repo: string, hasToken: boolean, base: string }>,
   * }} the redacted state.
   */
  static publicState(document, defaultBase) {
    const base = document.base.length > 0 ? document.base : defaultBase
    return {
      base,
      accounts: sortAccounts(document.accounts).map(account => publicAccount(account, {
        hasToken: account.token.length > 0,
        base,
      })),
    }
  }
}
