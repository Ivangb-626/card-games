import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Una Edge Function que importa un nombre que el módulo compartido no exporta no arranca (error 503 al desplegarla).
const root = join(__dirname, '..', 'supabase', 'functions')

function exportedNames(source: string): Set<string> {
  const names = new Set<string>()
  for (const match of source.matchAll(/export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|function\*?|class|type|interface|enum)\s+([A-Za-z0-9_$]+)/g)) names.add(match[1])
  for (const match of source.matchAll(/export\s*\{([^}]*)\}/g)) for (const part of match[1].split(',')) { const name = part.trim().split(/\s+as\s+/).pop(); if (name) names.add(name) }
  return names
}

describe('imports de las Edge Functions', () => {
  const functions = readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name !== '_shared' && existsSync(join(root, entry.name, 'index.ts')))
  it.each(functions.map((entry) => entry.name))('%s importa solo nombres que existen', (name) => {
    const source = readFileSync(join(root, name, 'index.ts'), 'utf8')
    for (const match of source.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'(\.\.\/_shared\/[^']+)'/g)) {
      const target = join(root, match[2].replace('../', ''))
      expect(existsSync(target), `${name}: falta ${match[2]}`).toBe(true)
      const available = exportedNames(readFileSync(target, 'utf8'))
      for (const part of match[1].split(',')) {
        const imported = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]
        if (imported) expect(available.has(imported), `${name}: ${match[2]} no exporta ${imported}`).toBe(true)
      }
    }
  })
})
