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

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

/**
 * The theme package's stylesheets, when this machine can read them.
 *
 * The installation differs per platform and per install path, so the check tries
 * the running installation's own anchor first (`DSH_INSTALL_DIR`, which Desktop
 * sets) and only then the explicit override and the historical default.
 * @returns {string | undefined} the stylesheet directory, when readable.
 */
function themeRoot() {
  const candidates = [
    process.env.DSH_THEME_ROOT,
    process.env.DSH_INSTALL_DIR === undefined
      ? undefined
      // `DSH_INSTALL_DIR` is the CLI package, whose siblings are the other
      // `@deepseek-ai` packages.
      : resolve(process.env.DSH_INSTALL_DIR, '..', 'dsh-client-ui-theme', 'src', 'styles'),
    'D:/Program Files/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/src/styles',
  ]
  return candidates.find(candidate => candidate !== undefined && existsSync(candidate))
}

const root = themeRoot()

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

/** @type {Set<string>} every token the page references. */
const wanted = new Set()
for (const match of source.matchAll(/var\((--dsw-[A-Za-z0-9-]+)/g)) wanted.add(match[1])
// Tokens with a fallback still need a definition to be meaningful, but a
// fallback is a deliberate degrade: report it separately.
const withFallback = new Set()
for (const match of source.matchAll(/var\((--dsw-[A-Za-z0-9-]+),\s*[^)]+\)/g)) withFallback.add(match[1])

if (root === undefined) {
  // Desktop keeps its packages inside `app.asar`, which a plain `node` cannot
  // read. Point DSH_THEME_ROOT at an unpacked theme package to run this check;
  // skipping is honest, silently passing would not be.
  console.log('theme check skipped: no readable theme package (set DSH_THEME_ROOT)')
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
