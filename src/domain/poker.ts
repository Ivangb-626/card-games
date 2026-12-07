// Motor de póker Texas Hold'em No Limit, compartido por la mesa física (offline y online) y el póker digital.
// No tiene dependencias para que la Edge Function pueda usarlo tal cual. En el modo físico las cartas son
// reales: el motor guía apuestas, turnos y fases, y el administrador asigna los botes en el showdown.
import type { EngineResult } from './gameEngine.ts'
import { CLASSIC_POKER, isClassic, readPokerVariants, type PokerVariants } from './variants.ts'

export const POKER_MIN_PLAYERS = 2
export const POKER_MAX_PLAYERS = 9
export const POKER_UNDO_WINDOW_MS = 10_000
export const POKER_MAX_CHIPS = 10_000_000
export const POKER_MAX_NAME_LENGTH = 40
export const POKER_MAX_REASON_LENGTH = 200

export type PokerMode = 'physical' | 'digital'

/** La ciega grande es siempre el doble de la pequeña. */
export type PokerConfig = {
  startingStack: number
  smallBlind: number
  bigBlind: number
}

export const DEFAULT_POKER_CONFIG: PokerConfig = { startingStack: 1000, smallBlind: 10, bigBlind: 20 }

export type PokerSeat = {
  id: string
  name: string
}

/** `busted`: sin fichas (en el modo físico puede pedir recompra; en el digital queda eliminado). */
export type PokerPlayerStatus = 'playing' | 'busted' | 'expelled'

export type PokerPlayer = PokerSeat & {
  /** Fichas que tiene delante, sin contar lo apostado en la mano en curso. */
  stack: number
  status: PokerPlayerStatus
  rebuys: number
}

export type PokerStreet = 'preflop' | 'flop' | 'turn' | 'river'

export type PokerPhase = 'betting' | 'showdown' | 'between-hands' | 'finished'

export type PokerHandSeat = {
  /** Fichas aportadas en toda la mano. */
  committed: number
  /** Apuesta en la calle actual. */
  bet: number
  folded: boolean
  allIn: boolean
  /** Apuesta vigente la última vez que actuó en esta calle, o `null` si todavía no ha actuado. */
  actedAt: number | null
}

/** Jugada de apuesta de la mano: `to` es la apuesta de ese jugador en la calle después de jugar. */
export type PokerHandAction = {
  playerId: string
  type: PokerBettingAction['type']
  to: number
  street: PokerStreet
}

export type PokerHand = {
  number: number
  buttonId: string
  /** Botón de la mano anterior, para volver a él si se anula esta. */
  previousButtonId: string | null
  smallBlindId: string
  bigBlindId: string
  street: PokerStreet
  /** Jugadores de la mano en orden de mesa, empezando a la izquierda del botón. */
  order: string[]
  seats: Record<string, PokerHandSeat>
  currentBet: number
  /** Tamaño de la última subida completa; al empezar cada calle, la ciega grande. */
  minRaise: number
  activePlayerId: string | null
  /** Fichas de cada jugador al empezar la mano, para anularla. */
  startStacks: Record<string, number>
  /** Jugadas de apuesta en orden, para que la mesa cuente qué ha hecho cada uno. Las manos antiguas no lo tienen. */
  actions?: PokerHandAction[]
}

export type PokerPot = { amount: number; eligible: string[] }

export type PokerAward = { playerId: string; amount: number }

export type PokerHandPlayerResult = {
  playerId: string
  /** Fichas al empezar la mano y al terminarla, ya cobrados los botes. */
  before: number
  after: number
  folded: boolean
}

export type PokerHandResult = {
  handNumber: number
  /** La mano acabó porque todos los demás se retiraron, sin showdown. */
  uncontested: boolean
  /** El administrador repartió el bote a mano (`settle-manually`). */
  manual: boolean
  /** `half`: con Hi-Lo, la mitad alta o baja de un bote. */
  pots: { amount: number; winners: string[]; half?: 'high' | 'low' }[]
  awards: PokerAward[]
  players: PokerHandPlayerResult[]
}

export type PokerAdminActionType =
  | 'award-pots'
  | 'act-for-absent'
  | 'adjust-stack'
  | 'void-hand'
  | 'expel'
  | 'pause'
  | 'resume'
  | 'approve-rebuy'
  | 'reject-rebuy'
  | 'approve-join'
  | 'reject-join'
  | 'change-blinds'
  | 'settle-manually'
  | 'correct-bet'
  | 'change-hints'
  | 'finish-game'

/** Registro de las intervenciones del administrador, para que la partida sea transparente. */
export type PokerLogEntry = {
  type: PokerAdminActionType
  actorId: string
  at: number
  handNumber: number
  playerId?: string
  move?: 'check' | 'fold'
  previousStack?: number
  stack?: number
  reason?: string
  winners?: string[][]
  previousBlinds?: { smallBlind: number; bigBlind: number }
  blinds?: { smallBlind: number; bigBlind: number }
  /** Resolución a mano: bote real, bote corregido y fichas que recibe cada jugador. */
  previousPot?: number
  pot?: number
  payouts?: Record<string, number>
  /** Corrección de una apuesta de la calle en curso. */
  previousBet?: number
  bet?: number
  /** Póker digital: avisos de la jugada que tiene cada uno, durante la mano y al terminarla. */
  hints?: { live: boolean; end: boolean }
}

export type PokerUndo = {
  playerId: string
  at: number
  previous: PokerState
}

