/**
 * Durable storage for the relay pool's coordinates.
 *
 * The pool is a *different* remote thing from the accounts: it is one system key
 * plus the base URL of a relay that publishes it. Keeping it in its own credential
 * record rather than inside the account document means:
 *
 *   - the existing `accounts` record is never rewritten by pool edits, so a pool
 *     write cannot destroy an account;
 *   - this record holds exactly one system key, and only that key, so an operator
 *     can rotate it without touching any CNB token.
 *
 * The key never leaves the Host: {@link PoolStore.publicState} is the only shape
 * that crosses into the browser, and it carries a `hasKey` flag rather than a value.
 *
 * @module dsh-cbn-credits/pool
 */

import { ORIGIN_MAX, isOrigin } from './origins.mjs'

/** Credential-record scope: the plugin's own registered name. */
const SCOPE = 'dsh-cbn-credits'

/** Record id holding the pool coordinates. */
const RECORD_ID = 'pool'

/** Longest accepted system key, in characters. */
const KEY_MAX = 512

/** Fewest characters a plausible system key has. */
const KEY_MIN = 8

/**
 * The empty pool document: "not configured".
 * @returns {{baseUrl: string, key: string}} the document.
 */
function empty() {
  return { baseUrl: '', key: '' }
}

/**
 * Read the pool out of a stored record, tolerating anything malformed.
 *
 * Only the two fields this build models survive, so an old or hand-edited record
 * cannot smuggle anything else into a later write.
 * @param {unknown} record - the record as stored, or undefined.
 * @returns {{baseUrl: string, key: string}} the document.
 */
export function readPool(record) {
  if (record === null || typeof record !== 'object' || record.kind !== 'grant') return empty()
  const payload = record.payload
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return empty()
  return {
    baseUrl: isOrigin(payload.baseUrl) ? payload.baseUrl : '',
    key: typeof payload.key === 'string' ? payload.key.slice(0, KEY_MAX) : '',
  }
}

/**
 * A pool that is configured enough to be called.
 * @param {{baseUrl: string, key: string}} document - the document.
 * @returns {boolean} whether both coordinates are present and the origin is safe.
 */
export function isConfigured(document) {
  return document.baseUrl.length > 0 && document.key.length > 0
}

/**
 * Normalize one submitted field set, or explain why it is unusable.
 *
 * `baseUrl` is reduced to its API root: the relay serves `/pool/state` beside
 * `/v1/...`, so a pasted `https://host/v1` and a pasted `https://host` must mean
 * the same pool rather than two that each look broken.
 *
 * @param {Record<string, unknown>} input - submitted fields.
 * @returns {{baseUrl: string, key: string}} the normalized document.
 * @throws {Error} carrying `code` when a field is invalid.
 */
export function normalizePool(input) {
  const rawUrl = typeof input?.baseUrl === 'string' ? input.baseUrl.trim() : ''
  const rawKey = typeof input?.key === 'string' ? input.key.trim() : ''
  if (rawUrl.length === 0) {
    throw Object.assign(new Error('base-url-required'), { code: 'base-url-required', field: 'baseUrl' })
  }
  if (rawUrl.length > ORIGIN_MAX) {
    throw Object.assign(new Error('base-url-invalid'), { code: 'base-url-invalid', field: 'baseUrl' })
  }
  let url
  try {
    url = new URL(rawUrl)
  } catch {
    throw Object.assign(new Error('base-url-invalid'), { code: 'base-url-invalid', field: 'baseUrl' })
  }
  const trimmedPath = url.pathname.replace(/\/+$/, '')
  if (trimmedPath === '/v1') url.pathname = ''
  else if (trimmedPath !== '') {
    // A relay base is an origin (optionally with /v1); anything deeper is a typo
    // or a different service, and guessing would send the key somewhere else.
    throw Object.assign(new Error('base-url-invalid'), { code: 'base-url-invalid', field: 'baseUrl' })
  }
  const baseUrl = url.toString().replace(/\/+$/, '')
  if (!isOrigin(baseUrl)) {
    throw Object.assign(new Error('base-url-invalid'), { code: 'base-url-invalid', field: 'baseUrl' })
  }
  if (rawKey.length === 0) {
    throw Object.assign(new Error('key-required'), { code: 'key-required', field: 'key' })
  }
  if (rawKey.length < KEY_MIN || rawKey.length > KEY_MAX) {
    throw Object.assign(new Error('key-invalid'), { code: 'key-invalid', field: 'key' })
  }
  // The relay's own keys are header-safe by construction; refuse anything that
  // cannot be sent as a Bearer token rather than failing at request time.
  if (!/^[\x21-\x7e]+$/.test(rawKey)) {
    throw Object.assign(new Error('key-invalid'), { code: 'key-invalid', field: 'key' })
  }
  return { baseUrl, key: rawKey }
}

/**
 * A store over the pool credential record.
 */
export class PoolStore {
  /**
   * @param {import('@deepseek-ai/cordis').Context} ctx - Host context carrying `credentials`.
   */
  constructor(ctx) {
    /** @type {import('@deepseek-ai/cordis').Context} */
    this.ctx = ctx
    this.key = undefined
  }

  /**
   * Resolve the branded record key once, tolerating a seam without the brand helper.
   * @returns {unknown} the key.
   */
  keyFor() {
    if (this.key !== undefined) return this.key
    const brand = this.ctx.credentials.credentialKey
    this.key = typeof brand === 'function' ? brand(SCOPE, RECORD_ID) : `${SCOPE}/${RECORD_ID}`
    return this.key
  }

  /**
   * @returns {Promise<{baseUrl: string, key: string}>} the stored document.
   */
  async read() {
    return readPool(await this.ctx.credentials.readRecord(this.keyFor()))
  }

  /**
   * Replace the document under the seam's exclusive write path.
   * @param {{baseUrl: string, key: string}} document - the next document.
   * @returns {Promise<{baseUrl: string, key: string}>} the document after the write.
   */
  async write(document) {
    const next = await this.ctx.credentials.modifyRecord(this.keyFor(), async () => ({
      kind: 'grant',
      payload: { baseUrl: document.baseUrl, key: document.key },
    }))
    return readPool(next)
  }

  /**
   * The browser-safe view: the origin and whether a key exists — never the key.
   * @param {{baseUrl: string, key: string}} document - stored document.
   * @returns {{baseUrl: string, hasKey: boolean, configured: boolean}} the redacted state.
   */
  static publicState(document) {
    return {
      baseUrl: document.baseUrl,
      hasKey: document.key.length > 0,
      configured: isConfigured(document),
    }
  }
}
