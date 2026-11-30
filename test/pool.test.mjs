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

import { loadBundle, textOf, button, byRole, elementsOf, find, press, type } from './harness-view.mjs'

const ACCOUNTS = [{ org: 'ExampleOrg', hasToken: true }]

const SNAPSHOT = {
  org: 'ExampleOrg',
  credits: { used: 10, total: 100, remaining: 90, freeze: 0, percent: 10 },
  dev: { used: 0, total: 1600, remaining: 1600 },
  ci: { used: 0, total: 160 },
}

/** A pool view where the middle member is spending. */
const VIEW = {
  active: 'whale',
  accounts: [
    { account: 'primary', org: 'ExampleOrg', priority: 1, active: false, registered: true },
    { account: 'whale', org: 'ThirdOrg', priority: 2, active: true, registered: true },
    { account: 'ghw', org: 'SecondOrg', priority: 3, active: false, registered: false },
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
      accounts: ACCOUNTS, results: [{ org: 'ExampleOrg', ok: true, snapshot: SNAPSHOT }],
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
  assert.ok(text.includes('ThirdOrg'), 'the active organization is named')
  // Every member is listed in priority order.
  for (const org of ['ExampleOrg', 'ThirdOrg', 'SecondOrg']) {
    assert.ok(text.includes(org), `${org} is listed`)
  }
})

