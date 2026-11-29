/**
 * Minimal YAML subset reader for the credentials harness.
 *
 * The harness must run under an ordinary Node runtime, where the DSH
 * installation's `yaml` package is only reachable inside `app.asar`. Rather
 * than unpack the archive, this reads exactly the block-style YAML the
 * credential store writes: nested mappings, `- ` list items, and single- or
 * double-quoted or plain scalars. It is deliberately strict — anything outside
 * that shape throws instead of guessing — because its one job is to prove the
 * file the plugin wrote is structurally what the store expects.
 *
 * @module test/mini-yaml
 */

/**
 * Strip a trailing `# comment` that is not inside quotes.
 * @param {string} text - one line's value part.
 * @returns {string} the value without the comment.
 */
function stripComment(text) {
  let quote
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quote !== undefined) {
      if (char === quote) {
        if (quote === "'" && text[index + 1] === "'") { index += 1; continue }
        quote = undefined
      }
      continue
    }
    if (char === "'" || char === '"') { quote = char; continue }
    if (char === '#' && (index === 0 || /\s/.test(text[index - 1]))) return text.slice(0, index)
  }
  return text
}

/**
 * Read one scalar.
 * @param {string} raw - the value text.
 * @returns {unknown} the decoded scalar.
 */
function scalar(raw) {
  const text = stripComment(raw).trim()
  if (text === '') return null
  if (text === 'null' || text === '~') return null
  if (text === 'true') return true
  if (text === 'false') return false
  if (/^-?\d+$/.test(text)) return Number(text)
  if (text.length >= 2 && text[0] === "'" && text[text.length - 1] === "'") {
    return text.slice(1, -1).replace(/''/g, "'")
  }
  if (text.length >= 2 && text[0] === '"' && text[text.length - 1] === '"') {
    return text.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\')
  }
  return text
}

/**
 * Parse the document into nested objects and arrays.
 * @param {string} source - full document text.
 * @returns {unknown} the parsed root value.
 * @throws {Error} on indentation or shape this reader does not cover.
 */
export function parse(source) {
  /** @type {Array<{ indent: number, value: any, kind: 'map' | 'list' }>} */
  const stack = []
  let root
  const lines = source.split(/\r?\n/)

  /** @returns {{ indent: number, value: any, kind: 'map' | 'list' }} the current container. */
  const top = () => stack[stack.length - 1]

  /** Attach a finished child to its parent. */
  const attach = (key, value) => {
    if (stack.length === 0) { root = value; return }
    const parent = top()
    if (parent.kind === 'list') parent.value.push(value)
    else parent.value[key] = value
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    if (trimmed === '---' || trimmed === '...') continue
    const indent = line.length - line.trimStart().length
    if (indent % 2 !== 0) throw new Error(`line ${index + 1}: odd indentation ${indent}`)

    while (stack.length > 0 && top().indent > indent) stack.pop()
    if (stack.length > 0 && top().indent === indent && top().kind === 'map' && trimmed.startsWith('- ')) {
      // A list item at the same indent as its parent mapping key: the parent
      // parse already pushed a list container, so this is unreachable.
      throw new Error(`line ${index + 1}: unexpected list item`)
    }

    if (trimmed.startsWith('- ') || trimmed === '-') {
      const parent = stack.length > 0 ? top() : undefined
      if (parent === undefined || parent.kind !== 'list' || parent.indent !== indent) {
        throw new Error(`line ${index + 1}: list item outside a list`)
      }
      const rest = trimmed.slice(1).trim()
      if (rest === '') {
        const item = {}
        parent.value.push(item)
        stack.push({ indent: indent + 2, value: item, kind: 'map' })
        continue
      }
      const colon = rest.indexOf(':')
      if (colon > 0 && !/^['"]/.test(rest)) {
        const item = {}
        const key = rest.slice(0, colon).trim()
        const valueText = rest.slice(colon + 1).trim()
        parent.value.push(item)
        if (valueText === '') {
          const child = {}
          item[key] = child
          stack.push({ indent: indent + 2, value: item, kind: 'map' })
          stack.push({ indent: indent + 4, value: child, kind: 'map' })
        } else {
          item[key] = scalar(valueText)
          stack.push({ indent: indent + 2, value: item, kind: 'map' })
        }
        continue
      }
      parent.value.push(scalar(rest))
      continue
    }

    const colon = trimmed.indexOf(':')
    if (colon <= 0) throw new Error(`line ${index + 1}: no key`)
    const key = trimmed.slice(0, colon).trim()
    const valueText = trimmed.slice(colon + 1).trim()
    const parent = stack.length > 0 ? top() : undefined
    if (parent !== undefined && parent.indent !== indent) {
      throw new Error(`line ${index + 1}: indent ${indent} does not match parent ${parent.indent}`)
    }
    const container = parent !== undefined && parent.indent === indent ? parent : undefined
    if (valueText === '') {
      // Either a nested mapping or a list, decided by the next significant line.
      let next = index + 1
      while (next < lines.length) {
        const probe = lines[next].trim()
        if (probe !== '' && !probe.startsWith('#')) break
        next += 1
      }
      const nextLine = next < lines.length ? lines[next] : ''
      const nextIndent = nextLine.length - nextLine.trimStart().length
      const isList = nextLine.trim().startsWith('- ') && nextIndent > indent
      const child = isList ? [] : {}
      const targetKind = isList ? 'list' : 'map'
      if (container === undefined) {
        root = child
        stack.push({ indent: indent + 2, value: child, kind: targetKind })
      } else {
        container.value[key] = child
        stack.push({ indent: indent + 2, value: child, kind: targetKind })
      }
      continue
    }
    if (container === undefined) {
      root = {}
      stack.push({ indent, value: root, kind: 'map' })
      root[key] = scalar(valueText)
    } else {
      container.value[key] = scalar(valueText)
    }
  }
  return root
}