export type PokerState = {
  /** Variantes elegidas al crear la partida; las partidas sin ellas juegan con las clásicas. */
  variants?: PokerVariants
  /** Mano en la que subieron las ciegas por última vez (variante de ciegas que suben). */
  blindsRaisedAt?: number
  mode: PokerMode
  config: PokerConfig
  hostId: string
  /** Jugadores en orden de mesa. Los expulsados se conservan para la clasificación. */
  players: PokerPlayer[]
  phase: PokerPhase
  paused: boolean
  handNumber: number
  buttonId: string | null
  hand: PokerHand | null
  rebuyRequests: string[]
  joinRequests: PokerSeat[]
  undo: PokerUndo | null
  log: PokerLogEntry[]
  lastResult: PokerHandResult | null
}

export type PokerBettingAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  | { type: 'bet'; to: number }
  | { type: 'raise'; to: number }
  | { type: 'all-in' }

export type PokerAction =
  | PokerBettingAction
  | { type: 'undo' }
  | { type: 'start-hand' }
  | { type: 'award-pots'; winners: string[][] }
  | { type: 'act-for-absent'; playerId: string; move: 'check' | 'fold' }
  | { type: 'adjust-stack'; playerId: string; stack: number; reason: string }
  | { type: 'void-hand' }
  | { type: 'expel'; playerId: string }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'request-rebuy' }
  | { type: 'approve-rebuy'; playerId: string }
  | { type: 'reject-rebuy'; playerId: string }
  | { type: 'request-join'; name: string }
  | { type: 'approve-join'; playerId: string }
  | { type: 'reject-join'; playerId: string }
  | { type: 'change-blinds'; smallBlind: number }
  | { type: 'settle-manually'; pot: number; payouts: Record<string, number>; reason: string }
  | { type: 'correct-bet'; playerId: string; bet: number }
  | { type: 'finish-game' }

export type PokerError =
  | 'player-count'
  | 'invalid-config'
  | 'invalid-player'
  | 'not-a-player'
  | 'not-host'
  | 'invalid-phase'
  | 'paused'
  | 'not-your-turn'
  | 'invalid-action'
  | 'invalid-amount'
  | 'cannot-raise'
  | 'not-enough-players'
  | 'undo-unavailable'
  | 'invalid-winners'
  | 'reason-required'
  | 'no-request'
  | 'already-requested'
  | 'table-full'
  | 'name-empty'
  | 'name-duplicate'
  | 'not-available-in-mode'

export type PokerResult = EngineResult<PokerState, PokerError>

export type PokerAvailableActions = {
  canCheck: boolean
  /** Lo que cuesta igualar (limitado al stack), o 0 si no hay nada que igualar. */
  callAmount: number
  /** Apuesta o subida posible, expresada como apuesta total en la calle. */
  raise: { kind: 'bet' | 'raise'; min: number; max: number } | null
  canAllIn: boolean
}

const NEXT_STREET: Record<PokerStreet, PokerStreet> = { preflop: 'flop', flop: 'turn', turn: 'river', river: 'river' }

/** Acciones que puede hacer cualquier jugador; el resto son del administrador. */
const PLAYER_ACTIONS = new Set<PokerAction['type']>(['fold', 'check', 'call', 'bet', 'raise', 'all-in', 'request-rebuy'])

function fail(error: PokerError): PokerResult {
  return { ok: false, error }
}

function isChipAmount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0 && value <= POKER_MAX_CHIPS
}

/**
 * Importe de fichas que ya están en la mesa: apuestas, stacks y botes. No se limita a `POKER_MAX_CHIPS`, que es el
 * tope de la configuración: quien gana botes puede pasar de él.
 */
function isTableAmount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0
}

export function isValidPokerConfig(config: PokerConfig): boolean {
  return isChipAmount(config.smallBlind) && config.smallBlind >= 1
    && config.bigBlind === config.smallBlind * 2
    && isChipAmount(config.startingStack) && config.startingStack >= config.bigBlind
}

/** Configuración a partir de la ciega pequeña: la grande es el doble. */
export function pokerConfigFor(startingStack: number, smallBlind: number): PokerConfig {
  return { startingStack, smallBlind, bigBlind: smallBlind * 2 }
}

function findPlayer(state: PokerState, id: string): PokerPlayer | undefined {
  return state.players.find((player) => player.id === id)
}

function seatedCount(state: PokerState): number {
  return state.players.filter((player) => player.status !== 'expelled').length
}

/** Jugadores que pueden jugar la siguiente mano, en orden de mesa. */
export function playersWithChips(state: PokerState): string[] {
  return state.players.filter((player) => player.status === 'playing' && player.stack > 0).map((player) => player.id)
}

/** Primer jugador de `ids` sentado después de `fromId`, dando la vuelta a la mesa. */
function nextInSeatOrder(state: PokerState, ids: string[], fromId: string | null): string {
  if (fromId === null) return ids[0]
  const fromIndex = state.players.findIndex((player) => player.id === fromId)
  return ids.find((id) => state.players.findIndex((player) => player.id === id) > fromIndex) ?? ids[0]
}

function putChips(state: PokerState, playerId: string, amount: number): void {
  const hand = state.hand!
  const player = findPlayer(state, playerId)!
  const seat = hand.seats[playerId]
  const paid = Math.min(amount, player.stack)
  player.stack -= paid
  seat.bet += paid
  seat.committed += paid
  if (player.stack === 0) seat.allIn = true
}

function needsAction(hand: PokerHand, id: string): boolean {
  const seat = hand.seats[id]
  return !seat.folded && !seat.allIn && (seat.actedAt === null || seat.bet < hand.currentBet)
}

/** Una subida reabre la apuesta si el jugador no ha actuado o le han subido al menos una subida completa. */
/** Apuestas como mucho por calle con apuestas fijas: la apuesta y tres subidas. En el preflop, la ciega grande es la primera. */
export const FIXED_LIMIT_MAX_BETS = 4

