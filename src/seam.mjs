/**
 * The credential seam both stores write through.
 *
 * The Harness credential store is a *service*, and Cordis returns `undefined`
 * from `ctx.get()` until the provider fibre is ACTIVE. Resolving it once at
 * apply() time therefore captures nothing in a composition whose store activates
 * a moment later, leaving the route permanently refusing. Everything here reads
 * the live context, so a seam that appears after apply() is picked up on the next
 * request without a restart.
 *
 * Both record stores need the same two facts — which seam, and how a record is
 * keyed — so they live here rather than being copied into each.
 *
 * @module dsh-cbn-credits/seam
 */

/** Credential-record scope: the plugin's own registered name. */
export const SCOPE = 'dsh-cbn-credits'

/**
 * The credential seam, when this Host has one.
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host context.
 * @returns {any} the credential service, or undefined.
 */
export function credentialsOf(ctx) {
  let found
  try {
    found = typeof ctx?.get === 'function' ? ctx.get('credentials') : ctx?.credentials
  } catch {
    return undefined
  }
  if (found === null || typeof found !== 'object') return undefined
  // A partial service is not a usable one: both halves are needed to write.
  if (typeof found.readRecord !== 'function' || typeof found.modifyRecord !== 'function') return undefined
  return found
}

/**
 * Build one record's key, tolerating a seam without the brand helper.
 * @param {any} seam - the credential service.
 * @param {string} id - record id within the plugin's scope.
 * @returns {unknown} the branded key, or a plain `scope/id` string.
 */
export function recordKeyFor(seam, id) {
  return typeof seam?.credentialKey === 'function' ? seam.credentialKey(SCOPE, id) : `${SCOPE}/${id}`
}

/**
 * The error a store throws when no credential seam is mounted.
 * @returns {Error} carrying the page's `no-credentials` code.
 */
export function noCredentials() {
  return Object.assign(new Error('no credential store'), { code: 'no-credentials' })
}
