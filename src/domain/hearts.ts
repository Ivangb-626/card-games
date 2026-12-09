import { createAmericanDeck, shufflePokerCards, type PokerCard, type PokerSuit } from './pokerCards.ts'
import type { BotMove, EngineResult, Random } from './gameEngine.ts'

export const HEARTS_PLAYERS = 4
export const HEARTS_TARGET = 100
export const HEARTS_PASS_COUNT = 3
export const HEARTS_MOON_POINTS = 26

export type HeartsSeat = { id: string; name: string; bot?: true }
export type HeartsPhase = 'passing' | 'playing' | 'hand-ended' | 'finished'
export type HeartsPassDirection = 'left' | 'right' | 'across' | 'none'
export type HeartsAction = { type: 'pass'; cardIds: string[] } | { type: 'play'; cardId: string } | { type: 'next-hand' }
export type HeartsTrickCard = { playerId: string; card: PokerCard }
export type HeartsHandResult = { points: Record<string, number>; moon: string | null }

export type HeartsState = {
  seats: HeartsSeat[]
  hand: number
  /** Puntos con los que acaba la partida. */
  target: number
  phase: HeartsPhase
  direction: HeartsPassDirection
  hands: Record<string, PokerCard[]>
  /** Cartas que cada jugador ha elegido pasar: se intercambian cuando lo han hecho los cuatro. */
  passes: Record<string, string[]>
  trick: HeartsTrickCard[]
  /** Última baza completa, para que se vea quién se la llevó. */
  lastTrick: { cards: HeartsTrickCard[]; winnerId: string } | null
  activePlayerId: string
  tricksPlayed: number
  heartsBroken: boolean
  /** Puntos de cartas que lleva cada uno en la mano actual. */
  taken: Record<string, number>
  scores: Record<string, number>
  lastHand: HeartsHandResult | null
  winners: string[]
  turnStartedAt?: number
}

export type HeartsError = 'player-count' | 'not-playing' | 'not-passing' | 'not-your-turn' | 'unknown-player' | 'card-not-in-hand' | 'illegal-card' | 'wrong-pass-count' | 'hand-not-ended' | 'already-passed'
export type HeartsResult = EngineResult<HeartsState, HeartsError>

const DIRECTIONS: HeartsPassDirection[] = ['left', 'right', 'across', 'none']
const SUIT_ORDER: PokerSuit[] = ['clubs', 'diamonds', 'spades', 'hearts']

export const isQueenOfSpades = (card: PokerCard) => card.suit === 'spades' && card.rank === 12
export const heartsCardPoints = (card: PokerCard) => card.suit === 'hearts' ? 1 : isQueenOfSpades(card) ? 13 : 0
export const sortHeartsHand = (cards: PokerCard[]) => [...cards].sort((a, b) => SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit) || a.rank - b.rank)
export const heartsWinners = (scores: Record<string, number>): string[] => { const best = Math.min(...Object.values(scores)); return Object.keys(scores).filter((id) => scores[id] === best) }

function dealHand(base: Pick<HeartsState, 'seats' | 'hand' | 'scores' | 'target'>, random: Random): HeartsState {
  const deck = shufflePokerCards(createAmericanDeck(), random)
  const hands: Record<string, PokerCard[]> = {}
  base.seats.forEach((seat, index) => { hands[seat.id] = sortHeartsHand(deck.slice(index * 13, index * 13 + 13)) })
  const direction = DIRECTIONS[(base.hand - 1) % DIRECTIONS.length]
  const state: HeartsState = { ...base, phase: 'passing', direction, hands, passes: {}, trick: [], lastTrick: null, activePlayerId: base.seats[0].id, tricksPlayed: 0, heartsBroken: false, taken: Object.fromEntries(base.seats.map((seat) => [seat.id, 0])), lastHand: null, winners: [] }
  return direction === 'none' ? beginPlay(state) : state
}

function beginPlay(state: HeartsState): HeartsState {
  const leader = state.seats.find((seat) => state.hands[seat.id].some((card) => card.suit === 'clubs' && card.rank === 2))!
  return { ...state, phase: 'playing', passes: {}, activePlayerId: leader.id }
}

