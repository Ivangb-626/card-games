// Póker digital: el motor compartido de apuestas más las cartas. Es autoritativo en la Edge Function y se
// comparte tal cual con ella: solo importa módulos sin dependencias y con extensión explícita para Deno.
import {
  applyPokerAction,
  pokerPots,
  pokerVariantsOf,
  resolvePokerShowdown,
  startPokerGame,
  type PokerAction,
  type PokerConfig,
  type PokerError,
  type PokerLogEntry,
  type PokerSeat,
  type PokerState,
  type PokerStreet,
} from './poker.ts'
import { createAmericanDeck, shufflePokerCards, type PokerCard } from './pokerCards.ts'
import { bestLowHands, bestPokerHands, omahaLowValue, playerHandValue, type PokerHandRules, type PokerHandValue } from './pokerHands.ts'
import { choosePokerBotAction } from './pokerBot.ts'
import type { EngineResult, Random } from './gameEngine.ts'
import { CLASSIC_POKER, type PokerVariants } from './variants.ts'

const BOARD_SIZE: Record<PokerStreet, number> = { preflop: 0, flop: 3, turn: 4, river: 5 }

/** Reparto de una mano. Al terminar la mano se conserva cerrado para que cada uno siga viendo sus cartas. */
export type DigitalPokerDeal = {
  handNumber: number
  deck: PokerCard[]
  holes: Record<string, PokerCard[]>
  board: PokerCard[]
  closed: boolean
  /**
   * Jugadores cuyas cartas ve toda la sala: los ganadores del showdown (todos los que llegan si hubo all-in)
   * y quien decide enseñar las suyas al terminar la mano. Cada uno solo puede enseñar las propias.
   */
  shown: string[]
}

/** Showdown de la última mano: quiénes llegaron y la jugada de cada uno. */
export type DigitalPokerShowdown = {
  handNumber: number
  contenders: string[]
  values: Record<string, PokerHandValue>
}

/** Avisos de la jugada que tiene cada uno, que el anfitrión activa o desactiva por separado. */
export type DigitalPokerHints = {
  /** Durante la mano, cada jugador ve qué jugada lleva con sus cartas. */
  live: boolean
  /** Al terminar la mano, se indica la jugada de las manos enseñadas. */
  end: boolean
}

export const DEFAULT_POKER_HINTS: DigitalPokerHints = { live: true, end: true }

export type DigitalPokerState = {
  poker: PokerState
  deal: DigitalPokerDeal | null
  showdown: DigitalPokerShowdown | null
  /** Las partidas empezadas antes de existir los avisos no lo indican: los tienen activados. */
  hints?: DigitalPokerHints
  /** Jugadores que juega el servidor (`pokerBot.ts`). */
  bots?: string[]
  /** Configuración con la que empezó la partida, para la revancha (las ciegas pueden haber cambiado). */
  startConfig?: PokerConfig
  /** Cuándo empezó el turno en curso (ms), para el temporizador de turno. */
  turnStartedAt?: number
  /** Sorteo del botón: la carta que sacó cada uno (gana la más alta). Las partidas sin sorteo no lo tienen. */
  startDraw?: { playerId: string; card: PokerCard }[]
}

export type DigitalPokerAction =
  | PokerAction
  | { type: 'show-hand' }
  | { type: 'set-hand-hints'; live: boolean; end: boolean }

export type DigitalPokerError = PokerError | 'nothing-to-show'

export type DigitalPokerResult = EngineResult<DigitalPokerState, DigitalPokerError>

/** Mano enseñada; la jugada solo aparece si el anfitrión tiene activado el aviso del final de la mano. */
export type DigitalPokerShownHand = { cards: PokerCard[]; value: PokerHandValue | null }