/** Tamaño de la apuesta fija de la calle: una ciega grande en el preflop y el flop, dos en el turn y el river. */
export function fixedBetSize(state: Pick<PokerState, 'config'>, street: PokerStreet): number {
  return street === 'preflop' || street === 'flop' ? state.config.bigBlind : state.config.bigBlind * 2
}

/**
 * Tope de la apuesta total de un jugador en la calle según la estructura de apuestas, sin contar su stack.
 * Sin límite, ninguno. Hasta el bote: el bote después de igualar. Fijas: la apuesta vigente más la apuesta fija, o la
 * vigente si ya se ha llegado al máximo de apuestas de la calle.
 */
function limitCap(state: PokerState, playerId: string): number {
  const hand = state.hand!
  const limit = pokerVariantsOf(state).limit
  if (limit === 'no-limit') return Infinity
  const seat = hand.seats[playerId]
  if (limit === 'pot-limit') {
    const pot = hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0)
    return hand.currentBet + pot + (hand.currentBet - seat.bet)
  }
  let highest = hand.street === 'preflop' ? state.config.bigBlind : 0
  let bets = hand.street === 'preflop' ? 1 : 0
  for (const action of hand.actions ?? []) {
    if (action.street !== hand.street || action.to <= highest) continue
    highest = action.to
    bets += 1
  }
  return bets >= FIXED_LIMIT_MAX_BETS ? hand.currentBet : hand.currentBet + fixedBetSize(state, hand.street)
}

function canReopen(hand: PokerHand, id: string): boolean {
  const actedAt = hand.seats[id].actedAt
  return actedAt === null || hand.currentBet - actedAt >= hand.minRaise
}

function othersCanAct(hand: PokerHand, id: string): boolean {
  return hand.order.some((other) => other !== id && !hand.seats[other].folded && !hand.seats[other].allIn)
}

function nextToAct(hand: PokerHand, afterId: string): string | null {
  const start = hand.order.indexOf(afterId)
  for (let step = 1; step <= hand.order.length; step += 1) {
    const id = hand.order[(start + step) % hand.order.length]
    if (needsAction(hand, id)) return id
  }
  return null
}

/**
 * Devuelve la parte de la apuesta más alta de la calle que nadie ha igualado. Si quien la hizo ya no sigue
 * en la mano (por ejemplo, porque lo expulsaron), se queda en el bote.
 */
function returnUncalledBet(state: PokerState): void {
  const hand = state.hand!
  const byBet = [...hand.order].sort((first, second) => hand.seats[second].bet - hand.seats[first].bet)
  const [top, second] = byBet
  if (hand.seats[top].folded) return
  const excess = hand.seats[top].bet - (second ? hand.seats[second].bet : 0)
  if (excess <= 0) return
  const seat = hand.seats[top]
  const player = findPlayer(state, top)!
  seat.bet -= excess
  seat.committed -= excess
  player.stack += excess
  seat.allIn = player.stack === 0
}

/**
 * Bote principal y botes secundarios: uno por cada nivel de aportación de los jugadores que siguen en la mano.
 * Lo aportado por quien se retiró cuenta para el bote, pero no opta a ganarlo.
 */
export function pokerPots(hand: PokerHand): PokerPot[] {
  const live = hand.order.filter((id) => !hand.seats[id].folded)
  const levels = [...new Set(live.map((id) => hand.seats[id].committed))].sort((first, second) => first - second)
  const pots: PokerPot[] = []
  let previous = 0
  for (const level of levels) {
    const amount = hand.order.reduce(
      (sum, id) => sum + Math.max(0, Math.min(hand.seats[id].committed, level) - previous), 0)
    if (amount > 0) pots.push({ amount, eligible: live.filter((id) => hand.seats[id].committed >= level) })
    previous = level
  }
  const total = hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0)
  const leftover = total - pots.reduce((sum, pot) => sum + pot.amount, 0)
  if (leftover > 0 && pots.length > 0) pots[pots.length - 1].amount += leftover
  return pots
}

function finishIfDigitalWinner(state: PokerState): void {
  if (state.mode === 'digital' && state.phase === 'between-hands' && playersWithChips(state).length <= 1) {
    state.phase = 'finished'
  }
}

/**
 * Reparte los botes. En un empate se divide a partes iguales y cada ficha sobrante va al primer ganador
 * a la izquierda del botón.
 */
function finishHand(state: PokerState, pots: { amount: number; winners: string[]; half?: 'high' | 'low' }[], uncontested = false): void {
  const hand = state.hand!
  const won = new Map<string, number>()
  for (const pot of pots) {
    const winners = [...pot.winners].sort((first, second) => hand.order.indexOf(first) - hand.order.indexOf(second))
    const share = Math.floor(pot.amount / winners.length)
    const oddChips = pot.amount - share * winners.length
    winners.forEach((id, index) => won.set(id, (won.get(id) ?? 0) + share + (index < oddChips ? 1 : 0)))
  }
  closeHand(state, won, pots, { uncontested, manual: false })
}

/**
 * Paga a cada jugador lo que ha ganado y cierra la mano. Al resolverla a mano también puede cobrar alguien
 * que no jugaba la mano, por ejemplo para devolverle fichas.
 */
