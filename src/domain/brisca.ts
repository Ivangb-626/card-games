// Brisca (Fase 14, decisiones del 2026-12-08): baraja española de 40 cartas, de 2 a 4 jugadores (con 4, por parejas
// enfrentadas), 3 cartas por jugador (6 con su variante). La última carta del mazo, boca arriba, marca el triunfo y es
// la última que se roba. No hay que asistir ni ganar salvo con el arrastre. Cada mano reparte 120 puntos (as 11, tres
// 10, rey 4, caballo 3, sota 2) y la gana quien suma más; la partida, quien gana antes la mitad más una de las manos.
// Con 3 jugadores se retira el 2 de oros para que el reparto sea exacto. Sin dependencias: se comparte con la Edge
// Function.
import { shuffleCards, type ChinchonCard, type SpanishSuit } from './chinchon.ts'
import type { EngineResult, Random } from './gameEngine.ts'
import { CLASSIC_BRISCA, type BriscaVariants } from './variants.ts'

export type BriscaCard = ChinchonCard

export const BRISCA_MIN_PLAYERS = 2
export const BRISCA_MAX_PLAYERS = 4
export const BRISCA_SUITS: SpanishSuit[] = ['oros', 'copas', 'espadas', 'bastos']
/** Rangos de la baraja (sota 10, caballo 11, rey 12), de la que más gana a la que menos. */
export const BRISCA_STRENGTH = [1, 3, 12, 11, 10, 7, 6, 5, 4, 2]
const POINTS: Record<number, number> = { 1: 11, 3: 10, 12: 4, 11: 3, 10: 2 }
/** Puntos de una mano completa. */
export const BRISCA_TOTAL_POINTS = 120
/** Carta que se retira con 3 jugadores (no vale puntos). */
export const THREE_PLAYER_REMOVED = 'oros-2'

export type BriscaSeat = { id: string; name: string; bot?: true }

export type BriscaPlay = { playerId: string; card: BriscaCard }

export type BriscaPhase = 'playing' | 'hand-ended' | 'finished'

/** Resultado de una mano: puntos de cada bando y quién la gana (`null`, empate). */
export type BriscaHandResult = { points: number[]; winner: number | null }

export type BriscaState = {
  seats: BriscaSeat[]
  /** Bandos: un jugador cada uno o, con 4, las parejas (asientos 1 y 3, 2 y 4). Cada bando es una lista de ids. */
  sides: string[][]
  variants: BriscaVariants
  /** Número de mano, desde 1. */
  hand: number
  /** Manos ganadas por cada bando. */
  handsWon: number[]
  phase: BriscaPhase
  /** Mazo boca abajo: se roba por el principio; la última carta es la de triunfo, boca arriba. */
  deck: BriscaCard[]
  trumpSuit: SpanishSuit
  hands: Record<string, BriscaCard[]>
  /** Baza en curso, en el orden en que se juega. */
  trick: BriscaPlay[]
  /** Última baza completa y quién se la llevó, para enseñarla. */
  lastTrick: { plays: BriscaPlay[]; winnerId: string } | null
  activePlayerId: string
  /** Quien salió en la primera baza de la mano (rota en cada mano). */
  starterId: string
  /** Cartas ganadas por cada jugador en la mano. */
  won: Record<string, BriscaCard[]>
  lastHand: BriscaHandResult | null
  /** Bando que gana la partida. */
  winner: number | null
  /** Cuándo empezó el turno en curso (ms), para el temporizador de turno. */
  turnStartedAt?: number
}

export type BriscaAction =
  | { type: 'play'; cardId: string }
  | { type: 'swap-seven' }
  | { type: 'next-hand' }

export type BriscaError =
  | 'player-count'
  | 'not-playing'
  | 'not-your-turn'
  | 'card-not-in-hand'
  | 'must-follow'
  | 'cannot-swap'
  | 'hand-not-ended'
  | 'unknown-player'

export type BriscaResult = EngineResult<BriscaState, BriscaError>

