export type Language = 'es' | 'en'

export const LANGUAGES: Language[] = ['es', 'en']

export function isLanguage(value: unknown): value is Language {
  return value === 'es' || value === 'en'
}

/** Idioma inicial: el guardado en el dispositivo y, si no hay, el primero del navegador que admitimos. */
export function resolveInitialLanguage(saved: string | null, preferred: readonly string[]): Language {
  if (isLanguage(saved)) return saved
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLanguage(base)) return base
  }
  return 'es'
}
