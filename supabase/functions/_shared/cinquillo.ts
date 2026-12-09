// Cinquillo (Fase 17, decisiones del 2026-12-09): baraja española de 40 cartas, de 3 a 6 jugadores. Se reparten todas
// las cartas y sale quien tiene el 5 de oros, que lo juega. Cada palo se abre con su 5 y crece hacia abajo (4, 3, 2, as)
// y hacia arriba (6, 7, sota, caballo, rey). Quien puede jugar está obligado a hacerlo; si no, pasa. La mano acaba
// cuando alguien se queda sin cartas y los demás suman las que les quedan; al llegar alguien al objetivo, gana la
// partida quien menos puntos tiene (con empate en cabeza, se juega otra mano). Sin dependencias: se comparte con la
// Edge Function.
import { shuffleCards, type ChinchonCard, type SpanishSuit } from './chinchon.ts'
import type { EngineResult, Random } from './gameEngine.ts'
import { CLASSIC_CINQUILLO, type CinquilloVariants } from './variants.ts'

export type CinquilloCard = ChinchonCard

export const CINQUILLO_MIN_PLAYERS = 3
export const CINQUILLO_MAX_PLAYERS = 6
export const CINQUILLO_SUITS: SpanishSuit[] = ['oros', 'copas', 'espadas', 'bastos']
/** Orden de cada palo: el 5 en medio. */
export const CINQUILLO_RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]
export const OPENING_CARD = 'oros-5'

export type CinquilloSeat = { id: string; name: string; bot?: true }

export type CinquilloPhase = 'playing' | 'hand-ended' | 'finished'

/** Lo jugado de cada palo: la carta más baja y la más alta (índices de `CINQUILLO_RANKS`), o `null` si no se ha abierto. */
export type CinquilloLine = { low: number; high: number } | null
export type CinquilloTable = Record<SpanishSuit, CinquilloLine>

/** Última jugada, para enseñarla; sin carta, pasó. */
export type CinquilloMove = { playerId: string; card: CinquilloCard | null }

/** Fin de mano: quién se quedó sin cartas y cuántas le quedaban a cada uno (son sus puntos). */
export type CinquilloHandResult = { winnerId: string; cardsLeft: Record<string, number> }

export type CinquilloState = {
  seats: CinquilloSeat[]
  variants: CinquilloVariants
  hand: number
  /** Puntos acumulados de cada jugador: menos es mejor. */
  scores: Record<string, number>
  phase: CinquilloPhase
  hands: Record<string, CinquilloCard[]>
  table: CinquilloTable
  activePlayerId: string
  dealerId: string
  lastMove: CinquilloMove | null
  lastHand: CinquilloHandResult | null
  /** Quien gana la partida. */
  winner: string | null
  turnStartedAt?: number
}

export type CinquilloAction = { type: 'play'; cardId: string } | { type: 'pass' } | { type: 'next-hand' }

export type CinquilloError =
  | 'player-count'
  | 'not-playing'
  | 'not-your-turn'
  | 'card-not-in-hand'
  | 'cannot-play-card'
  | 'must-play'
  | 'hand-not-ended'
  | 'unknown-player'

export type CinquilloResult = EngineResult<CinquilloState, CinquilloError>

export function cinquilloVariantsOf(state: Pick<CinquilloState, 'variants'>): CinquilloVariants {
  return state.variants ?? CLASSIC_CINQUILLO
}

const rankIndex = (card: CinquilloCard) => CINQUILLO_RANKS.indexOf(card.rank)
const FIVE = CINQUILLO_RANKS.indexOf(5)

export const emptyTable = (): CinquilloTable => ({ oros: null, copas: null, espadas: null, bastos: null })

/** Se puede poner `card` en la mesa: el 5 de oros para empezar, el 5 de un palo sin abrir o la siguiente de su línea. */
export function canPlace(table: CinquilloTable, card: CinquilloCard): boolean {
  const suit = card.suit as SpanishSuit
  const index = rankIndex(card)
  if (table.oros === null) return card.id === OPENING_CARD
  const line = table[suit]
  if (line === null) return index === FIVE
  return index === line.low - 1 || index === line.high + 1
}

export function legalCinquilloCards(hand: CinquilloCard[], table: CinquilloTable): CinquilloCard[] {
  return hand.filter((card) => canPlace(table, card))
}

/** Pone la carta en la mesa (sin comprobar que se pueda). */
export function placeCard(table: CinquilloTable, card: CinquilloCard): CinquilloTable {
  const suit = card.suit as SpanishSuit
  const index = rankIndex(card)
  const line = table[suit]
  return { ...table, [suit]: line === null ? { low: index, high: index } : { low: Math.min(line.low, index), high: Math.max(line.high, index) } }
}

/** Cartas de un palo que hay en la mesa, de la más baja a la más alta. */
export function lineCards(table: CinquilloTable, suit: SpanishSuit): CinquilloCard[] {
  const line = table[suit]
  if (!line) return []
  return CINQUILLO_RANKS.slice(line.low, line.high + 1).map((rank) => ({ id: `${suit}-${rank}`, suit, rank }))
}

