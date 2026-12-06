import { isProfileAvatar, isProfileColor, type Profile } from '../../domain/profile'

const STORAGE_KEY = 'card-games:account-profile'
const STORAGE_VERSION = 1

/** Copia local del perfil de la cuenta para mostrarlo al instante y sin conexión. */
export type CachedProfile = { userId: string; profile: Profile }

export function loadCachedProfile(): CachedProfile | null {
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY)
    if (!serialized) return null
    const saved = JSON.parse(serialized) as { version?: unknown; userId?: unknown; profile?: Partial<Profile> }
    const profile = saved.profile
    if (saved.version !== STORAGE_VERSION || typeof saved.userId !== 'string' || !profile) return null
    if (typeof profile.displayName !== 'string' || !isProfileAvatar(profile.avatar) || !isProfileColor(profile.color)) return null
    const photoUrl = typeof profile.photoUrl === 'string' ? profile.photoUrl : null
    return { userId: saved.userId, profile: { displayName: profile.displayName, avatar: profile.avatar, color: profile.color, photoUrl } }
  } catch {
    return null
  }
}

export function saveCachedProfile(cached: CachedProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, ...cached }))
  } catch {
    // Sin almacenamiento local el perfil se vuelve a pedir a Supabase.
  }
}

export function clearCachedProfile(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nada que limpiar.
  }
}
