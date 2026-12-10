import { createAmericanDeck, POKER_SUITS, shufflePokerCards, type PokerCard, type PokerSuit } from './pokerCards.ts'
import type { EngineResult, Random } from './gameEngine.ts'

export const KLONDIKE_PILES = 7
export const KLONDIKE_UNDO_LIMIT = 10

export type KlondikeSeat = { id: string; name: string; bot?: true }
export type KlondikeSetup = { draw?: 1 | 3 }
export type TableauCard = { card: PokerCard; up: boolean }
/** Origen o destino de una jugada: `waste`, `t0`…`t6` (columna del tablero) o `f<palo>` (fundación). */
export type KlondikePile = 'waste' | `t${number}` | `f${PokerSuit}`
export type KlondikeAction =
  | { type: 'draw' }
  | { type: 'move'; from: string; to: string; count?: number }
  | { type: 'undo' }
  | { type: 'give-up' }

type Snapshot = { tableau: TableauCard[][]; stock: PokerCard[]; waste: PokerCard[]; foundations: Record<PokerSuit, PokerCard[]>; moves: number }

export type KlondikeState = {
  seats: KlondikeSeat[]
  draw: 1 | 3
  tableau: TableauCard[][]
  stock: PokerCard[]
  waste: PokerCard[]
  foundations: Record<PokerSuit, PokerCard[]>
  moves: number
  undo: Snapshot[]
  phase: 'playing' | 'finished'
  won: boolean
  turnStartedAt?: number
}

export type KlondikeError = 'player-count' | 'not-playing' | 'unknown-player' | 'nothing-to-draw' | 'invalid-pile' | 'illegal-move' | 'nothing-to-undo'
export type KlondikeResult = EngineResult<KlondikeState, KlondikeError>

/** El as vale 1 y el rey 13. */
export const klondikeValue = (card: PokerCard) => card.rank === 14 ? 1 : card.rank
export const isRedSuit = (suit: PokerSuit) => suit === 'hearts' || suit === 'diamonds'
export const klondikeOnFoundations = (state: Pick<KlondikeState, 'foundations'>) => POKER_SUITS.reduce((sum, suit) => sum + state.foundations[suit].length, 0)

export function startKlondike(seats: KlondikeSeat[], setup: KlondikeSetup = {}, random: Random = Math.random): KlondikeResult {
  if (seats.length !== 1) return { ok: false, error: 'player-count' }
  const deck = shufflePokerCards(createAmericanDeck(), random)
  const tableau: TableauCard[][] = []
  let next = 0
  for (let pile = 0; pile < KLONDIKE_PILES; pile += 1) {
    tableau.push(deck.slice(next, next + pile + 1).map((card, index) => ({ card, up: index === pile })))
    next += pile + 1
  }
  return { ok: true, state: { seats, draw: setup.draw === 1 ? 1 : 3, tableau, stock: deck.slice(next), waste: [], foundations: { spades: [], hearts: [], diamonds: [], clubs: [] }, moves: 0, undo: [], phase: 'playing', won: false } }
}

const snapshot = (state: KlondikeState): Snapshot => ({ tableau: state.tableau, stock: state.stock, waste: state.waste, foundations: state.foundations, moves: state.moves })
const withUndo = (state: KlondikeState, next: Omit<KlondikeState, 'undo'>): KlondikeState => ({ ...next, moves: state.moves + 1, undo: [...state.undo, snapshot(state)].slice(-KLONDIKE_UNDO_LIMIT) })

function parsePile(value: string): KlondikePile | null {
  if (value === 'waste') return 'waste'
  const column = /^t([0-6])$/.exec(value)
  if (column) return `t${Number(column[1])}`
  const suit = /^f(spades|hearts|diamonds|clubs)$/.exec(value)
  return suit ? `f${suit[1] as PokerSuit}` : null
}

