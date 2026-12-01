/**
 * Check that every class the page renders is styled, and every rule it ships is
 * used.
 *
 * The stylesheet is one template literal inside `client.js` and the markup is
 * built with `div('cbcr-x', …)` calls, so a mistyped class name costs no error —
 * the element simply renders unstyled. This pairs the two, ignoring the
 * keyframe names that only the stylesheet itself refers to.
 *
 * @module dsh-cbn-credits/scripts/check-classes
 */

import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

// The stylesheet is the template literal assigned to CSS. It is a template
// literal, so a backtick anywhere inside it — including in a CSS comment —
// terminates it early and turns the rest of the file into a syntax error. That
// costs the whole page, and it is worth failing here by name instead.
const cssStart = source.indexOf('const CSS = `')
const cssEnd = source.indexOf('\n`\n', cssStart)
if (cssStart < 0 || cssEnd < 0) throw new Error('the stylesheet is not where this check expects it')
// Skip the opening backtick itself; anything after it would end the literal.
const cssBody = cssStart + 'const CSS = `'.length
const css = source.slice(cssBody, cssEnd)
const stray = css.indexOf('`')
if (stray >= 0) {
  const line = css.slice(0, stray).split('\n').length
  throw new Error(`the stylesheet contains a backtick at stylesheet line ${line}; it would end the template literal early`)
}
const markup = source.slice(0, cssStart) + source.slice(cssEnd)

/** @type {Set<string>} every class the stylesheet defines. */
const defined = new Set()
for (const match of css.matchAll(/\.(cbcr-[A-Za-z0-9_-]+)/g)) defined.add(match[1])

/** @type {Set<string>} every keyframe name, which is not a class. */
const keyframes = new Set()
for (const match of css.matchAll(/@keyframes\s+(cbcr-[A-Za-z0-9_-]+)/g)) keyframes.add(match[1])

/** @type {Set<string>} every class the markup names, in any quoting form. */
const used = new Set()
for (const match of markup.matchAll(/\b(cbcr-[A-Za-z0-9_-]+)/g)) used.add(match[1])
for (const name of keyframes) used.delete(name)

const missing = [...used].filter(name => !defined.has(name)).sort()
const unused = [...defined].filter(name => !used.has(name)).sort()

let failed = false
if (missing.length > 0) {
  failed = true
  console.error(`rendered but never styled: ${missing.join(', ')}`)
}
if (unused.length > 0) {
  failed = true
  console.error(`styled but never rendered: ${unused.join(', ')}`)
}
if (failed) process.exit(1)
console.log(`classes ok: ${defined.size} defined, all rendered`)
