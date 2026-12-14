import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'

// Classes that do not exist in tailwind.config.js (or are not defined anywhere) generate no CSS,
// so they silently do nothing. This guard keeps them from creeping back in.
const DEAD_TOKENS = ['font-display', 'accent-cyan', 'near-black', 'charcoal']

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (['.jsx', '.js'].includes(extname(full))) out.push(full)
  }
  return out
}

describe('design tokens', () => {
  it('does not use class names that generate no CSS', () => {
    const files = [...walk('app'), ...walk('components'), ...walk('lib')]
    const hits = []
    for (const file of files) {
      const src = readFileSync(file, 'utf8')
      for (const token of DEAD_TOKENS) {
        if (src.includes(token)) hits.push(`${file}: ${token}`)
      }
    }
    expect(hits).toEqual([])
  })
})