/** Cartas que se llevaría la jugada, de abajo arriba, o `null` si el origen no las tiene. */
function pickCards(state: KlondikeState, from: KlondikePile, count: number): PokerCard[] | null {
  if (from === 'waste') return count === 1 && state.waste.length > 0 ? [state.waste[state.waste.length - 1]] : null
  if (from.startsWith('f')) { const pile = state.foundations[from.slice(1) as PokerSuit]; return count === 1 && pile.length > 0 ? [pile[pile.length - 1]] : null }
  const column = state.tableau[Number(from.slice(1))]
  if (count < 1 || count > column.length) return null
  const taken = column.slice(column.length - count)
  if (!taken.every((entry) => entry.up)) return null
  const cards = taken.map((entry) => entry.card)
  const run = cards.every((card, index) => index === 0 || (klondikeValue(card) === klondikeValue(cards[index - 1]) - 1 && isRedSuit(card.suit) !== isRedSuit(cards[index - 1].suit)))
  return run ? cards : null
}

/** Si las cartas se pueden dejar en el destino. Acepta también la vista pública (columnas con `card: null` en lo tapado): el tope de una columna no vacía siempre está boca arriba. */
export function canPlaceKlondike(
  state: { tableau: { card: PokerCard | null; up: boolean }[][]; foundations: Record<PokerSuit, PokerCard[]> },
  cards: PokerCard[],
  to: KlondikePile,
): boolean {
  if (to === 'waste') return false
  if (to.startsWith('f')) {
    if (cards.length !== 1) return false
    const suit = to.slice(1) as PokerSuit
    return cards[0].suit === suit && klondikeValue(cards[0]) === state.foundations[suit].length + 1
  }
  const column = state.tableau[Number(to.slice(1))]
  const top = column[column.length - 1]
  if (!top) return klondikeValue(cards[0]) === 13
  return top.up && top.card !== null && isRedSuit(top.card.suit) !== isRedSuit(cards[0].suit) && klondikeValue(top.card) === klondikeValue(cards[0]) + 1
}

/**
 * Columnas y fundaciones donde ahora mismo se podría dejar la carta de abajo de la selección (para resaltar destinos
 * en la mesa). `count` solo decide si la fundación entra en juego: siempre se mueve ahí una carta sola.
 */
export function klondikeValidTargets(
  state: { tableau: { card: PokerCard | null; up: boolean }[][]; foundations: Record<PokerSuit, PokerCard[]> },
  card: PokerCard,
  count: number,
  from: KlondikePile,
): KlondikePile[] {
  const targets: KlondikePile[] = []
  if (count === 1) for (const suit of POKER_SUITS) { const target: KlondikePile = `f${suit}`; if (target !== from && canPlaceKlondike(state, [card], target)) targets.push(target) }
  for (let i = 0; i < state.tableau.length; i += 1) { const target: KlondikePile = `t${i}`; if (target !== from && canPlaceKlondike(state, [card], target)) targets.push(target) }
  return targets
}

