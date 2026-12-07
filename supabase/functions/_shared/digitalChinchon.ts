// Partida de Chinchón digital. Es autoritativa en la Edge Function y se comparte tal cual con ella:
// solo importa módulos sin dependencias y con extensión explícita para que Deno los resuelva.
import {
  bestArrangement,
  preferredClosingArrangement,
  closingPoints,
  createSpanishDeck,
  extendMeld,
  isJoker,
  HAND_SIZE,
  placeMeld,
  shuffleCards,
  type ChinchonCard,
  type HandArrangement,
  type JokerEnd,
  type JokerPins,
  type PlacedMeld,
  type SpanishSuit,
} from './chinchon.ts'
import {
  addPlayerBetweenRounds,
  canRejoin,
  canStartNextRound,
  closeRound,
  createScoreboard,
  endGame,
  getActivePlayers,
  isGameFinished,
  rejoinPlayer,
  setRoundScore,
  startNextRound,
  type PhysicalGame,
} from './physicalGame.ts'
import type { EngineResult, Random } from './gameEngine.ts'
import { CLASSIC_CHINCHON, isClassic, readChinchonVariants, type ChinchonVariants } from './variants.ts'

const isClassicChinchon = (variants: ChinchonVariants) => isClassic('chinchon', readChinchonVariants(variants))

export const DIGITAL_MIN_PLAYERS = 2
export const DIGITAL_MAX_PLAYERS = 4

export type DigitalSeat = {
  id: string
  name: string
  /** Lo juega el servidor (`chinchonBot.ts`). */
  bot?: true
}

export type DigitalPhase = 'playing' | 'laying-off' | 'round-ended' | 'finished'

export type DigitalLayOff = {
  playerId: string
  card: ChinchonCard
  meldIndex: number
  /** Extremo de la escalera elegido para un comodín. */
  jokerEnd?: JokerEnd
}

export type DigitalClosing = {
  closerId: string
  closingCard: ChinchonCard
  /** Mano del que cierra sin la carta apartada. */
  hand: ChinchonCard[]
  arrangement: HandArrangement
  /** Combinaciones del que cierra, con la posición de cada comodín ya fijada. */
  melds: PlacedMeld[]
  points: number
  layOffs: DigitalLayOff[]
  ready: string[]
}

export type DigitalRevealedHand = {
  playerId: string
  arrangement: HandArrangement
  laidOff: ChinchonCard[]
  closingCard: ChinchonCard | null
  points: number
}

/** Estado completo, solo en el servidor: incluye mazo y manos. */
export type DigitalChinchonState = {
  seats: DigitalSeat[]
  hostId: string
  scoreboard: PhysicalGame
  phase: DigitalPhase
  deck: ChinchonCard[]
  discard: ChinchonCard[]
  hands: Record<string, ChinchonCard[]>
  turnOrder: string[]
  starterId: string
  activePlayerId: string
  hasDrawn: boolean
  closing: DigitalClosing | null
  revealed: DigitalRevealedHand[] | null
  nextRoundReady: string[]
  /**
   * Turnos terminados (descartes) en la ronda. Nadie puede cerrar hasta que todos hayan jugado un turno: la primera
   * vuelta a la mesa. Las partidas guardadas antes de esta regla no lo indican y ya pueden cerrar.
   */
  turnsCompleted?: number
  /**
   * Puntos de guardado de la ronda para deshacer, del más antiguo al más reciente. Solo los guarda el servidor:
   * contienen manos ocultas. Se vacían al repartir una ronda nueva.
   */
  undo?: DigitalUndoEntry[]
  /** Variantes elegidas al crear la partida; las partidas sin ellas juegan con las clásicas. */
  variants?: ChinchonVariants
  /** Cuándo empezó el turno en curso (ms), para el temporizador de turno. */
  turnStartedAt?: number
  /** Sorteo de quién empieza: la carta que sacó cada uno (gana la más alta). Las partidas sin sorteo no lo tienen. */
  startDraw?: { playerId: string; card: ChinchonCard }[]
}

