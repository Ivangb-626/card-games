// Póker digital: el motor compartido de apuestas más las cartas. Es autoritativo en la Edge Function y se
// comparte tal cual con ella: solo importa módulos sin dependencias y con extensión explícita para Deno.
import {
  applyPokerAction,
  pokerPots,
  resolvePokerShowdown,
  startPokerGame,
  type PokerAction,
  type PokerConfig,
  type PokerError,
  type PokerSeat,
  type PokerState,
  type PokerStreet,
} from './poker.ts'
import { createAmericanDeck, shufflePokerCards, type PokerCard } from './pokerCards.ts'
import { bestPokerHands, evaluatePokerHand, type PokerHandValue } from './pokerHands.ts'

type Random = () => number

const BOARD_SIZE: Record<PokerStreet, number> = { preflop: 0, flop: 3, turn: 4, river: 5 }

/** Reparto de una mano. Al terminar la mano se conserva cerrado para que cada uno siga viendo sus cartas. */
export type DigitalPokerDeal = {
  handNumber: number
  deck: PokerCard[]
  holes: Record<string, PokerCard[]>
  board: PokerCard[]
  closed: boolean
}

/** Showdown de la última mano. Se enseñan las manos ganadoras y, si hubo all-in, todas. El resto puede enseñarse. */
export type DigitalPokerShowdown = {
  handNumber: number
  contenders: string[]
  shown: string[]
  values: Record<string, PokerHandValue>
}

export type DigitalPokerState = {
  poker: PokerState
  deal: DigitalPokerDeal | null
  showdown: DigitalPokerShowdown | null
}

export type DigitalPokerAction = PokerAction | { type: 'show-hand' }

export type DigitalPokerError = PokerError | 'nothing-to-show'

export type DigitalPokerResult =
  | { ok: true; state: DigitalPokerState }
  | { ok: false; error: DigitalPokerError }

export type DigitalPokerShownHand = { cards: PokerCard[]; value: PokerHandValue }

/** Lo que ve toda la sala: sin la baraja, sin las cartas ocultas y sin el estado guardado para deshacer. */
export type DigitalPokerPublicView = {
  poker: Omit<PokerState, 'undo'> & { undo: { playerId: string; at: number } | null }
  board: PokerCard[]
  showdown: (Omit<DigitalPokerShowdown, 'values'> & { hands: Record<string, DigitalPokerShownHand> }) | null
}

function dealHand(poker: PokerState, random: Random): DigitalPokerDeal {
  const hand = poker.hand!
  const deck = shufflePokerCards(createAmericanDeck(), random)
  const holes: Record<string, PokerCard[]> = Object.fromEntries(hand.order.map((id) => [id, []]))
  // Una carta a cada jugador y luego otra, empezando a la izquierda del botón.
  for (let round = 0; round < 2; round += 1) {
    for (const id of hand.order) holes[id].push(deck.shift()!)
  }
  return { handNumber: hand.number, deck, holes, board: [], closed: false }
}

function dealBoard(deal: DigitalPokerDeal, size: number): DigitalPokerDeal {
  if (deal.board.length >= size) return deal
  const missing = size - deal.board.length
  return { ...deal, board: [...deal.board, ...deal.deck.slice(0, missing)], deck: deal.deck.slice(missing) }
}

/** Reparte los botes con el evaluador: cada bote va a la mejor mano entre quienes optan a él. */
function resolveShowdown(poker: PokerState, deal: DigitalPokerDeal): { poker: PokerState; showdown: DigitalPokerShowdown } {
  const hand = poker.hand!
  const contenders = hand.order.filter((id) => !hand.seats[id].folded)
  const values = Object.fromEntries(contenders.map((id) => [id, evaluatePokerHand([...deal.holes[id], ...deal.board])]))
  const winners = pokerPots(hand).map((pot) => bestPokerHands(values, pot.eligible))
  const result = resolvePokerShowdown(poker, winners)
  if (!result.ok) throw new Error(`No se pudo resolver el showdown: ${result.error}`)
  const allIn = contenders.some((id) => hand.seats[id].allIn)
  const shown = allIn ? contenders : contenders.filter((id) => winners.some((ids) => ids.includes(id)))
  return { poker: result.state, showdown: { handNumber: hand.number, contenders, shown, values } }
}

/** Ajusta las cartas al estado de las apuestas: reparte al empezar la mano, saca la mesa de cada calle y resuelve el showdown. */
function syncCards(state: DigitalPokerState, random: Random): DigitalPokerState {
  let { poker, deal, showdown } = state
  const hand = poker.hand
  if (!hand) {
    // La mano acabó sin showdown (todos se retiraron, se anuló o se resolvió a mano).
    return deal && !deal.closed ? { poker, deal: { ...deal, closed: true }, showdown: null } : state
  }
  if (!deal || deal.closed || deal.handNumber !== hand.number) {
    deal = dealHand(poker, random)
    showdown = null
  }
  if (poker.phase === 'showdown') {
    deal = dealBoard(deal, BOARD_SIZE.river)
    const resolved = resolveShowdown(poker, deal)
    return { poker: resolved.poker, deal: { ...deal, closed: true }, showdown: resolved.showdown }
  }
  return { poker, deal: dealBoard(deal, BOARD_SIZE[hand.street]), showdown }
}

export function startDigitalPoker(
  seats: PokerSeat[],
  hostId: string,
  config?: PokerConfig,
  random: Random = Math.random,
): DigitalPokerResult {
  const started = startPokerGame(seats, hostId, config, 'digital')
  if (!started.ok) return started
  return { ok: true, state: syncCards({ poker: started.state, deal: null, showdown: null }, random) }
}

export function applyDigitalPokerAction(
  state: DigitalPokerState,
  actorId: string,
  action: DigitalPokerAction,
  now: number,
  random: Random = Math.random,
): DigitalPokerResult {
  if (action.type === 'show-hand') {
    const showdown = state.showdown
    const canShow = showdown !== null && state.poker.hand === null && showdown.handNumber === state.poker.handNumber
      && showdown.contenders.includes(actorId) && !showdown.shown.includes(actorId)
    if (!canShow) return { ok: false, error: 'nothing-to-show' }
    return { ok: true, state: { ...state, showdown: { ...showdown, shown: [...showdown.shown, actorId] } } }
  }
  const result = applyPokerAction(state.poker, actorId, action, now)
  if (!result.ok) return result
  return { ok: true, state: syncCards({ ...state, poker: result.state }, random) }
}

export function digitalPokerPublicView(state: DigitalPokerState): DigitalPokerPublicView {
  const { undo, ...poker } = state.poker
  const showdown = state.showdown
  const holes = state.deal?.holes ?? {}
  return {
    poker: { ...poker, undo: undo ? { playerId: undo.playerId, at: undo.at } : null },
    board: state.deal?.board ?? [],
    showdown: showdown && {
      handNumber: showdown.handNumber,
      contenders: showdown.contenders,
      shown: showdown.shown,
      hands: Object.fromEntries(showdown.shown.map((id) => [id, { cards: holes[id] ?? [], value: showdown.values[id] }])),
    },
  }
}

/** Cartas de cada jugador sentado; quien no juega la mano recibe una lista vacía para borrar las anteriores. */
export function digitalPokerPrivateHands(state: DigitalPokerState): Record<string, PokerCard[]> {
  const holes = state.deal?.holes ?? {}
  return Object.fromEntries(state.poker.players.map((player) => [player.id, holes[player.id] ?? []]))
}