export function applyKlondikeAction(state: KlondikeState, playerId: string, action: KlondikeAction): KlondikeResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (action.type === 'give-up') return { ok: true, state: { ...state, phase: 'finished', won: false } }
  if (action.type === 'undo') {
    const previous = state.undo[state.undo.length - 1]
    if (!previous) return { ok: false, error: 'nothing-to-undo' }
    return { ok: true, state: { ...state, ...previous, undo: state.undo.slice(0, -1) } }
  }
  if (action.type === 'draw') {
    if (state.stock.length === 0 && state.waste.length === 0) return { ok: false, error: 'nothing-to-draw' }
    if (state.stock.length === 0) return { ok: true, state: withUndo(state, { ...state, stock: [...state.waste].reverse(), waste: [] }) }
    const taken = state.stock.slice(0, state.draw)
    return { ok: true, state: withUndo(state, { ...state, stock: state.stock.slice(taken.length), waste: [...state.waste, ...taken] }) }
  }
  const from = parsePile(action.from)
  const to = parsePile(action.to)
  const count = action.count ?? 1
  if (!from || !to || !Number.isInteger(count)) return { ok: false, error: 'invalid-pile' }
  if (from === to) return { ok: false, error: 'illegal-move' }
  const cards = pickCards(state, from, count)
  if (!cards || !canPlaceKlondike(state, cards, to)) return { ok: false, error: 'illegal-move' }
  let tableau = state.tableau
  let waste = state.waste
  const foundations = { ...state.foundations }
  if (from === 'waste') waste = waste.slice(0, -1)
  else if (from.startsWith('f')) { const suit = from.slice(1) as PokerSuit; foundations[suit] = foundations[suit].slice(0, -1) }
  else {
    const index = Number(from.slice(1))
    const rest = tableau[index].slice(0, tableau[index].length - count)
    if (rest.length > 0 && !rest[rest.length - 1].up) rest[rest.length - 1] = { ...rest[rest.length - 1], up: true }
    tableau = tableau.map((column, i) => i === index ? rest : column)
  }
  if (to.startsWith('f')) { const suit = to.slice(1) as PokerSuit; foundations[suit] = [...foundations[suit], ...cards] }
  else { const index = Number(to.slice(1)); tableau = tableau.map((column, i) => i === index ? [...column, ...cards.map((card) => ({ card, up: true }))] : column) }
  const next = withUndo(state, { ...state, tableau, waste, foundations })
  const won = klondikeOnFoundations(next) === 52
  return { ok: true, state: won ? { ...next, phase: 'finished', won: true } : next }
}

/** Una jugada razonable: a la fundación, a descubrir una carta tapada (también un rey a un hueco), a colocar la carta del descarte o, si no, robar. */
export function suggestKlondikeMove(state: KlondikeState): KlondikeAction | null {
  if (state.phase !== 'playing') return null
  const sources: KlondikePile[] = ['waste', ...state.tableau.map((_, i) => `t${i}` as KlondikePile)]
  for (const from of sources) {
    const cards = pickCards(state, from, 1)
    if (cards && canPlaceKlondike(state, cards, `f${cards[0].suit}`)) return { type: 'move', from, to: `f${cards[0].suit}` }
  }
  for (let i = 0; i < state.tableau.length; i += 1) {
    const column = state.tableau[i]
    const firstUp = column.findIndex((entry) => entry.up)
    if (firstUp <= 0) continue
    const count = column.length - firstUp
    const cards = pickCards(state, `t${i}`, count)
    if (!cards) continue
    for (let j = 0; j < state.tableau.length; j += 1) if (j !== i && canPlaceKlondike(state, cards, `t${j}`)) return { type: 'move', from: `t${i}`, to: `t${j}`, count }
  }
  const waste = pickCards(state, 'waste', 1)
  if (waste) for (let j = 0; j < state.tableau.length; j += 1) if (canPlaceKlondike(state, waste, `t${j}`)) return { type: 'move', from: 'waste', to: `t${j}` }
  return state.stock.length > 0 || state.waste.length > 0 ? { type: 'draw' } : null
}

export type KlondikePublicView = {
  seats: KlondikeSeat[]
  draw: 1 | 3
  /** Las cartas tapadas se ven solo como hueco (`card: null`). */
  tableau: { card: PokerCard | null; up: boolean }[][]
  stockCount: number
  waste: PokerCard[]
  foundations: Record<PokerSuit, PokerCard[]>
  moves: number
  undoCount: number
  phase: KlondikeState['phase']
  won: boolean
  onFoundations: number
  turnStartedAt?: number
}

export function klondikePublicView(state: KlondikeState): KlondikePublicView {
  return {
    seats: state.seats, draw: state.draw,
    tableau: state.tableau.map((column) => column.map((entry) => entry.up ? entry : { card: null, up: false })),
    stockCount: state.stock.length, waste: state.waste.slice(-3), foundations: state.foundations, moves: state.moves, undoCount: state.undo.length,
    phase: state.phase, won: state.won, onFoundations: klondikeOnFoundations(state), turnStartedAt: state.turnStartedAt,
  }
}
