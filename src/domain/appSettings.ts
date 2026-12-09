import { isLanguage, type Language } from '../ui/language'
import { readVariantPresets, type VariantPresets } from './variants'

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

/** Modos del inicio: con cartas en la mesa, por sala con código, todo en este dispositivo y aprender (Fase 12). */
export const MODES = ['physical', 'digital', 'local', 'learn'] as const
export type GameMode = typeof MODES[number]

/** `any`: juegos que no dependen de la baraja (el contador genérico). */
export const DECKS = ['spanish', 'english', 'any'] as const
export type DeckGroup = typeof DECKS[number]

/** Juegos de la aplicación (cada uno es una pantalla). También son los que se pueden marcar como favoritos. */
export const GAMES = ['physical', 'physical-brisca', 'physical-escoba', 'physical-tute', 'physical-cinquillo', 'physical-sieteymedio', 'physical-mus', 'physical-blackjack', 'physical-ocho', 'physical-hearts', 'physical-spades', 'physical-gin', 'physical-klondike', 'physical-poker', 'physical-counter', 'digital', 'digital-brisca', 'digital-escoba', 'digital-tute', 'digital-cinquillo', 'digital-sieteymedio', 'digital-mus', 'digital-blackjack', 'digital-ocho', 'digital-hearts', 'digital-spades', 'digital-gin', 'digital-klondike', 'digital-poker', 'digital-ratscrew', 'chinchon-local', 'brisca-local', 'escoba-local', 'tute-local', 'cinquillo-local', 'sieteymedio-local', 'mus-local', 'blackjack-local', 'ocho-local', 'hearts-local', 'spades-local', 'gin-local', 'klondike-local', 'poker-local', 'ratscrew-local'] as const
export type GameId = typeof GAMES[number]
/** Se mantiene el nombre anterior: los favoritos son juegos. */
export const FAVORITE_GAMES = GAMES
export type FavoriteGame = GameId

/** Modo y baraja de cada juego, en el orden de siempre. */
export const GAME_CATALOG: { id: GameId; mode: GameMode; deck: DeckGroup }[] = [
  { id: 'physical', mode: 'physical', deck: 'spanish' },
  { id: 'physical-brisca', mode: 'physical', deck: 'spanish' },
  { id: 'physical-escoba', mode: 'physical', deck: 'spanish' },
  { id: 'physical-tute', mode: 'physical', deck: 'spanish' },
  { id: 'physical-cinquillo', mode: 'physical', deck: 'spanish' },
  { id: 'physical-sieteymedio', mode: 'physical', deck: 'spanish' },
  { id: 'physical-blackjack', mode: 'physical', deck: 'english' },
  { id: 'physical-ocho', mode: 'physical', deck: 'english' },
  { id: 'physical-hearts', mode: 'physical', deck: 'english' },
  { id: 'physical-spades', mode: 'physical', deck: 'english' },
  { id: 'physical-gin', mode: 'physical', deck: 'english' },
  { id: 'physical-klondike', mode: 'physical', deck: 'english' },
  { id: 'physical-mus', mode: 'physical', deck: 'spanish' },
  { id: 'physical-poker', mode: 'physical', deck: 'english' },
  { id: 'physical-counter', mode: 'physical', deck: 'any' },
  { id: 'digital', mode: 'digital', deck: 'spanish' },
  { id: 'digital-brisca', mode: 'digital', deck: 'spanish' },
  { id: 'digital-escoba', mode: 'digital', deck: 'spanish' },
  { id: 'digital-tute', mode: 'digital', deck: 'spanish' },
  { id: 'digital-cinquillo', mode: 'digital', deck: 'spanish' },
  { id: 'digital-sieteymedio', mode: 'digital', deck: 'spanish' },
  { id: 'digital-mus', mode: 'digital', deck: 'spanish' },
  { id: 'digital-blackjack', mode: 'digital', deck: 'english' },
  { id: 'digital-ocho', mode: 'digital', deck: 'english' },
  { id: 'digital-hearts', mode: 'digital', deck: 'english' },
  { id: 'digital-spades', mode: 'digital', deck: 'english' },
  { id: 'digital-gin', mode: 'digital', deck: 'english' },
  { id: 'digital-klondike', mode: 'digital', deck: 'english' },
  { id: 'digital-poker', mode: 'digital', deck: 'english' },
  { id: 'digital-ratscrew', mode: 'digital', deck: 'english' },
  { id: 'chinchon-local', mode: 'local', deck: 'spanish' },
  { id: 'brisca-local', mode: 'local', deck: 'spanish' },
  { id: 'escoba-local', mode: 'local', deck: 'spanish' },
  { id: 'tute-local', mode: 'local', deck: 'spanish' },
  { id: 'cinquillo-local', mode: 'local', deck: 'spanish' },
  { id: 'sieteymedio-local', mode: 'local', deck: 'spanish' },
  { id: 'mus-local', mode: 'local', deck: 'spanish' },
  { id: 'blackjack-local', mode: 'local', deck: 'english' },
  { id: 'ocho-local', mode: 'local', deck: 'english' },
  { id: 'hearts-local', mode: 'local', deck: 'english' },
  { id: 'spades-local', mode: 'local', deck: 'english' },
  { id: 'gin-local', mode: 'local', deck: 'english' },
  { id: 'klondike-local', mode: 'local', deck: 'english' },
  { id: 'poker-local', mode: 'local', deck: 'english' },
  { id: 'ratscrew-local', mode: 'local', deck: 'english' },
]