/** Estado antes de una jugada, para deshacerla. */
export type DigitalUndoEntry = {
  playerId: string
  action: DigitalAction['type']
  state: DigitalChinchonState
}

/** Jugadas que se pueden deshacer dentro de la ronda. */
const UNDOABLE_ACTIONS: DigitalAction['type'][] = ['draw-deck', 'draw-discard', 'discard', 'close', 'lay-off', 'take-back', 'lay-off-ready']
/** Puntos de guardado que se conservan por ronda. */
const MAX_UNDO_ENTRIES = 30

export type DigitalAction =
  | { type: 'draw-deck' }
  | { type: 'draw-discard' }
  | { type: 'discard'; cardId: string }
  | {
      type: 'close'
      cardId: string
      jokerEnd?: JokerEnd
      jokerPins?: JokerPins
      jokerSuit?: SpanishSuit
      /** Combinaciones que el jugador ha fijado a mano: se usan al cerrar si puntúan igual de bien. */
      melds?: string[][]
    }
  | { type: 'lay-off'; cardId: string; meldIndex: number; jokerEnd?: JokerEnd }
  | { type: 'take-back'; cardId: string }
  | { type: 'lay-off-ready' }
  | { type: 'rejoin' }
  | { type: 'start-next-round' }
  | { type: 'ready-next-round' }
  /** Anfitrión: saca de la partida a un jugador (por ejemplo, ausente). */
  | { type: 'expel'; playerId: string }
  /** Anfitrión: acaba la partida ahora, como en el modo físico. */
  | { type: 'end-game' }
  /** Deshace la última jugada propia de la ronda; tras el cierre de la ronda, solo el anfitrión. */
  | { type: 'undo' }

export type DigitalError =
  | 'player-count'
  | 'not-a-player'
  | 'invalid-phase'
  | 'not-your-turn'
  | 'already-drawn'
  | 'must-draw-first'
  | 'deck-empty'
  | 'card-not-in-hand'
  | 'cannot-close'
  | 'cannot-lay-off'
  | 'invalid-meld'
  | 'already-ready'
  | 'is-closer'
  | 'rejoin-unavailable'
  | 'not-host'
  | 'host-cannot-ready'
  | 'cannot-start-round'
  | 'first-lap'
  | 'cannot-expel-host'
  | 'nothing-to-undo'

export type DigitalResult = EngineResult<DigitalChinchonState, DigitalError>

/** Lo que ven todos los jugadores: nunca contiene manos ocultas ni el mazo. */
export type DigitalPublicView = {
  seats: DigitalSeat[]
  hostId: string
  scoreboard: PhysicalGame
  phase: DigitalPhase
  turnOrder: string[]
  activePlayerId: string
  hasDrawn: boolean
  deckCount: number
  discardTop: ChinchonCard | null
  handCounts: Record<string, number>
  closing: {
    closerId: string
    melds: PlacedMeld[]
    layOffs: DigitalLayOff[]
    ready: string[]
  } | null
  revealed: DigitalRevealedHand[] | null
  nextRoundReady: string[]
  /** Todavía no se ha completado la primera vuelta de la ronda: nadie puede cerrar. */
  firstLap: boolean
  /** Quién puede deshacer ahora y qué jugada; en la ronda terminada, solo el anfitrión. */
  undo: { playerId: string; action: DigitalAction['type'] } | null
  /** Reglas de la partida, para que todos sepan con qué se juega. */
  variants: ChinchonVariants
  /** Cuándo empezó el turno en curso (ms), para la cuenta atrás del temporizador. */
  turnStartedAt: number | null
  /** Sorteo de quién empieza, para enseñarlo al empezar. */
  startDraw: { playerId: string; card: ChinchonCard }[] | null
}

function fail(error: DigitalError): DigitalResult {
  return { ok: false, error }
}

function nextActiveAfter(seats: DigitalSeat[], active: string[], fromId: string): string {
  const startIndex = seats.findIndex((seat) => seat.id === fromId)
  for (let offset = 1; offset <= seats.length; offset += 1) {
    const candidate = seats[(startIndex + offset) % seats.length]
    if (active.includes(candidate.id)) return candidate.id
  }
  return active[0]
}

