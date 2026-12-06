import { describe, expect, it } from 'vitest'
import { defaultProfile, PROFILE_NAME_MAX, validateEmail, validateNewPassword, validateProfile } from './profile'

describe('profiles', () => {
  it('accepts a trimmed name with a known avatar and colour', () => {
    expect(validateProfile({ displayName: '  Ana ', avatar: 'fox', color: 'mint' }))
      .toEqual({ ok: true, profile: { displayName: 'Ana', avatar: 'fox', color: 'mint' } })
  })

  it('rejects empty or too long names', () => {
    expect(validateProfile({ displayName: '   ', avatar: 'fox', color: 'mint' })).toEqual({ ok: false, error: 'name-empty' })
    expect(validateProfile({ displayName: 'a'.repeat(PROFILE_NAME_MAX + 1), avatar: 'fox', color: 'mint' }))
      .toEqual({ ok: false, error: 'name-too-long' })
  })

  it('rejects avatars and colours outside the predefined lists', () => {
    expect(validateProfile({ displayName: 'Ana', avatar: 'dragon', color: 'mint' })).toEqual({ ok: false, error: 'invalid-avatar' })
    expect(validateProfile({ displayName: 'Ana', avatar: 'fox', color: '#ff0000' })).toEqual({ ok: false, error: 'invalid-color' })
  })

  it('starts a new account with the guest name it already used', () => {
    expect(defaultProfile(' Ana ')).toEqual({ displayName: 'Ana', avatar: 'spade', color: 'yellow' })
  })
})

describe('credentials', () => {
  it('checks the email shape', () => {
    expect(validateEmail(' Ana@Example.com ')).toBeNull()
    expect(validateEmail('ana@example')).toBe('email-invalid')
    expect(validateEmail('ana example.com')).toBe('email-invalid')
  })

  it('requires a long enough password typed twice', () => {
    expect(validateNewPassword('corta', 'corta')).toBe('password-short')
    expect(validateNewPassword('contraseña1', 'contraseña2')).toBe('password-mismatch')
    expect(validateNewPassword('contraseña1', 'contraseña1')).toBeNull()
  })
})
