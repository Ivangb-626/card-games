import { useCallback, useEffect, useRef, useState } from 'react'
import { newestSettings, readSettings, type AppSettings } from '../domain/appSettings'
import { loadSavedLanguage, saveLanguage } from '../infrastructure/storage/languageStorage'
import { loadAnimationsPreference, saveAnimationsPreference } from '../infrastructure/storage/motionStorage'
import { loadSavedSettings, saveSettings } from '../infrastructure/storage/settingsStorage'
import { loadSettingsFromSupabase, saveSettingsInSupabase } from '../infrastructure/supabase/accountRepository'
import { resolveInitialLanguage } from './language'

function initialSettings(): AppSettings {
  const fallback: AppSettings = {
    language: resolveInitialLanguage(loadSavedLanguage(), navigator.languages ?? [navigator.language]),
    // Sin elección guardada, se respeta la preferencia del sistema de reducir movimiento.
    animations: loadAnimationsPreference() ?? !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    theme: 'dark',
    felt: 'classic',
    cardBack: 'classic',
    cardFace: 'classic',
    homeOrder: 'physical-first',
    hidePhysical: false,
    favorites: [],
    updatedAt: 0,
  }
  // El idioma y las animaciones tienen sus propias claves; el resto, la de ajustes.
  const saved = readSettings(loadSavedSettings(), fallback)
  return { ...saved, language: fallback.language, animations: fallback.animations }
}

function storeLocally(settings: AppSettings) {
  saveLanguage(settings.language)
  saveAnimationsPreference(settings.animations)
  const { language: _language, animations: _animations, ...rest } = settings
  saveSettings(rest)
}

/**
 * Ajustes de la aplicación. Siempre se guardan en el dispositivo; con la sesión iniciada, también en la cuenta.
 * Al iniciar sesión gana la copia cambiada más recientemente.
 */
export function useAppSettings(userId: string | null) {
  const [settings, setSettings] = useState<AppSettings>(initialSettings)
  const latest = useRef(settings)
  latest.current = settings

  useEffect(() => {
    const root = document.documentElement
    root.lang = settings.language
    root.dataset.theme = settings.theme
    root.dataset.felt = settings.felt
    root.dataset.cardBack = settings.cardBack
    root.dataset.cardFace = settings.cardFace
    root.classList.toggle('no-motion', !settings.animations)
  }, [settings])

  // Con la cuenta: se trae su copia y se queda la más reciente; si la del dispositivo es más nueva, se sube.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    void loadSettingsFromSupabase(userId).then((raw) => {
      if (cancelled) return
      const local = latest.current
      const remote = raw && typeof raw === 'object' && Object.keys(raw).length > 0 ? readSettings(raw, local) : null
      const chosen = newestSettings(local, remote)
      if (chosen === remote) {
        setSettings(remote)
        storeLocally(remote)
      } else if (local.updatedAt > 0) {
        void saveSettingsInSupabase(userId, local)
      }
    })
    return () => { cancelled = true }
  }, [userId])

  const update = useCallback((patch: Partial<Omit<AppSettings, 'updatedAt'>>) => {
    const next = { ...latest.current, ...patch, updatedAt: Date.now() }
    setSettings(next)
    storeLocally(next)
    if (userId) void saveSettingsInSupabase(userId, next)
  }, [userId])

  return { settings, update }
}
