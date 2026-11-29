/**
 * Structure tests for the Settings page: what it renders, what each control
 * says, when it is disabled, and which Host call a press makes.
 *
 * These run the real `client.js` through `test/harness-view.mjs`, so a page that
 * would show a broken label, an always-disabled Save, or a destructive action
 * without a confirmation fails here rather than in the browser. Layout, CSS and
 * focus behaviour are outside what this can see.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { loadBundle, textOf, button, byRole, elementsOf, press, type } from './harness-view.mjs'

/** The account list the stub Host returns. */
const ACCOUNTS = [
  { org: 'Dawn2766', hasToken: true },
  { org: 'Jarlic12', hasToken: true },
]

/** A settled reading for one account. */
const snapshotOf = (overrides = {}) => ({
  org: 'Dawn2766',
  credits: { used: 5546.55, total: 7166, remaining: 1619.45, freeze: 222.93, percent: 77.404 },
  dev: { used: 1163.574, total: 17600, remaining: 16436.426 },
  ci: { used: 109.054, total: 160 },
  ...overrides,
})

/** The two results a healthy stub read reports. */
const RESULTS = [
  { org: 'Dawn2766', ok: true, snapshot: snapshotOf() },
  {
    org: 'Jarlic12', ok: true,
    snapshot: snapshotOf({
      org: 'Jarlic12',
      credits: { used: 0, total: 7166, remaining: 7166, freeze: 245.52, percent: 0 },
      dev: { used: 0.171, total: 17600, remaining: 17599.829 },
      ci: { used: 0.466, total: 160 },
    }),
  },
]

/**
 * Build a Host stub that answers a read with the given accounts and results.
 * @param {{ accounts?: unknown[], results?: unknown[], readFail?: string }} [options] - what to answer.
 * @returns {(body: Record<string, any>) => Promise<Record<string, any>>} the stub.
 */
const hostStub = (options = {}) => async body => {
  const accounts = options.accounts ?? ACCOUNTS
  if (body.op === 'read') {
    if (options.readFail !== undefined) return { ok: false, code: options.readFail }
    return { ok: true, readAt: Date.UTC(2026, 10, 29, 8, 0, 0), accounts, results: options.results ?? RESULTS }
  }
  if (body.op === 'save') return { ok: true, org: body.org || 'Dawn2766', accounts }
  if (body.op === 'remove') return { ok: true, accounts: accounts.filter(entry => entry.org !== body.org) }
  return { ok: false, code: 'unknown-operation' }
}

/**
 * Load the page and render it, settling the mount read.
 * @param {(body: Record<string, any>) => Promise<Record<string, any>>} [respond] - Host stub.
 * @returns {Promise<{ tree: unknown, calls: Array<Record<string, any>>, rerender: () => Promise<unknown> }>} the settled page.
 */
async function mountPage(respond = hostStub()) {
  const { section, runtime, calls, injected } = await loadBundle(respond)
  // The shell binds the translator from the registered inject face, so render
  // with that face rather than a stand-in: these assertions read real copy.
  const rerender = () => runtime.mount(section, injected)
  const tree = await rerender()
  return { tree, calls, rerender }
}

/**
 * @param {unknown} tree - expanded tree.
 * @param {string} org - the organization the card carries.
 * @returns {Record<string, any> | undefined} that card.
 */
const cardOf = (tree, org) => elementsOf(tree).find(element => element.props['data-org'] === org)

/** @param {unknown} tree - expanded tree. @returns {Array<Record<string, any>>} the inputs of a subtree. */
const inputsOf = tree => elementsOf(tree).filter(element => element.type === 'input')

test('the page renders one card per account, titled by its organization', async () => {
  const { tree } = await mountPage()
  const cards = elementsOf(tree).filter(element => element.props['data-org'] !== undefined)
  assert.deepEqual(cards.map(card => card.props['data-org']), ['Dawn2766', 'Jarlic12'])
  assert.ok(textOf(cards[0]).includes('Dawn2766'))
  assert.ok(textOf(cards[1]).includes('Jarlic12'))
})

test('a settled reading states used over total, the percentage and the in-flight amount', async () => {
  const { tree } = await mountPage()
  const text = textOf(cardOf(tree, 'Dawn2766')).join(' ')
  assert.match(text, /5,?546\.55/)
  assert.match(text, /7,?166/)
  assert.match(text, /77\.4%/)
  assert.match(text, /已用/)
  // In-flight credits are named once, plainly, with no "settling" vocabulary.
  assert.match(text, /在途\s+222\.93/)
  assert.doesNotMatch(text, /结算中/)
})

