// Recuerda en este dispositivo si el jugador quiere animaciones.
const STORAGE_KEY = 'card-games:animations'

/** true o false si el jugador lo eligió; null si nunca lo cambió. */
export function loadAnimationsPreference(): boolean | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved === 'on' ? true : saved === 'off' ? false : null
  } catch {
    return null
  }
}

export function saveAnimationsPreference(enabled: boolean): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off')
    return true
  } catch {
    return false
  }
}
