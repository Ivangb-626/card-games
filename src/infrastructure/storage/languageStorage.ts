// Recuerda el idioma elegido en este dispositivo.
const STORAGE_KEY = 'card-games:language'

export function loadSavedLanguage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function saveLanguage(language: string): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, language)
    return true
  } catch {
    return false
  }
}