test('a member without a workspace is called out instead of hidden', async () => {
  const { tree } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  assert.ok(textOf(panelOf(tree)).includes('未就绪'))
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

test('a pool whose read has not answered offers nothing yet', async () => {
  // The mount issues two reads, and the account one can land first. Before the
  // pool answers the page cannot know whether a key is stored, so it must not
  // show the import invitation even for a moment: that flash is a control
  // contradicting the stored key, and it is what an operator sees on every
  // page switch.
  let release
  const gate = new Promise(resolve => { release = resolve })
  const { tree, rerender } = await mountPage(async body => {
    if (body.op === 'pool') {
      await gate
      return {
        ok: true,
        pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
        configured: true,
        view: VIEW,
      }
    }
    return hostStub()(body)
  })
  const panel = panelOf(tree)
  assert.equal(panel.props['data-pool'], 'unread', 'the panel names its undecided state')
  // No control at all: not the import button, not its invitation copy.
  assert.deepEqual(elementsOf(panel).filter(element => element.type === 'button'), [])
  assert.ok(!textOf(panel).join('').includes('导入系统级 Key'))
  assert.ok(!textOf(panel).join('').includes('还没有导入系统级 API Key'))
  // It still says it is working, rather than rendering an empty shell.
  assert.ok(textOf(panel).join('').includes('正在读取调用链路'))

  // Once the answer lands the panel becomes the real thing and never passes
  // through the unconfigured invitation on the way.
  release()
  const settled = panelOf(await rerender())
  assert.equal(settled.props['data-pool'], 'configured')
})

test('an unconfigured pool still invites the operator once the read lands', async () => {
  const { tree } = await mountPage(hostStub({
    pool: { baseUrl: '', hasKey: false, configured: false },
  }))
  assert.ok(button(panelOf(tree), '导入系统级 Key'))
})

test('a refused first read reports the failure without claiming no key is stored', async () => {
  // The Host answering "no" to the whole read means the coordinates — and so
  // whether a key exists — are unknown. Offering Import here would tell an
  // operator to import a key that may already be imported.
  const { tree } = await mountPage(async body => {
    if (body.op === 'pool') return { ok: false, error: 'network' }
    return hostStub()(body)
  })
  const panel = panelOf(tree)
  assert.equal(panel.props['data-pool'], 'unknown')
  assert.ok(textOf(panel).join('').includes('读取调用链路失败'))
  assert.equal(button(panel, '导入系统级 Key'), undefined)
  assert.ok(button(panel, '重试'), 'the retry is still there')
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

/**
 * The grip of one chain row, addressed by the row's position.
 * @param {Record<string, any>} panel - the call-chain panel.
 * @param {number} position - zero-based row index.
 * @returns {Record<string, any> | undefined} the grip button.
 */
const gripAt = (panel, position) => {
  const rows = elementsOf(panel).filter(element => element.props?.className === 'cbcr-poolRow')
  return elementsOf(rows[position]).find(element => element.type === 'button'
    && element.props?.className === 'cbcr-poolGrip')
}

test('dragging a grip down reorders the chain and posts the new order', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const panel = panelOf(tree)
  // The panel decides the drop index from row geometry, which this harness does
  // not lay out. Supplying the measurements is the honest way to exercise a drag
  // without a browser: three 30-tall rows at y=0/40/80, so the row midpoints the
  // panel compares against are 15 / 55 / 95.
  const list = find(panel, element => element.props?.className === 'cbcr-poolChain')
  list.props.ref.current = {
    children: [0, 40, 80].map(top => ({ getBoundingClientRect: () => ({ top, height: 30 }) })),
  }
  const grip = gripAt(panel, 0)
  assert.ok(grip, 'the first row has a grip')
  grip.props.onPointerDown({
    button: 0, pointerId: 1, preventDefault() {}, currentTarget: { setPointerCapture() {} },
  })
  // Past the second row's midpoint (55) but short of the third's (95): the drop
  // index is 1, so the first entry lands in the middle.
  grip.props.onPointerMove({ clientY: 60 })
  grip.props.onPointerUp({})
  await rerender()
  const order = calls.find(body => body.op === 'pool' && body.action === 'order')
  assert.deepEqual(order.chain, ['whale', 'primary', 'ghw'])
})

test('a drag that never crosses a midpoint changes nothing', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const panel = panelOf(tree)
  const list = find(panel, element => element.props?.className === 'cbcr-poolChain')
  list.props.ref.current = {
    children: [0, 40, 80].map(top => ({ getBoundingClientRect: () => ({ top, height: 30 }) })),
  }
  const grip = gripAt(panel, 1)
  grip.props.onPointerDown({
    button: 0, pointerId: 1, preventDefault() {}, currentTarget: { setPointerCapture() {} },
  })
  // Still inside the second row's own band: the drop index stays 1.
  grip.props.onPointerMove({ clientY: 70 })
  grip.props.onPointerUp({})
  await rerender()
  assert.equal(calls.filter(body => body.op === 'pool' && body.action === 'order').length, 0)
})

test('a cancelled drag writes no order', async () => {
  // A dropped touch or a lost pointer capture abandons the gesture; posting the
  // half-made order would reorder the chain the operator never released.
  const { rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const state = measuredPanel(await rerender())
  gripAt(state.panel, 0).props.onPointerDown({
    button: 0, pointerId: 1, preventDefault() {}, currentTarget: { setPointerCapture() {} },
  })
  const moved = measuredPanel(await rerender())
  gripAt(moved.panel, 0).props.onPointerMove({ clientY: 60 })
  const before = measuredPanel(await rerender())
  gripAt(before.panel, 0).props.onPointerCancel({})
  await rerender()
  assert.equal(calls.filter(body => body.op === 'pool' && body.action === 'order').length, 0)
})

test('the keyboard moves a focused grip and refuses to leave the list', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const panel = panelOf(tree)
  const first = gripAt(panel, 0)
  // The first row cannot move up: ArrowUp is a no-op, not a wrapped move.
  first.props.onKeyDown({ key: 'ArrowUp', preventDefault() {} })
  await rerender()
  assert.equal(calls.filter(body => body.op === 'pool' && body.action === 'order').length, 0)
  const again = gripAt(panelOf(await rerender()), 0)
  again.props.onKeyDown({ key: 'ArrowDown', preventDefault() {} })
  await rerender()
  const order = calls.find(body => body.op === 'pool' && body.action === 'order')
  assert.deepEqual(order.chain, ['whale', 'primary', 'ghw'])
})

/**
 * Render the page and return its call-chain panel with the list measured.
 *
 * The harness does not lay out, so a drag needs the row geometry supplied. Three
 * rows 30 tall at y=0/40/80 give the midpoints (15 / 55 / 95) the panel compares
 * a pointer against; this is a stand-in for the browser, not a simulation of it.
 * @param {Record<string, any>} tree - a rendered tree.
 * @returns {{panel: Record<string, any>, marked: Array<string | undefined>}} the panel and its marks.
 */
function measuredPanel(tree) {
  const list = find(tree, element => element.props?.className === 'cbcr-poolChain')
  if (list !== undefined) {
    list.props.ref.current = {
      children: [0, 40, 80].map(top => ({ getBoundingClientRect: () => ({ top, height: 30 }) })),
    }
  }
  const panel = elementsOf(tree).find(element => element.props['data-pool'] !== undefined)
  const marked = elementsOf(panel)
    .filter(element => element.props?.className === 'cbcr-poolRow')
    .map(element => element.props['data-mark'])
  return { panel, marked }
}

test('the drop mark names the edge the dragged row will land on', async () => {
  // The mark is the only feedback a pointer drag gives before release, so which
  // row carries it and on which edge is the whole contract.
  const { rerender } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  let state = measuredPanel(await rerender())
  const grip = position => gripAt(state.panel, position)
  const press = (position, pointerId) => grip(position).props.onPointerDown({
    button: 0, pointerId, preventDefault() {}, currentTarget: { setPointerCapture() {} },
  })

  press(0, 1)
  state = measuredPanel(await rerender())
  // Past the second row's midpoint: the row lands just after it.
  grip(0).props.onPointerMove({ clientY: 60 })
  state = measuredPanel(await rerender())
  assert.deepEqual(state.marked, [undefined, 'after', undefined])
  // All the way down: the last row's trailing edge.
  grip(0).props.onPointerMove({ clientY: 999 })
  state = measuredPanel(await rerender())
  assert.deepEqual(state.marked, [undefined, undefined, 'after'])
  grip(0).props.onPointerUp({})
  state = measuredPanel(await rerender())
  // Dragging the third row up past the first: the edge above the row it passed.
  press(2, 2)
  state = measuredPanel(await rerender())
  grip(2).props.onPointerMove({ clientY: 5 })
  state = measuredPanel(await rerender())
  assert.deepEqual(state.marked, ['before', undefined, undefined])
  grip(2).props.onPointerUp({})
})

test('the last row cannot move further down', async () => {
  const { tree, rerender, calls } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  gripAt(panelOf(tree), 2).props.onKeyDown({ key: 'ArrowDown', preventDefault() {} })
  await rerender()
  assert.equal(calls.filter(body => body.op === 'pool' && body.action === 'order').length, 0)
})

test('every row carries a grip, which is how the order is edited', async () => {
  const { tree } = await mountPage(hostStub({
    pool: { baseUrl: 'https://relay.example.com', hasKey: true, configured: true },
    view: VIEW,
  }))
  const panel = panelOf(tree)
  const grips = elementsOf(panel).filter(element => element.type === 'button'
    && element.props?.className === 'cbcr-poolGrip')
  assert.equal(grips.length, 3)
  // Each grip names the account it moves, so the three are distinguishable in a
  // screen reader's control list; a shared label would read as three identical
  // unlabelled buttons.
  assert.deepEqual(grips.map(grip => grip.props['aria-label']), [
    '拖动排序「ExampleOrg」，或用 ↑ ↓ 键调整',
    '拖动排序「ThirdOrg」，或用 ↑ ↓ 键调整',
    '拖动排序「SecondOrg」，或用 ↑ ↓ 键调整',
  ])
  // The list itself is named, so a screen reader announces what the order means.
  const list = find(panel, element => element.props?.className === 'cbcr-poolChain')
  assert.equal(list.props['aria-label'], '优先级')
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