function dealRound(state: DigitalChinchonState, starterId: string, random: Random): DigitalChinchonState {
  const active = getActivePlayers(state.scoreboard).map((player) => player.id)
  const turnOrder = state.seats.map((seat) => seat.id).filter((id) => active.includes(id))
  const deck = shuffleCards(createSpanishDeck(!variantsOf(state).noJokers), random)
  const hands: Record<string, ChinchonCard[]> = Object.fromEntries(turnOrder.map((id) => [id, [] as ChinchonCard[]]))
  for (let dealt = 0; dealt < HAND_SIZE; dealt += 1) {
    for (const id of turnOrder) hands[id].push(deck.shift() as ChinchonCard)
  }
  const firstDiscard = deck.shift() as ChinchonCard
  return {
    ...state,
    phase: 'playing',
    deck,
    discard: [firstDiscard],
    hands,
    turnOrder,
    starterId,
    activePlayerId: starterId,
    hasDrawn: false,
    closing: null,
    revealed: null,
    nextRoundReady: [],
    turnsCompleted: 0,
    undo: [],
  }
}

/** Primera vuelta de la ronda sin completar: todavía no han descartado todos los que juegan la ronda. */
export function inFirstLap(state: Pick<DigitalChinchonState, 'turnsCompleted' | 'turnOrder'>): boolean {
  return state.turnsCompleted !== undefined && state.turnsCompleted < state.turnOrder.length
}

/** Variantes con las que se juega la partida. */
export function variantsOf(state: Pick<DigitalChinchonState, 'variants'>): ChinchonVariants {
  return state.variants ?? CLASSIC_CHINCHON
}

/** Orden de los palos para desempatar el sorteo: oros, copas, espadas y bastos. */
const DRAW_SUIT_ORDER: SpanishSuit[] = ['bastos', 'espadas', 'copas', 'oros']

/** Sorteo: cada jugador saca una carta (sin comodines) y empieza la más alta; a igual número, gana el palo. */
export function drawForStarter(seats: DigitalSeat[], random: Random): { draw: { playerId: string; card: ChinchonCard }[]; starterId: string } {
  const deck = shuffleCards(createSpanishDeck(false), random)
  const draw = seats.map((seat, index) => ({ playerId: seat.id, card: deck[index] }))
  return { draw, starterId: startDrawWinner(draw) }
}

/** Quién gana el sorteo: la carta más alta y, a igual número, el palo. */
export function startDrawWinner(draw: { playerId: string; card: ChinchonCard }[]): string {
  const value = (card: ChinchonCard) => card.rank * 10 + DRAW_SUIT_ORDER.indexOf(card.suit as SpanishSuit)
  return draw.reduce((best, item) => value(item.card) > value(best.card) ? item : best).playerId
}

/** `drawStarter`: sortea quién empieza (Fase 10); sin él, empieza el primer asiento. */
export function startDigitalGame(
  seats: DigitalSeat[],
  hostId: string,
  random: Random = Math.random,
  variants: ChinchonVariants = CLASSIC_CHINCHON,
  drawStarter = false,
): DigitalResult {
  if (seats.length < DIGITAL_MIN_PLAYERS || seats.length > DIGITAL_MAX_PLAYERS) return fail('player-count')
  if (!seats.some((seat) => seat.id === hostId)) return fail('not-a-player')
  const sorted = drawStarter ? drawForStarter(seats, random) : null
  const starterId = sorted?.starterId ?? seats[0].id

  const initial: DigitalChinchonState = {
    seats,
    hostId,
    scoreboard: createScoreboard(seats.map((seat) => ({ id: seat.id, name: seat.name })), variants.eliminationScore),
    phase: 'playing',
    deck: [],
    discard: [],
    hands: {},
    turnOrder: [],
    starterId,
    activePlayerId: starterId,
    hasDrawn: false,
    closing: null,
    revealed: null,
    nextRoundReady: [],
    ...(isClassicChinchon(variants) ? {} : { variants: readChinchonVariants(variants) }),
    ...(sorted ? { startDraw: sorted.draw } : {}),
  }
  return { ok: true, state: dealRound(initial, starterId, random) }
}

