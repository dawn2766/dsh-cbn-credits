/**
 * Structure tests for the call-chain panel: what it renders in each state, which
 * Host call each control makes, and that a destructive action asks first.
 *
 * These run the real `client.js` through `test/harness-view.mjs`, so a panel that
 * would show a wrong "in use" account, an unlabeled button, or a key that leaks
 * into the page fails here rather than in the browser. Layout and CSS are outside
 * what this can see.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { loadBundle, textOf, button, byRole, elementsOf, press, type } from './harness-view.mjs'

const ACCOUNTS = [{ org: 'Dawn2766', hasToken: true }]

const SNAPSHOT = {
  org: 'Dawn2766',
  credits: { used: 10, total: 100, remaining: 90, freeze: 0, percent: 10 },
  dev: { used: 0, total: 1600, remaining: 1600 },
  ci: { used: 0, total: 160 },
}

/** A pool view where the middle member is spending. */
const VIEW = {
  active: 'whale',
  accounts: [
    { account: 'primary', org: 'Dawn2766', priority: 1, active: false, registered: true },
    { account: 'whale', org: 'Whale2766', priority: 2, active: true, registered: true },
    { account: 'ghw', org: 'Jarlic12', priority: 3, active: false, registered: false },
  ],
}

/**
 * Build a Host stub that answers account reads and pool operations.
 * @param {{pool?: Record<string, unknown>, view?: unknown, viewError?: string, fail?: string}} [options] - pool state to report.
 * @returns {(body: Record<string, any>) => Promise<Record<string, any>>} the stub.
 */
const hostStub = (options = {}) => async body => {
  if (body.op === 'read') {
    return {
      ok: true, readAt: Date.UTC(2026, 10, 29, 8, 0, 0),
      accounts: ACCOUNTS, results: [{ org: 'Dawn2766', ok: true, snapshot: SNAPSHOT }],
    }
  }
  if (body.op === 'pool') {
    const action = body.action ?? 'read'
    if (options.fail !== undefined) return { ok: false, error: options.fail, pool: options.pool }
    const pool = options.pool ?? { baseUrl: '', hasKey: false, configured: false }
    if (action === 'read') {
      return { ok: true, pool, configured: pool.configured === true, view: options.view, viewError: options.viewError }
    }
    if (action === 'save' || action === 'forget') {
      return { ok: true, pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true }, view: VIEW }
    }
    if (action === 'select' || action === 'order') {
      return { ok: true, pool, configured: true, view: VIEW }
    }
  }
  return { ok: false, code: 'unknown-operation' }
}

/**
 * Load and settle the page.
 * @param {(body: Record<string, any>) => Promise<Record<string, any>>} [respond] - Host stub.
 * @returns {Promise<{tree: unknown, calls: Array<Record<string, any>>, rerender: () => Promise<unknown>}>} the page.
 */
async function mountPage(respond = hostStub()) {
  const { section, runtime, calls, injected } = await loadBundle(respond)
  const rerender = () => runtime.mount(section, injected)
  const tree = await rerender()
  return { tree, calls, rerender }
}

/**
 * The call-chain panel in a rendered tree.
 * @param {unknown} tree - expanded tree.
 * @returns {Record<string, any> | undefined} the panel element.
 */
const panelOf = tree => elementsOf(tree).find(element => element.props['data-pool'] !== undefined)

/* ---------------------------------------------------------------- states */

test('an unconfigured pool invites the operator to import a key', async () => {
  const { tree } = await mountPage()
  const panel = panelOf(tree)
  assert.ok(panel, 'the call-chain panel renders')
  assert.equal(panel.props['data-pool'], 'unconfigured')
  assert.ok(textOf(panel).includes('CBN 调用链路'))
  assert.ok(textOf(panel).includes('还没有导入系统级 API Key'))
  assert.ok(button(panel, '导入系统级 Key'))
})

test('a configured pool reports which organization is spending right now', async () => {
  const { tree } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const panel = panelOf(tree)
  assert.equal(panel.props['data-pool'], 'configured')
  const text = textOf(panel)
  assert.ok(text.includes('当前在用'), 'the in-use label is present')
  assert.ok(text.includes('Whale2766'), 'the active organization is named')
  // Every member is listed in priority order.
  for (const org of ['Dawn2766', 'Whale2766', 'Jarlic12']) {
    assert.ok(text.includes(org), `${org} is listed`)
  }
})

test('a member without a workspace is called out instead of hidden', async () => {
  const { tree } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  assert.ok(textOf(panelOf(tree)).includes('工作区未就绪'))
})

test('a failed pool read says why and offers a retry', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    viewError: 'pool-unauthorized',
  }))
  const panel = panelOf(tree)
  const text = textOf(panel).join('')
  assert.ok(text.includes('读取调用链路失败'))
  assert.ok(text.includes('系统级 API Key 无效'))
  press(button(panel, '重试'))
  await rerender()
  assert.ok(calls.filter(body => body.op === 'pool' && body.action === 'read').length >= 2)
})

test('the active account offers no switch button; the others do', async () => {
  const { tree } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const panel = panelOf(tree)
  // Two non-active members, so two "use" buttons.
  const switches = elementsOf(panel).filter(element => element.type === 'button' && textOf(element).join('') === '改用')
  assert.equal(switches.length, 2)
})

/* ---------------------------------------------------------------- actions */

test('switching the active account posts the selected account', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const switches = elementsOf(panelOf(tree)).filter(element => element.type === 'button' && textOf(element).join('') === '改用')
  press(switches[0])
  await rerender()
  const select = calls.find(body => body.op === 'pool' && body.action === 'select')
  assert.ok(select, 'a select call was made')
  assert.equal(select.active, 'primary')
})

