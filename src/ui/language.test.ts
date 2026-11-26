import { describe, expect, it } from 'vitest'
import { resolveInitialLanguage } from './language'

describe('resolveInitialLanguage', () => {
  it('prefers the language saved on the device', () => {
    expect(resolveInitialLanguage('en', ['es-ES'])).toBe('en')
  })

  it('ignores an unknown saved value and uses the browser languages', () => {
    expect(resolveInitialLanguage('fr', ['en-GB', 'es'])).toBe('en')
  })

  it('uses the first supported browser language', () => {
    expect(resolveInitialLanguage(null, ['fr-FR', 'ES-mx', 'en'])).toBe('es')
  })

  it('falls back to Spanish', () => {
    expect(resolveInitialLanguage(null, ['de-DE'])).toBe('es')
    expect(resolveInitialLanguage(null, [])).toBe('es')
  })
})
