/** Avatares predefinidos. Los mismos identificadores que admite la tabla `profiles`. */
export const PROFILE_AVATARS = ['spade', 'heart', 'diamond', 'club', 'joker', 'crown', 'star', 'moon', 'fox', 'owl', 'cat', 'frog'] as const
export type ProfileAvatar = typeof PROFILE_AVATARS[number]

/** Colores de jugador. Los mismos identificadores que admite la tabla `profiles`. */
export const PROFILE_COLORS = ['yellow', 'coral', 'lilac', 'mint', 'sky', 'rose', 'orange', 'lime'] as const
export type ProfileColor = typeof PROFILE_COLORS[number]

export const PROFILE_NAME_MAX = 24
export const PASSWORD_MIN = 8

export type Profile = {
  displayName: string
  avatar: ProfileAvatar
  color: ProfileColor
  /** Foto subida por el jugador; si la hay, se muestra en lugar del avatar predefinido. */
  photoUrl?: string | null
}

export type ProfileError = 'name-empty' | 'name-too-long' | 'invalid-avatar' | 'invalid-color'

export type ProfileResult =
  | { ok: true; profile: Profile }
  | { ok: false; error: ProfileError }

export function isProfileAvatar(value: unknown): value is ProfileAvatar {
  return typeof value === 'string' && (PROFILE_AVATARS as readonly string[]).includes(value)
}

export function isProfileColor(value: unknown): value is ProfileColor {
  return typeof value === 'string' && (PROFILE_COLORS as readonly string[]).includes(value)
}

/** Perfil inicial de una cuenta nueva: el nombre que ya usaba como invitado, si lo tenía. */
export function defaultProfile(name = ''): Profile {
  return { displayName: name.trim().slice(0, PROFILE_NAME_MAX), avatar: 'spade', color: 'yellow' }
}

export function validateProfile(draft: { displayName: string; avatar: string; color: string }): ProfileResult {
  const displayName = draft.displayName.trim()
  if (!displayName) return { ok: false, error: 'name-empty' }
  if (displayName.length > PROFILE_NAME_MAX) return { ok: false, error: 'name-too-long' }
  if (!isProfileAvatar(draft.avatar)) return { ok: false, error: 'invalid-avatar' }
  if (!isProfileColor(draft.color)) return { ok: false, error: 'invalid-color' }
  return { ok: true, profile: { displayName, avatar: draft.avatar, color: draft.color } }
}

export type CredentialsError = 'email-invalid' | 'password-short' | 'password-mismatch'

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Comprobación mínima antes de llamar a Supabase, que hace la validación definitiva. */
export function validateEmail(email: string): CredentialsError | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email)) ? null : 'email-invalid'
}

export function validateNewPassword(password: string, confirmation: string): CredentialsError | null {
  if (password.length < PASSWORD_MIN) return 'password-short'
  if (password !== confirmation) return 'password-mismatch'
  return null
}
