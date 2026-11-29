/**
 * Host-level integration harness: drives the real plugin `apply()` against a
 * minimal Cordis-shaped context whose credential store is the real
 * `$DSH_HOME/.credentials.yaml`, then calls the registered route handler with
 * synthetic HTTP objects.
 *
 * This exercises the production path end to end — route admission, operation
 * dispatch, document read/write, and the live CNB quota read — without a
 * browser session. It writes to a temporary copy of the credential file, never
 * the live one.
 *
 * Usage:
 *   node test/host-integration.mjs --credentials <file> [--live] [--json]
 */

import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

import { parse as parseYaml } from './mini-yaml.mjs'

/**
 * Write one value as a single-quoted YAML scalar.
 * @param {unknown} value - the value.
 * @returns {string} the scalar text.
 */
function quote(value) {
  if (typeof value === 'string') return "'" + value.replace(/'/g, "''") + "'"
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return 'null'
}

/**
 * Serialize the credential document back to the store's block style.
 * @param {Record<string, any>} document - the parsed document.
 * @returns {string} the YAML text.
 */
function stringify(document) {
  const lines = ['version: ' + quote(document.version ?? 1)]
  const records = document.records ?? {}
  lines.push('records:')
  for (const [key, record] of Object.entries(records)) {
    lines.push('  ' + key + ':')
    lines.push('    kind: ' + quote(record.kind))
    lines.push('    payload:')
    for (const [field, value] of Object.entries(record.payload ?? {})) {
      if (Array.isArray(value)) {
        lines.push('      ' + field + ':')
        for (const item of value) {
          let first = true
          for (const [name, inner] of Object.entries(item)) {
            if (first) {
              lines.push('        - ' + name + ': ' + quote(inner))
              first = false
            } else {
              lines.push('          ' + name + ': ' + quote(inner))
            }
          }
        }
        continue
      }
      lines.push('      ' + field + ': ' + quote(value))
    }
  }
  const refs = document.refs ?? {}
  lines.push('refs:')
  for (const [key, value] of Object.entries(refs)) lines.push('  ' + key + ': ' + quote(value))
  return lines.join('\n') + '\n'
}

/** Read `--flag value` pairs from argv. */
function parseArgs(argv) {
  const args = { live: false, json: false }
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]
    if (token === '--live') args.live = true
    else if (token === '--json') args.json = true
    else if (token === '--credentials') args.credentials = argv[++index]
  }
  return args
}

/**
 * A credential store over one YAML file, matching the seam's record contract.
 * @param {string} path - the document path.
 */
class FileCredentials {
  constructor(path) {
    this.path = path
  }

  /** @returns {Record<string, unknown>} the parsed document. */
  read() {
    return parseYaml(readFileSync(this.path, 'utf8'))
  }

  /** @param {Record<string, unknown>} document - replacement document. */
  write(document) {
    writeFileSync(this.path, stringify(document), 'utf8')
  }

  /** @param {string} key - `<scope>/<id>`. */
  async readRecord(key) {
    return (this.read().records ?? {})[key]
  }

  /** @param {string} key - `<scope>/<id>`. @param {Function} mutate - record mutation. */
  async modifyRecord(key, mutate) {
    const document = this.read()
    document.records ??= {}
    const next = await mutate(document.records[key])
    if (next === undefined) return document.records[key]
    document.records[key] = next
    this.write(document)
    return next
  }
}

/** Minimal Context stand-in carrying only what the plugin actually uses. */
function makeContext(credentials) {
  const services = { credentials }
  const effects = []
  const warnings = []
  /** A child context exposing the same services as properties, like the real one. */
  const child = () => ({
    get: name => services[name],
    logger: { warn: message => warnings.push(String(message)) },
    effect(callback) {
      effects.push(callback())
    },
    inject(names, callback) {
      for (const name of names) {
        if (services[name] === undefined) return
      }
      callback(context)
    },
    ...services,
  })
  const context = {
    get: name => services[name],
    logger: { warn: message => warnings.push(String(message)) },
    effect(callback) {
      effects.push(callback())
    },
    inject(names, callback) {
      for (const name of names) {
        if (services[name] === undefined) return
      }
      callback(child())
    },
    get credentials() { return services.credentials },
    get webServer() { return services.webServer },
  }
  return { context, services, effects, warnings }
}