/** Lo que ve toda la sala: sin la baraja, sin las cartas ocultas y sin el estado guardado para deshacer. */
export type DigitalPokerPublicView = {
  poker: Omit<PokerState, 'undo'> & { undo: { playerId: string; at: number } | null }
  board: PokerCard[]
  hints: DigitalPokerHints
  bots: string[]
  /** Mano terminada cuyas cartas se pueden enseñar, o `null` durante una mano o tras anularla. */
  lastDeal: { handNumber: number; players: string[] } | null
  shown: Record<string, DigitalPokerShownHand>
  showdown: { handNumber: number; contenders: string[] } | null
  /** Cuándo empezó el turno en curso (ms), para la cuenta atrás del temporizador. */
  turnStartedAt: number | null
  /** Sorteo del botón, para enseñarlo al empezar. */
  startDraw: { playerId: string; card: PokerCard }[] | null
}

const DRAW_SUIT_ORDER = ['clubs', 'diamonds', 'hearts', 'spades']

/** Sorteo del botón: una carta para cada uno; gana la más alta y, a igual número, el palo (picas, corazones…). */
export function drawForButton(seats: PokerSeat[], random: Random): { draw: { playerId: string; card: PokerCard }[]; buttonId: string } {
  const deck = shufflePokerCards(createAmericanDeck(), random)
  const draw = seats.map((seat, index) => ({ playerId: seat.id, card: deck[index] }))
  return { draw, buttonId: buttonDrawWinner(draw) }
}

/** Quién gana el sorteo del botón: la carta más alta y, a igual número, el palo. */
export function buttonDrawWinner(draw: { playerId: string; card: PokerCard }[]): string {
  const value = (card: PokerCard) => card.rank * 10 + DRAW_SUIT_ORDER.indexOf(card.suit)
  return draw.reduce((best, item) => value(item.card) > value(best.card) ? item : best).playerId
}

/** Reglas de valoración de manos de la partida: short deck y Omaha. */
export function pokerHandRulesOf(poker: Pick<PokerState, 'variants'>): PokerHandRules {
  const variants = pokerVariantsOf(poker)
  return { shortDeck: variants.shortDeck, omaha: variants.omaha }
}

/** Cartas propias de cada jugador: 4 en Omaha y 2 en Texas Hold'em. */
export function holeCardCount(poker: Pick<PokerState, 'variants'>): number {
  return pokerVariantsOf(poker).omaha ? 4 : 2
}

function dealHand(poker: PokerState, random: Random): DigitalPokerDeal {
  const hand = poker.hand!
  const deck = shufflePokerCards(createAmericanDeck(pokerVariantsOf(poker).shortDeck), random)
  const holes: Record<string, PokerCard[]> = Object.fromEntries(hand.order.map((id) => [id, []]))
  // Una carta a cada jugador y luego otra, empezando a la izquierda del botón.
  for (let round = 0; round < holeCardCount(poker); round += 1) {
    for (const id of hand.order) holes[id].push(deck.shift()!)
  }
  return { handNumber: hand.number, deck, holes, board: [], closed: false, shown: [] }
}

function dealBoard(deal: DigitalPokerDeal, size: number): DigitalPokerDeal {
  if (deal.board.length >= size) return deal
  const missing = size - deal.board.length
  return { ...deal, board: [...deal.board, ...deal.deck.slice(0, missing)], deck: deal.deck.slice(missing) }
}

/** Reparte los botes con el evaluador: cada bote va a la mejor mano entre quienes optan a él. */
function resolveShowdown(poker: PokerState, deal: DigitalPokerDeal): { poker: PokerState; showdown: DigitalPokerShowdown; shown: string[] } {
  const hand = poker.hand!
  const contenders = hand.order.filter((id) => !hand.seats[id].folded)
  const rules = pokerHandRulesOf(poker)
  const values = Object.fromEntries(contenders.map((id) => [id, playerHandValue(deal.holes[id], deal.board, rules)!]))
  const pots = pokerPots(hand)
  const winners = pots.map((pot) => bestPokerHands(values, pot.eligible, rules.shortDeck))
  // Hi-Lo: la mitad baja de cada bote va a la mejor mano de 8 o menos entre quienes optan a él.
  const lows = pokerVariantsOf(poker).hiLo ? Object.fromEntries(contenders.map((id) => [id, omahaLowValue(deal.holes[id], deal.board)])) : null
  const lowWinners = lows ? pots.map((pot) => bestLowHands(lows, pot.eligible)) : undefined
  const result = resolvePokerShowdown(poker, winners, lowWinners)
  if (!result.ok) throw new Error(`No se pudo resolver el showdown: ${result.error}`)
  const allIn = contenders.some((id) => hand.seats[id].allIn)
  // Con la variante «enseñar todas», se ven todas las manos que llegan al showdown, como si hubiera all-in.
  const shown = allIn || pokerVariantsOf(poker).showAll ? contenders : contenders.filter((id) => [...winners, ...(lowWinners ?? [])].some((ids) => ids.includes(id)))
  return { poker: result.state, showdown: { handNumber: hand.number, contenders, values }, shown }
}

