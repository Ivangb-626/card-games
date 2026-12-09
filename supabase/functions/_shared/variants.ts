// Variantes de reglas que se eligen al crear una partida (Fase 7, decisión del 2026-12-07). Por defecto, las reglas
// clásicas. Quedan fijas durante la partida y se guardan con ella. Sin dependencias: se comparte con las Edge Functions.

export type VariantGame = 'chinchon' | 'ratscrew' | 'poker' | 'brisca' | 'escoba' | 'tute' | 'cinquillo' | 'sieteymedio'

/** Dificultad de los bots de la partida (Fase 10). `normal` es el de siempre. */
export const BOT_LEVELS = ['easy', 'normal', 'hard'] as const
export type BotLevel = (typeof BOT_LEVELS)[number]

function readBotLevel(value: unknown): BotLevel {
  return BOT_LEVELS.find((level) => level === value) ?? 'normal'
}

/** Segundos por turno (Fase 10); 0, sin temporizador. Al acabarse, la máquina juega por quien no ha jugado. */
export const TURN_TIMERS = [0, 30, 60, 90] as const
export type TurnTimer = (typeof TURN_TIMERS)[number]

function readTurnTimer(value: unknown): TurnTimer {
  return TURN_TIMERS.find((seconds) => seconds === value) ?? 0
}

/** Puntos a los que se queda fuera un jugador en el Chinchón. */
export const ELIMINATION_SCORES = [51, 101, 151] as const
export type EliminationScore = (typeof ELIMINATION_SCORES)[number]

export type ChinchonVariants = {
  /** Un chinchón con comodín vale −50, como el natural (en las clásicas, −10). */
  jokerChinchon: boolean
  /** Baraja de 40 cartas, sin los dos comodines. */
  noJokers: boolean
  /** Solo se cierra sin cartas sueltas (−10 o chinchón). */
  closeOnlyAtZero: boolean
  eliminationScore: EliminationScore
  botLevel: BotLevel
  turnTimer: TurnTimer
}

export const CLASSIC_CHINCHON: ChinchonVariants = {
  jokerChinchon: false,
  noJokers: false,
  closeOnlyAtZero: false,
  eliminationScore: 101,
  botLevel: 'normal',
  turnTimer: 0,
}

/** Egyptian Ratscrew: golpes válidos además de dobles y sándwich, y penalización por golpe sin motivo. */
export type RatscrewVariants = {
  /** Una reina y un rey juntos arriba del montón, en cualquier orden. */
  marriage: boolean
  /** La carta de arriba es igual que la de abajo del montón, con 3 cartas o más. */
  topBottom: boolean
  /** Las dos de arriba suman 10: solo números, el as vale 1. */
  sumTen: boolean
  /** Un golpe sin motivo cuesta 2 cartas en lugar de 1. */
  doublePenalty: boolean
  botLevel: BotLevel
}

export const CLASSIC_RATSCREW: RatscrewVariants = {
  marriage: false,
  topBottom: false,
  sumTen: false,
  doublePenalty: false,
  botLevel: 'normal',
}

/** Ante de cada jugador en cada mano: nada, media ciega pequeña o una ciega pequeña (sube con las ciegas). */
export const POKER_ANTES = ['none', 'half', 'small'] as const
export type PokerAnte = (typeof POKER_ANTES)[number]
/** Cada cuántas manos se doblan las ciegas; 0, nunca. */
export const POKER_BLIND_INTERVALS = [0, 5, 10, 20] as const
export type PokerBlindInterval = (typeof POKER_BLIND_INTERVALS)[number]

/** Estructura de apuestas: sin límite (la clásica), hasta el bote o con apuestas fijas. */
export const POKER_LIMITS = ['no-limit', 'pot-limit', 'fixed-limit'] as const
export type PokerLimit = (typeof POKER_LIMITS)[number]

export type PokerVariants = {
  limit: PokerLimit
  /** En el showdown se enseñan todas las manos que llegan, no solo la ganadora (solo con reparto). */
  showAll: boolean
  ante: PokerAnte
  risingBlinds: PokerBlindInterval
  /** En las salas con reparto, quien se queda sin fichas puede pedir recompra entre manos, como en la mesa física. */
  rebuys: boolean
  /** Baraja de 36 cartas (del 6 al as): el trío gana a la escalera y el color, al full. Solo con reparto. */
  shortDeck: boolean
  /** Cuatro cartas propias; se usan exactamente dos con tres de la mesa. Solo con reparto. */
  omaha: boolean
  /** Con Omaha, medio bote para la mano más baja de 8 o menos. */
  hiLo: boolean
  botLevel: BotLevel
  /** Solo con reparto. */
  turnTimer: TurnTimer
}

