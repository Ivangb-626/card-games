/** Castellano, inglés, italiano y euskera (estos dos desde la Fase 11, pendientes de revisión nativa). */
export type Language = 'es' | 'en' | 'it' | 'eu'

export const LANGUAGES: Language[] = ['es', 'en', 'it', 'eu']

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.includes(value as Language)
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