function withHand(state: DigitalChinchonState, playerId: string, hand: ChinchonCard[]): Record<string, ChinchonCard[]> {
  return { ...state.hands, [playerId]: hand }
}

function drawFromDeck(state: DigitalChinchonState, playerId: string, random: Random): DigitalResult {
  let deck = state.deck
  let discard = state.discard
  if (deck.length === 0) {
    // Se rebaraja el descarte dejando visible la última carta.
    if (discard.length <= 1) return fail('deck-empty')
    deck = shuffleCards(discard.slice(0, -1), random)
    discard = discard.slice(-1)
  }
  const [card, ...rest] = deck
  return {
    ok: true,
    state: { ...state, deck: rest, discard, hasDrawn: true, hands: withHand(state, playerId, [...state.hands[playerId], card]) },
  }
}

function drawFromDiscard(state: DigitalChinchonState, playerId: string): DigitalResult {
  const card = state.discard[state.discard.length - 1]
  if (!card) return fail('deck-empty')
  return {
    ok: true,
    state: {
      ...state,
      discard: state.discard.slice(0, -1),
      hasDrawn: true,
      hands: withHand(state, playerId, [...state.hands[playerId], card]),
    },
  }
}

function discardCard(state: DigitalChinchonState, playerId: string, cardId: string): DigitalResult {
  const hand = state.hands[playerId]
  const card = hand.find((candidate) => candidate.id === cardId)
  if (!card) return fail('card-not-in-hand')
  return {
    ok: true,
    state: {
      ...state,
      discard: [...state.discard, card],
      hands: withHand(state, playerId, hand.filter((candidate) => candidate.id !== cardId)),
      hasDrawn: false,
      activePlayerId: nextActiveAfter(state.seats, state.turnOrder, playerId),
      turnsCompleted: state.turnsCompleted === undefined ? undefined : state.turnsCompleted + 1,
    },
  }
}

function closeWith(
  state: DigitalChinchonState,
  playerId: string,
  cardId: string,
  jokerEnd: JokerEnd = 'low',
  jokerPins: JokerPins = {},
  jokerSuit?: SpanishSuit,
  fixedMelds: string[][] = [],
): DigitalResult {
  const hand = state.hands[playerId]
  const closingCard = hand.find((candidate) => candidate.id === cardId)
  if (!closingCard) return fail('card-not-in-hand')
  if (inFirstLap(state)) return fail('first-lap')
  const remaining = hand.filter((candidate) => candidate.id !== cardId)
  const arrangement = preferredClosingArrangement(remaining, fixedMelds, jokerPins, variantsOf(state))
  if (!arrangement) return fail('cannot-close')

  const closing: DigitalClosing = {
    closerId: playerId,
    closingCard,
    hand: remaining,
    arrangement,
    melds: arrangement.melds.map((meld) => placeMeld(meld, jokerEnd, jokerSuit) as PlacedMeld),
    points: closingPoints(remaining, arrangement, variantsOf(state)),
    layOffs: [],
    ready: [],
  }
  const next: DigitalChinchonState = {
    ...state,
    phase: 'laying-off',
    hands: withHand(state, playerId, remaining),
    hasDrawn: false,
    closing,
  }
  // Con -10 o -50 (sin cartas sueltas) no se liga: la ronda se puntúa directamente.
  return { ok: true, state: arrangement.loose.length === 0 ? finishRound(next) : next }
}

/**
 * Combinaciones del que cierra con las cartas ligadas, aplicadas en orden.
 * Devuelve null si alguna ya no encaja (por ejemplo, al retirar una carta de la que dependía otra).
 */
function replayLayOffs(melds: PlacedMeld[], layOffs: DigitalLayOff[]): PlacedMeld[] | null {
  const current = [...melds]
  for (const layOff of layOffs) {
    const extended = current[layOff.meldIndex] ? extendMeld(current[layOff.meldIndex], layOff.card, layOff.jokerEnd) : null
    if (!extended) return null
    current[layOff.meldIndex] = extended
  }
  return current
}