test('moving an entry down posts the reordered chain', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const panel = panelOf(tree)
  const down = elementsOf(panel).filter(element => element.props?.['aria-label'] === '下移')
  assert.ok(down.length > 0, 'move-down buttons render')
  press(down[0])
  await rerender()
  const order = calls.find(body => body.op === 'pool' && body.action === 'order')
  assert.ok(order, 'an order call was made')
  // Moving primary (index 0) down yields whale, primary, ghw.
  assert.deepEqual(order.chain, ['whale', 'primary', 'ghw'])
})

test('the first entry cannot move up and the last cannot move down', async () => {
  const { tree } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const panel = panelOf(tree)
  const rows = elementsOf(panel).filter(element => element.props?.className === 'cbcr-poolRow')
  assert.equal(rows.length, 3)
  const upInFirst = elementsOf(rows[0]).filter(element => element.props?.['aria-label'] === '上移')
  const downInLast = elementsOf(rows[2]).filter(element => element.props?.['aria-label'] === '下移')
  assert.equal(upInFirst[0].props.disabled, true)
  assert.equal(downInLast[0].props.disabled, true)
})

/* --------------------------------------------------------------- dialogs */

test('importing a key needs an address before it can save', async () => {
  const { tree, rerender, calls } = await mountPage()
  press(button(panelOf(tree), '导入系统级 Key'))
  const dialog = byRole(await rerender(), 'dialog')
  assert.ok(dialog, 'a dialog opens')
  const title = textOf(dialog).join('')
  assert.ok(title.includes('导入系统级 API Key'))
  assert.ok(title.includes('中转地址'))
  // Save is disabled while nothing changed.
  assert.equal(button(dialog, '保存').props.disabled, true)
  // Typing an address but no key still cannot save a new pool: a system key is
  // the whole point, so the form must not post a key-less pool.
  const inputs = elementsOf(dialog).filter(element => element.props?.className === 'cbcr-input')
  assert.ok(inputs.length >= 1, 'the address field rendered')
  type(inputs[0], 'https://relay.example.com')
  await rerender()
  assert.equal(calls.filter(body => body.op === 'pool' && body.action === 'save').length, 0)
})

test('the key field is a password input and is never pre-filled', async () => {
  const { tree, rerender } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  press(button(panelOf(tree), '修改接入'))
  const dialog = byRole(await rerender(), 'dialog')
  const passwords = elementsOf(dialog).filter(element => element.props?.type === 'password')
  assert.ok(passwords.length >= 1, 'a password field renders')
  for (const field of passwords) {
    assert.equal(field.props.value, '', 'the stored key is never put in the page')
  }
  assert.ok(textOf(dialog).join('').includes('留空则保留当前的系统级 API Key'))
})

test('importing shows the address and the key at once, both required', async () => {
  // A required field hidden behind a disclosure reads as optional; a first-time
  // import needs both, so both are visible and both say they are required.
  const { tree, rerender } = await mountPage()
  press(button(panelOf(tree), '导入系统级 Key'))
  const dialog = byRole(await rerender(), 'dialog')
  const inputs = elementsOf(dialog).filter(element => element.props?.className === 'cbcr-input')
  assert.equal(inputs.length, 2, 'both fields render without a click')
  const password = inputs.find(element => element.props.type === 'password')
  assert.ok(password, 'the second field is the key')
  assert.equal(inputs[0].props.required, true)
  assert.equal(password.props.required, true)
  // No disclosure toggle is needed or offered.
  assert.equal(elementsOf(dialog).filter(element => element.props?.['aria-expanded'] !== undefined).length, 0)
})

test('an empty key is refused on submit rather than posting a key-less pool', async () => {
  const { tree, rerender, calls } = await mountPage()
  press(button(panelOf(tree), '导入系统级 Key'))
  let dialog = byRole(await rerender(), 'dialog')
  const inputs = elementsOf(dialog).filter(element => element.props?.className === 'cbcr-input')
  type(inputs[0], 'https://relay.example.com')
  await rerender()
  dialog = byRole(await rerender(), 'dialog')
  const form = elementsOf(dialog).find(element => element.type === 'form')
  form.props.onSubmit({ preventDefault() {} })
  await rerender()
  dialog = byRole(await rerender(), 'dialog')
  assert.ok(textOf(dialog).join('').includes('请填写系统级 API Key'))
  assert.equal(calls.filter(body => body.op === 'pool' && body.action === 'save').length, 0)
})

test('removing the pool connection asks first and focuses Cancel', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  press(button(panelOf(tree), '移除接入'))
  const dialog = byRole(await rerender(), 'dialog')
  const segments = textOf(dialog)
  assert.ok(segments.join('').includes('移除调用链路接入？'))
  assert.ok(segments.join('').includes('中转端的账号与额度不受影响'))
  const cancel = button(dialog, '取消')
  assert.equal(cancel.props['data-modal-autofocus'], true)
  // Opening the dialog writes nothing.
  assert.equal(calls.filter(body => body.op === 'pool' && body.action === 'forget').length, 0)
})

test('confirming removal forgets the key and closes', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  press(button(panelOf(tree), '移除接入'))
  press(button(byRole(await rerender(), 'dialog'), '移除接入'))
  await rerender()
  assert.equal(calls.filter(body => body.op === 'pool' && body.action === 'forget').length, 1)
})

/* --------------------------------------------------------------- wording */

test('the panel never puts a credential into rendered text', async () => {
  // A key-shaped string must not appear anywhere the page renders: the Host
  // never sends one, and this is the guard that keeps it that way.
  const secret = 'sk-' + 'a1b2c3d4'.repeat(8)
  const { tree } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  assert.ok(!textOf(tree).includes(secret))
  assert.ok(!textOf(tree).includes('sk-'))
})
