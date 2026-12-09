import { createAmericanDeck, shufflePokerCards, type PokerCard, type PokerSuit } from './pokerCards.ts'
import type { BotMove, EngineResult, Random } from './gameEngine.ts'

export const SPADES_PLAYERS = 4
export const SPADES_TARGET = 250
export const SPADES_NIL_BONUS = 100
export const SPADES_BAG_LIMIT = 10
export const SPADES_BAG_PENALTY = 100

export type SpadesSeat = { id: string; name: string; bot?: true }
export type SpadesPhase = 'bidding' | 'playing' | 'hand-ended' | 'finished'
export type SpadesAction = { type: 'bid'; bid: number } | { type: 'play'; cardId: string } | { type: 'next-hand' }
export type SpadesTrickCard = { playerId: string; card: PokerCard }
/** Resultado de un equipo en una mano: contrato, bazas, puntos y bolsas nuevas. */
export type SpadesTeamResult = { bid: number; tricks: number; points: number; nil: number; bags: number; penalty: boolean }

export type SpadesState = {
  seats: SpadesSeat[]
  hand: number
  /** Puntos con los que acaba la partida. */
  target: number
  phase: SpadesPhase
  hands: Record<string, PokerCard[]>
  /** `null` hasta que el jugador puja; 0 es «nil» (no llevarse ninguna baza). */
  bids: Record<string, number | null>
  trick: SpadesTrickCard[]
  lastTrick: { cards: SpadesTrickCard[]; winnerId: string } | null
  activePlayerId: string
  tricksPlayed: number
  spadesBroken: boolean
  tricksWon: Record<string, number>
  /** Puntos y bolsas por equipo: el 0 son los asientos 1 y 3, el 1 los asientos 2 y 4. */
  scores: [number, number]
  bags: [number, number]
  lastHand: [SpadesTeamResult, SpadesTeamResult] | null
  winners: string[]
  turnStartedAt?: number
}

export type SpadesError = 'player-count' | 'not-bidding' | 'not-playing' | 'not-your-turn' | 'unknown-player' | 'invalid-bid' | 'card-not-in-hand' | 'illegal-card' | 'hand-not-ended'
export type SpadesResult = EngineResult<SpadesState, SpadesError>

const SUIT_ORDER: PokerSuit[] = ['clubs', 'diamonds', 'hearts', 'spades']
export const sortSpadesHand = (cards: PokerCard[]) => [...cards].sort((a, b) => SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit) || a.rank - b.rank)
export const spadesTeamOf = (state: Pick<SpadesState, 'seats'>, playerId: string): 0 | 1 => (state.seats.findIndex((seat) => seat.id === playerId) % 2) as 0 | 1
export const spadesTeamMembers = (state: Pick<SpadesState, 'seats'>, team: 0 | 1) => state.seats.filter((_, index) => index % 2 === team).map((seat) => seat.id)

function dealHand(base: Pick<SpadesState, 'seats' | 'hand' | 'scores' | 'bags' | 'target'>, random: Random): SpadesState {
  const deck = shufflePokerCards(createAmericanDeck(), random)
  const hands: Record<string, PokerCard[]> = {}
  base.seats.forEach((seat, index) => { hands[seat.id] = sortSpadesHand(deck.slice(index * 13, index * 13 + 13)) })
  return { ...base, phase: 'bidding', hands, bids: Object.fromEntries(base.seats.map((seat) => [seat.id, null])), trick: [], lastTrick: null, activePlayerId: base.seats[(base.hand - 1) % base.seats.length].id, tricksPlayed: 0, spadesBroken: false, tricksWon: Object.fromEntries(base.seats.map((seat) => [seat.id, 0])), lastHand: null, winners: [] }
}

export function startSpades(seats: SpadesSeat[], random: Random = Math.random, target: number = SPADES_TARGET): SpadesResult {
  if (seats.length !== SPADES_PLAYERS) return { ok: false, error: 'player-count' }
  return { ok: true, state: dealHand({ seats, target, hand: 1, scores: [0, 0], bags: [0, 0] }, random) }
}

const nextAfter = (state: SpadesState, id: string) => state.seats[(state.seats.findIndex((seat) => seat.id === id) + 1) % state.seats.length].id

/** Cartas de la mano que se pueden jugar con esa baza en la mesa. */
export function legalSpadesCards(hand: PokerCard[], trick: SpadesTrickCard[], spadesBroken: boolean): PokerCard[] {
  if (trick.length === 0) {
    const others = hand.filter((card) => card.suit !== 'spades')
    return spadesBroken || others.length === 0 ? hand : others
  }
  const following = hand.filter((card) => card.suit === trick[0].card.suit)
  return following.length > 0 ? following : hand
}

export const spadesLegalCards = (state: SpadesState, playerId: string) => state.phase === 'playing' ? legalSpadesCards(state.hands[playerId] ?? [], state.trick, state.spadesBroken) : []

export function spadesTrickWinner(trick: SpadesTrickCard[]): string {
  const trumps = trick.filter((entry) => entry.card.suit === 'spades')
  const pool = trumps.length > 0 ? trumps : trick.filter((entry) => entry.card.suit === trick[0].card.suit)
  return pool.reduce((best, entry) => entry.card.rank > best.card.rank ? entry : best).playerId
}