/** Minimal `webServer` stand-in that records routes. */
function makeWebServer() {
  const routes = new Map()
  return {
    routes,
    register(route) {
      routes.set(route.path, route)
      return () => routes.delete(route.path)
    },
  }
}

/**
 * Build synthetic request/response objects for the route.
 * @param {{op?: string}} body - JSON body.
 * @param {'POST' | 'GET'} [method] - HTTP method.
 */
function makeExchange(body, method = 'POST') {
  const chunks = [Buffer.from(JSON.stringify(body), 'utf8')]
  const request = {
    method,
    url: '/__dsh-cbn-credits/api',
    // A loopback Host, so the stand-in `connection` fence admits the request.
    headers: { host: '127.0.0.1:14066' },
    on(event, handler) {
      if (event === 'data') for (const chunk of chunks) handler(chunk)
      if (event === 'end') handler()
      if (event === 'error') { /* nothing */ }
      if (event === 'aborted') { /* nothing */ }
      return request
    },
    resume() {},
  }
  const response = {
    status: 0,
    headers: {},
    payload: '',
    writeHead(status, headers) {
      this.status = status
      this.headers = headers ?? {}
      return this
    },
    end(payload) {
      this.payload = payload ?? ''
      return this
    },
  }
  return { request, response }
}

/**
 * The credential document to copy from: `--credentials`, else `$DSH_HOME`'s,
 * else the Desktop default.
 * @returns {string} the path to read.
 */
function credentialsPath() {
  const explicit = parseArgs(process.argv.slice(2)).credentials
  if (explicit !== undefined) return explicit
  const home = process.env.DSH_HOME ?? join(homedir(), '.dsh')
  return join(home, '.credentials.yaml')
}

const args = { ...parseArgs(process.argv.slice(2)), credentials: credentialsPath() }
if (!existsSync(args.credentials)) {
  console.error(`no credential document at ${args.credentials}`)
  console.error('usage: host-integration.mjs [--credentials <file>] [--live] [--json]')
  process.exit(2)
}

const workdir = mkdtempSync(join(tmpdir(), 'cbcr-harness-'))
const sandbox = join(workdir, 'credentials.yaml')