export function createCinquilloDeck(): CinquilloCard[] {
  return CINQUILLO_SUITS.flatMap((suit) => CINQUILLO_RANKS.map((rank) => ({ id: `${suit}-${rank}`, suit, rank })))
}

function turnOrder(seats: CinquilloSeat[], firstId: string): string[] {
  const start = seats.findIndex((seat) => seat.id === firstId)
  return seats.map((_, index) => seats[(start + index) % seats.length].id)
}

const nextPlayer = (seats: CinquilloSeat[], playerId: string) => turnOrder(seats, playerId)[1]

type DealBase = Omit<CinquilloState, 'hands' | 'table' | 'activePlayerId' | 'lastMove'>

/** Reparte toda la baraja empezando por el siguiente a quien reparte; sale quien tiene el 5 de oros. */
function dealHand(state: DealBase, random: Random): CinquilloState {
  const deck = shuffleCards(createCinquilloDeck(), random)
  const order = turnOrder(state.seats, nextPlayer(state.seats, state.dealerId))
  const hands: Record<string, CinquilloCard[]> = Object.fromEntries(state.seats.map((seat) => [seat.id, [] as CinquilloCard[]]))
  deck.forEach((card, index) => hands[order[index % order.length]].push(card))
  const opener = state.seats.find((seat) => hands[seat.id].some((card) => card.id === OPENING_CARD))!.id
  return { ...state, hands, table: emptyTable(), activePlayerId: opener, lastMove: null }
}

export function startCinquillo(seats: CinquilloSeat[], random: Random, variants: CinquilloVariants = CLASSIC_CINQUILLO): CinquilloResult {
  if (seats.length < CINQUILLO_MIN_PLAYERS || seats.length > CINQUILLO_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  const dealerId = seats[Math.floor(random() * seats.length)].id
  return {
    ok: true,
    state: dealHand({
      seats,
      variants,
      hand: 1,
      scores: Object.fromEntries(seats.map((seat) => [seat.id, 0])),
      phase: 'playing',
      dealerId,
      lastHand: null,
      winner: null,
    }, random),
  }
}

/** Quien gana la partida: con alguien en el objetivo, el único con menos puntos; si no, nadie todavía. */
export function cinquilloMatchWinner(scores: Record<string, number>, target: number): string | null {
  const values = Object.values(scores)
  if (Math.max(...values) < target) return null
  const best = Math.min(...values)
  const leaders = Object.keys(scores).filter((id) => scores[id] === best)
  return leaders.length === 1 ? leaders[0] : null
}

function play(state: CinquilloState, playerId: string, cardId: string): CinquilloResult {
  const card = state.hands[playerId].find((candidate) => candidate.id === cardId)
  if (!card) return { ok: false, error: 'card-not-in-hand' }
  if (!canPlace(state.table, card)) return { ok: false, error: 'cannot-play-card' }
  const hands = { ...state.hands, [playerId]: state.hands[playerId].filter((candidate) => candidate.id !== cardId) }
  const next: CinquilloState = { ...state, hands, table: placeCard(state.table, card), lastMove: { playerId, card } }
  if (hands[playerId].length > 0) return { ok: true, state: { ...next, activePlayerId: nextPlayer(state.seats, playerId) } }
  // Sin cartas: acaba la mano y los demás suman las que les quedan.
  const cardsLeft = Object.fromEntries(state.seats.map((seat) => [seat.id, hands[seat.id].length]))
  const scores = Object.fromEntries(state.seats.map((seat) => [seat.id, state.scores[seat.id] + cardsLeft[seat.id]]))
  const winner = cinquilloMatchWinner(scores, cinquilloVariantsOf(state).target)
  return { ok: true, state: { ...next, scores, lastHand: { winnerId: playerId, cardsLeft }, phase: winner ? 'finished' : 'hand-ended', winner } }
}

export function applyCinquilloAction(state: CinquilloState, playerId: string, action: CinquilloAction, random: Random = Math.random): CinquilloResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    return { ok: true, state: dealHand({ ...state, hand: state.hand + 1, phase: 'playing', dealerId: nextPlayer(state.seats, state.dealerId), lastHand: null }, random) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  if (action.type === 'play') return play(state, playerId, action.cardId)
  // Solo se pasa sin ninguna carta que poner.
  if (legalCinquilloCards(state.hands[playerId], state.table).length > 0) return { ok: false, error: 'must-play' }
  return { ok: true, state: { ...state, activePlayerId: nextPlayer(state.seats, playerId), lastMove: { playerId, card: null } } }
}

/** Expulsión desde la sala: el asiento lo juega la máquina hasta el final, para no perder sus cartas. */
export function cinquilloSeatToBot(state: CinquilloState, playerId: string): CinquilloResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  return { ok: true, state: { ...state, seats: state.seats.map((seat) => seat.id === playerId ? { ...seat, bot: true } : seat) } }
}

/** Lo que ven todos: la mesa y cuántas cartas tiene cada uno, sin las manos. */
export type CinquilloPublicView = Omit<CinquilloState, 'hands'> & { handCounts: Record<string, number> }

export function cinquilloPublicView(state: CinquilloState): CinquilloPublicView {
  const { hands, ...rest } = state
  return { ...rest, handCounts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])) }
}
