// Recuerda en este dispositivo el tema, el tapete, el reverso de las cartas y cuándo se cambiaron los ajustes.
// El idioma y las animaciones siguen en sus propias claves.
const STORAGE_KEY = 'card-games:app-settings'

export function loadSavedSettings(): unknown {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : null
  } catch {
    return null
  }
}

export function saveSettings(settings: { theme: string; felt: string; cardBack: string; cardFace: string; updatedAt: number }): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}
