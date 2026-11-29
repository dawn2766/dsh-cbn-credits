/**
 * Durable account storage for the CBN credits plugin.
 *
 * One credential record holds the whole document, so an edit is one atomic
 * write and a read never sees a half-written list. The record lives in the
 * Harness credential store (owner-only file), which is where a personal access
 * token belongs — never in plugin configuration, which is world-readable and
 * lands in the profile directory.
 *
 * The token stays on the Host: {@link AccountStore.publicState} is the only
 * shape that crosses into the browser.
 *
 * @module dsh-cbn-credits/store
 */

import { publicAccount, readAccountList } from './accounts.mjs'

/** Credential-record scope: the plugin's own registered name. */
const SCOPE = 'dsh-cbn-credits'

/** Record id holding the account document. */
const RECORD_ID = 'accounts'

/** Document version written by this build. */
const VERSION = 2

/**
 * Build the credential key for the document.
 * @param {(scope: string, id: string) => unknown} credentialKey - the seam's key brand.
 * @returns {unknown} the branded key.
 */
const recordKey = credentialKey => credentialKey(SCOPE, RECORD_ID)

/**
 * Read the document out of a stored record, tolerating anything malformed.
 *
 * A version-1 document also carried a local `id` and a free-form `repo` note per
 * account. Both are gone: the organization is the identity, and neither field
 * ever reached the quota read. They are simply ignored here, so an existing
 * document still loads and loses them on its next write.
 *
 * @param {unknown} record - the record as stored, or undefined.
 * @returns {{ version: number, base: string, accounts: Array<{ org: string, token: string }> }} the document.
 */
export function readDocument(record) {
  const empty = { version: VERSION, base: '', accounts: [] }
  if (record === null || typeof record !== 'object' || record.kind !== 'grant') return empty
  const payload = record.payload
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return empty
  // Only the record's own version is understood. A newer build's record is not
  // read as if it were this one, and is never rewritten with fields dropped.
  if (typeof payload.version === 'number' && payload.version > VERSION) {
    return { ...empty, unsupportedVersion: payload.version }
  }
  const base = typeof payload.base === 'string' ? payload.base : ''
  const rawAccounts = Array.isArray(payload.accounts) ? payload.accounts : []
  const tokens = new Map()
  for (const entry of rawAccounts) {
    if (entry === null || typeof entry !== 'object') continue
    const org = typeof entry.org === 'string' ? entry.org.trim().toLowerCase() : ''
    if (org.length === 0) continue
    tokens.set(org, typeof entry.token === 'string' ? entry.token : '')
  }
  const accounts = readAccountList(rawAccounts).map(account => ({
    ...account,
    token: tokens.get(account.org.toLowerCase()) ?? '',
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
   * @returns {Promise<{ version: number, base: string, accounts: Array<{ org: string, token: string }> }>} the current document.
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
    const next = await this.ctx.credentials.modifyRecord(this.keyFor(), async current => {
      const document = readDocument(current)
      // Rewriting a record this build does not understand would drop whatever
      // the newer version stored. Refuse instead of silently downgrading it.
      if (document.unsupportedVersion !== undefined) {
        throw Object.assign(
          new Error(`stored accounts record is version ${document.unsupportedVersion}; this build understands ${VERSION}`),
          { code: 'unsupported-version' },
        )
      }
      return { kind: 'grant', payload: mutate(document) }
    })
    return readDocument(next)
  }

  /**
   * The browser-safe view: accounts, each reduced to facts a page may hold.
   * @param {{ base: string, accounts: Array<{ org: string, token: string }> }} document - stored document.
   * @param {string} defaultBase - API origin used when the document names none.
   * @returns {{ base: string, accounts: Array<{ org: string, hasToken: boolean }> }} the redacted state.
   */
  static publicState(document, defaultBase) {
    const base = document.base.length > 0 ? document.base : defaultBase
    return {
      base,
      accounts: document.accounts.map(account => publicAccount(account, { hasToken: account.token.length > 0 })),
    }
  }
}
