/**
 * Check that every theme token the page uses is defined by the shipped theme.
 *
 * A renamed or invented `--dsw-*` token does not throw: the declaration is
 * dropped and the element falls back to something the theme never intended. The
 * shipped theme package is the authority, so this reads its stylesheets and
 * compares.
 *
 * The theme package lives inside the DSH installation, not in this repository,
 * so the check is skipped unless `DSH_THEME_ROOT` or the default Desktop path
 * is readable.
 *
 * @module dsh-cbn-credits/scripts/check-theme
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const DEFAULT_ROOT = 'D:/Program Files/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/src/styles'
const root = process.env.DSH_THEME_ROOT ?? DEFAULT_ROOT

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

/** @type {Set<string>} every token the page references. */
const wanted = new Set()
for (const match of source.matchAll(/var\((--dsw-[A-Za-z0-9-]+)/g)) wanted.add(match[1])
// Tokens with a fallback still need a definition to be meaningful, but a
// fallback is a deliberate degrade: report it separately.
const withFallback = new Set()
for (const match of source.matchAll(/var\((--dsw-[A-Za-z0-9-]+),\s*[^)]+\)/g)) withFallback.add(match[1])

if (!existsSync(root)) {
  console.log(`theme check skipped: ${root} is not readable here`)
  process.exit(0)
}

/** @type {Set<string>} every token the shipped theme defines. */
const defined = new Set()
for (const entry of readdirSync(root)) {
  if (!entry.endsWith('.css')) continue
  const css = readFileSync(join(root, entry), 'utf8')
  for (const match of css.matchAll(/(--d(?:sw|s|sh)-[A-Za-z0-9-]+)\s*:/g)) defined.add(match[1])
}

const missing = [...wanted].filter(token => !defined.has(token)).sort()

if (missing.length > 0) {
  // A fallback is how a page survives a token that moved, so a missing token
  // with one is a warning; a missing token without one is a defect.
  const unguarded = missing.filter(token => !withFallback.has(token))
  if (unguarded.length > 0) {
    console.error(`undefined theme token without a fallback: ${unguarded.join(', ')}`)
    process.exit(1)
  }
  console.log(`theme ok with fallbacks: ${missing.join(', ')}`)
  process.exit(0)
}
console.log(`theme ok: ${wanted.size} tokens, all defined by the shipped theme`)