export function startHearts(seats: HeartsSeat[], random: Random = Math.random, target: number = HEARTS_TARGET): HeartsResult {
  if (seats.length !== HEARTS_PLAYERS) return { ok: false, error: 'player-count' }
  return { ok: true, state: dealHand({ seats, target, hand: 1, scores: Object.fromEntries(seats.map((seat) => [seat.id, 0])) }, random) }
}

const seatIndex = (state: HeartsState, id: string) => state.seats.findIndex((seat) => seat.id === id)
const nextAfter = (state: HeartsState, id: string) => state.seats[(seatIndex(state, id) + 1) % state.seats.length].id

/** A quién le llega lo que pasa cada jugador según la dirección de la mano. */
function receiver(state: HeartsState, id: string): string {
  const shift = state.direction === 'left' ? 1 : state.direction === 'right' ? 3 : 2
  return state.seats[(seatIndex(state, id) + shift) % state.seats.length].id
}

/** Cartas de la mano que se pueden jugar con esa baza en la mesa. */
export function legalHeartsCards(hand: PokerCard[], trick: HeartsTrickCard[], tricksPlayed: number, heartsBroken: boolean): PokerCard[] {
  if (tricksPlayed === 0 && trick.length === 0) return hand.filter((card) => card.suit === 'clubs' && card.rank === 2)
  if (trick.length === 0) {
    const nonHearts = hand.filter((card) => card.suit !== 'hearts')
    return heartsBroken || nonHearts.length === 0 ? hand : nonHearts
  }
  const lead = trick[0].card.suit
  const following = hand.filter((card) => card.suit === lead)
  if (following.length > 0) return following
  if (tricksPlayed === 0) {
    const safe = hand.filter((card) => heartsCardPoints(card) === 0)
    return safe.length > 0 ? safe : hand
  }
  return hand
}

/** Cartas que el jugador puede jugar ahora. */
export function heartsLegalCards(state: HeartsState, playerId: string): PokerCard[] {
  return state.phase === 'playing' ? legalHeartsCards(state.hands[playerId] ?? [], state.trick, state.tricksPlayed, state.heartsBroken) : []
}

function trickWinner(trick: HeartsTrickCard[]): string {
  const lead = trick[0].card.suit
  return trick.filter((entry) => entry.card.suit === lead).reduce((best, entry) => entry.card.rank > best.card.rank ? entry : best).playerId
}

function endHand(state: HeartsState): HeartsState {
  const points: Record<string, number> = { ...state.taken }
  const moon = state.seats.find((seat) => state.taken[seat.id] === HEARTS_MOON_POINTS)?.id ?? null
  if (moon) for (const seat of state.seats) points[seat.id] = seat.id === moon ? 0 : HEARTS_MOON_POINTS
  const scores = { ...state.scores }
  for (const seat of state.seats) scores[seat.id] += points[seat.id]
  const over = Object.values(scores).some((score) => score >= state.target)
  return { ...state, scores, phase: over ? 'finished' : 'hand-ended', lastHand: { points, moon }, winners: over ? heartsWinners(scores) : [] }
}