export function briscaPoints(card: BriscaCard): number {
  return POINTS[card.rank] ?? 0
}

/** Fuerza dentro del palo: más es mejor. */
export function briscaStrength(card: BriscaCard): number {
  return BRISCA_STRENGTH.length - BRISCA_STRENGTH.indexOf(card.rank)
}

export function createBriscaDeck(players: number): BriscaCard[] {
  const cards = BRISCA_SUITS.flatMap((suit) => [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map((rank) => ({ id: `${suit}-${rank}`, suit, rank })))
  return players === 3 ? cards.filter((card) => card.id !== THREE_PLAYER_REMOVED) : cards
}

export function briscaVariantsOf(state: Pick<BriscaState, 'variants'>): BriscaVariants {
  return state.variants ?? CLASSIC_BRISCA
}

/** La carta `challenger` gana a `best` (que va ganando la baza) con este triunfo. */
function beats(challenger: BriscaCard, best: BriscaCard, trump: SpanishSuit): boolean {
  if (challenger.suit === best.suit) return briscaStrength(challenger) > briscaStrength(best)
  return challenger.suit === trump
}

/** Jugada que va ganando la baza (o la que la gana, si está completa). */
export function winningPlay(plays: BriscaPlay[], trump: SpanishSuit): BriscaPlay | null {
  return plays.reduce<BriscaPlay | null>((best, play) => !best || beats(play.card, best.card, trump) ? play : best, null)
}

export function sideOf(state: Pick<BriscaState, 'sides'>, playerId: string): number {
  return state.sides.findIndex((side) => side.includes(playerId))
}

/** Carta de triunfo boca arriba, o `null` si ya se robó. */
export function trumpCard(state: Pick<BriscaState, 'deck'>): BriscaCard | null {
  return state.deck[state.deck.length - 1] ?? null
}

/** Lo que hace falta para saber qué cartas se pueden jugar: está tanto en el estado como en la vista pública. */
export type BriscaTurnInfo = {
  trick: BriscaPlay[]
  trumpSuit: SpanishSuit
  /** Cartas en el mazo, contando la de triunfo. */
  deckCount: number
  trumpCard: BriscaCard | null
  variants: BriscaVariants
  phase: BriscaPhase
  activePlayerId: string
}

const turnInfo = (state: BriscaState): BriscaTurnInfo => ({
  trick: state.trick,
  trumpSuit: state.trumpSuit,
  deckCount: state.deck.length,
  trumpCard: trumpCard(state),
  variants: briscaVariantsOf(state),
  phase: state.phase,
  activePlayerId: state.activePlayerId,
})

/** Cartas de `hand` que se pueden jugar ahora. Sin arrastre, o con mazo, todas. */
export function legalCardsFor(hand: BriscaCard[], info: BriscaTurnInfo): BriscaCard[] {
  if (!info.variants.arrastre || info.deckCount > 0 || info.trick.length === 0) return hand
  const led = info.trick[0].card.suit
  const best = winningPlay(info.trick, info.trumpSuit)!.card
  const winners = (cards: BriscaCard[]) => cards.filter((card) => beats(card, best, info.trumpSuit))
  // Asistir al palo y, si se puede, ganar.
  const following = hand.filter((card) => card.suit === led)
  if (following.length > 0) {
    const better = winners(following)
    return better.length > 0 ? better : following
  }
  // Sin el palo, fallar con triunfo ganando si se puede.
  const trumps = hand.filter((card) => card.suit === info.trumpSuit)
  if (trumps.length > 0) {
    const better = winners(trumps)
    if (better.length > 0) return better
    // Si el triunfo que lleva no gana, ya no está obligado a ninguno.
    return best.suit === info.trumpSuit ? hand : trumps
  }
  return hand
}

export function legalBriscaCards(state: BriscaState, playerId: string): BriscaCard[] {
  return legalCardsFor(state.hands[playerId] ?? [], turnInfo(state))
}

/** Se puede cambiar el 7 de triunfo: en su turno, antes de jugar, mientras quede mazo además de la carta de triunfo. */
export function canSwapSevenWith(hand: BriscaCard[], playerId: string, info: BriscaTurnInfo): boolean {
  return info.phase === 'playing'
    && info.variants.sevenSwap
    && info.activePlayerId === playerId
    && info.deckCount > 1
    && info.trumpCard !== null
    && info.trumpCard.rank !== 7
    && hand.some((card) => card.suit === info.trumpSuit && card.rank === 7)
}

export function canSwapSeven(state: BriscaState, playerId: string): boolean {
  return canSwapSevenWith(state.hands[playerId] ?? [], playerId, turnInfo(state))
}

const handSize = (variants: BriscaVariants) => variants.sixCards ? 6 : 3

function sidesFor(seats: BriscaSeat[]): string[][] {
  return seats.length === 4 ? [[seats[0].id, seats[2].id], [seats[1].id, seats[3].id]] : seats.map((seat) => [seat.id])
}

/** Reparte una mano nueva: baraja, cartas, triunfo y quién sale. */
function dealHand(state: Omit<BriscaState, 'deck' | 'hands' | 'trumpSuit' | 'trick' | 'won' | 'activePlayerId'>, random: Random): BriscaState {
  const deck = shuffleCards(createBriscaDeck(state.seats.length), random)
  const size = handSize(state.variants)
  const order = turnOrder(state.seats, state.starterId)
  const hands: Record<string, BriscaCard[]> = Object.fromEntries(state.seats.map((seat) => [seat.id, [] as BriscaCard[]]))
  for (let round = 0; round < size; round += 1) for (const id of order) hands[id].push(deck.shift()!)
  return {
    ...state,
    deck,
    hands,
    trumpSuit: deck[deck.length - 1].suit as SpanishSuit,
    trick: [],
    won: Object.fromEntries(state.seats.map((seat) => [seat.id, [] as BriscaCard[]])),
    activePlayerId: state.starterId,
  }
}

/** Jugadores en orden de juego empezando por `firstId`. */
function turnOrder(seats: BriscaSeat[], firstId: string): string[] {
  const start = seats.findIndex((seat) => seat.id === firstId)
  return seats.map((_, index) => seats[(start + index) % seats.length].id)
}

function nextPlayer(seats: BriscaSeat[], playerId: string): string {
  return turnOrder(seats, playerId)[1]
}

export function startBrisca(seats: BriscaSeat[], random: Random, variants: BriscaVariants = CLASSIC_BRISCA): BriscaResult {
  if (seats.length < BRISCA_MIN_PLAYERS || seats.length > BRISCA_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  const starterId = seats[Math.floor(random() * seats.length)].id
  const sides = sidesFor(seats)
  const state = dealHand({
    seats,
    sides,
    variants,
    hand: 1,
    handsWon: sides.map(() => 0),
    phase: 'playing',
    lastTrick: null,
    starterId,
    lastHand: null,
    winner: null,
  }, random)
  return { ok: true, state }
}

/** Puntos de cada bando con las cartas ganadas. */
export function sidePoints(state: Pick<BriscaState, 'sides' | 'won'>): number[] {
  return state.sides.map((side) => side.reduce((sum, id) => sum + (state.won[id] ?? []).reduce((total, card) => total + briscaPoints(card), 0), 0))
}

/** Bando que gana la mano: el que más puntos suma; con empate, ninguno. */
export function handWinner(points: number[]): number | null {
  const best = Math.max(...points)
  return points.filter((value) => value === best).length === 1 ? points.indexOf(best) : null
}

/** Manos que hay que ganar para llevarse la partida. */
export function handsToWin(variants: BriscaVariants): number {
  return Math.floor(variants.bestOf / 2) + 1
}

function play(state: BriscaState, playerId: string, cardId: string): BriscaResult {
  const card = state.hands[playerId].find((candidate) => candidate.id === cardId)
  if (!card) return { ok: false, error: 'card-not-in-hand' }
  if (!legalBriscaCards(state, playerId).some((candidate) => candidate.id === cardId)) return { ok: false, error: 'must-follow' }
  const hands = { ...state.hands, [playerId]: state.hands[playerId].filter((candidate) => candidate.id !== cardId) }
  const trick = [...state.trick, { playerId, card }]
  if (trick.length < state.seats.length) return { ok: true, state: { ...state, hands, trick, activePlayerId: nextPlayer(state.seats, playerId) } }

  // Baza completa: se la lleva quien la gana y roban todos, empezando por él.
  const winnerId = winningPlay(trick, state.trumpSuit)!.playerId
  const won = { ...state.won, [winnerId]: [...state.won[winnerId], ...trick.map((item) => item.card)] }
  const deck = [...state.deck]
  const drawn = { ...hands }
  if (deck.length > 0) for (const id of turnOrder(state.seats, winnerId)) drawn[id] = [...drawn[id], deck.shift()!]
  const next: BriscaState = { ...state, hands: drawn, deck, trick: [], won, lastTrick: { plays: trick, winnerId }, activePlayerId: winnerId }
  if (Object.values(drawn).some((cards) => cards.length > 0)) return { ok: true, state: next }

  // Mano terminada.
  const points = sidePoints(next)
  const winner = handWinner(points)
  const handsWon = next.handsWon.map((count, index) => index === winner ? count + 1 : count)
  const matchWinner = handsWon.findIndex((count) => count >= handsToWin(briscaVariantsOf(state)))
  return {
    ok: true,
    state: {
      ...next,
      handsWon,
      lastHand: { points, winner },
      phase: matchWinner >= 0 ? 'finished' : 'hand-ended',
      winner: matchWinner >= 0 ? matchWinner : null,
    },
  }
}

function swapSeven(state: BriscaState, playerId: string): BriscaResult {
  if (!canSwapSeven(state, playerId)) return { ok: false, error: 'cannot-swap' }
  const seven = state.hands[playerId].find((card) => card.suit === state.trumpSuit && card.rank === 7)!
  const trump = trumpCard(state)!
  return {
    ok: true,
    state: {
      ...state,
      deck: [...state.deck.slice(0, -1), seven],
      hands: { ...state.hands, [playerId]: state.hands[playerId].map((card) => card.id === seven.id ? trump : card) },
    },
  }
}

export function applyBriscaAction(state: BriscaState, playerId: string, action: BriscaAction, random: Random = Math.random): BriscaResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    const starterId = nextPlayer(state.seats, state.starterId)
    return { ok: true, state: dealHand({ ...state, hand: state.hand + 1, phase: 'playing', lastTrick: null, starterId, lastHand: null }, random) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  return action.type === 'swap-seven' ? swapSeven(state, playerId) : play(state, playerId, action.cardId)
}

/**
 * Expulsión desde la sala: el asiento lo juega la máquina hasta el final. Quitarlo a mitad de mano rompería las parejas
 * y el reparto.
 */
export function briscaSeatToBot(state: BriscaState, playerId: string): BriscaResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  return { ok: true, state: { ...state, seats: state.seats.map((seat) => seat.id === playerId ? { ...seat, bot: true } : seat) } }
}

/** Lo que ven todos: sin el mazo ni las manos; solo cuántas cartas tiene cada uno y la de triunfo. */
export type BriscaPublicView = Omit<BriscaState, 'deck' | 'hands' | 'won'> & {
  deckCount: number
  trumpCard: BriscaCard | null
  handCounts: Record<string, number>
  /** Bazas ganadas por cada jugador (los puntos no se ven hasta el final de la mano). */
  tricksWon: Record<string, number>
}

export function briscaPublicView(state: BriscaState): BriscaPublicView {
  const { deck, hands, won, ...rest } = state
  return {
    ...rest,
    deckCount: deck.length,
    trumpCard: trumpCard(state),
    handCounts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])),
    tricksWon: Object.fromEntries(Object.entries(won).map(([id, cards]) => [id, cards.length / state.seats.length])),
  }
}
