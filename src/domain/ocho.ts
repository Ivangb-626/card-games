import { createAmericanDeck, POKER_SUITS, shufflePokerCards, type PokerCard, type PokerSuit } from './pokerCards.ts'
import type { BotMove, EngineResult, Random } from './gameEngine.ts'

export const OCHO_MIN_PLAYERS = 2
export const OCHO_MAX_PLAYERS = 6
export const OCHO_TARGET = 100
export const OCHO_WILD_RANK = 8

export type OchoSeat = { id: string; name: string; bot?: true }
export type OchoPhase = 'playing' | 'hand-ended' | 'finished'
export type OchoAction = { type: 'play'; cardId: string; suit?: PokerSuit } | { type: 'draw' } | { type: 'next-hand' }
export type OchoHandResult = { winnerId: string; points: Record<string, number>; blocked: boolean }

export type OchoState = {
  seats: OchoSeat[]
  hand: number
  /** Puntos con los que acaba la partida. */
  target: number
  phase: OchoPhase
  stock: PokerCard[]
  discard: PokerCard[]
  hands: Record<string, PokerCard[]>
  /** Palo en vigor: el de la última carta o el que eligió quien jugó un 8. */
  suit: PokerSuit
  activePlayerId: string
  /** Turnos seguidos pasados con el mazo vacío: si lo hacen todos, la mano está bloqueada. */
  passes: number
  scores: Record<string, number>
  lastHand: OchoHandResult | null
  winners: string[]
  turnStartedAt?: number
}

export type OchoError = 'player-count' | 'not-playing' | 'not-your-turn' | 'unknown-player' | 'card-not-in-hand' | 'not-playable' | 'suit-required' | 'has-playable' | 'hand-not-ended'
export type OchoResult = EngineResult<OchoState, OchoError>

/** Puntos de una carta que queda en la mano: el 8 vale 50, las figuras y el 10 valen 10, el as 1 y el resto su número. */
export function ochoCardPoints(card: PokerCard): number {
  if (card.rank === OCHO_WILD_RANK) return 50
  if (card.rank === 14) return 1
  return card.rank >= 10 ? 10 : card.rank
}

export const ochoTop = (state: Pick<OchoState, 'discard'>): PokerCard => state.discard[state.discard.length - 1]
export const canPlayOcho = (card: PokerCard, top: PokerCard, suit: PokerSuit) => card.rank === OCHO_WILD_RANK || card.suit === suit || card.rank === top.rank
export const isOchoPlayable = (card: PokerCard, state: Pick<OchoState, 'discard' | 'suit'>) => canPlayOcho(card, ochoTop(state), state.suit)
export const ochoPlayable = (state: OchoState, playerId: string) => (state.hands[playerId] ?? []).filter((card) => isOchoPlayable(card, state))

/** Gana quien tiene menos puntos al terminar la partida. */
export function ochoWinners(scores: Record<string, number>): string[] {
  const best = Math.min(...Object.values(scores))
  return Object.keys(scores).filter((id) => scores[id] === best)
}

function dealHand(base: Pick<OchoState, 'seats' | 'hand' | 'scores' | 'target'>, random: Random): OchoState {
  const stock = shufflePokerCards(createAmericanDeck(), random)
  const size = base.seats.length === 2 ? 7 : 5
  const hands: Record<string, PokerCard[]> = {}
  for (const seat of base.seats) hands[seat.id] = stock.splice(0, size)
  const first = stock.shift()!
  return { ...base, phase: 'playing', stock, discard: [first], hands, suit: first.suit, activePlayerId: base.seats[(base.hand - 1) % base.seats.length].id, passes: 0, lastHand: null, winners: [] }
}