function closeHand(
  state: PokerState,
  won: Map<string, number>,
  pots: { amount: number; winners: string[]; half?: 'high' | 'low' }[],
  flags: { uncontested: boolean; manual: boolean },
): void {
  const hand = state.hand!
  const ids = [...hand.order, ...[...won.keys()].filter((id) => !hand.order.includes(id))]
  const before = new Map(ids.map((id) => [id, hand.startStacks[id] ?? findPlayer(state, id)!.stack]))
  for (const [id, amount] of won) findPlayer(state, id)!.stack += amount
  for (const id of ids) {
    const player = findPlayer(state, id)!
    if (player.status === 'playing' && player.stack === 0) player.status = 'busted'
    if (player.status === 'busted' && player.stack > 0) player.status = 'playing'
  }
  state.lastResult = {
    handNumber: hand.number,
    uncontested: flags.uncontested,
    manual: flags.manual,
    pots,
    awards: ids.filter((id) => won.has(id)).map((id) => ({ playerId: id, amount: won.get(id)! })),
    players: ids.map((id) => ({
      playerId: id,
      before: before.get(id)!,
      after: findPlayer(state, id)!.stack,
      folded: hand.seats[id]?.folded ?? false,
    })),
  }
  state.hand = null
  state.phase = 'between-hands'
  state.rebuyRequests = state.rebuyRequests.filter((id) => findPlayer(state, id)?.status === 'busted')
  finishIfDigitalWinner(state)
}

/**
 * Avanza la mano tras un cambio: da el turno, cierra la calle, pasa a la siguiente, llega al showdown o
 * da el bote a quien queda solo. Con `afterId` nulo se mantiene el turno actual si sigue pendiente.
 */
function settle(state: PokerState, afterId: string | null): void {
  const hand = state.hand!
  const live = hand.order.filter((id) => !hand.seats[id].folded)
  if (live.length === 1) {
    const total = hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0)
    finishHand(state, [{ amount: total, winners: live }], true)
    return
  }
  if (state.phase !== 'betting') return

  const able = live.filter((id) => !hand.seats[id].allIn)
  const maxBet = Math.max(...live.map((id) => hand.seats[id].bet))
  const roundDone = able.length <= 1
    ? able.every((id) => hand.seats[id].bet >= maxBet)
    : able.every((id) => !needsAction(hand, id))

  if (!roundDone) {
    const active = hand.activePlayerId
    hand.activePlayerId = afterId === null && active && needsAction(hand, active)
      ? active
      : nextToAct(hand, afterId ?? active ?? hand.buttonId)
    return
  }

  returnUncalledBet(state)
  if (hand.street === 'river' || able.length <= 1) {
    state.phase = 'showdown'
    hand.activePlayerId = null
    return
  }
  hand.street = NEXT_STREET[hand.street]
  for (const id of hand.order) {
    hand.seats[id].bet = 0
    hand.seats[id].actedAt = null
  }
  hand.currentBet = 0
  hand.minRaise = state.config.bigBlind
  hand.activePlayerId = null
  settle(state, hand.buttonId)
}

/**
 * Empieza una mano: mueve el botón al siguiente jugador con fichas y pone las ciegas. En heads-up el botón
 * pone la ciega pequeña y habla primero antes del flop. Quien no cubre su ciega la pone all-in.
 */
/**
 * Jugadores como mucho en la mesa: 9, salvo que con reparto no haya cartas para todos (short deck con Omaha: 36 cartas,
 * 4 por jugador y 5 de mesa, caben 7).
 */
export function pokerMaxPlayers(state: Pick<PokerState, 'variants' | 'mode'>): number {
  const variants = pokerVariantsOf(state)
  if (state.mode !== 'digital') return POKER_MAX_PLAYERS
  const deck = variants.shortDeck ? 36 : 52
  const hole = variants.omaha ? 4 : 2
  return Math.min(POKER_MAX_PLAYERS, Math.floor((deck - 5) / hole))
}

/** Variantes con las que se juega la partida. */
export function pokerVariantsOf(state: Pick<PokerState, 'variants'>): PokerVariants {
  return state.variants ?? CLASSIC_POKER
}

/** Ante de cada jugador con las ciegas actuales: media ciega pequeña (redondeada hacia arriba) o una entera. */
export function pokerAnte(state: Pick<PokerState, 'variants' | 'config'>): number {
  const ante = pokerVariantsOf(state).ante
  return ante === 'none' ? 0 : ante === 'half' ? Math.ceil(state.config.smallBlind / 2) : state.config.smallBlind
}

/** Manos que faltan para que se doblen las ciegas, o `null` si no suben. */
export function handsUntilBlindsRise(state: Pick<PokerState, 'variants' | 'handNumber'>): number | null {
  const interval = pokerVariantsOf(state).risingBlinds
  if (interval === 0) return null
  return interval - (state.handNumber % interval)
}

/** Recompras: siempre en el modo físico y, con su variante, también con reparto. */
export function rebuysAllowed(state: Pick<PokerState, 'mode' | 'variants'>): boolean {
  return state.mode === 'physical' || pokerVariantsOf(state).rebuys
}

/**
 * Ciegas que suben: al empezar la primera mano de cada tramo se doblan. Solo una vez por mano, aunque se anule y se
 * vuelva a repartir. Si al doblarlas se pasaran del tope, se quedan como están.
 */
function raiseBlindsIfDue(state: PokerState, handNumber: number): void {
  const interval = pokerVariantsOf(state).risingBlinds
  if (interval === 0 || handNumber <= 1 || (handNumber - 1) % interval !== 0) return
  if ((state.blindsRaisedAt ?? 0) >= handNumber) return
  const raised = pokerConfigFor(state.config.startingStack, state.config.smallBlind * 2)
  state.blindsRaisedAt = handNumber
  if (isChipAmount(raised.bigBlind)) state.config = raised
}

