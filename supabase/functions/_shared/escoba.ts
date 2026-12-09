// Escoba del 15 (Fase 15, decisiones del 2026-12-09): baraja española de 40 cartas, de 2 a 4 jugadores (con 4, por
// parejas enfrentadas). Las cartas valen su número del as al 7, la sota 8, el caballo 9 y el rey 10. Se reparten 3
// cartas a cada uno y 4 a la mesa; si las de la mesa suman 15 (o 30 en dos grupos de 15), se las lleva quien reparte
// como escoba. Por turnos, cada uno juega una carta: se lleva las cartas de la mesa que suman 15 con ella o la deja en
// la mesa. Llevarse todas es escoba. Al acabarse las manos se reparten 3 más; al acabarse el mazo, quien se llevó
// cartas el último se lleva lo que queda. Cada mano puntúa escobas, cartas, oros, el 7 de oros y los sietes (o la
// primera); gana la partida quien llega antes al objetivo. Sin dependencias: se comparte con la Edge Function.
import { shuffleCards, type ChinchonCard, type SpanishSuit } from './chinchon.ts'
import type { EngineResult, Random } from './gameEngine.ts'
import { CLASSIC_ESCOBA, type EscobaVariants } from './variants.ts'

export type EscobaCard = ChinchonCard

export const ESCOBA_MIN_PLAYERS = 2
export const ESCOBA_MAX_PLAYERS = 4
export const ESCOBA_SUITS: SpanishSuit[] = ['oros', 'copas', 'espadas', 'bastos']
/** Lo que hay que sumar con la carta jugada para llevarse cartas. */
export const ESCOBA_SUM = 15
const HAND_SIZE = 3
const TABLE_SIZE = 4
/** Puntos de cada carta en la primera (7 21, 6 18, as 16, 5 15, 4 14, 3 13, 2 12, figuras 10). */
const PRIMERA: Record<number, number> = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 10: 10, 11: 10, 12: 10 }
export const SEVEN_OF_OROS = 'oros-7'

export type EscobaSeat = { id: string; name: string; bot?: true }

export type EscobaPhase = 'playing' | 'hand-ended' | 'finished'

/** Última jugada, para enseñarla: la carta, lo que se llevó y si fue escoba. Sin carta, la escoba del reparto. */
export type EscobaMove = { playerId: string; card: EscobaCard | null; captured: EscobaCard[]; escobas: number }

/** Recuento de un bando al final de la mano. `primera`: sus puntos, solo con esa variante. */
export type EscobaTally = { cards: number; oros: number; sevens: number; sevenOfOros: boolean; escobas: number; primera: number }

/** Puntos de un bando en la mano, por concepto. */
export type EscobaHandPoints = { escobas: number; cards: number; oros: number; sevenOfOros: number; sevens: number; total: number }

export type EscobaHandResult = { tallies: EscobaTally[]; points: EscobaHandPoints[] }

export type EscobaState = {
  seats: EscobaSeat[]
  /** Bandos: un jugador cada uno o, con 4, las parejas (asientos 1 y 3, 2 y 4). Cada bando es una lista de ids. */
  sides: string[][]
  variants: EscobaVariants
  /** Número de mano, desde 1. */
  hand: number
  /** Puntos de la partida de cada bando. */
  scores: number[]
  phase: EscobaPhase
  deck: EscobaCard[]
  hands: Record<string, EscobaCard[]>
  table: EscobaCard[]
  /** Cartas que se ha llevado cada jugador en la mano. */
  captured: Record<string, EscobaCard[]>
  /** Escobas de cada jugador en la mano. */
  escobas: Record<string, number>
  /** Quien se llevó cartas el último: se queda lo que quede en la mesa al final. */
  lastCapturerId: string | null
  /** Quien reparte en esta mano (rota en cada mano); empieza a jugar el siguiente. */
  dealerId: string
  activePlayerId: string
  lastMove: EscobaMove | null
  lastHand: EscobaHandResult | null
  /** Bando que gana la partida. */
  winner: number | null
  /** Cuándo empezó el turno en curso (ms), para el temporizador de turno. */
  turnStartedAt?: number
}