/** Ajusta las cartas al estado de las apuestas: reparte al empezar la mano, saca la mesa de cada calle y resuelve el showdown. */
function syncCards(state: DigitalPokerState, random: Random): DigitalPokerState {
  const { poker } = state
  // Sala física online: las cartas son reales y el anfitrión asigna los botes; aquí no se reparte nada.
  if (poker.mode === 'physical') return state
  let { deal, showdown } = state
  const hand = poker.hand
  if (!hand) {
    // La mano acabó sin showdown (todos se retiraron, se anuló o se resolvió a mano).
    return deal && !deal.closed ? { ...state, deal: { ...deal, closed: true }, showdown: null } : state
  }
  if (!deal || deal.closed || deal.handNumber !== hand.number) {
    deal = dealHand(poker, random)
    showdown = null
  }
  if (poker.phase === 'showdown') {
    deal = dealBoard(deal, BOARD_SIZE.river)
    const resolved = resolveShowdown(poker, deal)
    return { ...state, poker: resolved.poker, deal: { ...deal, closed: true, shown: resolved.shown }, showdown: resolved.showdown }
  }
  return { ...state, deal: dealBoard(deal, BOARD_SIZE[hand.street]), showdown }
}

/** Mano terminada cuyas cartas se pueden enseñar: la última, si no se anuló. */
function finishedDeal(state: DigitalPokerState): DigitalPokerDeal | null {
  const deal = state.deal
  return deal && deal.closed && state.poker.hand === null && deal.handNumber === state.poker.handNumber ? deal : null
}

/** Jugada de una mano enseñada: la del showdown o, si la mano acabó antes, la mejor con las cartas de la mesa. */
function shownValue(state: DigitalPokerState, deal: DigitalPokerDeal, id: string): PokerHandValue | null {
  const fromShowdown = state.showdown?.handNumber === deal.handNumber ? state.showdown.values?.[id] : undefined
  if (fromShowdown) return fromShowdown
  return playerHandValue(deal.holes[id], deal.board, pokerHandRulesOf(state.poker))
}

/**
 * Empieza la partida de la sala. Con `physical` es la sala física online: cartas reales, cada uno apuesta desde su
 * móvil, el anfitrión asigna los botes y aprueba recompras. Sin bots, que no pueden jugar con cartas reales.
 */
export function startDigitalPoker(
  seats: PokerSeat[],
  hostId: string,
  config?: PokerConfig,
  random: Random = Math.random,
  bots: string[] = [],
  physical = false,
  variants: PokerVariants = CLASSIC_POKER,
  drawButton = false,
): DigitalPokerResult {
  // Sorteo del botón (Fase 10): cada uno saca una carta y la más alta se queda el botón; a igual número, el palo.
  const sorted = drawButton ? drawForButton(seats, random) : null
  const started = startPokerGame(seats, hostId, config, physical ? 'physical' : 'digital', variants, sorted?.buttonId ?? null)
  if (!started.ok) return started
  const initial: DigitalPokerState = {
    poker: started.state,
    deal: null,
    showdown: null,
    hints: DEFAULT_POKER_HINTS,
    bots: physical ? [] : bots.filter((id) => seats.some((seat) => seat.id === id) && id !== hostId),
    startConfig: started.state.config,
    ...(sorted ? { startDraw: sorted.draw } : {}),
  }
  return { ok: true, state: syncCards(initial, random) }
}

