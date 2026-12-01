/**
 * Harness for rendering the browser half's React tree without a browser.
 *
 * There is no browser control on this machine, so the page — the part a
 * screenshot would verify — is checked structurally instead: the bundle is
 * loaded through a stand-in module loader, rendered against a minimal hooks
 * runtime, and the resulting element tree is asserted on.
 *
 * The runtime covers exactly the hooks `client.js` uses. Each component render
 * path keeps its own hook slots; effects are keyed by path and slot, run only
 * when their dependencies change, and their cleanups run before they re-run.
 * Rendering repeats until no state change is left, letting pending promises
 * (the page's mount read) land in between. Layout, CSS and real focus are not
 * simulated.
 *
 * @module test/harness-view
 */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

/** A minimal hooks runtime: one slot array per component render path. */
export function makeRuntime() {
  /** @type {Map<string, any[]>} */
  const store = new Map()
  /** @type {{ path: string, cursor: number, slots: any[] } | undefined} */
  let active
  /** @type {Map<string, { deps: unknown[] | undefined, run: () => unknown }>} */
  const effects = new Map()
  /** @type {Map<string, () => void>} */
  const cleanups = new Map()
  /** @type {string[]} effect ids registered during the pass being rendered */
  let scheduled = []
  let dirty = false

  /** @returns {number} the next slot index for the component being rendered. */
  const nextSlot = () => {
    const index = active.cursor
    active.cursor += 1
    return index
  }

  /**
   * Whether one dependency list differs from another.
   * @param {unknown[]} [previous] - deps from the earlier render.
   * @param {unknown[]} [next] - deps from this render.
   * @returns {boolean} whether the hook must recompute.
   */
  function changed(previous, next) {
    // An omitted list means "every render", exactly as in React.
    if (previous === undefined || next === undefined) return true
    if (previous.length !== next.length) return true
    return previous.some((value, position) => !Object.is(value, next[position]))
  }

  /**
   * Register an effect, remembering it only when its dependencies changed.
   * @param {() => unknown} callback - effect body.
   * @param {unknown[]} [deps] - dependency list.
   */
  function remember(callback, deps) {
    const index = nextSlot()
    const id = `${active.path}#${index}`
    const previous = effects.get(id)
    if (previous !== undefined && !changed(previous.deps, deps)) return
    effects.set(id, { deps, run: callback })
    scheduled.push(id)
  }

  const React = {
    createElement(type, props, ...children) {
      const flat = children.length === 0 ? undefined
        : children.length === 1 ? children[0]
          : children
      return { type, props: { ...(props ?? {}), ...(flat === undefined ? {} : { children: flat }) } }
    },
    Fragment: 'fragment',
    useState(initial) {
      const index = nextSlot()
      const slots = active.slots
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial
      return [slots[index], value => {
        const next = typeof value === 'function' ? value(slots[index]) : value
        if (Object.is(next, slots[index])) return
        slots[index] = next
        dirty = true
      }]
    },
    useRef(initial) {
      const index = nextSlot()
      if (!(index in active.slots)) active.slots[index] = { current: initial }
      return active.slots[index]
    },
    useEffect: remember,
    useLayoutEffect: remember,
    // Deps are compared here for the same reason React does: a stale closure is
    // a real bug, and a harness that hands back the first closure forever cannot
    // show it. An effect whose deps never change also never re-runs, so getting
    // this wrong hides whole classes of defect rather than failing loudly.
    useCallback(callback, deps) {
      const index = nextSlot()
      if (!(index in active.slots) || changed(active.slots[index].deps, deps)) {
        active.slots[index] = { deps, value: callback }
      }
      return active.slots[index].value
    },
    useMemo(factory, deps) {
      const index = nextSlot()
      if (!(index in active.slots) || changed(active.slots[index].deps, deps)) {
        active.slots[index] = { deps, value: factory() }
      }
      return active.slots[index].value
    },
    useId() {
      const index = nextSlot()
      if (!(index in active.slots)) active.slots[index] = `id${active.path.replace(/[^a-z0-9]/gi, '')}${index}`
      return active.slots[index]
    },
  }

  /**
   * Expand function components into host elements.
   * @param {unknown} element - element, array or leaf.
   * @param {string} path - render path.
   * @returns {unknown} the expanded tree.
   */
  function expand(element, path) {
    if (element === null || element === undefined || element === false || element === true) return null
    if (Array.isArray(element)) return element.map((child, index) => expand(child, `${path}.${index}`))
    if (typeof element !== 'object') return element
    const { type, props } = element
    if (typeof type === 'function') {
      const slots = store.get(path) ?? []
      store.set(path, slots)
      const previous = active
      active = { path, cursor: 0, slots }
      let output
      try {
        output = type(props)
      } finally {
        active = previous
      }
      return expand(output, `${path}/o`)
    }
    const children = props.children
    return {
      type,
      props,
      children: children === undefined
        ? []
        : (Array.isArray(children) ? children : [children])
          .map((child, index) => expand(child, `${path}.${index}`))
          .filter(child => child !== null),
    }
  }

  /**
   * Render a root component until the tree settles.
   *
   * State changes schedule another pass, and each pass yields to the event loop
   * so a resolved `fetch` can deliver its state update before the runtime
   * decides nothing is left to do.
   *
   * @param {Function} component - root component.
   * @param {Record<string, any>} props - root props.
   * @returns {Promise<unknown>} the settled tree.
   */
  async function mount(component, props) {
    let tree
    for (let pass = 0; pass < 40; pass += 1) {
      dirty = false
      scheduled = []
      tree = expand({ type: component, props: props ?? {} }, 'root')
      // Clean up effects whose dependencies changed, then run the new ones.
      for (const id of scheduled) {
        const cleanup = cleanups.get(id)
        if (cleanup !== undefined) {
          cleanups.delete(id)
          cleanup()
        }
      }
      for (const id of scheduled) {
        const entry = effects.get(id)
        const cleanup = entry.run()
        if (typeof cleanup === 'function') cleanups.set(id, cleanup)
      }
      await new Promise(resolve => setImmediate(resolve))
      if (!dirty) return tree
    }
    throw new Error('the tree never settled: an effect keeps marking it dirty')
  }

  return { React, mount }
}