export function startOcho(seats: OchoSeat[], random: Random = Math.random, target: number = OCHO_TARGET): OchoResult {
  if (seats.length < OCHO_MIN_PLAYERS || seats.length > OCHO_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  return { ok: true, state: dealHand({ seats, target, hand: 1, scores: Object.fromEntries(seats.map((seat) => [seat.id, 0])) }, random) }
}

function nextSeat(state: OchoState): string {
  const index = state.seats.findIndex((seat) => seat.id === state.activePlayerId)
  return state.seats[(index + 1) % state.seats.length].id
}

function endHand(state: OchoState, winnerId: string, blocked: boolean): OchoState {
  const points: Record<string, number> = {}
  const scores = { ...state.scores }
  for (const seat of state.seats) {
    points[seat.id] = seat.id === winnerId ? 0 : state.hands[seat.id].reduce((sum, card) => sum + ochoCardPoints(card), 0)
    scores[seat.id] += points[seat.id]
  }
  const over = Object.values(scores).some((score) => score >= state.target)
  return { ...state, scores, phase: over ? 'finished' : 'hand-ended', lastHand: { winnerId, points, blocked }, winners: over ? ochoWinners(scores) : [] }
}

/** Mano bloqueada: gana quien se queda con menos puntos (en empate, el primero). */
function blockedWinner(state: OchoState): string {
  const total = (id: string) => state.hands[id].reduce((sum, card) => sum + ochoCardPoints(card), 0)
  return state.seats.reduce((best, seat) => total(seat.id) < total(best.id) ? seat : best, state.seats[0]).id
}

function pass(state: OchoState): OchoState {
  const passes = state.passes + 1
  const next = { ...state, passes }
  return passes >= state.seats.length ? endHand(next, blockedWinner(next), true) : { ...next, activePlayerId: nextSeat(next) }
}

/** Roba una carta; si el mazo está vacío, baraja el descarte salvo la carta de arriba. */
function drawOne(stock: PokerCard[], discard: PokerCard[], random: Random): { card: PokerCard | null; stock: PokerCard[]; discard: PokerCard[] } {
  let pile = stock
  let rest = discard
  if (pile.length === 0 && rest.length > 1) { pile = shufflePokerCards(rest.slice(0, -1), random); rest = rest.slice(-1) }
  return pile.length === 0 ? { card: null, stock: pile, discard: rest } : { card: pile[0], stock: pile.slice(1), discard: rest }
}

export function applyOchoAction(state: OchoState, playerId: string, action: OchoAction, random: Random = Math.random): OchoResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    return { ok: true, state: dealHand({ seats: state.seats, target: state.target, hand: state.hand + 1, scores: state.scores }, random) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  const hand = state.hands[playerId]
  if (action.type === 'draw') {
    if (ochoPlayable(state, playerId).length > 0) return { ok: false, error: 'has-playable' }
    let current = state
    let hands = state.hands
    for (;;) {
      const drawn = drawOne(current.stock, current.discard, random)
      if (!drawn.card) return { ok: true, state: pass({ ...current, hands }) }
      hands = { ...hands, [playerId]: [...hands[playerId], drawn.card] }
      current = { ...current, stock: drawn.stock, discard: drawn.discard, hands }
      if (isOchoPlayable(drawn.card, current)) return { ok: true, state: { ...current, passes: 0 } }
    }
  }
  const card = hand.find((item) => item.id === action.cardId)
  if (!card) return { ok: false, error: 'card-not-in-hand' }
  if (!isOchoPlayable(card, state)) return { ok: false, error: 'not-playable' }
  if (card.rank === OCHO_WILD_RANK && (!action.suit || !POKER_SUITS.includes(action.suit))) return { ok: false, error: 'suit-required' }
  const remaining = hand.filter((item) => item.id !== card.id)
  const next: OchoState = { ...state, hands: { ...state.hands, [playerId]: remaining }, discard: [...state.discard, card], suit: card.rank === OCHO_WILD_RANK ? action.suit! : card.suit, passes: 0 }
  return { ok: true, state: remaining.length === 0 ? endHand(next, playerId, false) : { ...next, activePlayerId: nextSeat(next) } }
}

/** El bot juega la carta de más puntos que pueda, deja el 8 para cuando no tiene otra y elige el palo que más tiene. */
export function nextOchoBotMove(state: OchoState, autoPlay: string[] = []): BotMove<OchoAction> | null {
  if (state.phase !== 'playing') return null
  const seat = state.seats.find((item) => item.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  const playable = ochoPlayable(state, seat.id)
  if (playable.length === 0) return { actorId: seat.id, action: { type: 'draw' } }
  const plain = playable.filter((card) => card.rank !== OCHO_WILD_RANK).sort((a, b) => ochoCardPoints(b) - ochoCardPoints(a))
  const card = plain[0] ?? playable[0]
  if (card.rank !== OCHO_WILD_RANK) return { actorId: seat.id, action: { type: 'play', cardId: card.id } }
  const others = state.hands[seat.id].filter((item) => item.id !== card.id)
  const count = (suit: PokerSuit) => others.filter((item) => item.suit === suit).length
  const suit = POKER_SUITS.reduce((best, item) => count(item) > count(best) ? item : best, card.suit)
  return { actorId: seat.id, action: { type: 'play', cardId: card.id, suit } }
}

export type OchoPublicView = Omit<OchoState, 'stock' | 'discard' | 'hands'> & { stockCount: number; top: PokerCard; counts: Record<string, number> }

export function ochoPublicView(state: OchoState): OchoPublicView {
  const { stock, discard, hands, ...rest } = state
  return { ...rest, stockCount: stock.length, top: ochoTop(state), counts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])) }
}