export function closingMelds(closing: Pick<DigitalClosing, 'melds' | 'layOffs'>): PlacedMeld[] {
  return replayLayOffs(closing.melds, closing.layOffs) ?? closing.melds
}

function layOff(state: DigitalChinchonState, playerId: string, cardId: string, meldIndex: number, jokerEnd?: JokerEnd): DigitalResult {
  const closing = state.closing as DigitalClosing
  if (closing.closerId === playerId) return fail('is-closer')
  if (closing.ready.includes(playerId)) return fail('already-ready')
  const card = state.hands[playerId].find((candidate) => candidate.id === cardId)
  if (!card || closing.layOffs.some((item) => item.card.id === cardId)) return fail('card-not-in-hand')
  const meld = closingMelds(closing)[meldIndex]
  if (!meld) return fail('invalid-meld')
  if (!extendMeld(meld, card, jokerEnd)) return fail('cannot-lay-off')
  const item: DigitalLayOff = jokerEnd && isJoker(card) ? { playerId, card, meldIndex, jokerEnd } : { playerId, card, meldIndex }

  return {
    ok: true,
    state: { ...state, closing: { ...closing, layOffs: [...closing.layOffs, item] } },
  }
}

function takeBack(state: DigitalChinchonState, playerId: string, cardId: string): DigitalResult {
  const closing = state.closing as DigitalClosing
  if (closing.ready.includes(playerId)) return fail('already-ready')
  const layOffs = closing.layOffs.filter((item) => !(item.playerId === playerId && item.card.id === cardId))
  if (layOffs.length === closing.layOffs.length) return fail('card-not-in-hand')
  // Retirar una carta no puede romper una escalera que otros han seguido ampliando.
  if (!replayLayOffs(closing.melds, layOffs)) return fail('invalid-meld')
  return { ok: true, state: { ...state, closing: { ...closing, layOffs } } }
}

function finishRound(state: DigitalChinchonState): DigitalChinchonState {
  const closing = state.closing as DigitalClosing
  const revealed: DigitalRevealedHand[] = state.turnOrder.map((playerId) => {
    if (playerId === closing.closerId) {
      return { playerId, arrangement: closing.arrangement, laidOff: [], closingCard: closing.closingCard, points: closing.points }
    }
    const laidIds = new Set(closing.layOffs.filter((item) => item.playerId === playerId).map((item) => item.card.id))
    const hand = state.hands[playerId]
    const arrangement = bestArrangement(hand.filter((card) => !laidIds.has(card.id)))
    return {
      playerId,
      arrangement,
      laidOff: hand.filter((card) => laidIds.has(card.id)),
      closingCard: null,
      points: arrangement.points,
    }
  })

  let scoreboard = state.scoreboard
  for (const hand of revealed) {
    const result = setRoundScore(scoreboard, hand.playerId, hand.points)
    if (result.ok) scoreboard = result.game
  }
  const closed = closeRound(scoreboard)
  if (closed.ok) scoreboard = closed.game

  return {
    ...state,
    scoreboard,
    revealed,
    phase: isGameFinished(scoreboard) ? 'finished' : 'round-ended',
    nextRoundReady: [],
  }
}

function markLayOffReady(state: DigitalChinchonState, playerId: string): DigitalResult {
  const closing = state.closing as DigitalClosing
  if (closing.closerId === playerId) return fail('is-closer')
  if (closing.ready.includes(playerId)) return fail('already-ready')
  const next = { ...state, closing: { ...closing, ready: [...closing.ready, playerId] } }
  const waiting = state.turnOrder.filter((id) => id !== closing.closerId && !next.closing.ready.includes(id))
  return { ok: true, state: waiting.length === 0 ? finishRound(next) : next }
}

/** El anfitrión inicia la siguiente ronda, o lo hacen dos no anfitriones (uno si solo hay uno). Los bots no cuentan. */
export function requiredNextRoundReady(state: Pick<DigitalChinchonState, 'seats' | 'hostId'>): number {
  return Math.min(2, state.seats.filter((seat) => seat.id !== state.hostId && !seat.bot).length)
}

