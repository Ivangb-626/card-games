import { createAmericanDeck, shufflePokerCards, type PokerCard, type PokerSuit } from './pokerCards.ts'
import type { BotMove, EngineResult, Random } from './gameEngine.ts'

export const GIN_PLAYERS = 2
export const GIN_HAND_SIZE = 10
export const GIN_KNOCK_LIMIT = 10
export const GIN_BONUS = 25
export const GIN_TARGET = 100

export type GinSeat = { id: string; name: string; bot?: true }
export type GinPhase = 'playing' | 'hand-ended' | 'finished'
export type GinStep = 'draw' | 'discard'
export type GinAction = { type: 'draw'; from: 'stock' | 'discard' } | { type: 'discard'; cardId: string } | { type: 'knock'; cardId: string } | { type: 'next-hand' }
export type GinHandKind = 'knock' | 'gin' | 'undercut' | 'draw'
export type GinHandResult = {
  kind: GinHandKind
  knockerId: string | null
  winnerId: string | null
  points: number
  /** Cartas reveladas de cada jugador al terminar la mano: sus combinaciones y las cartas sueltas. */
  melds: Record<string, PokerCard[][]>
  deadwood: Record<string, PokerCard[]>
}

export type GinState = {
  seats: GinSeat[]
  hand: number
  /** Puntos con los que acaba la partida. */
  target: number
  phase: GinPhase
  step: GinStep
  stock: PokerCard[]
  discard: PokerCard[]
  hands: Record<string, PokerCard[]>
  activePlayerId: string
  /** Carta que se acaba de coger del descarte: no se puede devolver en el mismo turno. */
  takenFromDiscard: string | null
  scores: Record<string, number>
  lastHand: GinHandResult | null
  winners: string[]
  turnStartedAt?: number
}

export type GinError = 'player-count' | 'not-playing' | 'not-your-turn' | 'unknown-player' | 'wrong-step' | 'stock-empty' | 'card-not-in-hand' | 'cannot-discard-taken' | 'cannot-knock' | 'hand-not-ended'
export type GinResult = EngineResult<GinState, GinError>

const SUIT_ORDER: PokerSuit[] = ['clubs', 'diamonds', 'hearts', 'spades']

/** Valor de la carta en una escalera: el as es 1 (solo va por debajo del 2). */
export const ginRun = (card: PokerCard) => card.rank === 14 ? 1 : card.rank
/** Puntos de una carta suelta: el as 1, las figuras 10 y el resto su número. */
export const ginPoints = (card: PokerCard) => card.rank === 14 ? 1 : card.rank >= 10 ? 10 : card.rank
export const sortGinHand = (cards: PokerCard[]) => [...cards].sort((a, b) => SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit) || ginRun(a) - ginRun(b))
export const ginDeadwoodPoints = (cards: PokerCard[]) => cards.reduce((sum, card) => sum + ginPoints(card), 0)

/** Todas las combinaciones posibles de las cartas: grupos de 3 o 4 del mismo número y escaleras de 3 o más del mismo palo. */
function candidateMelds(cards: PokerCard[]): number[][] {
  const melds: number[][] = []
  const byRank = new Map<number, number[]>()
  const bySuit = new Map<PokerSuit, number[]>()
  cards.forEach((card, index) => {
    byRank.set(card.rank, [...(byRank.get(card.rank) ?? []), index])
    bySuit.set(card.suit, [...(bySuit.get(card.suit) ?? []), index])
  })
  for (const group of byRank.values()) {
    if (group.length >= 3) melds.push(group)
    if (group.length === 4) for (let skip = 0; skip < 4; skip += 1) melds.push(group.filter((_, i) => i !== skip))
  }
  for (const group of bySuit.values()) {
    const sorted = [...group].sort((a, b) => ginRun(cards[a]) - ginRun(cards[b]))
    for (let start = 0; start < sorted.length; start += 1) {
      for (let end = start + 2; end < sorted.length; end += 1) {
        const slice = sorted.slice(start, end + 1)
        if (slice.every((index, i) => i === 0 || ginRun(cards[index]) === ginRun(cards[slice[i - 1]]) + 1)) melds.push(slice)
      }
    }
  }
  return melds
}

export type GinMelding = { melds: PokerCard[][]; deadwood: PokerCard[]; points: number }

