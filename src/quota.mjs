/**
 * CNB charge-quota client: two upstream reads, folded into one normalized
 * snapshot. No dependency beyond the platform `fetch`.
 *
 * Data model (CNB charge API, cumulative within the current billing period):
 *   GET /{org}/-/charge/quota   → allowances
 *   GET /{org}/-/charge/volume  → consumption
 * Units: `*_in_milli` ÷ 1000 = credits, `*_in_sec` ÷ 3600 = core-hours.
 *
 * @module dsh-cbn-credits/quota
 */

/** Default CNB API origin. */
export const CNB_API_BASE = 'https://api.cnb.cool'

/** A quota read failure whose `message` is already safe to show to a person. */
export class QuotaError extends Error {
  /**
   * @param {string} message - human-readable reason, no stack noise.
   * @param {{ status?: number, kind?: 'http' | 'network' | 'shape' }} [detail] - machine-readable cause.
   */
  constructor(message, detail = {}) {
    super(message)
    this.name = 'QuotaError'
    this.status = detail.status
    this.kind = detail.kind ?? 'network'
  }
}

/**
 * Read one charge sub-resource.
 * @param {string} base - API origin.
 * @param {string} org - organization slug.
 * @param {string} token - CNB personal access token.
 * @param {'quota' | 'volume'} kind - sub-resource.
 * @param {number} timeoutMs - per-request timeout.
 * @param {typeof fetch} fetchImpl - fetch implementation (injectable for tests).
 * @returns {Promise<Record<string, unknown>>} the parsed JSON object.
 */
async function readCharge(base, org, token, kind, timeoutMs, fetchImpl) {
  const url = `${base}/${encodeURIComponent(org)}/-/charge/${kind}`
  let response
  try {
    response = await fetchImpl(url, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError'
    throw new QuotaError(
      timedOut ? `请求超时（${timeoutMs}ms）` : `无法连接 CNB（${describeNetworkError(error)}）`,
      { kind: 'network' },
    )
  }
  if (!response.ok) {
    const hint = response.status === 401 || response.status === 403
      ? '令牌无效或无权读取该组织额度'
      : response.status === 404
        ? '组织不存在或额度接口不可用'
        : '读取额度失败'
    throw new QuotaError(`${hint}（HTTP ${response.status}）`, { kind: 'http', status: response.status })
  }
  let body
  try {
    body = await response.json()
  } catch {
    throw new QuotaError('额度接口返回了无法解析的内容', { kind: 'shape' })
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new QuotaError('额度接口返回了意外的数据结构', { kind: 'shape' })
  }
  return body
}

/**
 * @param {unknown} error - a thrown fetch rejection.
 * @returns {string} a short cause tag without stack text.
 */
function describeNetworkError(error) {
  const cause = error?.cause
  const code = cause?.code ?? error?.code
  if (typeof code === 'string' && code.length > 0) return code
  if (cause instanceof Error && cause.message) return cause.message
  return '网络错误'
}

/** @param {unknown} value - raw milli-credit field. @returns {number} credits. */
const credits = value => (Number(value) || 0) / 1000

/** @param {unknown} value - raw seconds field. @returns {number} core-hours. */
const coreHours = value => (Number(value) || 0) / 3600

/**
 * Fold the two payloads into one flat, unit-normalized snapshot.
 * Missing fields degrade to 0 rather than throwing: CNB omits resources an
 * account does not have.
 * @param {string} org - organization slug.
 * @param {Record<string, unknown>} quota - `/charge/quota` payload.
 * @param {Record<string, unknown>} volume - `/charge/volume` payload.
 * @returns {{
 *   org: string,
 *   credits: { used: number, total: number, remaining: number, freeze: number, percent: number },
 *   dev: { used: number, total: number, remaining: number },
 *   ci: { used: number, total: number },
 * }} the normalized snapshot.
 */
export function normalize(org, quota = {}, volume = {}) {
  const allowance = quota ?? {}
  const usage = volume ?? {}
  const totalCredits = credits(allowance.credit_in_milli?.total)
  const usedCredits = credits(usage.credit_in_milli)
  const totalDev = coreHours(allowance.dev_in_sec?.total)
  const usedDev = coreHours(usage.dev_in_sec)
  const totalCi = coreHours(allowance.ci_in_sec?.total)
  const usedCi = coreHours(usage.ci_in_sec)
  return {
    org,
    credits: {
      used: round(usedCredits),
      total: round(totalCredits),
      remaining: round(totalCredits - usedCredits),
      freeze: round(credits(usage.freeze_credit_in_milli)),
      percent: totalCredits > 0 ? (usedCredits / totalCredits) * 100 : 0,
    },
    dev: {
      used: round(usedDev),
      total: round(totalDev),
      remaining: round(totalDev - usedDev),
    },
    ci: { used: round(usedCi), total: round(totalCi) },
  }
}

/** @param {number} value - raw value. @returns {number} value rounded to 3 decimals. */
function round(value) {
  return Math.round(value * 1000) / 1000
}

/**
 * Read one account's quota: both sub-resources concurrently, then normalize.
 * @param {{
 *   org: string,
 *   token: string,
 *   base?: string,
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 * }} request - the account to read.
 * @returns {Promise<ReturnType<typeof normalize>>} the normalized snapshot.
 * @throws {QuotaError} with a message fit for the Settings page.
 */
export async function fetchQuota({ org, token, base = CNB_API_BASE, timeoutMs = 15_000, fetchImpl = globalThis.fetch }) {
  if (typeof org !== 'string' || org.length === 0) throw new QuotaError('组织标识为空', { kind: 'shape' })
  if (typeof token !== 'string' || token.length === 0) throw new QuotaError('未配置 CNB 令牌', { kind: 'shape' })
  if (typeof fetchImpl !== 'function') throw new QuotaError('当前运行环境没有 fetch', { kind: 'shape' })
  const [quota, volume] = await Promise.all([
    readCharge(base, org, token, 'quota', timeoutMs, fetchImpl),
    readCharge(base, org, token, 'volume', timeoutMs, fetchImpl),
  ])
  return normalize(org, quota, volume)
}