/** El ante va al bote sin contar como apuesta de la calle; quien no llega pone lo que tiene y queda all-in. */
function postAnte(state: PokerState, playerId: string, amount: number): void {
  const player = findPlayer(state, playerId)!
  const seat = state.hand!.seats[playerId]
  const paid = Math.min(amount, player.stack)
  player.stack -= paid
  seat.committed += paid
  if (player.stack === 0) seat.allIn = true
}

function startHand(state: PokerState): void {
  raiseBlindsIfDue(state, state.handNumber + 1)
  const ids = playersWithChips(state)
  const buttonId = nextInSeatOrder(state, ids, state.buttonId)
  const smallBlindId = ids.length === 2 ? buttonId : nextInSeatOrder(state, ids, buttonId)
  const bigBlindId = nextInSeatOrder(state, ids, smallBlindId)
  const buttonIndex = ids.indexOf(buttonId)
  const { bigBlind, smallBlind } = state.config
  state.hand = {
    number: state.handNumber + 1,
    buttonId,
    previousButtonId: state.buttonId,
    smallBlindId,
    bigBlindId,
    street: 'preflop',
    order: [...ids.slice(buttonIndex + 1), ...ids.slice(0, buttonIndex + 1)],
    seats: Object.fromEntries(ids.map((id) => [id, { committed: 0, bet: 0, folded: false, allIn: false, actedAt: null }])),
    currentBet: bigBlind,
    minRaise: bigBlind,
    activePlayerId: null,
    startStacks: Object.fromEntries(ids.map((id) => [id, findPlayer(state, id)!.stack])),
    actions: [],
  }
  state.handNumber += 1
  state.buttonId = buttonId
  state.phase = 'betting'
  state.lastResult = null
  const ante = pokerAnte(state)
  if (ante > 0) ids.forEach((id) => postAnte(state, id, ante))
  putChips(state, smallBlindId, smallBlind)
  putChips(state, bigBlindId, bigBlind)
  settle(state, bigBlindId)
}

/** Devuelve a cada jugador las fichas con las que empezó la mano, como si no se hubiera jugado. */
function voidHand(state: PokerState): void {
  const hand = state.hand
  if (!hand) return
  for (const id of hand.order) {
    const player = findPlayer(state, id)!
    player.stack = player.status === 'expelled' ? 0 : hand.startStacks[id]
  }
  state.handNumber = hand.number - 1
  state.buttonId = hand.previousButtonId
  state.hand = null
  state.phase = 'between-hands'
}

function applyBetting(state: PokerState, playerId: string, action: PokerBettingAction): PokerError | null {
  const hand = state.hand!
  const seat = hand.seats[playerId]
  const player = findPlayer(state, playerId)!
  const toCall = hand.currentBet - seat.bet

  switch (action.type) {
    case 'fold':
      seat.folded = true
      break
    case 'check':
      if (toCall > 0) return 'invalid-action'
      break
    case 'call':
      if (toCall <= 0) return 'invalid-action'
      putChips(state, playerId, toCall)
      break
    case 'bet':
    case 'raise':
    case 'all-in': {
      if (action.type === 'bet' && hand.currentBet > 0) return 'invalid-action'
      if (action.type === 'raise' && hand.currentBet === 0) return 'invalid-action'
      const maxTo = seat.bet + player.stack
      const to = action.type === 'all-in' ? maxTo : action.to
      if (!isTableAmount(to) || to > maxTo) return 'invalid-amount'
      const cap = limitCap(state, playerId)
      if (to <= hand.currentBet) {
        // Un all-in que no supera la apuesta vigente es un call por menos.
        if (action.type !== 'all-in') return 'invalid-amount'
        putChips(state, playerId, to - seat.bet)
        break
      }
      if (!canReopen(hand, playerId) || !othersCanAct(hand, playerId)) return 'cannot-raise'
      // Con límite, no se puede pasar del tope; con apuestas fijas, se sube justo la apuesta fija (o all-in por menos).
      if (to > cap) return 'invalid-amount'
      if (pokerVariantsOf(state).limit === 'fixed-limit' && to < cap && to < maxTo) return 'invalid-amount'
      const raise = to - hand.currentBet
      if (raise < hand.minRaise && to < maxTo) return 'invalid-amount'
      putChips(state, playerId, to - seat.bet)
      // Un all-in que no llega a una subida completa no cambia la subida mínima ni reabre la apuesta.
      if (raise >= hand.minRaise) hand.minRaise = raise
      hand.currentBet = to
      break
    }
  }
  seat.actedAt = hand.currentBet
  hand.actions = [...(hand.actions ?? []), { playerId, type: action.type, to: seat.bet, street: hand.street }]
  return null
}

/** Acciones que puede hacer el jugador en su turno, o `null` si no le toca. */
export function pokerAvailableActions(state: PokerState, playerId: string): PokerAvailableActions | null {
  const hand = state.hand
  if (state.phase !== 'betting' || state.paused || !hand || hand.activePlayerId !== playerId) return null
  const seat = hand.seats[playerId]
  const stack = findPlayer(state, playerId)!.stack
  const toCall = hand.currentBet - seat.bet
  const allInTo = seat.bet + stack
  const cap = limitCap(state, playerId)
  const maxTo = Math.min(allInTo, cap)
  const canRaise = maxTo > hand.currentBet && canReopen(hand, playerId) && othersCanAct(hand, playerId)
  const fixed = pokerVariantsOf(state).limit === 'fixed-limit'
  return {
    canCheck: toCall === 0,
    callAmount: toCall > 0 ? Math.min(toCall, stack) : 0,
    raise: canRaise
      ? { kind: hand.currentBet === 0 ? 'bet' : 'raise', min: fixed ? maxTo : Math.min(hand.currentBet + hand.minRaise, maxTo), max: maxTo }
      : null,
    // All-in solo si cabe en el límite (o si no llega ni a igualar).
    canAllIn: stack > 0 && (allInTo <= hand.currentBet || (canRaise && allInTo <= cap)),
  }
}