/**
 * Load `client.js` and pull out what it registers.
 *
 * `fetch` is stubbed for the call: the page reads its account list on mount, so
 * a render without one would leave the page in its loading state.
 *
 * @param {(body: Record<string, any>) => Promise<Record<string, any>>} respond - Host route stub.
 * @returns {Promise<{
 *   section: Function,
 *   icon: Function,
 *   runtime: ReturnType<typeof makeRuntime>,
 *   calls: Array<Record<string, any>>,
 *   dictionaries: Record<string, Record<string, string>>,
 *   injected: Record<string, any>,
 * }>} the registered components, the route calls made, the copy, and the injected faces.
 */
export async function loadBundle(respond) {
  const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  const style = { setAttribute() {}, remove() {}, textContent: '' }
  const document = {
    head: { appendChild() {} },
    documentElement: { appendChild() {} },
    body: {},
    createElement() { return style },
    querySelectorAll() { return [] },
    addEventListener() {},
    removeEventListener() {},
    activeElement: null,
  }
  // The bundle is a classic script that hands its registration to the page's
  // module loader. Turning that one call into a `return` makes the file
  // evaluate to the registration instead, so the factory can be driven here.
  const body = source.replace('window.__ModuleLoader__.load(', 'return (')
  // eslint-disable-next-line no-new-func
  const run = new Function('window', 'document', body)
  const registration = run({ __ModuleLoader__: { load() {} } }, document)
  assert.ok(registration !== undefined, 'client.js registered nothing')

  /** @type {Array<Record<string, any>>} */
  const calls = []
  globalThis.fetch = async (_url, init) => {
    const request = JSON.parse(init.body)
    calls.push(request)
    const payload = await respond(request)
    // A stub answers a body, which the harness delivers as a 200. A stub that
    // needs to model a refusal answers `{ status, body }` instead, so the page's
    // own reading of a non-2xx answer is exercised rather than assumed.
    if (payload !== null && typeof payload === 'object' && typeof payload.status === 'number') {
      return { ok: false, status: payload.status, json: async () => payload.body }
    }
    return { ok: true, status: 200, json: async () => payload }
  }

  const runtime = makeRuntime()
  let section
  let icon
  /** @type {Record<string, any>} the props the registration injects into its component */
  let injected = {}
  /** @type {Record<string, Record<string, string>>} */
  const dictionaries = {}
  const ctx = {
    effect(callback) { callback() },
    locale: {
      register(_namespace, dicts) {
        // Keep the real copy: the page reads rendered text, so a translator
        // that echoed keys would hide exactly what these tests check.
        Object.assign(dictionaries, dicts)
        return () => {}
      },
      bind: () => key => dictionaries.zh?.[key] ?? key,
    },
    slots: {
      inject(_key, callback) { callback(); return () => {} },
      register(options, component) {
        if (options.name === 'settings.section') {
          section = component
          injected = typeof options.inject === 'function' ? options.inject() : {}
        }
        if (options.name === 'settings.section.icon') icon = component
        return () => {}
      },
    },
  }
  const require = specifier => {
    if (specifier === 'react') return runtime.React
    if (specifier === 'react-dom') return { createPortal: element => element }
    throw new Error(`unexpected require ${specifier}`)
  }
  registration.factory(require).apply(ctx)
  assert.equal(typeof section, 'function', 'no settings section was registered')
  return { section, icon, runtime, calls, dictionaries, injected }
}