function beginNextRound(state: DigitalChinchonState, random: Random): DigitalResult {
  if (!canStartNextRound(state.scoreboard)) return fail('cannot-start-round')
  const started = startNextRound(state.scoreboard)
  if (!started.ok) return fail('cannot-start-round')
  const scoreboard = started.game
  const active = getActivePlayers(scoreboard).map((player) => player.id)
  return { ok: true, state: dealRound({ ...state, scoreboard }, nextActiveAfter(state.seats, active, state.starterId), random) }
}

/** Quita al jugador del marcador: deja de contar para ganar o perder. */
function withoutScoreboardPlayer(scoreboard: PhysicalGame, playerId: string): PhysicalGame {
  const omit = <T,>(record: Record<string, T>) => Object.fromEntries(Object.entries(record).filter(([id]) => id !== playerId))
  return {
    ...scoreboard,
    players: scoreboard.players.filter((player) => player.id !== playerId),
    scores: omit(scoreboard.scores),
    roundScores: omit(scoreboard.roundScores),
    rejoins: omit(scoreboard.rejoins),
  }
}

/**
 * Saca a un jugador de la partida. Sus cartas vuelven boca abajo al fondo del mazo y la ronda sigue sin él; si
 * quedan menos de dos jugadores, la partida termina. Si estaba ligando, se retiran sus cartas ligadas cuando
 * no rompen lo que otros han seguido ampliando.
 */
function expelPlayer(state: DigitalChinchonState, playerId: string): DigitalResult {
  if (playerId === state.hostId) return fail('cannot-expel-host')
  if (!state.seats.some((seat) => seat.id === playerId)) return fail('not-a-player')
  const turnOrder = state.turnOrder.filter((id) => id !== playerId)
  const hands = Object.fromEntries(Object.entries(state.hands).filter(([id]) => id !== playerId))
  const returned = state.phase === 'playing' || state.phase === 'laying-off' ? state.hands[playerId] ?? [] : []
  let next: DigitalChinchonState = {
    ...state,
    seats: state.seats.filter((seat) => seat.id !== playerId),
    scoreboard: withoutScoreboardPlayer(state.scoreboard, playerId),
    hands,
    turnOrder,
    deck: [...state.deck, ...returned.filter((card) => !state.closing?.layOffs.some((item) => item.card.id === card.id))],
    nextRoundReady: state.nextRoundReady.filter((id) => id !== playerId),
    revealed: state.revealed?.filter((hand) => hand.playerId !== playerId) ?? null,
  }

  if (state.phase === 'playing' && state.activePlayerId === playerId) {
    next = { ...next, activePlayerId: nextActiveAfter(state.seats, turnOrder, playerId), hasDrawn: false }
  }
  if (state.phase === 'laying-off' && state.closing) {
    const layOffs = state.closing.layOffs.filter((item) => item.playerId !== playerId)
    const kept = replayLayOffs(state.closing.melds, layOffs) ? layOffs : state.closing.layOffs
    next = { ...next, closing: { ...state.closing, layOffs: kept, ready: state.closing.ready.filter((id) => id !== playerId) } }
  }

  const stillPlaying = state.phase === 'playing' || state.phase === 'laying-off' ? turnOrder : getActivePlayers(next.scoreboard).map((player) => player.id)
  if (stillPlaying.length < DIGITAL_MIN_PLAYERS) return endGameNow(next)
  if (next.phase === 'laying-off' && next.closing) {
    const closing = next.closing
    // Si quien cerró se ha ido o ya no queda nadie por ligar, la ronda se puntúa.
    const waiting = turnOrder.filter((id) => id !== closing.closerId && !closing.ready.includes(id))
    if (!turnOrder.includes(closing.closerId)) return endRoundWithoutCloser(next)
    if (waiting.length === 0) return { ok: true, state: finishRound(next) }
  }
  return { ok: true, state: next }
}