/** `capture`: ids de las cartas de la mesa que se lleva; vacío, la carta se queda en la mesa. */
export type EscobaAction =
  | { type: 'play'; cardId: string; capture: string[] }
  | { type: 'next-hand' }

export type EscobaError =
  | 'player-count'
  | 'not-playing'
  | 'not-your-turn'
  | 'card-not-in-hand'
  | 'not-on-table'
  | 'wrong-sum'
  | 'hand-not-ended'
  | 'unknown-player'

export type EscobaResult = EngineResult<EscobaState, EscobaError>

/** Valor de la carta para sumar 15: su número del as al 7, la sota 8, el caballo 9 y el rey 10. */
export function escobaValue(card: EscobaCard): number {
  return card.rank <= 7 ? card.rank : card.rank - 2
}

export function primeraValue(card: EscobaCard): number {
  return PRIMERA[card.rank] ?? 0
}

export function createEscobaDeck(): EscobaCard[] {
  return ESCOBA_SUITS.flatMap((suit) => [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map((rank) => ({ id: `${suit}-${rank}`, suit, rank })))
}

export function escobaVariantsOf(state: Pick<EscobaState, 'variants'>): EscobaVariants {
  return state.variants ?? CLASSIC_ESCOBA
}

export const sumOf = (cards: EscobaCard[]) => cards.reduce((sum, card) => sum + escobaValue(card), 0)

/** Grupos de cartas de `table` que suman `target`, cada uno en el orden de la mesa. */
export function subsetsSumming(table: EscobaCard[], target: number): EscobaCard[][] {
  const found: EscobaCard[][] = []
  const walk = (start: number, left: number, chosen: EscobaCard[]) => {
    if (left === 0 && chosen.length > 0) found.push(chosen)
    if (left <= 0) return
    for (let index = start; index < table.length; index += 1) walk(index + 1, left - escobaValue(table[index]), [...chosen, table[index]])
  }
  walk(0, target, [])
  return found
}

/** Cartas de la mesa que se puede llevar `card`: todos los grupos que suman 15 con ella. */
export function captureOptions(table: EscobaCard[], card: EscobaCard): EscobaCard[][] {
  const left = ESCOBA_SUM - escobaValue(card)
  return left > 0 ? subsetsSumming(table, left) : []
}

/** Escobas del reparto: 1 si la mesa suma 15 y 2 si suma 30 en dos grupos de 15. */
export function dealEscobas(table: EscobaCard[]): number {
  const total = sumOf(table)
  if (total === ESCOBA_SUM) return 1
  if (total === ESCOBA_SUM * 2 && subsetsSumming(table, ESCOBA_SUM).length > 0) return 2
  return 0
}

export function sideOf(state: Pick<EscobaState, 'sides'>, playerId: string): number {
  return state.sides.findIndex((side) => side.includes(playerId))
}

function sidesFor(seats: EscobaSeat[]): string[][] {
  return seats.length === 4 ? [[seats[0].id, seats[2].id], [seats[1].id, seats[3].id]] : seats.map((seat) => [seat.id])
}

/** Jugadores en orden de juego empezando por `firstId`. */
function turnOrder(seats: EscobaSeat[], firstId: string): string[] {
  const start = seats.findIndex((seat) => seat.id === firstId)
  return seats.map((_, index) => seats[(start + index) % seats.length].id)
}

function nextPlayer(seats: EscobaSeat[], playerId: string): string {
  return turnOrder(seats, playerId)[1]
}

const emptyPerSeat = <T>(seats: EscobaSeat[], value: () => T): Record<string, T> => Object.fromEntries(seats.map((seat) => [seat.id, value()]))

/** Da 3 cartas a cada uno, empezando por quien juega primero. */
function dealHands(seats: EscobaSeat[], deck: EscobaCard[], firstId: string): Record<string, EscobaCard[]> {
  const hands = emptyPerSeat<EscobaCard[]>(seats, () => [])
  for (let round = 0; round < HAND_SIZE; round += 1) for (const id of turnOrder(seats, firstId)) hands[id].push(deck.shift()!)
  return hands
}

/** Reparte una mano nueva: baraja, 3 cartas a cada uno, 4 a la mesa y la escoba del reparto si la hay. */
function dealHand(state: Omit<EscobaState, 'deck' | 'hands' | 'table' | 'captured' | 'escobas' | 'lastCapturerId' | 'activePlayerId' | 'lastMove'>, random: Random): EscobaState {
  const deck = shuffleCards(createEscobaDeck(), random)
  const first = nextPlayer(state.seats, state.dealerId)
  const hands = dealHands(state.seats, deck, first)
  const table = deck.splice(0, TABLE_SIZE)
  const captured = emptyPerSeat<EscobaCard[]>(state.seats, () => [])
  const escobas = emptyPerSeat(state.seats, () => 0)
  const dealt = dealEscobas(table)
  const base = { ...state, deck, hands, captured, escobas, activePlayerId: first }
  if (dealt === 0) return { ...base, table, lastCapturerId: null, lastMove: null }
  captured[state.dealerId] = table
  escobas[state.dealerId] = dealt
  return { ...base, table: [], lastCapturerId: state.dealerId, lastMove: { playerId: state.dealerId, card: null, captured: table, escobas: dealt } }
}

export function startEscoba(seats: EscobaSeat[], random: Random, variants: EscobaVariants = CLASSIC_ESCOBA): EscobaResult {
  if (seats.length < ESCOBA_MIN_PLAYERS || seats.length > ESCOBA_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  const dealerId = seats[Math.floor(random() * seats.length)].id
  const sides = sidesFor(seats)
  const state = dealHand({
    seats,
    sides,
    variants,
    hand: 1,
    scores: sides.map(() => 0),
    phase: 'playing',
    dealerId,
    lastHand: null,
    winner: null,
  }, random)
  return { ok: true, state }
}

/** Recuento de cada bando con las cartas que se ha llevado. */
export function escobaTallies(state: Pick<EscobaState, 'sides' | 'captured' | 'escobas'>): EscobaTally[] {
  return state.sides.map((side) => {
    const cards = side.flatMap((id) => state.captured[id] ?? [])
    const best = ESCOBA_SUITS.map((suit) => Math.max(0, ...cards.filter((card) => card.suit === suit).map(primeraValue)))
    return {
      cards: cards.length,
      oros: cards.filter((card) => card.suit === 'oros').length,
      sevens: cards.filter((card) => card.rank === 7).length,
      sevenOfOros: cards.some((card) => card.id === SEVEN_OF_OROS),
      escobas: side.reduce((sum, id) => sum + (state.escobas[id] ?? 0), 0),
      primera: best.reduce((sum, value) => sum + value, 0),
    }
  })
}

/** 1 punto al único bando con más; con empate, a nadie. */
function mostOf(values: number[]): number[] {
  const best = Math.max(...values)
  const unique = values.filter((value) => value === best).length === 1
  return values.map((value) => unique && value === best ? 1 : 0)
}

/** Puntos de la mano: escobas, más cartas, más oros, el 7 de oros y más sietes (o la primera). */
export function escobaHandPoints(tallies: EscobaTally[], variants: EscobaVariants): EscobaHandPoints[] {
  const cards = mostOf(tallies.map((tally) => tally.cards))
  const oros = mostOf(tallies.map((tally) => tally.oros))
  const sevens = mostOf(tallies.map((tally) => variants.primera ? tally.primera : tally.sevens))
  return tallies.map((tally, index) => {
    const points = { escobas: tally.escobas, cards: cards[index], oros: oros[index], sevenOfOros: tally.sevenOfOros ? 1 : 0, sevens: sevens[index] }
    return { ...points, total: points.escobas + points.cards + points.oros + points.sevenOfOros + points.sevens }
  })
}

/** Bando que gana la partida: el que más tiene si llega al objetivo y nadie le iguala; si no, se sigue. */
export function escobaMatchWinner(scores: number[], target: number): number | null {
  const best = Math.max(...scores)
  if (best < target || scores.filter((score) => score === best).length > 1) return null
  return scores.indexOf(best)
}

/** Cierra la mano: lo que queda en la mesa es para quien se llevó cartas el último, y se cuentan los puntos. */
function endHand(state: EscobaState): EscobaState {
  const captured = { ...state.captured }
  if (state.table.length > 0 && state.lastCapturerId) captured[state.lastCapturerId] = [...captured[state.lastCapturerId], ...state.table]
  const tallies = escobaTallies({ ...state, captured })
  const points = escobaHandPoints(tallies, escobaVariantsOf(state))
  const scores = state.scores.map((score, index) => score + points[index].total)
  const winner = escobaMatchWinner(scores, escobaVariantsOf(state).target)
  return {
    ...state,
    captured,
    table: state.lastCapturerId ? [] : state.table,
    scores,
    lastHand: { tallies, points },
    phase: winner === null ? 'hand-ended' : 'finished',
    winner,
  }
}

function play(state: EscobaState, playerId: string, cardId: string, captureIds: string[]): EscobaResult {
  const card = state.hands[playerId].find((candidate) => candidate.id === cardId)
  if (!card) return { ok: false, error: 'card-not-in-hand' }
  const ids = [...new Set(captureIds)]
  const taken = ids.map((id) => state.table.find((candidate) => candidate.id === id))
  if (taken.some((candidate) => !candidate)) return { ok: false, error: 'not-on-table' }
  const takenCards = taken as EscobaCard[]
  if (takenCards.length > 0 && sumOf(takenCards) + escobaValue(card) !== ESCOBA_SUM) return { ok: false, error: 'wrong-sum' }

  const hands = { ...state.hands, [playerId]: state.hands[playerId].filter((candidate) => candidate.id !== cardId) }
  let next: EscobaState
  if (takenCards.length === 0) {
    next = { ...state, hands, table: [...state.table, card], lastMove: { playerId, card, captured: [], escobas: 0 } }
  } else {
    const table = state.table.filter((candidate) => !ids.includes(candidate.id))
    const escoba = table.length === 0 ? 1 : 0
    next = {
      ...state,
      hands,
      table,
      captured: { ...state.captured, [playerId]: [...state.captured[playerId], card, ...takenCards] },
      escobas: { ...state.escobas, [playerId]: state.escobas[playerId] + escoba },
      lastCapturerId: playerId,
      lastMove: { playerId, card, captured: takenCards, escobas: escoba },
    }
  }
  const following = nextPlayer(state.seats, playerId)
  if (Object.values(next.hands).some((cards) => cards.length > 0)) return { ok: true, state: { ...next, activePlayerId: following } }
  // Sin cartas en las manos: se reparten 3 más o, sin mazo, se acaba la mano.
  if (next.deck.length > 0) {
    const deck = [...next.deck]
    return { ok: true, state: { ...next, deck, hands: dealHands(state.seats, deck, following), activePlayerId: following } }
  }
  return { ok: true, state: endHand(next) }
}

export function applyEscobaAction(state: EscobaState, playerId: string, action: EscobaAction, random: Random = Math.random): EscobaResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    const dealerId = nextPlayer(state.seats, state.dealerId)
    return { ok: true, state: dealHand({ ...state, hand: state.hand + 1, phase: 'playing', dealerId, lastHand: null }, random) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  return play(state, playerId, action.cardId, Array.isArray(action.capture) ? action.capture : [])
}

/** Expulsión desde la sala: el asiento lo juega la máquina hasta el final, para no romper las parejas ni el reparto. */
export function escobaSeatToBot(state: EscobaState, playerId: string): EscobaResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  return { ok: true, state: { ...state, seats: state.seats.map((seat) => seat.id === playerId ? { ...seat, bot: true } : seat) } }
}

/** Lo que ven todos: la mesa y lo que se lleva cada uno a la vista (cuántas cartas y escobas), sin el mazo ni las manos. */
export type EscobaPublicView = Omit<EscobaState, 'deck' | 'hands' | 'captured'> & {
  deckCount: number
  handCounts: Record<string, number>
  capturedCounts: Record<string, number>
}

export function escobaPublicView(state: EscobaState): EscobaPublicView {
  const { deck, hands, captured, ...rest } = state
  return {
    ...rest,
    deckCount: deck.length,
    handCounts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])),
    capturedCounts: Object.fromEntries(Object.entries(captured).map(([id, cards]) => [id, cards.length])),
  }
}