export const CLASSIC_POKER: PokerVariants = {
  limit: 'no-limit',
  showAll: false,
  ante: 'none',
  risingBlinds: 0,
  rebuys: false,
  shortDeck: false,
  omaha: false,
  hiLo: false,
  botLevel: 'normal',
  turnTimer: 0,
}

/** Manos que se juegan como mucho en una partida de Brisca: gana quien llega antes a la mitad más una. */
export const BRISCA_BEST_OF = [1, 3, 5] as const
export type BriscaBestOf = (typeof BRISCA_BEST_OF)[number]

/** Brisca (Fase 14, decisión del 2026-12-08). */
export type BriscaVariants = {
  /** Arrastre: con el mazo acabado hay que asistir al palo y ganar si se puede; sin el palo, fallar con triunfo. */
  arrastre: boolean
  /** Se puede cambiar el 7 de triunfo por la carta de triunfo mientras quede mazo (en las clásicas, sí). */
  sevenSwap: boolean
  /** Seis cartas por jugador en lugar de tres. */
  sixCards: boolean
  bestOf: BriscaBestOf
  botLevel: BotLevel
  turnTimer: TurnTimer
}

export const CLASSIC_BRISCA: BriscaVariants = {
  arrastre: false,
  sevenSwap: true,
  sixCards: false,
  bestOf: 3,
  botLevel: 'normal',
  turnTimer: 0,
}

/** Puntos a los que se gana una partida de Escoba. */
export const ESCOBA_TARGETS = [15, 21, 31] as const
export type EscobaTarget = (typeof ESCOBA_TARGETS)[number]

/** Escoba del 15 (Fase 15, decisión del 2026-12-09). */
export type EscobaVariants = {
  target: EscobaTarget
  /** La primera (mejor carta de cada palo) en lugar del punto de los sietes. */
  primera: boolean
  botLevel: BotLevel
  turnTimer: TurnTimer
}

export const CLASSIC_ESCOBA: EscobaVariants = {
  target: 21,
  primera: false,
  botLevel: 'normal',
  turnTimer: 0,
}

/** Tute con robo (Fase 16, decisión del 2026-12-09). Las manos de la partida son como en la Brisca. */
export type TuteVariants = {
  /** Se puede cambiar el 7 de triunfo por la carta de triunfo mientras quede mazo (en las clásicas, sí). */
  sevenSwap: boolean
  bestOf: BriscaBestOf
  botLevel: BotLevel
  turnTimer: TurnTimer
}

export const CLASSIC_TUTE: TuteVariants = {
  sevenSwap: true,
  bestOf: 3,
  botLevel: 'normal',
  turnTimer: 0,
}

/** Puntos a los que acaba una partida de Cinquillo (gana quien menos tiene). */
export const CINQUILLO_TARGETS = [15, 25, 50] as const
export type CinquilloTarget = (typeof CINQUILLO_TARGETS)[number]

/** Cinquillo (Fase 17, decisión del 2026-12-09). */
export type CinquilloVariants = {
  target: CinquilloTarget
  botLevel: BotLevel
  turnTimer: TurnTimer
}

export const CLASSIC_CINQUILLO: CinquilloVariants = {
  target: 25,
  botLevel: 'normal',
  turnTimer: 0,
}

/** Manos de una partida de Siete y medio. */
export const SIETE_HANDS = [5, 10, 15] as const
export type SieteHands = (typeof SIETE_HANDS)[number]

/** Siete y medio (Fase 18, decisión del 2026-12-09). */
export type SieteYMedioVariants = {
  hands: SieteHands
  botLevel: BotLevel
  turnTimer: TurnTimer
}

export const CLASSIC_SIETE_Y_MEDIO: SieteYMedioVariants = {
  hands: 10,
  botLevel: 'normal',
  turnTimer: 0,
}

export type GameVariants = {
  chinchon: ChinchonVariants
  ratscrew: RatscrewVariants
  poker: PokerVariants
  brisca: BriscaVariants
  escoba: EscobaVariants
  tute: TuteVariants
  cinquillo: CinquilloVariants
  sieteymedio: SieteYMedioVariants
}