function scoreTeam(state: SpadesState, team: 0 | 1, bagsBefore: number): { result: SpadesTeamResult; bags: number } {
  const members = spadesTeamMembers(state, team)
  const bids = members.map((id) => state.bids[id] ?? 0)
  const teamBid = bids.reduce((sum, bid) => sum + bid, 0)
  const tricks = members.reduce((sum, id) => sum + state.tricksWon[id], 0)
  let nil = 0
  for (const id of members) if (state.bids[id] === 0) nil += state.tricksWon[id] === 0 ? SPADES_NIL_BONUS : -SPADES_NIL_BONUS
  let points = nil
  let newBags = 0
  if (teamBid > 0) {
    if (tricks >= teamBid) { newBags = tricks - teamBid; points += teamBid * 10 + newBags } else points -= teamBid * 10
  } else newBags = tricks
  let bags = bagsBefore + newBags
  let penalty = false
  while (bags >= SPADES_BAG_LIMIT) { bags -= SPADES_BAG_LIMIT; points -= SPADES_BAG_PENALTY; penalty = true }
  return { result: { bid: teamBid, tricks, points, nil, bags: newBags, penalty }, bags }
}

function endHand(state: SpadesState): SpadesState {
  const first = scoreTeam(state, 0, state.bags[0])
  const second = scoreTeam(state, 1, state.bags[1])
  const scores: [number, number] = [state.scores[0] + first.result.points, state.scores[1] + second.result.points]
  const over = scores.some((score) => score >= state.target || score <= -state.target) && scores[0] !== scores[1]
  const team = scores[0] > scores[1] ? 0 : 1
  return { ...state, scores, bags: [first.bags, second.bags], phase: over ? 'finished' : 'hand-ended', lastHand: [first.result, second.result], winners: over ? spadesTeamMembers(state, team) : [] }
}

export function applySpadesAction(state: SpadesState, playerId: string, action: SpadesAction, random: Random = Math.random): SpadesResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    return { ok: true, state: dealHand({ seats: state.seats, target: state.target, hand: state.hand + 1, scores: state.scores, bags: state.bags }, random) }
  }
  if (action.type === 'bid') {
    if (state.phase !== 'bidding') return { ok: false, error: 'not-bidding' }
    if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
    if (!Number.isInteger(action.bid) || action.bid < 0 || action.bid > 13) return { ok: false, error: 'invalid-bid' }
    const bids = { ...state.bids, [playerId]: action.bid }
    const done = state.seats.every((seat) => bids[seat.id] !== null)
    return { ok: true, state: done ? { ...state, bids, phase: 'playing', activePlayerId: state.seats[(state.hand - 1) % state.seats.length].id } : { ...state, bids, activePlayerId: nextAfter(state, playerId) } }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  const card = state.hands[playerId].find((item) => item.id === action.cardId)
  if (!card) return { ok: false, error: 'card-not-in-hand' }
  if (!spadesLegalCards(state, playerId).some((item) => item.id === card.id)) return { ok: false, error: 'illegal-card' }
  const hands = { ...state.hands, [playerId]: state.hands[playerId].filter((item) => item.id !== card.id) }
  const trick = [...state.trick, { playerId, card }]
  const spadesBroken = state.spadesBroken || card.suit === 'spades'
  if (trick.length < state.seats.length) return { ok: true, state: { ...state, hands, trick, spadesBroken, activePlayerId: nextAfter(state, playerId) } }
  const winnerId = spadesTrickWinner(trick)
  const next: SpadesState = { ...state, hands, trick: [], lastTrick: { cards: trick, winnerId }, spadesBroken, tricksWon: { ...state.tricksWon, [winnerId]: state.tricksWon[winnerId] + 1 }, tricksPlayed: state.tricksPlayed + 1, activePlayerId: winnerId }
  return { ok: true, state: next.tricksPlayed === 13 ? endHand(next) : next }
}

/** Puja del bot: ases, reyes con compañía, damas y jotas de picas y las picas a partir de la cuarta. */
export function botSpadesBid(hand: PokerCard[]): number {
  const spades = hand.filter((card) => card.suit === 'spades')
  let strength = spades.length > 3 ? spades.length - 3 : 0
  for (const card of hand) {
    const suited = hand.filter((item) => item.suit === card.suit).length
    if (card.rank === 14) strength += 1
    else if (card.rank === 13 && suited >= 2) strength += card.suit === 'spades' ? 1 : 0.6
    else if (card.suit === 'spades' && (card.rank === 12 || card.rank === 11) && suited >= 3) strength += 0.4
  }
  return Math.min(13, Math.max(1, Math.round(strength)))
}

function botPlay(state: SpadesState, playerId: string): string {
  const legal = spadesLegalCards(state, playerId)
  const low = [...legal].sort((a, b) => a.rank - b.rank)
  if (state.trick.length === 0) {
    const ace = legal.find((card) => card.rank === 14 && card.suit !== 'spades')
    return (ace ?? low.find((card) => card.suit !== 'spades') ?? low[0]).id
  }
  const winnerId = spadesTrickWinner(state.trick)
  const best = state.trick.find((entry) => entry.playerId === winnerId)!.card
  if (spadesTeamOf(state, winnerId) === spadesTeamOf(state, playerId) && state.trick.length >= 2) return low[0].id
  const beats = (card: PokerCard) => card.suit === best.suit ? card.rank > best.rank : card.suit === 'spades'
  return (low.find(beats) ?? low[0]).id
}

export function nextSpadesBotMove(state: SpadesState, autoPlay: string[] = []): BotMove<SpadesAction> | null {
  if (state.phase !== 'bidding' && state.phase !== 'playing') return null
  const seat = state.seats.find((item) => item.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  if (state.phase === 'bidding') return { actorId: seat.id, action: { type: 'bid', bid: botSpadesBid(state.hands[seat.id]) } }
  return { actorId: seat.id, action: { type: 'play', cardId: botPlay(state, seat.id) } }
}

export type SpadesPublicView = Omit<SpadesState, 'hands'> & { counts: Record<string, number> }

export function spadesPublicView(state: SpadesState): SpadesPublicView {
  const { hands, ...rest } = state
  return { ...rest, counts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])) }
}
