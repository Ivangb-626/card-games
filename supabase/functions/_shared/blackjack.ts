import { createAmericanDeck, shufflePokerCards, type PokerCard } from './pokerCards.ts'
import type { BotMove, EngineResult, Random } from './gameEngine.ts'

export const BLACKJACK_MIN_PLAYERS = 1
export const BLACKJACK_MAX_PLAYERS = 6
export const BLACKJACK_HANDS = 10
export const BLACKJACK_DEALER_ID = 'dealer'

export type BlackjackSeat = { id: string; name: string; bot?: true }
export type BlackjackPhase = 'playing' | 'hand-ended' | 'finished'
export type BlackjackAction = { type: 'hit' } | { type: 'stand' } | { type: 'next-hand' }
export type BlackjackOutcome = 'lost' | 'push' | 'won' | 'blackjack'
export type BlackjackHandResult = { dealerTotal: number; outcomes: Record<string, BlackjackOutcome>; totals: Record<string, number> }

export type BlackjackState = {
  seats: BlackjackSeat[]
  hand: number
  phase: BlackjackPhase
  deck: PokerCard[]
  hands: Record<string, PokerCard[]>
  dealer: PokerCard[]
  done: string[]
  activePlayerId: string
  scores: Record<string, number>
  lastHand: BlackjackHandResult | null
  winners: string[]
  turnStartedAt?: number
}

export type BlackjackError = 'player-count' | 'not-playing' | 'not-your-turn' | 'deck-empty' | 'hand-not-ended' | 'unknown-player'
export type BlackjackResult = EngineResult<BlackjackState, BlackjackError>

export function createBlackjackDeck(): PokerCard[] { return createAmericanDeck() }

/** Puntuación óptima de una mano: el as vale 11 si no hace pasarse. */
export function handTotal(cards: PokerCard[]): number {
  let total = cards.reduce((sum, card) => sum + (card.rank === 14 ? 1 : card.rank >= 10 ? 10 : card.rank), 0)
  let aces = cards.filter((card) => card.rank === 14).length
  while (aces > 0 && total + 10 <= 21) { total += 10; aces -= 1 }
  return total
}

export const isBust = (cards: PokerCard[]) => handTotal(cards) > 21
export const isBlackjack = (cards: PokerCard[]) => cards.length === 2 && handTotal(cards) === 21

export function blackjackWinners(scores: Record<string, number>): string[] {
  const best = Math.max(...Object.values(scores))
  return Object.keys(scores).filter((id) => scores[id] === best)
}

function dealHand(base: Omit<BlackjackState, 'deck' | 'hands' | 'dealer' | 'done' | 'activePlayerId'>, random: Random): BlackjackState {
  const deck = shufflePokerCards(createBlackjackDeck(), random)
  const hands: Record<string, PokerCard[]> = {}
  for (const seat of base.seats) hands[seat.id] = [deck.shift()!, deck.shift()!]
  const dealer = [deck.shift()!, deck.shift()!]
  const done = base.seats.filter((seat) => isBlackjack(hands[seat.id])).map((seat) => seat.id)
  const pending = base.seats.find((seat) => !done.includes(seat.id))?.id
  const state = { ...base, deck, hands, dealer, done, activePlayerId: pending ?? base.seats[0].id }
  return pending ? state : finishHand(state)
}

function finishHand(state: BlackjackState): BlackjackState {
  const deck = [...state.deck]
  const dealer = [...state.dealer]
  while (handTotal(dealer) < 17 && deck.length > 0) dealer.push(deck.shift()!)
  const dealerTotal = handTotal(dealer)
  const dealerBust = dealerTotal > 21
  const outcomes: Record<string, BlackjackOutcome> = {}
  const totals: Record<string, number> = {}
  const scores = { ...state.scores }
  for (const seat of state.seats) {
    const cards = state.hands[seat.id]
    const total = handTotal(cards)
    totals[seat.id] = total
    let outcome: BlackjackOutcome
    if (total > 21) outcome = 'lost'
    else if (isBlackjack(cards) && !isBlackjack(dealer)) outcome = 'blackjack'
    else if (isBlackjack(cards) && isBlackjack(dealer)) outcome = 'push'
    else if (isBlackjack(dealer)) outcome = 'lost'
    else if (dealerBust || total > dealerTotal) outcome = 'won'
    else if (total === dealerTotal) outcome = 'push'
    else outcome = 'lost'
    outcomes[seat.id] = outcome
    scores[seat.id] += outcome === 'blackjack' ? 2 : outcome === 'won' ? 1 : 0
  }
  const last = state.hand >= BLACKJACK_HANDS
  return { ...state, deck, dealer, scores, lastHand: { dealerTotal, outcomes, totals }, phase: last ? 'finished' : 'hand-ended', winners: last ? blackjackWinners(scores) : [] }
}

function advance(state: BlackjackState, playerId: string): BlackjackState {
  const done = [...state.done, playerId]
  const next = state.seats.find((seat) => !done.includes(seat.id))
  return next ? { ...state, done, activePlayerId: next.id } : finishHand({ ...state, done })
}

export function startBlackjack(seats: BlackjackSeat[], random: Random = Math.random): BlackjackResult {
  if (seats.length < BLACKJACK_MIN_PLAYERS || seats.length > BLACKJACK_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  return { ok: true, state: dealHand({ seats, hand: 1, phase: 'playing', scores: Object.fromEntries(seats.map((seat) => [seat.id, 0])), lastHand: null, winners: [] }, random) }
}

export function applyBlackjackAction(state: BlackjackState, playerId: string, action: BlackjackAction, random: Random = Math.random): BlackjackResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    return { ok: true, state: dealHand({ ...state, hand: state.hand + 1, phase: 'playing', lastHand: null, winners: [] }, random) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  if (action.type === 'stand') return { ok: true, state: advance(state, playerId) }
  if (state.deck.length === 0) return { ok: false, error: 'deck-empty' }
  const deck = [...state.deck]
  const cards = [...state.hands[playerId], deck.shift()!]
  const next = { ...state, deck, hands: { ...state.hands, [playerId]: cards } }
  return { ok: true, state: isBust(cards) || handTotal(cards) === 21 ? advance(next, playerId) : next }
}

export function nextBlackjackBotMove(state: BlackjackState, autoPlay: string[] = []): BotMove<BlackjackAction> | null {
  if (state.phase !== 'playing') return null
  const seat = state.seats.find((item) => item.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  return { actorId: seat.id, action: handTotal(state.hands[seat.id]) < 17 ? { type: 'hit' } : { type: 'stand' } }
}

export type BlackjackPublicView = Omit<BlackjackState, 'deck' | 'hands' | 'dealer'> & { deckCount: number; shown: Record<string, PokerCard[]>; dealerShown: PokerCard[]; dealerHidden: number }

export function blackjackPublicView(state: BlackjackState): BlackjackPublicView {
  const { deck, hands, dealer, ...rest } = state
  return { ...rest, deckCount: deck.length, shown: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, state.phase === 'playing' && !state.done.includes(id) ? [] : cards])), dealerShown: state.phase === 'playing' ? dealer.slice(0, 1) : dealer, dealerHidden: state.phase === 'playing' ? 1 : 0 }
}
