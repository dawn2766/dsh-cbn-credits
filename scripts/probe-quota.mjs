/**
 * Probe one CNB account's raw charge payloads.
 *
 * It exists to answer "is this number right?" against the live platform, so it
 * prints the upstream JSON as-is instead of the plugin's normalized view. Tokens
 * are read from the credential store and never printed.
 *
 * Usage:
 *   node scripts/probe-quota.mjs [--credentials <path>] [--org <org>] [--base <url>]
 *
 * @module dsh-cbn-credits/scripts/probe-quota
 */

import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

import { parse } from '../test/mini-yaml.mjs'

const args = process.argv.slice(2)

/**
 * @param {string} flag - argument name.
 * @param {string} fallback - default value.
 * @returns {string} the value.
 */
function arg(flag, fallback) {
  const index = args.indexOf(flag)
  return index >= 0 && args[index + 1] !== undefined ? args[index + 1] : fallback
}

const credentialsPath = arg('--credentials', join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), '.credentials.yaml'))
const onlyOrg = arg('--org', '')
const base = arg('--base', 'https://api.cnb.cool')

/** @returns {Array<{ id: string, org: string, token: string }>} the stored accounts. */
function loadAccounts() {
  const document = parse(readFileSync(credentialsPath, 'utf8'))
  const record = document?.records?.['dsh-cbn-credits/accounts']
  const list = record?.payload?.accounts
  if (!Array.isArray(list)) return []
  return list.map(entry => ({ id: String(entry.id), org: String(entry.org), token: String(entry.token) }))
}

/**
 * @param {string} path - API path.
 * @param {string} token - bearer token.
 * @returns {Promise<{ status: number, body: unknown }>} the raw response.
 */
async function get(path, token) {
  const response = await fetch(`${base}${path}`, {
    headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  })
  const text = await response.text()
  let body
  try {
    body = JSON.parse(text)
  } catch {
    body = text.slice(0, 400)
  }
  return { status: response.status, body }
}

const accounts = loadAccounts().filter(account => onlyOrg === '' || account.org === onlyOrg)
if (accounts.length === 0) {
  console.error(`no accounts in ${credentialsPath}`)
  process.exit(1)
}

for (const account of accounts) {
  console.log(`\n=== ${account.org} (label ${account.id}, token ${account.token.length} chars) ===`)
  const quota = await get(`/${encodeURIComponent(account.org)}/-/charge/quota`, account.token)
  console.log(`GET /${account.org}/-/charge/quota -> ${quota.status}`)
  console.log(`  ${JSON.stringify(quota.body)}`)
  const volume = await get(`/${encodeURIComponent(account.org)}/-/charge/volume`, account.token)
  console.log(`GET /${account.org}/-/charge/volume -> ${volume.status}`)
  console.log(`  ${JSON.stringify(volume.body)}`)
  const groups = await get('/user/groups', account.token)
  console.log(`GET /user/groups -> ${groups.status}`)
  console.log(`  ${JSON.stringify(groups.body)}`)
}
