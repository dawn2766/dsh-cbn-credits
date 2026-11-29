/**
 * Check the two dictionaries in `client.js` for key parity.
 *
 * The page ships one `zh` and one `en` object literal. A key present in one and
 * missing from the other silently renders as its own name at runtime, which no
 * type checker catches in a plain-JavaScript bundle, so this reads both
 * literals out of the source and compares them.
 *
 * @module dsh-cbn-credits/scripts/check-locales
 */

import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

/**
 * Extract one dictionary literal.
 * @param {string} name - binding name (`zh` or `en`).
 * @returns {string[]} the keys it defines.
 */
function keysOf(name) {
  const start = source.indexOf(`const ${name} = {`)
  if (start < 0) throw new Error(`dictionary ${name} not found`)
  // The closing brace is the first line that is exactly `}` or `    }` after start.
  const end = source.indexOf('\n    }', start)
  if (end < 0) throw new Error(`dictionary ${name} is not closed`)
  const body = source.slice(source.indexOf('{', start) + 1, end)
  const keys = []
  for (const match of body.matchAll(/(?:^|\n)\s{6}([A-Za-z0-9_]+):/g)) keys.push(match[1])
  return keys
}

const zh = keysOf('zh')
const en = keysOf('en')

const missingInEn = zh.filter(key => !en.includes(key))
const missingInZh = en.filter(key => !zh.includes(key))
const duplicates = zh.filter((key, index) => zh.indexOf(key) !== index)

let failed = false
if (duplicates.length > 0) {
  failed = true
  console.error(`duplicate zh keys: ${duplicates.join(', ')}`)
}
if (missingInEn.length > 0) {
  failed = true
  console.error(`missing in en: ${missingInEn.join(', ')}`)
}
if (missingInZh.length > 0) {
  failed = true
  console.error(`missing in zh: ${missingInZh.join(', ')}`)
}
if (failed) process.exit(1)

console.log(`locale parity ok: ${zh.length} keys in both dictionaries`)
