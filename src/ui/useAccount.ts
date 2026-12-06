import { useCallback, useEffect, useState } from 'react'
import { defaultProfile, type Profile } from '../domain/profile'
import { clearCachedProfile, loadCachedProfile, saveCachedProfile } from '../infrastructure/storage/profileStorage'
import {
  getSignUpDisplayName,
  loadProfileFromSupabase,
  saveProfileInSupabase,
  subscribeToAccount,
  type AccountSnapshot,
} from '../infrastructure/supabase/accountRepository'

export type AccountState = AccountSnapshot | { kind: 'loading' }

/** Error con el que vuelve un enlace de correo caducado o ya usado (`#error_code=otp_expired`). */
function readLinkError(): string | null {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const code = hash.get('error_code') ?? hash.get('error')
  if (!code) return null
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  return code
}

/**
 * Cuenta del usuario y su perfil. El perfil se guarda también en el dispositivo para
 * mostrarlo sin conexión; al volver la red se toma el de Supabase.
 */
export function useAccount(guestName: string) {
  const [account, setAccount] = useState<AccountState>({ kind: 'loading' })
  const [recovering, setRecovering] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [linkError, setLinkError] = useState<string | null>(() => readLinkError())

  useEffect(() => {
    const unsubscribe = subscribeToAccount((next, recovery) => {
      setAccount(next)
      if (recovery) setRecovering(true)
    })
    if (!unsubscribe) setAccount({ kind: 'guest' })
    return () => unsubscribe?.()
  }, [])

  const userId = account.kind === 'signed-in' ? account.userId : null

  useEffect(() => {
    if (!userId) {
      setProfile(null)
      if (account.kind === 'guest') clearCachedProfile()
      return
    }
    const cached = loadCachedProfile()
    setProfile(cached?.userId === userId ? cached.profile : null)
    let cancelled = false
    void loadProfileFromSupabase(userId).then(async (result) => {
      if (cancelled || !result.ok) return
      let loaded = result.profile
      // Primera vez con la cuenta completa: se crea el perfil con el nombre que ya usaba.
      if (!loaded) {
        loaded = defaultProfile((await getSignUpDisplayName()) || guestName)
        if (!loaded.displayName || !(await saveProfileInSupabase(userId, loaded)).ok) {
          if (!cancelled) setProfile(loaded.displayName ? loaded : null)
          return
        }
      }
      if (cancelled) return
      setProfile(loaded)
      saveCachedProfile({ userId, profile: loaded })
    })
    return () => { cancelled = true }
    // El nombre de invitado solo se usa para el primer perfil: cambiarlo no vuelve a cargarlo.
  }, [userId, account.kind])

  const saveProfile = useCallback(async (next: Profile): Promise<boolean> => {
    if (!userId) return false
    const result = await saveProfileInSupabase(userId, next)
    if (!result.ok) return false
    setProfile(next)
    saveCachedProfile({ userId, profile: next })
    return true
  }, [userId])

  /** La foto se sube aparte del resto del perfil: aquí solo se refleja el cambio. */
  const setPhoto = useCallback((photoUrl: string | null) => {
    if (!userId) return
    setProfile((current) => {
      if (!current) return current
      const next = { ...current, photoUrl }
      saveCachedProfile({ userId, profile: next })
      return next
    })
  }, [userId])

  return {
    account,
    profile,
    saveProfile,
    setPhoto,
    recovering,
    finishRecovery: useCallback(() => setRecovering(false), []),
    linkError,
    clearLinkError: useCallback(() => setLinkError(null), []),
  }
}

export type AccountController = ReturnType<typeof useAccount>