/** La mejor forma de combinar la mano: la que deja menos puntos sueltos. */
export function bestGinMelding(cards: PokerCard[]): GinMelding {
  const candidates = candidateMelds(cards).map((indices) => ({ indices, mask: indices.reduce((mask, index) => mask | (1 << index), 0) }))
  const memo = new Map<string, { value: number; chosen: number[] }>()
  const value = (used: number) => cards.reduce((sum, card, index) => (used & (1 << index)) ? sum : sum + ginPoints(card), 0)
  const search = (from: number, used: number): { value: number; chosen: number[] } => {
    const key = `${from}:${used}`
    const cached = memo.get(key)
    if (cached) return cached
    let best = { value: value(used), chosen: [] as number[] }
    for (let i = from; i < candidates.length; i += 1) {
      if (candidates[i].mask & used) continue
      const next = search(i + 1, used | candidates[i].mask)
      if (next.value < best.value) best = { value: next.value, chosen: [i, ...next.chosen] }
    }
    memo.set(key, best)
    return best
  }
  const { chosen } = search(0, 0)
  const usedIndices = new Set(chosen.flatMap((i) => candidates[i].indices))
  return { melds: chosen.map((i) => candidates[i].indices.map((index) => cards[index])), deadwood: cards.filter((_, index) => !usedIndices.has(index)), points: value(chosen.reduce((mask, i) => mask | candidates[i].mask, 0)) }
}

/** Puntos sueltos que quedarían al descartar `cardId` de la mano. */
export const ginDeadwoodAfter = (hand: PokerCard[], cardId: string) => bestGinMelding(hand.filter((card) => card.id !== cardId)).points

/** Cartas sueltas del rival que se pueden añadir a las combinaciones del que cierra; se repite hasta que no quede ninguna. */
function layOff(melds: PokerCard[][], deadwood: PokerCard[]): { melds: PokerCard[][]; deadwood: PokerCard[] } {
  let cards = [...deadwood].sort((a, b) => ginPoints(b) - ginPoints(a))
  const result = melds.map((meld) => [...meld])
  for (let changed = true; changed;) {
    changed = false
    for (const card of cards) {
      const target = result.find((meld) => {
        const sameRank = meld.every((item) => item.rank === meld[0].rank)
        if (sameRank) return card.rank === meld[0].rank && meld.length < 4 && !meld.some((item) => item.suit === card.suit)
        const runs = meld.map(ginRun)
        return card.suit === meld[0].suit && (ginRun(card) === Math.min(...runs) - 1 || ginRun(card) === Math.max(...runs) + 1) && ginRun(card) >= 1 && ginRun(card) <= 13
      })
      if (target) { target.push(card); cards = cards.filter((item) => item.id !== card.id); changed = true; break }
    }
  }
  return { melds: result, deadwood: cards }
}

function dealHand(base: Pick<GinState, 'seats' | 'hand' | 'scores' | 'target'>, random: Random): GinState {
  const deck = shufflePokerCards(createAmericanDeck(), random)
  const hands: Record<string, PokerCard[]> = {}
  base.seats.forEach((seat, index) => { hands[seat.id] = sortGinHand(deck.slice(index * GIN_HAND_SIZE, (index + 1) * GIN_HAND_SIZE)) })
  const rest = deck.slice(GIN_PLAYERS * GIN_HAND_SIZE)
  return { ...base, phase: 'playing', step: 'draw', stock: rest.slice(1), discard: [rest[0]], hands, activePlayerId: base.seats[(base.hand - 1) % base.seats.length].id, takenFromDiscard: null, lastHand: null, winners: [] }
}

export function startGin(seats: GinSeat[], random: Random = Math.random, target: number = GIN_TARGET): GinResult {
  if (seats.length !== GIN_PLAYERS) return { ok: false, error: 'player-count' }
  return { ok: true, state: dealHand({ seats, target, hand: 1, scores: Object.fromEntries(seats.map((seat) => [seat.id, 0])) }, random) }
}

const other = (state: GinState, id: string) => state.seats.find((seat) => seat.id !== id)!.id

function finishHand(state: GinState, result: GinHandResult): GinState {
  const scores = { ...state.scores }
  if (result.winnerId) scores[result.winnerId] += result.points
  const [a, b] = state.seats.map((seat) => scores[seat.id])
  const over = (a >= state.target || b >= state.target) && a !== b
  const best = Math.max(a, b)
  return { ...state, scores, phase: over ? 'finished' : 'hand-ended', lastHand: result, winners: over ? state.seats.filter((seat) => scores[seat.id] === best).map((seat) => seat.id) : [] }
}