export function canUndo(state: PokerState, playerId: string, now: number): boolean {
  const undo = state.undo
  return !state.paused && undo !== null && undo.playerId === playerId && now >= undo.at && now - undo.at <= POKER_UNDO_WINDOW_MS
}

/** Clasificación de la partida: más fichas primero; los expulsados, al final. */
export function pokerStandings(state: PokerState): PokerPlayer[] {
  const seatOf = (player: PokerPlayer) => state.players.indexOf(player)
  return [...state.players].sort((first, second) =>
    Number(first.status === 'expelled') - Number(second.status === 'expelled')
    || second.stack - first.stack
    || seatOf(first) - seatOf(second))
}

export function startPokerGame(
  seats: PokerSeat[],
  hostId: string,
  config: PokerConfig = DEFAULT_POKER_CONFIG,
  mode: PokerMode = 'physical',
  variants: PokerVariants = CLASSIC_POKER,
  firstButtonId: string | null = null,
): PokerResult {
  if (seats.length < POKER_MIN_PLAYERS || seats.length > pokerMaxPlayers({ mode, variants })) return fail('player-count')
  if (new Set(seats.map((seat) => seat.id)).size !== seats.length || !seats.some((seat) => seat.id === hostId)) {
    return fail('invalid-player')
  }
  if (!isValidPokerConfig(config)) return fail('invalid-config')
  const state: PokerState = {
    ...(isClassic('poker', readPokerVariants(variants)) ? {} : { variants: readPokerVariants(variants) }),
    mode,
    config: { ...config },
    hostId,
    players: seats.map((seat) => ({ id: seat.id, name: seat.name, stack: config.startingStack, status: 'playing', rebuys: 0 })),
    phase: 'between-hands',
    paused: false,
    handNumber: 0,
    buttonId: null,
    hand: null,
    rebuyRequests: [],
    joinRequests: [],
    undo: null,
    log: [],
    lastResult: null,
  }
  // El botón de la primera mano (por ejemplo, quien gana el sorteo): se parte del asiento anterior al suyo.
  const firstIndex = firstButtonId ? seats.findIndex((seat) => seat.id === firstButtonId) : -1
  if (firstIndex >= 0) state.buttonId = seats[(firstIndex - 1 + seats.length) % seats.length].id
  startHand(state)
  return { ok: true, state }
}

/** En el modo digital sin recompras, quien se queda sin fichas está eliminado: el administrador no puede devolvérselas. */
function canReceiveChips(state: PokerState, player: PokerPlayer): boolean {
  return player.status !== 'expelled' && (rebuysAllowed(state) || player.status !== 'busted')
}

function validWinners(pots: PokerPot[], winners: unknown): winners is string[][] {
  return Array.isArray(winners) && winners.length === pots.length && winners.every((ids, index) =>
    Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length
    && ids.every((id) => pots[index].eligible.includes(id)))
}

/**
 * Reparte los botes del showdown sin intervención del administrador: en el póker digital, los ganadores
 * de cada bote los decide el evaluador de manos.
 */
export function resolvePokerShowdown(state: PokerState, winners: string[][], lowWinners?: string[][]): PokerResult {
  if (state.phase !== 'showdown' || !state.hand) return fail('invalid-phase')
  const pots = pokerPots(state.hand)
  if (!validWinners(pots, winners)) return fail('invalid-winners')
  if (lowWinners && (lowWinners.length !== pots.length
    || !lowWinners.every((ids, index) => ids.every((id) => pots[index].eligible.includes(id))))) return fail('invalid-winners')
  const draft: PokerState = structuredClone({ ...state, undo: null })
  // Hi-Lo: cada bote se parte en dos; la mitad alta se lleva la ficha impar. Sin mano baja, el alto se lo lleva todo.
  const split = pots.flatMap((pot, index): { amount: number; winners: string[]; half?: 'high' | 'low' }[] => {
    const low = lowWinners?.[index] ?? []
    if (low.length === 0) return [{ amount: pot.amount, winners: winners[index] }]
    const high = Math.ceil(pot.amount / 2)
    return [{ amount: high, winners: winners[index], half: 'high' }, { amount: pot.amount - high, winners: low, half: 'low' }]
  })
  finishHand(draft, split)
  return { ok: true, state: draft }
}

function cleanName(name: string): string {
  return name.trim().slice(0, POKER_MAX_NAME_LENGTH)
}

function requestJoin(state: PokerState, actorId: string, name: string): PokerResult {
  if (state.phase === 'finished') return fail('invalid-phase')
  if (state.paused) return fail('paused')
  if (state.joinRequests.some((request) => request.id === actorId)) return fail('already-requested')
  const cleaned = cleanName(name)
  if (!cleaned) return fail('name-empty')
  const taken = [...state.players.filter((player) => player.status !== 'expelled'), ...state.joinRequests]
  if (taken.some((seat) => seat.name.toLocaleLowerCase() === cleaned.toLocaleLowerCase())) return fail('name-duplicate')
  return { ok: true, state: { ...state, joinRequests: [...state.joinRequests, { id: actorId, name: cleaned }] } }
}

/**
 * Aplica una acción de un jugador o del administrador (`hostId`). `now` es la hora en milisegundos; en la
 * sala online la pone el servidor, que es quien mide el plazo para deshacer.
 */
