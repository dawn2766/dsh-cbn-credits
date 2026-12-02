/**
 * Check that every theme token the page uses is defined by the shipped theme.
 *
 * A renamed or invented `--dsw-*` token does not throw: the declaration is
 * dropped and the element falls back to something the theme never intended. The
 * shipped theme package is the authority, so this reads its stylesheets and
 * compares.
 *
 * The theme package lives inside the DSH installation, not in this repository.
 * A packaged Desktop install keeps it inside `app.asar`, whose files plain
 * `node` cannot open — so this reads the archive's own directory header and
 * takes the stylesheets straight out of it, no unpacking and no dependency.
 * `DSH_THEME_ROOT` still overrides the location when the install is somewhere
 * this cannot derive.
 *
 * @module dsh-cnb-credits/scripts/check-theme
 */

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

/** The theme package's stylesheet directory, below whichever root holds it. */
const THEME_PATH = ['dsh', 'node_modules', '@deepseek-ai', 'dsh-client-ui-theme', 'src', 'styles']

/**
 * Read one file out of an Electron `app.asar`.
 *
 * The archive is an 8-byte pickle header, a `uint32` header size, then a JSON
 * directory whose `offset` fields are relative to the end of that directory.
 * @param {string} archive - path to `app.asar`.
 * @param {string[]} path - path segments inside the archive.
 * @returns {Buffer} the file's bytes.
 * @throws {Error} when the path is absent or stored unpacked.
 */
function readArchiveFile(archive, path) {
  const buffer = readFileSync(archive)
  const headerSize = buffer.readUInt32LE(12)
  const directory = JSON.parse(buffer.subarray(16, 16 + headerSize).toString('utf8'))
  const base = 8 + headerSize
  let node = directory
  for (const segment of path) {
    node = node?.files?.[segment]
    if (node === undefined) throw new Error(`not in the archive: ${path.join('/')}`)
  }
  if (node.unpacked === true) throw new Error(`stored unpacked: ${path.join('/')}`)
  const start = base + Number(node.offset)
  return buffer.subarray(start, start + node.size)
}

/**
 * Every `app.asar` an install might be holding, outermost first.
 *
 * `DSH_INSTALL_DIR` points *inside* the archive when Desktop is packaged (its
 * path contains `…/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh`), so the
 * archive is found by walking that path back to the `resources` directory rather
 * than by assuming where the executable lives.
 * @returns {string[]} candidate archive paths.
 */
function archiveCandidates() {
  /** @type {string[]} */
  const found = []
  const install = process.env.DSH_INSTALL_DIR
  if (install !== undefined) {
    let directory = resolve(install)
    for (;;) {
      for (const name of ['app.asar', join('resources', 'app.asar')]) {
        const candidate = resolve(directory, name)
        if (existsSync(candidate) && candidate.endsWith('.asar')) found.push(candidate)
      }
      const parent = resolve(directory, '..')
      if (parent === directory) break
      directory = parent
    }
  }
  found.push(resolve(process.execPath, '..', '..', 'resources', 'app.asar'))
  return [...new Set(found)]
}

/**
 * The theme's stylesheets, as name → text, when this machine can read them.
 *
 * The installation differs per platform and per install path, so the check
 * derives the candidates instead of naming one: the explicit override, the
 * running installation's anchor (`DSH_INSTALL_DIR`, which Desktop sets), and the
 * `resources` directory beside the executable running this check.
 * @returns {Map<string, string> | undefined} the stylesheets, when readable.
 */
function themeStyles() {
  if (process.env.DSH_THEME_ROOT !== undefined) {
    const root = process.env.DSH_THEME_ROOT
    if (!existsSync(root)) return undefined
    const styles = new Map()
    for (const entry of readdirSync(root)) {
      if (entry.endsWith('.css')) styles.set(entry, readFileSync(join(root, entry), 'utf8'))
    }
    return styles.size === 0 ? undefined : styles
  }
  // An unpacked install keeps the package on disk beside its siblings.
  const unpacked = [
    process.env.DSH_INSTALL_DIR === undefined
      ? undefined
      // `DSH_INSTALL_DIR` is the CLI package, whose siblings are the other
      // `@deepseek-ai` packages.
      : resolve(process.env.DSH_INSTALL_DIR, '..', 'dsh-client-ui-theme', 'src', 'styles'),
    resolve(process.execPath, '..', '..', 'resources', ...THEME_PATH),
  ].find(candidate => candidate !== undefined && existsSync(candidate))
  if (unpacked !== undefined) {
    const styles = new Map()
    for (const entry of readdirSync(unpacked)) {
      if (entry.endsWith('.css')) styles.set(entry, readFileSync(join(unpacked, entry), 'utf8'))
    }
    return styles.size === 0 ? undefined : styles
  }
  // The packaged layout: the same path inside the archive.
  for (const archive of archiveCandidates()) {
    if (!existsSync(archive)) continue
    const styles = new Map()
    try {
      const bytes = readFileSync(archive)
      const header = JSON.parse(bytes.subarray(16, 16 + bytes.readUInt32LE(12)).toString('utf8'))
      let node = header
      for (const segment of THEME_PATH) node = node?.files?.[segment]
      for (const name of Object.keys(node?.files ?? {})) {
        if (!name.endsWith('.css')) continue
        styles.set(name, readArchiveFile(archive, [...THEME_PATH, name]).toString('utf8'))
      }
    } catch {
      continue
    }
    if (styles.size > 0) return styles
  }
  return undefined
}

const styles = themeStyles()

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

/** @type {Set<string>} every token the page references. */
const wanted = new Set()
for (const match of source.matchAll(/var\((--dsw-[A-Za-z0-9-]+)/g)) wanted.add(match[1])
// Tokens with a fallback still need a definition to be meaningful, but a
// fallback is a deliberate degrade: report it separately.
const withFallback = new Set()
for (const match of source.matchAll(/var\((--dsw-[A-Za-z0-9-]+),\s*[^)]+\)/g)) withFallback.add(match[1])

if (styles === undefined) {
  // Skipping is honest; silently passing would not be. Point DSH_THEME_ROOT at
  // an unpacked theme package to run this check by hand.
  console.log('theme check skipped: no readable theme package (set DSH_THEME_ROOT)')
  process.exit(0)
}

/** @type {Set<string>} every token the shipped theme defines. */
const defined = new Set()
for (const css of styles.values()) {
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