function resolveKnock(state: GinState, knockerId: string, hands: Record<string, PokerCard[]>): GinState {
  const defenderId = other(state, knockerId)
  const knocker = bestGinMelding(hands[knockerId])
  const defender = bestGinMelding(hands[defenderId])
  const gin = knocker.points === 0
  const laid = gin ? { melds: defender.melds, deadwood: defender.deadwood } : layOff(knocker.melds, defender.deadwood)
  const defenderDeadwood = gin ? defender.points : ginDeadwoodPoints(laid.deadwood)
  const reveal = { melds: { [knockerId]: gin ? knocker.melds : laid.melds, [defenderId]: defender.melds }, deadwood: { [knockerId]: knocker.deadwood, [defenderId]: gin ? defender.deadwood : laid.deadwood } }
  const base = { ...state, hands }
  if (gin) return finishHand(base, { kind: 'gin', knockerId, winnerId: knockerId, points: GIN_BONUS + defenderDeadwood, ...reveal })
  if (defenderDeadwood <= knocker.points) return finishHand(base, { kind: 'undercut', knockerId, winnerId: defenderId, points: GIN_BONUS + knocker.points - defenderDeadwood, ...reveal })
  return finishHand(base, { kind: 'knock', knockerId, winnerId: knockerId, points: defenderDeadwood - knocker.points, ...reveal })
}

export function applyGinAction(state: GinState, playerId: string, action: GinAction, random: Random = Math.random): GinResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    return { ok: true, state: dealHand({ seats: state.seats, target: state.target, hand: state.hand + 1, scores: state.scores }, random) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  if (action.type === 'draw') {
    if (state.step !== 'draw') return { ok: false, error: 'wrong-step' }
    if (action.from === 'stock') {
      if (state.stock.length === 0) return { ok: false, error: 'stock-empty' }
      const [card, ...stock] = state.stock
      return { ok: true, state: { ...state, stock, step: 'discard', takenFromDiscard: null, hands: { ...state.hands, [playerId]: sortGinHand([...state.hands[playerId], card]) } } }
    }
    const card = state.discard[state.discard.length - 1]
    return { ok: true, state: { ...state, discard: state.discard.slice(0, -1), step: 'discard', takenFromDiscard: card.id, hands: { ...state.hands, [playerId]: sortGinHand([...state.hands[playerId], card]) } } }
  }
  if (state.step !== 'discard') return { ok: false, error: 'wrong-step' }
  const card = state.hands[playerId].find((item) => item.id === action.cardId)
  if (!card) return { ok: false, error: 'card-not-in-hand' }
  if (card.id === state.takenFromDiscard) return { ok: false, error: 'cannot-discard-taken' }
  const remaining = state.hands[playerId].filter((item) => item.id !== card.id)
  const hands = { ...state.hands, [playerId]: remaining }
  const discard = [...state.discard, card]
  if (action.type === 'knock') {
    if (bestGinMelding(remaining).points > GIN_KNOCK_LIMIT) return { ok: false, error: 'cannot-knock' }
    return { ok: true, state: resolveKnock({ ...state, discard }, playerId, hands) }
  }
  if (state.stock.length <= 2) return { ok: true, state: finishHand({ ...state, hands, discard }, { kind: 'draw', knockerId: null, winnerId: null, points: 0, melds: {}, deadwood: {} }) }
  return { ok: true, state: { ...state, hands, discard, step: 'draw', takenFromDiscard: null, activePlayerId: other(state, playerId) } }
}

/** El bot coge del descarte si le baja los puntos sueltos, descarta la carta que más los baja y cierra en cuanto puede. */
export function nextGinBotMove(state: GinState, autoPlay: string[] = []): BotMove<GinAction> | null {
  if (state.phase !== 'playing') return null
  const seat = state.seats.find((item) => item.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  const hand = state.hands[seat.id]
  if (state.step === 'draw') {
    const top = state.discard[state.discard.length - 1]
    const current = bestGinMelding(hand).points
    const withTop = [...hand, top]
    const improved = Math.min(...withTop.filter((card) => card.id !== top.id).map((card) => ginDeadwoodAfter(withTop, card.id)))
    return { actorId: seat.id, action: { type: 'draw', from: improved < current - 1 || (improved <= current && ginPoints(top) <= 3 && improved <= 6) ? 'discard' : 'stock' } }
  }
  const options = hand.filter((card) => card.id !== state.takenFromDiscard)
  const scored = options.map((card) => ({ card, after: ginDeadwoodAfter(hand, card.id) })).sort((a, b) => a.after - b.after || ginPoints(b.card) - ginPoints(a.card))
  const best = scored[0]
  return { actorId: seat.id, action: best.after <= GIN_KNOCK_LIMIT ? { type: 'knock', cardId: best.card.id } : { type: 'discard', cardId: best.card.id } }
}

export type GinPublicView = Omit<GinState, 'stock' | 'discard' | 'hands'> & { stockCount: number; top: PokerCard | null; counts: Record<string, number> }

export function ginPublicView(state: GinState): GinPublicView {
  const { stock, discard, hands, ...rest } = state
  return { ...rest, stockCount: stock.length, top: discard[discard.length - 1] ?? null, counts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])) }
}