test('a card reports numbers and never judges them with a status word', async () => {
  const { tree } = await mountPage()
  const text = textOf(tree).join(' ')
  for (const word of ['正常', '偏高', '接近上限', '用量在途', '未开通额度', '尚未读取']) {
    assert.equal(text.includes(word), false, `the page still says "${word}"`)
  }
  // The reading itself is still there; only the verdict is gone.
  assert.match(text, /已用/)
  assert.match(text, /77\.4%/)
})

test('an account whose credits are all in flight still shows its numbers', async () => {
  // used 0 with credits in flight is a real reading, not an error and not a
  // state: the card shows it the same way it shows any other reading.
  const { tree } = await mountPage()
  const text = textOf(cardOf(tree, 'Jarlic12')).join(' ')
  assert.match(text, /已用\s*0/)
  assert.match(text, /7,?166/)
  assert.match(text, /0\.0%/)
  assert.match(text, /在途\s+245\.52/)
})

test('a failed account carries its own reason and a retry, and the others still report', async () => {
  const { tree } = await mountPage(hostStub({
    results: [
      { org: 'Dawn2766', ok: false, code: 'forbidden', readAt: Date.now() },
      { org: 'Jarlic12', ok: true, snapshot: snapshotOf({ org: 'Jarlic12' }) },
    ],
  }))
  const failed = cardOf(tree, 'Dawn2766')
  assert.ok(textOf(failed).join(' ').includes('令牌无效或无权读取该组织额度'), textOf(failed).join(' '))
  assert.ok(button(failed, '重试'), 'a failed card offers no retry')
  assert.equal(button(cardOf(tree, 'Jarlic12'), '重试'), undefined)
})

test('a failed first read says the list could not be read and offers a retry', async () => {
  const { tree } = await mountPage(hostStub({ readFail: 'network' }))
  assert.ok(textOf(tree).includes('无法读取账号列表'))
  assert.ok(button(tree, '重试'))
})

test('the page header, its count and its actions sit on separate rows', async () => {
  const { tree } = await mountPage()
  const page = elementsOf(tree).find(element => element.props.role === 'region')
  const head = page.children.find(child => child !== null && String(child.props?.className).includes('cbcr-head'))
  assert.ok(head, 'the page has no title block')
  assert.equal(textOf(head).join(' ').includes('刷新'), false, 'the actions were pushed into the title block')
  const toolbar = elementsOf(tree).find(element => String(element.props.className).includes('cbcr-toolbar'))
  assert.ok(toolbar, 'the page has no toolbar row')
  assert.ok(textOf(toolbar).join(' ').includes('2 个账号'))
  assert.ok(button(toolbar, '刷新'))
  assert.ok(button(toolbar, '添加账号'))
})

test('the add dialog shows only the token field, and Save starts disabled', async () => {
  const { tree, rerender } = await mountPage()
  press(button(tree, '添加账号'))
  const dialog = byRole(await rerender(), 'dialog')
  assert.ok(dialog, 'add opened no dialog')
  const inputs = inputsOf(dialog)
  assert.equal(inputs.length, 1, 'the collapsed form shows more than the token field')
  assert.equal(inputs[0].props.type, 'password')
  assert.equal(inputs[0].props['data-modal-autofocus'], true, 'the token field is not the initial focus target')
  const save = button(dialog, '保存')
  assert.ok(save, 'the dialog offers no Save')
  assert.equal(save.props.disabled, true, 'Save is enabled before anything changed')
  assert.ok(elementsOf(dialog).find(element => element.props['aria-label'] === '关闭'), 'no close control')
})

test('typing a token enables Save and submitting sends that token alone', async () => {
  const { tree, calls, rerender } = await mountPage()
  press(button(tree, '添加账号'))
  const dialog = byRole(await rerender(), 'dialog')
  type(inputsOf(dialog)[0], 'tokentokentoken')
  const typed = await rerender()
  const form = elementsOf(typed).find(element => element.type === 'form')
  assert.ok(form, 'the dialog renders no form')
  assert.equal(button(typed, '保存').props.disabled, false, 'Save stayed disabled with a token typed')
  form.props.onSubmit({ preventDefault() {} })
  const saves = calls.filter(body => body.op === 'save')
  assert.deepEqual(saves, [{ op: 'save', org: '', token: 'tokentokentoken' }])
})

