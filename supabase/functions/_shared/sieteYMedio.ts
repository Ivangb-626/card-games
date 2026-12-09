// Siete y medio (Fase 18, decisiones del 2026-12-09): baraja española de 40 cartas, de 1 a 6 jugadores contra la banca,
// que siempre lleva la máquina. Del as al 7 las cartas valen su número y las figuras, medio punto. En cada mano cada
// jugador recibe una carta tapada y la banca, una a la vista; por turnos, cada jugador pide cartas (boca arriba) o se
// planta, y quien pasa de siete y medio pierde. Al final la banca pide mientras tenga menos de seis y medio. Ganar a la
// banca da 1 punto y hacerlo con siete y medio justo, 2; el empate es para la banca. Tras las manos acordadas gana quien
// más puntos suma. Sin dinero ni apuestas. Sin dependencias: se comparte con la Edge Function.
import { shuffleCards, type ChinchonCard, type SpanishSuit } from './chinchon.ts'
import type { EngineResult, Random } from './gameEngine.ts'
import { CLASSIC_SIETE_Y_MEDIO, type SieteYMedioVariants } from './variants.ts'

export type SieteCard = ChinchonCard

export const SIETE_MIN_PLAYERS = 1
export const SIETE_MAX_PLAYERS = 6
/** Los valores van en medios puntos para no usar decimales: siete y medio son 15. */
export const SIETE_LIMIT = 15
/** La banca pide carta mientras tenga menos de seis y medio. */
export const BANK_STANDS_AT = 13
export const BANK_ID = 'bank'
const SUITS: SpanishSuit[] = ['oros', 'copas', 'espadas', 'bastos']

export type SieteSeat = { id: string; name: string; bot?: true }

export type SietePhase = 'playing' | 'hand-ended' | 'finished'

/** Cómo le fue a cada jugador en la mano: perdió, ganó (1 punto) o ganó con siete y medio (2). */
export type SieteOutcome = 'lost' | 'won' | 'seven-and-half'

export type SieteHandResult = { bank: number; outcomes: Record<string, SieteOutcome> }

export type SieteState = {
  seats: SieteSeat[]
  variants: SieteYMedioVariants
  hand: number
  scores: Record<string, number>
  phase: SietePhase
  deck: SieteCard[]
  /** Cartas de cada jugador; la primera va tapada para los demás hasta el final de la mano o hasta que se pase. */
  hands: Record<string, SieteCard[]>
  bank: SieteCard[]
  /** Quién se ha plantado o pasado: ya no juega en esta mano. */
  done: string[]
  activePlayerId: string
  lastHand: SieteHandResult | null
  /** Ganadores de la partida (con empate, varios). */
  winners: string[]
  turnStartedAt?: number
}

export type SieteAction = { type: 'hit' } | { type: 'stand' } | { type: 'next-hand' }

export type SieteError = 'player-count' | 'not-playing' | 'not-your-turn' | 'deck-empty' | 'hand-not-ended' | 'unknown-player'

export type SieteResult = EngineResult<SieteState, SieteError>

export function sieteVariantsOf(state: Pick<SieteState, 'variants'>): SieteYMedioVariants {
  return state.variants ?? CLASSIC_SIETE_Y_MEDIO
}

/** Valor de una carta en medios puntos: del as al 7, el doble de su número; las figuras, 1. */
export const halfValue = (card: SieteCard) => card.rank <= 7 ? card.rank * 2 : 1
export const handTotal = (cards: SieteCard[]) => cards.reduce((sum, card) => sum + halfValue(card), 0)
export const isBust = (cards: SieteCard[]) => handTotal(cards) > SIETE_LIMIT

/** Escribe medios puntos como «7 y medio», «½» o «5». */
export function formatHalves(halves: number, half: string): string {
  const whole = Math.floor(halves / 2)
  if (halves % 2 === 0) return String(whole)
  return whole === 0 ? '½' : `${whole} ${half}`
}

