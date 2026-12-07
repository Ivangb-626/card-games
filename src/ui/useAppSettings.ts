import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_ACCESS_SETTINGS, DEFAULT_PERSONALIZATION, DEFAULT_PLAY_SETTINGS, effectiveSettings, newestSettings, readSettings, type AppSettings } from '../domain/appSettings'
import { loadSavedLanguage, saveLanguage } from '../infrastructure/storage/languageStorage'
import { loadAnimationsPreference, saveAnimationsPreference } from '../infrastructure/storage/motionStorage'
import { loadSavedSettings, saveSettings } from '../infrastructure/storage/settingsStorage'
import { loadSettingsFromSupabase, saveSettingsInSupabase } from '../infrastructure/supabase/accountRepository'
import { resolveInitialLanguage } from './language'
import { setPlaySettings } from './playSettings'

function initialSettings(): AppSettings {
  const fallback: AppSettings = {
    language: resolveInitialLanguage(loadSavedLanguage(), navigator.languages ?? [navigator.language]),
    // Sin elección guardada, se respeta la preferencia del sistema de reducir movimiento.
    animations: loadAnimationsPreference() ?? !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    play: DEFAULT_PLAY_SETTINGS,
    access: DEFAULT_ACCESS_SETTINGS,
    ...DEFAULT_PERSONALIZATION,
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

/** Marca para `index.html`: si la última vez había sesión, aplica la apariencia guardada antes de pintar. */
const PERSONALIZED_KEY = 'card-games:personalized'

/**
 * Ajustes de la aplicación. Siempre se guardan en el dispositivo; con la sesión iniciada, también en la cuenta.
 * Al iniciar sesión gana la copia cambiada más recientemente. Sin sesión solo se aplican el idioma y las animaciones
 * (`effective`); mientras se comprueba la sesión se mantiene lo guardado para que no parpadee.
 */
export function useAppSettings(userId: string | null, accountResolved: boolean) {
  const [settings, setSettings] = useState<AppSettings>(initialSettings)
  const latest = useRef(settings)
  latest.current = settings
  const effective = accountResolved ? effectiveSettings(settings, userId !== null) : settings

  useEffect(() => {
    const root = document.documentElement
    root.lang = effective.language
    root.dataset.theme = effective.theme
    root.dataset.felt = effective.felt
    root.dataset.cardBack = effective.cardBack
    // Con el modo para daltonismo, la baraja americana va siempre a 4 colores.
    root.dataset.cardFace = effective.access.colorBlind ? 'four-color' : effective.cardFace
    root.classList.toggle('no-motion', !effective.animations)
    root.classList.toggle('large-cards', effective.access.largeCards)
    root.classList.toggle('high-contrast', effective.access.highContrast)
    root.classList.toggle('color-blind', effective.access.colorBlind)
    setPlaySettings(effective.play)
  }, [effective])

  useEffect(() => {
    if (!accountResolved) return
    try {
      window.localStorage.setItem(PERSONALIZED_KEY, userId ? '1' : '0')
    } catch {
      // Sin almacenamiento solo se pierde evitar el parpadeo.
    }
  }, [accountResolved, userId])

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

  return { settings: effective, update }
}