test('the add dialog requires a token rather than silently saving nothing', async () => {
  const { tree, calls, rerender } = await mountPage()
  press(button(tree, '添加账号'))
  const dialog = byRole(await rerender(), 'dialog')
  // Force the submit: the Save button is disabled, but Enter in a form is not.
  elementsOf(dialog).find(element => element.type === 'form').props.onSubmit({ preventDefault() {} })
  const still = byRole(await rerender(), 'dialog')
  assert.ok(still, 'the dialog closed on an empty submit')
  assert.ok(textOf(still).join(' ').includes('请填写 CNB 个人访问令牌'), textOf(still).join(' '))
  assert.equal(calls.filter(body => body.op === 'save').length, 0)
})

test('an edit dialog keeps the stored token and hides the organization behind a disclosure', async () => {
  const { tree, rerender } = await mountPage()
  press(button(cardOf(tree, 'Jarlic12'), '编辑'))
  const dialog = byRole(await rerender(), 'dialog')
  assert.ok(dialog, 'edit opened no dialog')
  assert.ok(textOf(dialog).join(' ').includes('正在编辑「Jarlic12」'), textOf(dialog).join(' '))
  assert.ok(textOf(dialog).join(' ').includes('留空则保留当前令牌'), 'an edit does not say the stored token is kept')
  const disclosure = elementsOf(dialog).find(element => element.props['aria-expanded'] === 'false')
  assert.ok(disclosure, 'the dialog has no disclosure for the organization')
  // Collapsed means the organization field is absent, not merely hidden.
  assert.deepEqual(inputsOf(dialog).map(input => input.props.id), ['dsh-cbn-credits-field-token'])
  press(disclosure)
  const expanded = byRole(await rerender(), 'dialog')
  assert.deepEqual(
    inputsOf(expanded).map(input => input.props.id),
    ['dsh-cbn-credits-field-token', 'dsh-cbn-credits-field-org'],
  )
  // The organization input is pre-filled with the account it edits.
  assert.equal(inputsOf(expanded)[1].props.value, 'Jarlic12')
})

test('an edit with nothing changed cannot be saved', async () => {
  const { tree, rerender } = await mountPage()
  press(button(cardOf(tree, 'Dawn2766'), '编辑'))
  const dialog = byRole(await rerender(), 'dialog')
  assert.equal(button(dialog, '保存').props.disabled, true, 'Save is enabled before anything changed')
})

test('an edit sends the organization it replaces', async () => {
  const { tree, calls, rerender } = await mountPage()
  press(button(cardOf(tree, 'Jarlic12'), '编辑'))
  const dialog = byRole(await rerender(), 'dialog')
  type(inputsOf(dialog)[0], 'newtokentoken')
  const typed = await rerender()
  elementsOf(typed).find(element => element.type === 'form').props.onSubmit({ preventDefault() {} })
  const saves = calls.filter(body => body.op === 'save')
  assert.deepEqual(saves, [{ op: 'save', org: 'Jarlic12', token: 'newtokentoken', replaces: 'Jarlic12' }])
})

test('a rename drops the old organization\'s stale reading', async () => {
  const renamedAccounts = [
    { org: 'Dawn2766', hasToken: true },
    { org: 'Renamed', hasToken: true },
  ]
  const stub = async body => {
    if (body.op === 'save') return { ok: true, org: 'Renamed', accounts: renamedAccounts }
    if (body.op === 'read' && body.org === 'Renamed') {
      // Deliberately answer with no result for Renamed: if the page reused the
      // old organization's reading, its numbers would still appear on the card.
      return { ok: true, readAt: Date.UTC(2026, 10, 29, 8, 0, 0), accounts: renamedAccounts,
        results: [{ org: 'Renamed', ok: false, code: 'org-not-found' }] }
    }
    return hostStub()(body)
  }
  const { tree, rerender } = await mountPage(stub)
  press(button(cardOf(tree, 'Jarlic12'), '编辑'))
  const dialog = byRole(await rerender(), 'dialog')
  // The organization field lives behind the disclosure.
  press(elementsOf(dialog).find(element => element.props['aria-expanded'] === 'false'))
  const expanded = byRole(await rerender(), 'dialog')
  type(inputsOf(expanded)[1], 'Renamed')
  const typed = await rerender()
  elementsOf(typed).find(element => element.type === 'form').props.onSubmit({ preventDefault() {} })
  await rerender()
  const renamed = cardOf(await rerender(), 'Renamed')
  const text = textOf(renamed).join(' ')
  assert.ok(!text.includes('5546.55'), `a stale reading survived the rename: ${text}`)
  assert.ok(!text.includes('1163.574'), `a stale reading survived the rename: ${text}`)
})