/**
 * @param {unknown} node - expanded tree node.
 * @returns {string[]} every text leaf.
 */
export function textOf(node) {
  if (node === null || node === undefined) return []
  if (typeof node === 'string') return [String(node)]
  if (typeof node === 'number') return [String(node)]
  if (Array.isArray(node)) return node.flatMap(textOf)
  if (typeof node !== 'object') return []
  return node.children.flatMap(textOf)
}

/**
 * @param {unknown} node - expanded tree.
 * @returns {Array<Record<string, any>>} every host element, depth first.
 */
export function elementsOf(node) {
  if (node === null || node === undefined || typeof node !== 'object') return []
  if (Array.isArray(node)) return node.flatMap(elementsOf)
  return [node, ...node.children.flatMap(elementsOf)]
}

/**
 * @param {unknown} tree - expanded tree.
 * @param {(element: Record<string, any>) => boolean} predicate - match test.
 * @returns {Record<string, any> | undefined} the first match.
 */
export const find = (tree, predicate) => elementsOf(tree).find(predicate)

/**
 * @param {unknown} tree - expanded tree.
 * @param {string} label - exact button text.
 * @returns {Record<string, any> | undefined} the matching button.
 */
export const button = (tree, label) => find(
  tree,
  element => element.type === 'button' && textOf(element).join('').trim() === label,
)

/**
 * @param {unknown} tree - expanded tree.
 * @param {string} role - the role to match.
 * @returns {Record<string, any> | undefined} the first element with that role.
 */
export const byRole = (tree, role) => find(tree, element => element.props.role === role)

/**
 * Press an element the way React would, with the element as `currentTarget`.
 *
 * Handlers on this page take the event (they hand `currentTarget` to the dialog
 * as the place focus returns to), so a bare `onClick()` would not exercise the
 * same path a user's press does.
 *
 * @param {Record<string, any> | undefined} element - the control to press.
 * @returns {void}
 */
export function press(element) {
  assert.ok(element !== undefined, 'nothing to press')
  element.props.onClick?.({ currentTarget: element })
}

/**
 * Type into an input the way React would.
 * @param {Record<string, any> | undefined} element - the input.
 * @param {string} value - the new value.
 * @returns {void}
 */
export function type(element, value) {
  assert.ok(element !== undefined, 'nothing to type into')
  element.props.onChange?.({ target: { value } })
}