export function applyPokerAction(state: PokerState, actorId: string, action: PokerAction, now: number): PokerResult {
  const actor = findPlayer(state, actorId)
  if (action.type === 'request-join') {
    // Pueden pedir entrar jugadores nuevos. En el modo físico, también los expulsados, que vuelven a su asiento;
    // en el digital, quien sale de la partida (eliminado o expulsado) ya no vuelve.
    const canReturn = state.mode === 'physical' && actor?.status === 'expelled'
    return actor && !canReturn ? fail('invalid-player') : requestJoin(state, actorId, action.name)
  }
  if (!actor || actor.status === 'expelled') return fail('not-a-player')
  if (state.phase === 'finished') return fail('invalid-phase')
  // En pausa solo se puede reanudar o terminar la partida.
  if (state.paused && action.type !== 'resume' && action.type !== 'finish-game') return fail('paused')

  if (action.type === 'undo') {
    if (!canUndo(state, actorId, now)) return fail('undo-unavailable')
    const previous = state.undo!.previous
    return { ok: true, state: { ...previous, rebuyRequests: state.rebuyRequests, joinRequests: state.joinRequests } }
  }

  if (!PLAYER_ACTIONS.has(action.type) && actorId !== state.hostId) return fail('not-host')

  // Cualquier jugada o intervención posterior impide deshacer el último movimiento.
  const draft: PokerState = structuredClone({ ...state, undo: null })
  const log = (entry: Omit<PokerLogEntry, 'actorId' | 'at' | 'handNumber' | 'type'>) => {
    draft.log.push({ type: action.type as PokerAdminActionType, actorId, at: now, handNumber: state.hand?.number ?? state.handNumber, ...entry })
  }

  switch (action.type) {
    case 'fold':
    case 'check':
    case 'call':
    case 'bet':
    case 'raise':
    case 'all-in': {
      if (state.phase !== 'betting') return fail('invalid-phase')
      if (state.hand?.activePlayerId !== actorId) return fail('not-your-turn')
      const error = applyBetting(draft, actorId, action)
      if (error) return fail(error)
      settle(draft, actorId)
      // Se puede deshacer mientras la mano siga en la misma calle: aún no se ha revelado ninguna carta.
      if (draft.phase === 'betting' && draft.hand?.number === state.hand.number && draft.hand.street === state.hand.street) {
        draft.undo = { playerId: actorId, at: now, previous: { ...state, undo: null } }
      }
      return { ok: true, state: draft }
    }
    case 'start-hand': {
      if (state.phase !== 'between-hands') return fail('invalid-phase')
      if (playersWithChips(state).length < POKER_MIN_PLAYERS) return fail('not-enough-players')
      startHand(draft)
      return { ok: true, state: draft }
    }
    case 'award-pots': {
      if (state.phase !== 'showdown' || !state.hand) return fail('invalid-phase')
      const pots = pokerPots(state.hand)
      const winners = action.winners
      if (!validWinners(pots, winners)) return fail('invalid-winners')
      log({ winners })
      finishHand(draft, pots.map((pot, index) => ({ amount: pot.amount, winners: winners[index] })))
      return { ok: true, state: draft }
    }
    case 'act-for-absent': {
      if (state.phase !== 'betting' || !state.hand) return fail('invalid-phase')
      if (action.playerId === actorId || state.hand.activePlayerId !== action.playerId) return fail('not-your-turn')
      if (action.move !== 'check' && action.move !== 'fold') return fail('invalid-action')
      const error = applyBetting(draft, action.playerId, { type: action.move })
      if (error) return fail(error)
      log({ playerId: action.playerId, move: action.move })
      settle(draft, action.playerId)
      return { ok: true, state: draft }
    }
    case 'adjust-stack': {
      if (state.phase !== 'between-hands') return fail('invalid-phase')
      const player = draft.players.find((candidate) => candidate.id === action.playerId)
      if (!player || !canReceiveChips(state, player)) return fail('invalid-player')
      if (!isTableAmount(action.stack)) return fail('invalid-amount')
      const reason = typeof action.reason === 'string' ? action.reason.trim().slice(0, POKER_MAX_REASON_LENGTH) : ''
      if (!reason) return fail('reason-required')
      log({ playerId: player.id, previousStack: player.stack, stack: action.stack, reason })
      player.stack = action.stack
      player.status = action.stack > 0 ? 'playing' : 'busted'
      draft.rebuyRequests = draft.rebuyRequests.filter((id) => findPlayer(draft, id)?.status === 'busted')
      finishIfDigitalWinner(draft)
      return { ok: true, state: draft }
    }
    case 'void-hand': {
      if (state.phase !== 'betting' && state.phase !== 'showdown') return fail('invalid-phase')
      log({})
      voidHand(draft)
      return { ok: true, state: draft }
    }
    case 'expel': {
      const player = draft.players.find((candidate) => candidate.id === action.playerId)
      if (!player || player.status === 'expelled' || player.id === state.hostId) return fail('invalid-player')
      log({ playerId: player.id, previousStack: player.stack })
      player.stack = 0
      player.status = 'expelled'
      draft.rebuyRequests = draft.rebuyRequests.filter((id) => id !== player.id)
      const seat = draft.hand?.seats[player.id]
      if (seat && !seat.folded) {
        // Lo que ya había apostado se queda en el bote.
        seat.folded = true
        const wasActive = draft.hand!.activePlayerId === player.id
        settle(draft, wasActive ? player.id : null)
      }
      finishIfDigitalWinner(draft)
      return { ok: true, state: draft }
    }
    case 'pause':
    case 'resume': {
      if (state.paused === (action.type === 'pause')) return fail('invalid-action')
      log({})
      draft.paused = action.type === 'pause'
      return { ok: true, state: draft }
    }
    case 'request-rebuy': {
      // Las peticiones no son jugadas: no impiden que otro deshaga su último movimiento.
      if (!rebuysAllowed(state)) return fail('not-available-in-mode')
      if (actor.status !== 'busted') return fail('invalid-player')
      if (state.rebuyRequests.includes(actorId)) return fail('already-requested')
      return { ok: true, state: { ...state, rebuyRequests: [...state.rebuyRequests, actorId] } }
    }
    case 'approve-rebuy':
    case 'reject-rebuy': {
      if (!state.rebuyRequests.includes(action.playerId)) return fail('no-request')
      if (action.type === 'approve-rebuy' && state.phase !== 'between-hands') return fail('invalid-phase')
      log({ playerId: action.playerId })
      draft.rebuyRequests = draft.rebuyRequests.filter((id) => id !== action.playerId)
      if (action.type === 'approve-rebuy') {
        const player = findPlayer(draft, action.playerId)!
        player.stack = state.config.startingStack
        player.status = 'playing'
        player.rebuys += 1
      }
      return { ok: true, state: draft }
    }
    case 'approve-join':
    case 'reject-join': {
      const request = state.joinRequests.find((candidate) => candidate.id === action.playerId)
      if (!request) return fail('no-request')
      if (action.type === 'approve-join') {
        if (state.phase !== 'between-hands') return fail('invalid-phase')
        if (seatedCount(state) >= pokerMaxPlayers(state)) return fail('table-full')
        const returning = draft.players.find((player) => player.id === request.id)
        if (returning) {
          returning.name = request.name
          returning.stack = state.config.startingStack
          returning.status = 'playing'
        } else {
          draft.players.push({ ...request, stack: state.config.startingStack, status: 'playing', rebuys: 0 })
        }
      }
      log({ playerId: action.playerId })
      draft.joinRequests = draft.joinRequests.filter((candidate) => candidate.id !== action.playerId)
      return { ok: true, state: draft }
    }
    case 'change-blinds': {
      // Las ciegas solo cambian entre manos y se aplican desde la siguiente; el stack inicial no cambia.
      if (state.phase !== 'between-hands') return fail('invalid-phase')
      const config = pokerConfigFor(state.config.startingStack, action.smallBlind)
      if (!isValidPokerConfig(config)) return fail('invalid-config')
      if (config.smallBlind === state.config.smallBlind && config.bigBlind === state.config.bigBlind) return fail('invalid-action')
      log({
        previousBlinds: { smallBlind: state.config.smallBlind, bigBlind: state.config.bigBlind },
        blinds: { smallBlind: config.smallBlind, bigBlind: config.bigBlind },
      })
      draft.config = config
      return { ok: true, state: draft }
    }
    case 'settle-manually': {
      // Al final de la mano, el administrador reparte el bote a mano; puede corregir su total, y la diferencia
      // queda registrada. Durante la mano, los errores se arreglan con correct-bet.
      if (state.phase !== 'showdown' || !state.hand) return fail('invalid-phase')
      const reason = typeof action.reason === 'string' ? action.reason.trim().slice(0, POKER_MAX_REASON_LENGTH) : ''
      if (!reason) return fail('reason-required')
      if (!isTableAmount(action.pot) || !action.payouts || typeof action.payouts !== 'object') return fail('invalid-amount')
      const entries = Object.entries(action.payouts)
      if (!entries.every(([id]) => {
        const player = findPlayer(state, id)
        return player !== undefined && canReceiveChips(state, player)
      })) return fail('invalid-player')
      if (!entries.every(([, amount]) => isTableAmount(amount))) return fail('invalid-amount')
      const paid = entries.filter(([, amount]) => amount > 0)
      if (paid.reduce((sum, [, amount]) => sum + amount, 0) !== action.pot) return fail('invalid-amount')
      const hand = state.hand
      const previousPot = hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0)
      log({ reason, previousPot, pot: action.pot, payouts: Object.fromEntries(paid) })
      closeHand(draft, new Map(paid), [{ amount: action.pot, winners: paid.map(([id]) => id) }], { uncontested: false, manual: true })
      return { ok: true, state: draft }
    }
    case 'correct-bet': {
      // Corrige la apuesta de un jugador en la calle en curso, por ejemplo si se equivocó al poner fichas.
      if (state.phase !== 'betting' || !state.hand) return fail('invalid-phase')
      const hand = draft.hand!
      const seat = hand.seats[action.playerId]
      const player = findPlayer(draft, action.playerId)
      if (!seat || !player || player.status === 'expelled') return fail('invalid-player')
      if (!isTableAmount(action.bet) || action.bet > seat.bet + player.stack) return fail('invalid-amount')
      if (action.bet === seat.bet) return fail('invalid-action')
      log({ playerId: player.id, previousBet: seat.bet, bet: action.bet })
      const difference = action.bet - seat.bet
      player.stack -= difference
      seat.bet = action.bet
      seat.committed += difference
      seat.allIn = player.stack === 0 && !seat.folded
      hand.currentBet = Math.max(...hand.order.map((id) => hand.seats[id].bet))
      // Quien ya había actuado vuelve a hablar si ahora le falta por igualar.
      for (const id of hand.order) {
        const other = hand.seats[id]
        if (other.actedAt !== null && other.actedAt > hand.currentBet) other.actedAt = hand.currentBet
      }
      settle(draft, null)
      return { ok: true, state: draft }
    }
    case 'finish-game': {
      log({})
      voidHand(draft)
      draft.phase = 'finished'
      draft.rebuyRequests = []
      draft.joinRequests = []
      return { ok: true, state: draft }
    }
  }
}