/** Quien cerró ha sido expulsado: la ronda no cuenta y se pasa a la siguiente. */
function endRoundWithoutCloser(state: DigitalChinchonState): DigitalResult {
  return { ok: true, state: { ...state, closing: null, revealed: [], phase: 'round-ended', nextRoundReady: [] } }
}

/** La partida termina ahora, sin contar la ronda en curso, como «Acabar partida» del modo físico. */
function endGameNow(state: DigitalChinchonState): DigitalResult {
  const ended = endGame(state.scoreboard)
  const scoreboard = ended.ok ? ended.game : state.scoreboard
  return { ok: true, state: { ...state, scoreboard, phase: 'finished', closing: null, nextRoundReady: [] } }
}

/** Quién puede deshacer la última jugada: quien la hizo, o el anfitrión si ya ha terminado la ronda. */
function undoOwner(state: DigitalChinchonState): string | null {
  const last = state.undo?.[state.undo.length - 1]
  if (!last) return null
  if (state.phase === 'round-ended') return state.hostId
  if (state.phase === 'playing' || state.phase === 'laying-off') return last.playerId
  return null
}

function undoLast(state: DigitalChinchonState, playerId: string, random: Random): DigitalResult {
  const entries = state.undo ?? []
  const last = entries[entries.length - 1]
  if (!last || undoOwner(state) === null) return fail('nothing-to-undo')
  if (undoOwner(state) !== playerId) return fail(state.phase === 'round-ended' ? 'not-host' : 'nothing-to-undo')
  // Quien deshace un robo del mazo ha visto esa carta: el mazo se vuelve a barajar para que no saque ventaja.
  const restored = last.action === 'draw-deck' ? { ...last.state, deck: shuffleCards(last.state.deck, random) } : last.state
  return { ok: true, state: { ...restored, undo: entries.slice(0, -1) } }
}

export function applyDigitalAction(
  state: DigitalChinchonState,
  playerId: string,
  action: DigitalAction,
  random: Random = Math.random,
): DigitalResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return fail('not-a-player')
  if (action.type === 'undo') return undoLast(state, playerId, random)
  const result = applyAction(state, playerId, action, random)
  if (!result.ok) return result
  if (action.type === 'expel' || action.type === 'end-game') return { ok: true, state: { ...result.state, undo: [] } }
  // Una ronda nueva empieza sin puntos de guardado (los pone dealRound).
  if (!UNDOABLE_ACTIONS.includes(action.type) || result.state.undo !== state.undo) return result
  const { undo: previous = [], ...snapshot } = state
  const entry: DigitalUndoEntry = { playerId, action: action.type, state: snapshot }
  return { ok: true, state: { ...result.state, undo: [...previous, entry].slice(-MAX_UNDO_ENTRIES) } }
}