/**
 * Ajustes de juego (Fase 10): avisos de turno, sonidos y pantalla encendida. Como el idioma y las animaciones, son
 * para todos, con o sin sesión: no son personalización.
 */
export type PlaySettings = {
  /** Vibración corta cuando te toca. */
  vibrate: boolean
  /** La pestaña dice «▶ Te toca» mientras no juegas. */
  tabTitle: boolean
  /** Notificación del sistema si la app está en segundo plano (pide permiso al activarla). */
  notify: boolean
  /** Sonidos sintetizados de la mesa. */
  sounds: boolean
  /** La pantalla no se apaga con una partida abierta. */
  keepAwake: boolean
}

export const DEFAULT_PLAY_SETTINGS: PlaySettings = { vibrate: true, tabTitle: true, notify: false, sounds: true, keepAwake: true }

/** Accesibilidad (Fase 11): para todos, con o sin sesión, como el idioma y las animaciones. */
export type AccessSettings = {
  /** Cartas más grandes en las mesas. */
  largeCards: boolean
  /** Texto y bordes con más contraste. */
  highContrast: boolean
  /** Palo escrito en cada carta, baraja americana a 4 colores y colores seguros (azul y naranja) en la interfaz. */
  colorBlind: boolean
}

export const DEFAULT_ACCESS_SETTINGS: AccessSettings = { largeCards: false, highContrast: false, colorBlind: false }

export function readAccessSettings(value: unknown): AccessSettings {
  if (!value || typeof value !== 'object') return DEFAULT_ACCESS_SETTINGS
  const saved = value as Partial<Record<keyof AccessSettings, unknown>>
  const flag = (key: keyof AccessSettings) => typeof saved[key] === 'boolean' ? saved[key] as boolean : DEFAULT_ACCESS_SETTINGS[key]
  return { largeCards: flag('largeCards'), highContrast: flag('highContrast'), colorBlind: flag('colorBlind') }
}

/** Ajustes de juego guardados; lo que falte o no sea válido toma el valor por defecto. */
export function readPlaySettings(value: unknown): PlaySettings {
  if (!value || typeof value !== 'object') return DEFAULT_PLAY_SETTINGS
  const saved = value as Partial<Record<keyof PlaySettings, unknown>>
  const flag = (key: keyof PlaySettings) => typeof saved[key] === 'boolean' ? saved[key] as boolean : DEFAULT_PLAY_SETTINGS[key]
  return { vibrate: flag('vibrate'), tabTitle: flag('tabTitle'), notify: flag('notify'), sounds: flag('sounds'), keepAwake: flag('keepAwake') }
}

/**
 * Ajustes de la aplicación. El idioma y las animaciones son para todos; el resto (apariencia, orden y favoritos)
 * solo con la sesión iniciada, y entonces se sincronizan con la cuenta. `updatedAt` decide qué copia es la más reciente.
 */
export type AppSettings = {
  language: Language
  animations: boolean
  play: PlaySettings
  access: AccessSettings
  theme: Theme
  felt: Felt
  cardBack: CardBackStyle
  cardFace: CardFaceStyle
  /** Orden de los modos en el inicio. */
  modeOrder: GameMode[]
  /** Modos que no se muestran en el inicio. */
  hiddenModes: GameMode[]
  /** Orden de los grupos de baraja en la selección de juegos. */
  deckOrder: DeckGroup[]
  /** Orden de los juegos de cada modo. */
  gameOrder: GameId[]
  /** Accesos directos del inicio, en el orden en que se marcaron. */
  favorites: FavoriteGame[]
  /** Variantes de reglas guardadas por juego: predeterminada y favoritas. */
  variantPresets: VariantPresets
  updatedAt: number
}

/** Personalización de quien no ha iniciado sesión: la de siempre. */
export const DEFAULT_PERSONALIZATION = {
  theme: 'dark',
  felt: 'classic',
  cardBack: 'classic',
  cardFace: 'classic',
  modeOrder: [...MODES],
  hiddenModes: [],
  deckOrder: [...DECKS],
  gameOrder: [...GAMES],
  favorites: [],
  variantPresets: {},
} satisfies Omit<AppSettings, 'language' | 'animations' | 'play' | 'access' | 'updatedAt'>

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T => typeof value === 'string' && (list as readonly string[]).includes(value)

/** Lista ordenada sin repetidos ni desconocidos; lo que falte se añade al final en su orden de siempre. */
function completeOrder<T extends string>(value: unknown, all: readonly T[]): T[] | null {
  if (!Array.isArray(value)) return null
  const known = [...new Set(value.filter((item): item is T => isOneOf(all, item)))]
  return [...known, ...all.filter((item) => !known.includes(item))]
}