test('removing an account asks for confirmation, names the consequence, and focuses Cancel', async () => {
  const { tree, calls, rerender } = await mountPage()
  press(button(cardOf(tree, 'Jarlic12'), '移除'))
  const dialog = byRole(await rerender(), 'dialog')
  assert.ok(dialog, 'remove opened no confirmation')
  assert.ok(textOf(dialog).join(' ').includes('移除「Jarlic12」？'), textOf(dialog).join(' '))
  assert.ok(textOf(dialog).join(' ').includes('这个账号的 CNB 令牌会一并删除'), textOf(dialog).join(' '))
  const cancel = button(dialog, '取消')
  assert.ok(cancel, 'the confirmation offers no Cancel')
  assert.equal(cancel.props['data-modal-autofocus'], true, 'Cancel is not the initial focus')
  // Opening the confirmation must not itself remove anything.
  assert.equal(calls.filter(body => body.op === 'remove').length, 0)
})

test('confirming a removal calls the Host and drops the card', async () => {
  const { tree, calls, rerender } = await mountPage()
  press(button(cardOf(tree, 'Jarlic12'), '移除'))
  press(button(byRole(await rerender(), 'dialog'), '移除'))
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls.filter(body => body.op === 'remove'), [{ op: 'remove', org: 'Jarlic12' }])
  const cards = elementsOf(await rerender()).filter(element => element.props['data-org'] !== undefined)
  assert.deepEqual(cards.map(entry => entry.props['data-org']), ['Dawn2766'])
})

test('a failed confirmation reports on the dialog instead of closing it', async () => {
  let removals = 0
  const { tree, rerender } = await mountPage(async body => {
    if (body.op === 'remove') {
      removals += 1
      return { ok: false, error: 'account-not-found' }
    }
    return hostStub()(body)
  })
  press(button(cardOf(tree, 'Jarlic12'), '移除'))
  press(button(byRole(await rerender(), 'dialog'), '移除'))
  await new Promise(resolve => setImmediate(resolve))
  const dialog = byRole(await rerender(), 'dialog')
  assert.equal(removals, 1)
  assert.ok(dialog, 'a failed removal closed its dialog')
  assert.ok(textOf(dialog).join(' ').includes('账号不存在'), textOf(dialog).join(' '))
})

test('every dialog can be dismissed without writing anything', async () => {
  for (const label of ['添加账号', null]) {
    const { tree, calls, rerender } = await mountPage()
    if (label === null) press(button(cardOf(tree, 'Dawn2766'), '编辑'))
    else press(button(tree, label))
    const dialog = byRole(await rerender(), 'dialog')
    assert.ok(dialog, 'no dialog to dismiss')
    press(button(dialog, '取消'))
    const closed = await rerender()
    assert.equal(byRole(closed, 'dialog'), undefined, 'Cancel left the dialog open')
    assert.equal(calls.filter(body => body.op === 'save' || body.op === 'remove').length, 0)
  }
})

test('an empty list offers the add action in place of a toolbar', async () => {
  const { tree, rerender } = await mountPage(hostStub({ accounts: [], results: [] }))
  assert.ok(textOf(tree).includes('还没有添加 CBN 账号'))
  // One add affordance, inside the empty state, not a header button above it.
  const addButtons = elementsOf(tree).filter(
    element => element.type === 'button' && textOf(element).join('').trim() === '添加账号',
  )
  assert.equal(addButtons.length, 1)
  press(addButtons[0])
  assert.ok(byRole(await rerender(), 'dialog'), 'the empty-state add action opens no dialog')
})

test('the nav icon is a 16-unit card, matching the shipped glyph convention', async () => {
  const { icon, runtime } = await loadBundle(hostStub())
  assert.equal(typeof icon, 'function')
  const svg = await runtime.mount(icon, { size: 16 })
  assert.equal(svg.props.viewBox, '0 0 16 16')
  assert.equal(svg.props.width, 16)
  assert.equal(svg.props.strokeWidth, 1.3)
  assert.equal(svg.props.stroke, 'currentColor')
})

test('the page never renders the fields and words this plugin removed', async () => {
  const { tree } = await mountPage()
  const text = textOf(tree).join(' ')
  assert.doesNotMatch(text, /结算中/)
  // The local label and the repository note are gone from the model, so no
  // control and no heading may mention them again.
  assert.doesNotMatch(text, /账号标签/)
  assert.doesNotMatch(text, /仓库/)
})