function applyAction(
  state: DigitalChinchonState,
  playerId: string,
  action: Exclude<DigitalAction, { type: 'undo' }>,
  random: Random,
): DigitalResult {

  switch (action.type) {
    case 'draw-deck':
    case 'draw-discard':
    case 'discard':
    case 'close': {
      if (state.phase !== 'playing') return fail('invalid-phase')
      if (state.activePlayerId !== playerId) return fail('not-your-turn')
      if (action.type === 'draw-deck' || action.type === 'draw-discard') {
        if (state.hasDrawn) return fail('already-drawn')
        return action.type === 'draw-deck' ? drawFromDeck(state, playerId, random) : drawFromDiscard(state, playerId)
      }
      if (!state.hasDrawn) return fail('must-draw-first')
      return action.type === 'discard'
        ? discardCard(state, playerId, action.cardId)
        : closeWith(state, playerId, action.cardId, action.jokerEnd, action.jokerPins, action.jokerSuit, action.melds)
    }
    case 'lay-off':
    case 'take-back':
    case 'lay-off-ready': {
      if (state.phase !== 'laying-off' || !state.closing) return fail('invalid-phase')
      if (!state.turnOrder.includes(playerId)) return fail('not-a-player')
      if (action.type === 'lay-off') return layOff(state, playerId, action.cardId, action.meldIndex, action.jokerEnd)
      if (action.type === 'take-back') return takeBack(state, playerId, action.cardId)
      return markLayOffReady(state, playerId)
    }
    case 'rejoin': {
      if (state.phase !== 'round-ended') return fail('invalid-phase')
      if (!canRejoin(state.scoreboard, playerId)) return fail('rejoin-unavailable')
      const result = rejoinPlayer(state.scoreboard, playerId)
      return result.ok ? { ok: true, state: { ...state, scoreboard: result.game } } : fail('rejoin-unavailable')
    }
    case 'start-next-round': {
      if (state.phase !== 'round-ended') return fail('invalid-phase')
      if (playerId !== state.hostId) return fail('not-host')
      return beginNextRound(state, random)
    }
    case 'expel':
    case 'end-game': {
      if (playerId !== state.hostId) return fail('not-host')
      if (state.phase === 'finished') return fail('invalid-phase')
      return action.type === 'expel' ? expelPlayer(state, action.playerId) : endGameNow(state)
    }
    case 'ready-next-round': {
      if (state.phase !== 'round-ended') return fail('invalid-phase')
      if (playerId === state.hostId) return fail('host-cannot-ready')
      if (state.seats.find((seat) => seat.id === playerId)?.bot) return fail('not-a-player')
      if (state.nextRoundReady.includes(playerId)) return fail('already-ready')
      const nextRoundReady = [...state.nextRoundReady, playerId]
      if (nextRoundReady.length >= requiredNextRoundReady(state)) return beginNextRound({ ...state, nextRoundReady }, random)
      return { ok: true, state: { ...state, nextRoundReady } }
    }
  }
}

/**
 * Incorpora entre rondas a quienes han entrado en la sala con la partida empezada, hasta el máximo de
 * jugadores. Entran con la puntuación más alta de los que siguen en juego y juegan desde la siguiente ronda.
 */
export function addLateSeats(state: DigitalChinchonState, seats: DigitalSeat[]): DigitalChinchonState {
  if (state.phase !== 'round-ended') return state
  let next = state
  for (const seat of seats) {
    if (next.seats.length >= DIGITAL_MAX_PLAYERS) break
    if (next.seats.some((existing) => existing.id === seat.id)) continue
    const added = addPlayerBetweenRounds(next.scoreboard, { id: seat.id, name: seat.name })
    if (!added.ok) continue
    next = { ...next, seats: [...next.seats, seat], scoreboard: added.game }
  }
  return next
}

export function publicView(state: DigitalChinchonState): DigitalPublicView {
  return {
    seats: state.seats,
    hostId: state.hostId,
    scoreboard: state.scoreboard,
    phase: state.phase,
    turnOrder: state.turnOrder,
    activePlayerId: state.activePlayerId,
    hasDrawn: state.hasDrawn,
    deckCount: state.deck.length,
    discardTop: state.discard[state.discard.length - 1] ?? null,
    handCounts: Object.fromEntries(Object.entries(state.hands).map(([id, hand]) => [id, hand.length])),
    closing: state.closing
      ? {
          closerId: state.closing.closerId,
          melds: closingMelds(state.closing),
          layOffs: state.closing.layOffs,
          ready: state.closing.ready,
        }
      : null,
    revealed: state.revealed,
    nextRoundReady: state.nextRoundReady,
    firstLap: inFirstLap(state),
    undo: (() => {
      const owner = undoOwner(state)
      const last = state.undo?.[state.undo.length - 1]
      return owner && last ? { playerId: owner, action: last.action } : null
    })(),
    variants: variantsOf(state),
    turnStartedAt: state.turnStartedAt ?? null,
    startDraw: state.startDraw ?? null,
  }
}

/** Mano privada de cada jugador, para guardarla con acceso restringido a su dueño. */
export function privateHands(state: DigitalChinchonState): Record<string, ChinchonCard[]> {
  return Object.fromEntries(state.seats.map((seat) => [seat.id, state.hands[seat.id] ?? []]))
}

/** Datos del evento sin información oculta (la carta con la que se cierra queda boca abajo). */
export function publicEventData(action: DigitalAction): Record<string, unknown> {
  return action.type === 'close' ? { type: action.type } : { ...action }
}