export function applyDigitalPokerAction(
  state: DigitalPokerState,
  actorId: string,
  action: DigitalPokerAction,
  now: number,
  random: Random = Math.random,
): DigitalPokerResult {
  if (action.type === 'show-hand') {
    // Cualquiera que jugara la mano puede enseñar sus cartas al terminarla; solo las suyas.
    const deal = finishedDeal(state)
    const shown = deal?.shown ?? []
    if (!deal || !deal.holes[actorId] || shown.includes(actorId)) return { ok: false, error: 'nothing-to-show' }
    return { ok: true, state: { ...state, deal: { ...deal, shown: [...shown, actorId] } } }
  }
  if (action.type === 'set-hand-hints') {
    if (actorId !== state.poker.hostId) return { ok: false, error: 'not-host' }
    if (state.poker.phase === 'finished') return { ok: false, error: 'invalid-phase' }
    const hints = { live: action.live === true, end: action.end === true }
    const current = state.hints ?? DEFAULT_POKER_HINTS
    if (hints.live === current.live && hints.end === current.end) return { ok: false, error: 'invalid-action' }
    const entry: PokerLogEntry = { type: 'change-hints', actorId, at: now, handNumber: state.poker.hand?.number ?? state.poker.handNumber, hints }
    return { ok: true, state: { ...state, hints, poker: { ...state.poker, undo: null, log: [...state.poker.log, entry] } } }
  }
  const result = applyPokerAction(state.poker, actorId, action, now)
  if (!result.ok) return result
  return { ok: true, state: syncCards({ ...state, poker: result.state }, random) }
}

export function digitalPokerPublicView(state: DigitalPokerState): DigitalPokerPublicView {
  const { undo, ...poker } = state.poker
  const hints = state.hints ?? DEFAULT_POKER_HINTS
  const deal = finishedDeal(state)
  const showdown = deal && state.showdown?.handNumber === deal.handNumber ? state.showdown : null
  return {
    poker: { ...poker, undo: undo ? { playerId: undo.playerId, at: undo.at } : null },
    board: state.deal?.board ?? [],
    hints,
    bots: state.bots ?? [],
    lastDeal: deal && { handNumber: deal.handNumber, players: Object.keys(deal.holes) },
    shown: deal
      ? Object.fromEntries((deal.shown ?? []).map((id) => [id, { cards: deal.holes[id], value: hints.end ? shownValue(state, deal, id) : null }]))
      : {},
    showdown: showdown && { handNumber: showdown.handNumber, contenders: showdown.contenders },
    turnStartedAt: state.turnStartedAt ?? null,
    startDraw: state.startDraw ?? null,
  }
}

/** Siguiente jugada de un bot, o `null` si no le toca a ninguno. El bot solo decide en su turno de apuestas. */
/**
 * `timedOut`: jugadores a los que se les ha acabado el tiempo del turno; la máquina juega por ellos como el bot normal.
 */
export function nextPokerBotAction(
  state: DigitalPokerState,
  random: Random = Math.random,
  timedOut: string[] = [],
): { botId: string; action: DigitalPokerAction } | null {
  const { poker, deal } = state
  const botId = poker.hand?.activePlayerId
  const isBot = botId !== null && botId !== undefined && (state.bots ?? []).includes(botId)
  if (poker.phase !== 'betting' || poker.paused || !botId || !deal || (!isBot && !timedOut.includes(botId))) return null
  const level = isBot ? pokerVariantsOf(poker).botLevel : 'normal'
  const action = choosePokerBotAction(poker, botId, deal.holes[botId], deal.board, random, level)
  return action ? { botId, action } : null
}

/** Cartas de cada jugador sentado; quien no juega la mano recibe una lista vacía para borrar las anteriores. */
export function digitalPokerPrivateHands(state: DigitalPokerState): Record<string, PokerCard[]> {
  const holes = state.deal?.holes ?? {}
  return Object.fromEntries(state.poker.players.map((player) => [player.id, holes[player.id] ?? []]))
}
