/**
 * The one definition of "an acceptable API origin" in this bundle.
 *
 * Two different things validate an origin — the CNB API base and the relay pool's
 * base URL — and both are origins that a stored credential gets sent to. They must
 * agree, or one of them becomes the weak link: a plaintext origin would put a
 * token on the wire, and a request-chosen origin would let a caller redirect it.
 *
 * @module dsh-cnb-credits/origins
 */

/** Longest accepted origin, in characters. */
export const ORIGIN_MAX = 200

/**
 * Whether the value is an origin a stored credential may be sent to.
 *
 * Only `https:` is accepted, unless the origin is loopback (a local test instance
 * on this machine). A URL carrying a path, query or credentials is refused: the
 * caller normalizes first, so that nothing here has to guess where an origin ends.
 *
 * @param {unknown} value - candidate origin.
 * @returns {boolean} whether the value is an acceptable origin.
 */
export function isOrigin(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > ORIGIN_MAX) return false
  let url
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.username !== '' || url.password !== '') return false
  if (url.search !== '' || url.hash !== '') return false
  if (url.pathname !== '/' && url.pathname !== '') return false
  if (url.protocol === 'https:') return true
  if (url.protocol !== 'http:') return false
  const host = url.hostname.toLowerCase()
  // `URL` reports an IPv6 literal with its brackets, so `[::1]` is the only
  // spelling this ever sees; the bare form is kept out rather than written.
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
}