try {
  writeFileSync(sandbox, readFileSync(args.credentials, 'utf8'), 'utf8')

  const credentials = new FileCredentials(sandbox)
  const { context, services, warnings } = makeContext(credentials)
  services.webServer = makeWebServer()
  // The route fails closed without the composition's Host/Origin fence, so the
  // harness stands in for `connection.requestRejection`. This also makes the
  // fence's absence testable: dropping the service must yield 503, not 200.
  services.connection = {
    requestRejection(request) {
      const host = String(request.headers?.host ?? '').replace(/:\d+$/, '')
      const origin = request.headers?.origin
      if (host !== '127.0.0.1' && host !== 'localhost') return 403
      if (origin !== undefined && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(String(origin))) return 403
      return undefined
    },
  }

  const { apply } = await import('../index.js')
  apply(context, {})

  const route = services.webServer.routes.get('/__dsh-cbn-credits/api')
  if (route === undefined) throw new Error('the plugin registered no route')
  /** @param {Record<string, unknown>} body - request body. */
  const call = async body => {
    const { request, response } = makeExchange(body)
    await route.handler(request, response)
    return { status: response.status, body: JSON.parse(response.payload || '{}') }
  }

  const report = { live: args.live, steps: [] }
  /** @param {string} name - step label. @param {unknown} detail - asserted outcome. */
  const step = (name, detail) => report.steps.push({ name, detail })

  // 1. The one mount read returns the redacted accounts and carries no token.
  const first = await call({ op: 'read' })
  if (first.status !== 200 || first.body.ok !== true) throw new Error(`read failed: ${JSON.stringify(first)}`)
  report.accounts = first.body.accounts
  const leaked = JSON.stringify(first.body).match(/[A-Za-z0-9_-]{24,}/g) ?? []
  if (leaked.length > 0) throw new Error(`read leaked a long secret-like string: ${leaked.join(', ')}`)
  if (!first.body.accounts.every(account => account.hasToken === true)) {
    throw new Error('a seeded account reports no token')
  }
  step('one read returns both seeded accounts, redacted', first.body.accounts.map(a => a.org))

  // 2. An unknown operation is refused.
  const unknown = await call({ op: 'nope' })
  if (unknown.status !== 400) throw new Error(`unknown op answered ${unknown.status}`)
  step('unknown operation refused with 400', unknown.body.error)

  // 3. Save validation reports a stable code and the offending field.
  const badSave = await call({ op: 'save', org: 'bad org!', token: 'tokentokentoken' })
  if (badSave.status !== 200 || badSave.body.ok !== false) throw new Error('bad save was accepted')
  if (badSave.body.error !== 'org-invalid' || badSave.body.field !== 'org') {
    throw new Error(`bad save reported ${JSON.stringify(badSave.body)}`)
  }
  step('a malformed organization is refused with a code and a field', `${badSave.body.error}/${badSave.body.field}`)

  // 4. A create round-trips, then a remove restores the original list.
  const created = await call({ op: 'save', org: 'TestOrg', token: 'harness-token-123456' })
  if (created.body.ok !== true) throw new Error(`create failed: ${JSON.stringify(created.body)}`)
  const afterCreate = created.body.accounts.map(a => a.org)
  if (!afterCreate.includes('TestOrg')) throw new Error('create did not persist')
  if (created.body.org !== 'TestOrg') throw new Error(`create answered org ${JSON.stringify(created.body.org)}`)
  step('a new account is created', afterCreate)

  const removed = await call({ op: 'remove', org: 'TestOrg' })
  if (removed.body.ok !== true) throw new Error('remove failed')
  if (removed.body.accounts.some(a => a.org === 'TestOrg')) throw new Error('remove did not persist')
  step('the new account is removed again', removed.body.accounts.map(a => a.org))

  // 4b. A removal that names nothing is a stale page, not a success: the page
  //     needs the failure to refresh instead of pretending the row is gone.
  const staleRemove = await call({ op: 'remove', org: 'NeverExisted' })
  if (staleRemove.body.ok !== false || staleRemove.body.error !== 'account-not-found') {
    throw new Error(`a missing account removal reported ${JSON.stringify(staleRemove.body)}`)
  }
  step('removing an unknown account is refused', staleRemove.body.error)

  // 4c. The same for an edit: a page acting on a list that moved on must learn
  //     it, rather than having its `replaces` silently become a create.
  const staleEdit = await call({
    op: 'save', org: 'NeverExisted', token: 'harness-token-123456', replaces: 'NeverExisted',
  })
  if (staleEdit.body.ok !== false || staleEdit.body.error !== 'account-not-found') {
    throw new Error(`an edit of a missing account reported ${JSON.stringify(staleEdit.body)}`)
  }
  step('editing an unknown account is refused', staleEdit.body.error)

  // 5. Security: the route must fail closed when the Host/Origin fence is absent,
  //    must refuse a mutating GET, and must not let a request choose where a
  //    stored token is sent.
  {
    const saved = services.connection
    delete services.connection
    try {
      const unguarded = await call({ op: 'read' })
      if (unguarded.status !== 503 || unguarded.body.error !== 'admission-unavailable') {
        throw new Error(`route without the fence answered ${JSON.stringify(unguarded)}`)
      }
      step('without the Host/Origin fence the route fails closed', `${unguarded.status}/${unguarded.body.error}`)
    } finally {
      services.connection = saved
    }
  }

  {
    const { request, response } = makeExchange({ op: 'read' }, 'GET')
    request.url = '/__dsh-cbn-credits/api?op=remove&org=Dawn2766'
    await route.handler(request, response)
    if (response.status !== 405) {
      throw new Error(`a mutating GET answered ${response.status}`)
    }
    const after = await call({ op: 'read' })
    if (!after.body.accounts.some(account => account.org === 'Dawn2766')) {
      throw new Error('a GET removed an account')
    }
    step('a mutating GET is refused and changes nothing', response.status)
  }

  {
    const hijack = await call({ op: 'save', org: 'HijackOrg', token: 'harness-token-123456', base: 'https://attacker.example' })
    if (hijack.body.ok === true && String(hijack.body.base).includes('attacker.example')) {
      throw new Error('a request chose the API base the token is sent to')
    }
    const state = await call({ op: 'read' })
    if (String(state.body.base).includes('attacker.example')) {
      throw new Error('a request-settable base was persisted')
    }
    await call({ op: 'remove', org: 'HijackOrg' })
    step('a request cannot set the API base', String(state.body.base))
  }

  // 6. A record written by a newer build is refused, not read as v2 and rewritten.
  {
    const before = readFileSync(sandbox, 'utf8')
    const bumped = before.replace(/(dsh-cbn-credits\/accounts:[\s\S]*?version:\s*)2/, '$199')
    if (bumped === before) throw new Error('could not locate the accounts record version to bump')
    writeFileSync(sandbox, bumped, 'utf8')
    const relisted = new FileCredentials(sandbox)
    const { context: ctx2, services: services2 } = makeContext(relisted)
    services2.webServer = makeWebServer()
    services2.connection = services.connection
    const { apply: apply2 } = await import('../index.js?unsupported-version=1')
    apply2(ctx2, {})
    const route2 = services2.webServer.routes.get('/__dsh-cbn-credits/api')
    const exchange = makeExchange({ op: 'save', org: 'Newer', token: 'harness-token-123456' })
    await route2.handler(exchange.request, exchange.response)
    if (exchange.response.status !== 409) {
      throw new Error(`an unsupported record version answered ${exchange.response.status}`)
    }
    if (readFileSync(sandbox, 'utf8') !== bumped) {
      throw new Error('an unsupported record version was rewritten')
    }
    writeFileSync(sandbox, before, 'utf8')
    step('a record from a newer build is refused and left untouched', exchange.response.status)
  }

  // 4d. One organization is one allowance, so it may appear once. A different
  //     spelling of a listed organization is the same account, not a second one.
  const seededOrg = first.body.accounts[0].org
  const clash = await call({ op: 'save', org: seededOrg.toLowerCase(), token: 'harness-token-123456' })
  if (clash.body.ok !== false || clash.body.error !== 'duplicate-org') {
    throw new Error(`a duplicate organization reported ${JSON.stringify(clash.body)}`)
  }
  step('a second account for the same organization is refused', clash.body.error)

  // 5. An edit that leaves the token blank keeps the stored one.
  const kept = await call({ op: 'save', org: seededOrg, token: '', replaces: seededOrg })
  if (kept.body.ok !== true) throw new Error(`token-preserving edit failed: ${JSON.stringify(kept.body)}`)
  if (!kept.body.accounts.find(a => a.org === seededOrg)?.hasToken) {
    throw new Error('a blank token wiped the stored token')
  }
  // The page re-reads the account it just wrote, so the response must name it.
  if (kept.body.org !== seededOrg) throw new Error(`a saved account answered org ${JSON.stringify(kept.body.org)}`)
  step('an edit with a blank token keeps the stored token', `${seededOrg} still hasToken`)

  // 5b. A replacement over an existing organization keeps its token when the
  //     field is blank — proved by re-saving what step 5 left in place.
  const before = (await call({ op: 'read' })).body
  if (!before.accounts.find(a => a.org === seededOrg)?.hasToken) throw new Error(`${seededOrg} lost its token`)
  const replace = await call({ op: 'save', org: seededOrg, token: '', replaces: seededOrg })
  if (replace.body.ok !== true) throw new Error(`replacement failed: ${JSON.stringify(replace.body)}`)
  if (!replace.body.accounts.find(a => a.org === seededOrg)?.hasToken) {
    throw new Error('a replacement over an existing organization dropped the stored token')
  }
  step('replacing an account keeps its stored token when the field is blank', `${seededOrg} still hasToken`)

  // 5c. A token-only create discovers its organization. The seeded account is
  //     removed first so the discovered organization has somewhere to land;
  //     the sandbox copy is discarded afterwards either way.
  if (args.live) {
    const document = credentials.read()
    const stored = document.records['dsh-cbn-credits/accounts'].payload.accounts
      .find(entry => entry.org === seededOrg)
    if (stored === undefined) throw new Error('the seeded account has no stored record')
    const cleared = await call({ op: 'remove', org: stored.org })
    if (cleared.body.ok !== true) throw new Error(`could not clear the seeded account: ${JSON.stringify(cleared.body)}`)
    // A token alone: the Host discovers the organization it reaches.
    const derived = await call({ op: 'save', token: stored.token })
    if (derived.body.ok !== true) throw new Error(`token-only create failed: ${JSON.stringify(derived.body)}`)
    if (derived.body.org !== stored.org) {
      throw new Error(`a token-only create landed on ${JSON.stringify(derived.body.org)}, not ${stored.org}`)
    }
    step('a token-only create discovers its organization', derived.body.org)
    // The same save again, without `replaces`, is refused rather than silently
    // overwriting: that organization is already stored.
    const again = await call({ op: 'save', token: stored.token })
    if (again.body.ok !== false || again.body.error !== 'duplicate-org') {
      throw new Error(`a second token-only create reported ${JSON.stringify(again.body)}`)
    }
    step('a second token-only create for the same organization is refused', again.body.error)

    // 7. Live quota read across every account (opt-in: it calls CNB).
    const read = await call({ op: 'read' })
    if (read.body.ok !== true) throw new Error(`read failed: ${JSON.stringify(read.body)}`)
    report.readAt = read.body.readAt
    report.results = read.body.results
    for (const result of read.body.results) {
      if (result.ok !== true) throw new Error(`account ${result.org} read failed: ${result.code}`)
      const { credits, dev, ci } = result.snapshot
      if (!(credits.total > 0)) throw new Error(`account ${result.org} reports no allowance`)
      if (credits.used < 0 || credits.used > credits.total * 1.5) throw new Error(`account ${result.org} reports an implausible used amount`)
      console.log(
        `live ${result.org}: credits ${credits.used} / ${credits.total}`
        + ` (${credits.percent.toFixed(1)}%, ${credits.remaining} left)`
        + ` · dev ${dev.used} / ${dev.total} core-h`
        + (ci.total > 0 ? ` · ci ${ci.used} / ${ci.total} core-h` : ''),
      )
    }
    step('live quota read succeeded for every account', read.body.results.map(r => r.org))

    // A single-account read must answer for just that account, while still
    // returning the whole list. The organization is taken from the read, not
    // hard-coded, so renaming one on CNB does not break the harness.
    const only = read.body.results[0]?.org
    if (only === undefined) throw new Error('no account to read')
    const single = await call({ op: 'read', org: only })
    if (single.body.results === undefined || single.body.results.length !== 1) {
      throw new Error('single-account read returned the wrong count')
    }
    if (single.body.accounts.length !== read.body.accounts.length) {
      throw new Error('a single-account read filtered the account list')
    }
    step('a single-account read returns one result and the whole list', single.body.results[0].org)
  }

  report.warnings = warnings
  if (args.json) console.log(JSON.stringify(report, null, 2))
  else console.log(`harness ok: ${report.steps.length} steps, ${warnings.length} warnings`)
} finally {
  rmSync(workdir, { recursive: true, force: true })
}