export const CLASSIC_VARIANTS: GameVariants = {
  chinchon: CLASSIC_CHINCHON,
  ratscrew: CLASSIC_RATSCREW,
  poker: CLASSIC_POKER,
  brisca: CLASSIC_BRISCA,
  escoba: CLASSIC_ESCOBA,
  tute: CLASSIC_TUTE,
  cinquillo: CLASSIC_CINQUILLO,
  sieteymedio: CLASSIC_SIETE_Y_MEDIO,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Variantes del Chinchón a partir de lo que llega (de una petición, de la partida guardada o de los ajustes). Lo que
 * falte o no sea válido toma el valor clásico. Sin comodines no hay chinchón con comodín.
 */
export function readChinchonVariants(value: unknown): ChinchonVariants {
  if (!isRecord(value)) return CLASSIC_CHINCHON
  const flag = (key: keyof ChinchonVariants) => typeof value[key] === 'boolean' ? value[key] as boolean : CLASSIC_CHINCHON[key] as boolean
  const noJokers = flag('noJokers')
  const elimination = ELIMINATION_SCORES.find((score) => score === value.eliminationScore) ?? CLASSIC_CHINCHON.eliminationScore
  return {
    jokerChinchon: !noJokers && flag('jokerChinchon'),
    noJokers,
    closeOnlyAtZero: flag('closeOnlyAtZero'),
    eliminationScore: elimination,
    botLevel: readBotLevel(value.botLevel),
    turnTimer: readTurnTimer(value.turnTimer),
  }
}

export function readRatscrewVariants(value: unknown): RatscrewVariants {
  if (!isRecord(value)) return CLASSIC_RATSCREW
  const flag = (key: 'marriage' | 'topBottom' | 'sumTen' | 'doublePenalty') => typeof value[key] === 'boolean' ? value[key] as boolean : CLASSIC_RATSCREW[key]
  return { marriage: flag('marriage'), topBottom: flag('topBottom'), sumTen: flag('sumTen'), doublePenalty: flag('doublePenalty'), botLevel: readBotLevel(value.botLevel) }
}

export function readPokerVariants(value: unknown): PokerVariants {
  if (!isRecord(value)) return CLASSIC_POKER
  const flag = (key: 'showAll' | 'rebuys' | 'shortDeck' | 'omaha' | 'hiLo') => typeof value[key] === 'boolean' ? value[key] as boolean : CLASSIC_POKER[key]
  const omaha = flag('omaha')
  return {
    limit: POKER_LIMITS.find((limit) => limit === value.limit) ?? CLASSIC_POKER.limit,
    showAll: flag('showAll'),
    ante: POKER_ANTES.find((ante) => ante === value.ante) ?? CLASSIC_POKER.ante,
    risingBlinds: POKER_BLIND_INTERVALS.find((interval) => interval === value.risingBlinds) ?? CLASSIC_POKER.risingBlinds,
    rebuys: flag('rebuys'),
    shortDeck: flag('shortDeck'),
    omaha,
    // Hi-Lo solo existe con Omaha.
    hiLo: omaha && flag('hiLo'),
    botLevel: readBotLevel(value.botLevel),
    turnTimer: readTurnTimer(value.turnTimer),
  }
}

export function readBriscaVariants(value: unknown): BriscaVariants {
  if (!isRecord(value)) return CLASSIC_BRISCA
  const flag = (key: 'arrastre' | 'sevenSwap' | 'sixCards') => typeof value[key] === 'boolean' ? value[key] as boolean : CLASSIC_BRISCA[key]
  return {
    arrastre: flag('arrastre'),
    sevenSwap: flag('sevenSwap'),
    sixCards: flag('sixCards'),
    bestOf: BRISCA_BEST_OF.find((count) => count === value.bestOf) ?? CLASSIC_BRISCA.bestOf,
    botLevel: readBotLevel(value.botLevel),
    turnTimer: readTurnTimer(value.turnTimer),
  }
}

export function readEscobaVariants(value: unknown): EscobaVariants {
  if (!isRecord(value)) return CLASSIC_ESCOBA
  return {
    target: ESCOBA_TARGETS.find((points) => points === value.target) ?? CLASSIC_ESCOBA.target,
    primera: typeof value.primera === 'boolean' ? value.primera : CLASSIC_ESCOBA.primera,
    botLevel: readBotLevel(value.botLevel),
    turnTimer: readTurnTimer(value.turnTimer),
  }
}

export function readTuteVariants(value: unknown): TuteVariants {
  if (!isRecord(value)) return CLASSIC_TUTE
  return {
    sevenSwap: typeof value.sevenSwap === 'boolean' ? value.sevenSwap : CLASSIC_TUTE.sevenSwap,
    bestOf: BRISCA_BEST_OF.find((count) => count === value.bestOf) ?? CLASSIC_TUTE.bestOf,
    botLevel: readBotLevel(value.botLevel),
    turnTimer: readTurnTimer(value.turnTimer),
  }
}

export function readCinquilloVariants(value: unknown): CinquilloVariants {
  if (!isRecord(value)) return CLASSIC_CINQUILLO
  return {
    target: CINQUILLO_TARGETS.find((points) => points === value.target) ?? CLASSIC_CINQUILLO.target,
    botLevel: readBotLevel(value.botLevel),
    turnTimer: readTurnTimer(value.turnTimer),
  }
}

export function readSieteYMedioVariants(value: unknown): SieteYMedioVariants {
  if (!isRecord(value)) return CLASSIC_SIETE_Y_MEDIO
  return {
    hands: SIETE_HANDS.find((count) => count === value.hands) ?? CLASSIC_SIETE_Y_MEDIO.hands,
    botLevel: readBotLevel(value.botLevel),
    turnTimer: readTurnTimer(value.turnTimer),
  }
}

const READERS: { [G in VariantGame]: (value: unknown) => GameVariants[G] } = {
  chinchon: readChinchonVariants,
  ratscrew: readRatscrewVariants,
  poker: readPokerVariants,
  brisca: readBriscaVariants,
  escoba: readEscobaVariants,
  tute: readTuteVariants,
  cinquillo: readCinquilloVariants,
  sieteymedio: readSieteYMedioVariants,
}

export function readVariants<G extends VariantGame>(game: G, value: unknown): GameVariants[G] {
  return READERS[game](value)
}

/** Las variantes coinciden con las reglas clásicas. */
export function isClassic<G extends VariantGame>(game: G, variants: GameVariants[G]): boolean {
  return sameVariants(variants, CLASSIC_VARIANTS[game])
}

export function sameVariants(first: object, second: object): boolean {
  const a = first as Record<string, unknown>
  const b = second as Record<string, unknown>
  return Object.keys({ ...a, ...b }).every((key) => a[key] === b[key])
}

// Combinaciones guardadas en la cuenta: una predeterminada y favoritas con nombre por juego.

export const MAX_FAVORITE_VARIANTS = 6
export const MAX_VARIANT_NAME_LENGTH = 30

export type VariantFavorite<V> = { name: string; variants: V }

export type VariantPreset<V> = {
  /** Las que se proponen al crear una partida; `null`, las clásicas. */
  default: V | null
  favorites: VariantFavorite<V>[]
}

export type VariantPresets = { [G in VariantGame]?: VariantPreset<GameVariants[G]> }

/** Combinaciones guardadas leídas de los ajustes; lo ilegible se descarta. */
export function readVariantPresets(value: unknown): VariantPresets {
  if (!isRecord(value)) return {}
  const presets: VariantPresets = {}
  for (const game of Object.keys(READERS) as VariantGame[]) {
    const saved = value[game]
    if (!isRecord(saved)) continue
    const favorites = Array.isArray(saved.favorites)
      ? saved.favorites
          .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.name === 'string' && item.name.trim().length > 0)
          .slice(0, MAX_FAVORITE_VARIANTS)
          .map((item) => ({ name: (item.name as string).trim().slice(0, MAX_VARIANT_NAME_LENGTH), variants: readVariants(game, item.variants) }))
      : []
    // Cada juego lee las suyas; TypeScript no relaciona el juego del bucle con su tipo, de ahí la conversión.
    ;(presets as Record<VariantGame, VariantPreset<unknown>>)[game] = { default: saved.default ? readVariants(game, saved.default) : null, favorites }
  }
  return presets
}