export function createSieteDeck(): SieteCard[] {
  return SUITS.flatMap((suit) => [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map((rank) => ({ id: `${suit}-${rank}`, suit, rank })))
}

/** Jugadores que aún deben decidir, en orden de asiento. */
const pending = (state: Pick<SieteState, 'seats' | 'done'>) => state.seats.filter((seat) => !state.done.includes(seat.id)).map((seat) => seat.id)

/** Cómo le va a un jugador contra la banca. */
export function outcomeFor(cards: SieteCard[], bank: number): SieteOutcome {
  const total = handTotal(cards)
  if (total > SIETE_LIMIT) return 'lost'
  if (bank <= SIETE_LIMIT && bank >= total) return 'lost'
  return total === SIETE_LIMIT ? 'seven-and-half' : 'won'
}

export const outcomePoints: Record<SieteOutcome, number> = { lost: 0, won: 1, 'seven-and-half': 2 }

/** Ganadores con estos puntos: todos los que tienen el máximo. */
export function sieteWinners(scores: Record<string, number>): string[] {
  const best = Math.max(...Object.values(scores))
  return Object.keys(scores).filter((id) => scores[id] === best)
}

type DealBase = Omit<SieteState, 'deck' | 'hands' | 'bank' | 'done' | 'activePlayerId'>

function dealHand(state: DealBase, random: Random): SieteState {
  const deck = shuffleCards(createSieteDeck(), random)
  const hands = Object.fromEntries(state.seats.map((seat) => [seat.id, [deck.shift()!]]))
  const bank = [deck.shift()!]
  return { ...state, deck, hands, bank, done: [], activePlayerId: state.seats[0].id }
}

export function startSiete(seats: SieteSeat[], random: Random, variants: SieteYMedioVariants = CLASSIC_SIETE_Y_MEDIO): SieteResult {
  if (seats.length < SIETE_MIN_PLAYERS || seats.length > SIETE_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  return {
    ok: true,
    state: dealHand({ seats, variants, hand: 1, scores: Object.fromEntries(seats.map((seat) => [seat.id, 0])), phase: 'playing', lastHand: null, winners: [] }, random),
  }
}

/** Todos han decidido: juega la banca, se reparten los puntos y, si era la última mano, acaba la partida. */
function finishHand(state: SieteState): SieteState {
  const deck = [...state.deck]
  const bank = [...state.bank]
  // Si todos se han pasado, la banca ya ha ganado y no pide.
  const someoneStands = state.seats.some((seat) => !isBust(state.hands[seat.id]))
  while (someoneStands && handTotal(bank) < BANK_STANDS_AT && deck.length > 0) bank.push(deck.shift()!)
  const bankTotal = handTotal(bank)
  const outcomes = Object.fromEntries(state.seats.map((seat) => [seat.id, outcomeFor(state.hands[seat.id], bankTotal)]))
  const scores = Object.fromEntries(state.seats.map((seat) => [seat.id, state.scores[seat.id] + outcomePoints[outcomes[seat.id]]]))
  const last = state.hand >= sieteVariantsOf(state).hands
  return { ...state, deck, bank, scores, lastHand: { bank: bankTotal, outcomes }, phase: last ? 'finished' : 'hand-ended', winners: last ? sieteWinners(scores) : [] }
}

/** Marca a `playerId` como terminado y pasa el turno al siguiente que falte o, si no queda nadie, a la banca. */
function advance(state: SieteState, playerId: string): SieteState {
  const done = [...state.done, playerId]
  const next = pending({ ...state, done })
  return next.length > 0 ? { ...state, done, activePlayerId: next[0] } : finishHand({ ...state, done })
}

export function applySieteAction(state: SieteState, playerId: string, action: SieteAction, random: Random = Math.random): SieteResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    return { ok: true, state: dealHand({ ...state, hand: state.hand + 1, phase: 'playing', lastHand: null }, random) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  if (action.type === 'stand') return { ok: true, state: advance(state, playerId) }
  if (state.deck.length === 0) return { ok: false, error: 'deck-empty' }
  const deck = [...state.deck]
  const cards = [...state.hands[playerId], deck.shift()!]
  const next = { ...state, deck, hands: { ...state.hands, [playerId]: cards } }
  // Al pasarse, o al llegar justo a siete y medio, ya no hay nada que decidir.
  return { ok: true, state: handTotal(cards) >= SIETE_LIMIT ? advance(next, playerId) : next }
}

/** Expulsión desde la sala: el asiento lo juega la máquina hasta el final. */
export function sieteSeatToBot(state: SieteState, playerId: string): SieteResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  return { ok: true, state: { ...state, seats: state.seats.map((seat) => seat.id === playerId ? { ...seat, bot: true } : seat) } }
}

/**
 * Lo que ven todos: sin el mazo; de cada jugador, las cartas boca arriba (todas menos la primera) y, si se ha pasado o
 * la mano ha terminado, también la tapada. La banca se ve entera.
 */
export type SietePublicView = Omit<SieteState, 'deck' | 'hands'> & {
  deckCount: number
  shown: Record<string, SieteCard[]>
  /** Cartas tapadas de cada uno (0 o 1). */
  hidden: Record<string, number>
}

export function sietePublicView(state: SieteState): SietePublicView {
  const { deck, hands, ...rest } = state
  const open = (id: string) => state.phase !== 'playing' || isBust(hands[id])
  return {
    ...rest,
    deckCount: deck.length,
    shown: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, open(id) ? cards : cards.slice(1)])),
    hidden: Object.fromEntries(Object.keys(hands).map((id) => [id, open(id) ? 0 : 1])),
  }
}

/** Probabilidad de pasarse al pedir una carta, con lo que ve `playerId`: sus cartas, las vistas y la banca. */
export function bustChance(view: Pick<SietePublicView, 'shown' | 'bank'>, mine: SieteCard[]): number {
  const seen = new Set([...mine, ...Object.values(view.shown).flat(), ...view.bank].map((card) => card.id))
  const unseen = createSieteDeck().filter((card) => !seen.has(card.id))
  if (unseen.length === 0) return 0
  const total = handTotal(mine)
  return unseen.filter((card) => total + halfValue(card) > SIETE_LIMIT).length / unseen.length
}