/** Lee unos ajustes guardados; lo que falte o no sea válido se toma de `fallback`. */
export function readSettings(value: unknown, fallback: AppSettings): AppSettings {
  if (!value || typeof value !== 'object') return fallback
  const saved = value as Partial<Record<keyof AppSettings | 'homeOrder' | 'hidePhysical', unknown>>
  // Ajustes guardados antes de poder ordenar los modos: «digital primero» y «ocultar el físico».
  const legacyModes = saved.homeOrder === 'digital-first' ? ['digital', 'physical', 'local', 'learn'] : null
  const legacyHidden = saved.hidePhysical === true ? ['physical'] : null
  return {
    language: isLanguage(saved.language) ? saved.language : fallback.language,
    animations: typeof saved.animations === 'boolean' ? saved.animations : fallback.animations,
    play: saved.play !== undefined ? readPlaySettings(saved.play) : fallback.play,
    access: saved.access !== undefined ? readAccessSettings(saved.access) : fallback.access,
    theme: isOneOf(THEMES, saved.theme) ? saved.theme : fallback.theme,
    felt: isOneOf(FELTS, saved.felt) ? saved.felt : fallback.felt,
    cardBack: isOneOf(CARD_BACKS, saved.cardBack) ? saved.cardBack : fallback.cardBack,
    cardFace: isOneOf(CARD_FACES, saved.cardFace) ? saved.cardFace : fallback.cardFace,
    modeOrder: completeOrder(saved.modeOrder ?? legacyModes, MODES) ?? fallback.modeOrder,
    hiddenModes: Array.isArray(saved.hiddenModes ?? legacyHidden)
      ? [...new Set(((saved.hiddenModes ?? legacyHidden) as unknown[]).filter((mode): mode is GameMode => isOneOf(MODES, mode)))]
      : fallback.hiddenModes,
    deckOrder: completeOrder(saved.deckOrder, DECKS) ?? fallback.deckOrder,
    gameOrder: completeOrder(saved.gameOrder, GAMES) ?? fallback.gameOrder,
    favorites: Array.isArray(saved.favorites)
      ? [...new Set(saved.favorites.filter((game): game is FavoriteGame => isOneOf(FAVORITE_GAMES, game)))]
      : fallback.favorites,
    variantPresets: saved.variantPresets !== undefined ? readVariantPresets(saved.variantPresets) : fallback.variantPresets,
    updatedAt: typeof saved.updatedAt === 'number' && Number.isFinite(saved.updatedAt) ? saved.updatedAt : fallback.updatedAt,
  }
}

/** Lo que se aplica: sin sesión iniciada, solo cuentan el idioma y las animaciones. */
export function effectiveSettings(settings: AppSettings, signedIn: boolean): AppSettings {
  return signedIn ? settings : { ...settings, ...DEFAULT_PERSONALIZATION }
}

/** Marca o desmarca un juego como favorito. */
export function toggleFavorite(favorites: FavoriteGame[], game: FavoriteGame): FavoriteGame[] {
  return favorites.includes(game) ? favorites.filter((item) => item !== game) : [...favorites, game]
}

/** Mueve un elemento de una lista un puesto arriba (-1) o abajo (+1). */
export function moveInOrder<T>(order: T[], item: T, step: -1 | 1): T[] {
  const index = order.indexOf(item)
  const target = index + step
  if (index < 0 || target < 0 || target >= order.length) return order
  const next = [...order]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

/**
 * Mueve un juego dentro de su modo y su baraja: sube o baja respecto al juego anterior o siguiente del mismo grupo,
 * sin tocar los de otros modos.
 */
export function moveGame(order: GameId[], game: GameId, step: -1 | 1): GameId[] {
  const info = GAME_CATALOG.find((entry) => entry.id === game)
  if (!info) return order
  const sameGroup = order.filter((id) => {
    const other = GAME_CATALOG.find((entry) => entry.id === id)
    return other?.mode === info.mode && other.deck === info.deck
  })
  const position = sameGroup.indexOf(game)
  const neighbour = sameGroup[position + step]
  if (!neighbour) return order
  return order.map((id) => id === game ? neighbour : id === neighbour ? game : id)
}

/** Juegos de un modo agrupados por baraja, en el orden elegido. Los grupos vacíos no aparecen. */
export function gamesByDeck(settings: Pick<AppSettings, 'deckOrder' | 'gameOrder'>, mode: GameMode): { deck: DeckGroup; games: GameId[] }[] {
  return settings.deckOrder
    .map((deck) => ({
      deck,
      games: settings.gameOrder.filter((id) => GAME_CATALOG.some((entry) => entry.id === id && entry.mode === mode && entry.deck === deck)),
    }))
    .filter((group) => group.games.length > 0)
}

/** Gana la copia cambiada más recientemente; a igualdad, la del dispositivo. */
export function newestSettings(local: AppSettings, remote: AppSettings | null): AppSettings {
  return remote && remote.updatedAt > local.updatedAt ? remote : local
}