/** Variantes con las que se propone empezar: la predeterminada guardada o las clásicas. */
export function defaultVariants<G extends VariantGame>(game: G, presets: VariantPresets): GameVariants[G] {
  return (presets[game]?.default as GameVariants[G] | null | undefined) ?? CLASSIC_VARIANTS[game]
}

/** Guarda una combinación como predeterminada (o vuelve a las clásicas con `null`). */
export function withDefaultVariants<G extends VariantGame>(presets: VariantPresets, game: G, variants: GameVariants[G] | null): VariantPresets {
  const current = presets[game] ?? { default: null, favorites: [] }
  const stored = variants && !isClassic(game, variants) ? variants : null
  return { ...presets, [game]: { ...current, default: stored } }
}

/** Añade una favorita con nombre; si ya hay una con ese nombre, la sustituye. Como mucho `MAX_FAVORITE_VARIANTS`. */
export function withFavoriteVariants<G extends VariantGame>(presets: VariantPresets, game: G, name: string, variants: GameVariants[G]): VariantPresets {
  const current = presets[game] ?? { default: null, favorites: [] }
  const clean = name.trim().slice(0, MAX_VARIANT_NAME_LENGTH)
  if (!clean) return presets
  const others = (current.favorites as VariantFavorite<GameVariants[G]>[]).filter((favorite) => favorite.name !== clean)
  const favorites = [...others, { name: clean, variants }].slice(-MAX_FAVORITE_VARIANTS)
  return { ...presets, [game]: { ...current, favorites } }
}

export function withoutFavoriteVariants(presets: VariantPresets, game: VariantGame, name: string): VariantPresets {
  const current = presets[game]
  if (!current) return presets
  return { ...presets, [game]: { ...current, favorites: current.favorites.filter((favorite) => favorite.name !== name) } }
}