export function applyHeartsAction(state: HeartsState, playerId: string, action: HeartsAction, random: Random = Math.random): HeartsResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    return { ok: true, state: dealHand({ seats: state.seats, target: state.target, hand: state.hand + 1, scores: state.scores }, random) }
  }
  if (action.type === 'pass') {
    if (state.phase !== 'passing') return { ok: false, error: 'not-passing' }
    if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
    if (state.passes[playerId]) return { ok: false, error: 'already-passed' }
    const ids = [...new Set(action.cardIds)]
    if (ids.length !== HEARTS_PASS_COUNT) return { ok: false, error: 'wrong-pass-count' }
    if (!ids.every((id) => state.hands[playerId].some((card) => card.id === id))) return { ok: false, error: 'card-not-in-hand' }
    const passes = { ...state.passes, [playerId]: ids }
    if (Object.keys(passes).length < state.seats.length) return { ok: true, state: { ...state, passes, activePlayerId: nextAfter(state, playerId) } }
    const hands: Record<string, PokerCard[]> = {}
    for (const seat of state.seats) hands[seat.id] = state.hands[seat.id].filter((card) => !passes[seat.id].includes(card.id))
    for (const seat of state.seats) {
      const incoming = state.hands[seat.id].filter((card) => passes[seat.id].includes(card.id))
      hands[receiver(state, seat.id)].push(...incoming)
    }
    for (const seat of state.seats) hands[seat.id] = sortHeartsHand(hands[seat.id])
    return { ok: true, state: beginPlay({ ...state, hands, passes }) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  const card = state.hands[playerId].find((item) => item.id === action.cardId)
  if (!card) return { ok: false, error: 'card-not-in-hand' }
  if (!heartsLegalCards(state, playerId).some((item) => item.id === card.id)) return { ok: false, error: 'illegal-card' }
  const hands = { ...state.hands, [playerId]: state.hands[playerId].filter((item) => item.id !== card.id) }
  const trick = [...state.trick, { playerId, card }]
  const heartsBroken = state.heartsBroken || card.suit === 'hearts'
  if (trick.length < state.seats.length) return { ok: true, state: { ...state, hands, trick, heartsBroken, activePlayerId: nextAfter(state, playerId) } }
  const winnerId = trickWinner(trick)
  const taken = { ...state.taken, [winnerId]: state.taken[winnerId] + trick.reduce((sum, entry) => sum + heartsCardPoints(entry.card), 0) }
  const next: HeartsState = { ...state, hands, trick: [], lastTrick: { cards: trick, winnerId }, heartsBroken, taken, tricksPlayed: state.tricksPlayed + 1, activePlayerId: winnerId }
  return { ok: true, state: next.tricksPlayed === 13 ? endHand(next) : next }
}

/** Qué cartas pasa el bot: las más peligrosas (dama, as y rey de picas, los corazones altos) y luego las más altas. */
function botPass(hand: PokerCard[]): string[] {
  const danger = (card: PokerCard) => isQueenOfSpades(card) ? 100 : card.suit === 'spades' && card.rank >= 13 ? 90 : card.suit === 'hearts' ? 40 + card.rank : card.rank
  return [...hand].sort((a, b) => danger(b) - danger(a)).slice(0, HEARTS_PASS_COUNT).map((card) => card.id)
}

/** Juega la carta más baja que no se lleve la baza, descarta las peligrosas cuando falla y sale con cartas bajas. */
function botPlay(state: HeartsState, playerId: string): string {
  const legal = heartsLegalCards(state, playerId)
  const low = (cards: PokerCard[]) => [...cards].sort((a, b) => a.rank - b.rank)
  if (state.trick.length === 0) return low(legal.filter((card) => card.suit !== 'spades' || card.rank < 12))[0]?.id ?? low(legal)[0].id
  const lead = state.trick[0].card.suit
  const following = legal.filter((card) => card.suit === lead)
  if (following.length > 0) {
    const top = Math.max(...state.trick.filter((entry) => entry.card.suit === lead).map((entry) => entry.card.rank))
    const safe = following.filter((card) => card.rank < top)
    const lastToPlay = state.trick.length === state.seats.length - 1
    const trickPoints = state.trick.reduce((sum, entry) => sum + heartsCardPoints(entry.card), 0)
    if (safe.length > 0) return low(safe).reverse()[0].id
    return (lastToPlay && trickPoints === 0 ? low(following).reverse()[0] : low(following)[0]).id
  }
  const queen = legal.find(isQueenOfSpades)
  if (queen) return queen.id
  const hearts = low(legal.filter((card) => card.suit === 'hearts')).reverse()
  return (hearts[0] ?? low(legal).reverse()[0]).id
}

export function nextHeartsBotMove(state: HeartsState, autoPlay: string[] = []): BotMove<HeartsAction> | null {
  if (state.phase !== 'passing' && state.phase !== 'playing') return null
  const seat = state.seats.find((item) => item.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  if (state.phase === 'passing') return { actorId: seat.id, action: { type: 'pass', cardIds: botPass(state.hands[seat.id]) } }
  return { actorId: seat.id, action: { type: 'play', cardId: botPlay(state, seat.id) } }
}

export type HeartsPublicView = Omit<HeartsState, 'hands' | 'passes'> & { counts: Record<string, number>; passed: string[] }

export function heartsPublicView(state: HeartsState): HeartsPublicView {
  const { hands, passes, ...rest } = state
  return { ...rest, counts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])), passed: Object.keys(passes) }
}
