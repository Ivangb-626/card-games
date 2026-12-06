import type { Language } from '../ui/language'

export const THEMES = ['system', 'dark', 'light'] as const
export type Theme = typeof THEMES[number]

/** Tapete de las mesas. `classic` es el de siempre de cada juego. */
export const FELTS = ['classic', 'green', 'blue', 'red', 'purple', 'charcoal'] as const
export type Felt = typeof FELTS[number]

/** Reverso de las cartas. `classic` es el lila de siempre. */
export const CARD_BACKS = ['classic', 'red', 'blue', 'green', 'black'] as const
export type CardBackStyle = typeof CARD_BACKS[number]

/** Baraja americana: `four-color` pinta diamantes en azul y tréboles en verde para distinguirlos mejor. */
export const CARD_FACES = ['classic', 'four-color'] as const
export type CardFaceStyle = typeof CARD_FACES[number]

/** Orden de los modos en el inicio. */
export const HOME_ORDERS = ['physical-first', 'digital-first'] as const
export type HomeOrder = typeof HOME_ORDERS[number]

/** Juegos que se pueden marcar como favoritos (pantallas de la aplicación). */
export const FAVORITE_GAMES = ['physical', 'physical-poker', 'digital', 'digital-poker', 'digital-ratscrew', 'ratscrew-local'] as const
export type FavoriteGame = typeof FAVORITE_GAMES[number]

/** Ajustes de la aplicación que se sincronizan con la cuenta. `updatedAt` decide qué copia es la más reciente. */
export type AppSettings = {
  language: Language
  animations: boolean
  theme: Theme
  felt: Felt
  cardBack: CardBackStyle
  cardFace: CardFaceStyle
  homeOrder: HomeOrder
  hidePhysical: boolean
  /** Accesos directos del inicio, en el orden en que se marcaron. */
  favorites: FavoriteGame[]
  updatedAt: number
}

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T => typeof value === 'string' && (list as readonly string[]).includes(value)

/** Lee unos ajustes guardados; lo que falte o no sea válido se toma de `fallback`. */
export function readSettings(value: unknown, fallback: AppSettings): AppSettings {
  if (!value || typeof value !== 'object') return fallback
  const saved = value as Partial<Record<keyof AppSettings, unknown>>
  return {
    language: saved.language === 'es' || saved.language === 'en' ? saved.language : fallback.language,
    animations: typeof saved.animations === 'boolean' ? saved.animations : fallback.animations,
    theme: isOneOf(THEMES, saved.theme) ? saved.theme : fallback.theme,
    felt: isOneOf(FELTS, saved.felt) ? saved.felt : fallback.felt,
    cardBack: isOneOf(CARD_BACKS, saved.cardBack) ? saved.cardBack : fallback.cardBack,
    cardFace: isOneOf(CARD_FACES, saved.cardFace) ? saved.cardFace : fallback.cardFace,
    homeOrder: isOneOf(HOME_ORDERS, saved.homeOrder) ? saved.homeOrder : fallback.homeOrder,
    hidePhysical: typeof saved.hidePhysical === 'boolean' ? saved.hidePhysical : fallback.hidePhysical,
    favorites: Array.isArray(saved.favorites)
      ? [...new Set(saved.favorites.filter((game): game is FavoriteGame => isOneOf(FAVORITE_GAMES, game)))]
      : fallback.favorites,
    updatedAt: typeof saved.updatedAt === 'number' && Number.isFinite(saved.updatedAt) ? saved.updatedAt : fallback.updatedAt,
  }
}

/** Marca o desmarca un juego como favorito. */
export function toggleFavorite(favorites: FavoriteGame[], game: FavoriteGame): FavoriteGame[] {
  return favorites.includes(game) ? favorites.filter((item) => item !== game) : [...favorites, game]
}

/** Gana la copia cambiada más recientemente; a igualdad, la del dispositivo. */
export function newestSettings(local: AppSettings, remote: AppSettings | null): AppSettings {
  return remote && remote.updatedAt > local.updatedAt ? remote : local
}
