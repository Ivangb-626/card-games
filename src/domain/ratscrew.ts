// Egyptian Ratscrew. Sin dependencias salvo la baraja americana: se comparte tal cual con la Edge Function.
import { createAmericanDeck, type PokerCard } from './pokerCards.ts'
import type { EngineResult, Random } from './gameEngine.ts'
import { CLASSIC_RATSCREW, isClassic, readRatscrewVariants, type BotLevel, type RatscrewVariants } from './variants.ts'

export type RatscrewCard = PokerCard

export const RATSCREW_MIN_PLAYERS = 2
export const RATSCREW_MAX_PLAYERS = 6
/** Tras ganar un desafío, cuánto se espera antes de recoger el montón: todavía se puede golpear. */
export const CLAIM_DELAY_MS = 1500
/** Reacción de los bots al ver un golpe válido: lo bastante lenta para que una persona atenta les gane. */
export const BOT_SLAP_MIN_MS = 750
export const BOT_SLAP_MAX_MS = 1600

export type RatscrewPlayer = {
  id: string
  name: string
  /** Lo juega la máquina (`nextRatscrewBotMove`). */
  bot?: true
}

export type RatscrewPhase = 'playing' | 'claim' | 'finished'

/** Último suceso de la mesa, para que la interfaz lo cuente. */
export type RatscrewEvent =
  | { type: 'play'; playerId: string; card: RatscrewCard }
  | { type: 'slap'; playerId: string; valid: true; reason: SlapReason; cards: number }
  | { type: 'slap'; playerId: string; valid: false; burned: RatscrewCard | null; eliminated: boolean; count?: number }
  | { type: 'collect'; playerId: string; cards: number }

export type SlapReason = 'double' | 'sandwich' | 'marriage' | 'top-bottom' | 'sum-ten'

export type RatscrewState = {
  players: RatscrewPlayer[]
  /** Montón boca abajo de cada jugador: la primera carta es la siguiente que pone. */
  stacks: Record<string, RatscrewCard[]>
  /** Montón central boca arriba: la última carta es la de arriba. */
  pile: RatscrewCard[]
  /** Cartas de penalización boca abajo debajo del montón: se las lleva quien lo gane. */
  burned: RatscrewCard[]
  activePlayerId: string
  /** Desafío de figura en marcha: el jugador activo tiene que poner `remaining` cartas más. */
  challenge: { challengerId: string; remaining: number } | null
  phase: RatscrewPhase
  /** En la fase `claim`, quien ha ganado el desafío y desde cuándo (ms). */
  claimantId: string | null
  claimAt: number | null
  /** Quedan fuera para siempre: golpearon sin motivo sin tener cartas. */
  eliminated: string[]
  winnerId: string | null
  /** Contador de jugadas: un golpe que llega cuando el montón ya ha cambiado no cuenta. */
  moves: number
  lastEvent: RatscrewEvent | null
  /** Momento a partir del cual un bot golpea un montón que se puede golpear (`null` si no hay golpe o bots). */
  botSlapAt: number | null
  botSlapperId: string | null
  /** Ausentes por los que juega la máquina a petición del anfitrión (modo digital). */
  autoPlay?: string[]
  /** Momento de la última jugada (ms), para que los clientes calculen las esperas. */
  updatedAt?: number
  /** Variantes elegidas al crear la partida; las partidas sin ellas juegan con las clásicas. */
  variants?: RatscrewVariants
}

/** Lo que ven todos: los montones van boca abajo, así que solo se sabe cuántas cartas tiene cada uno. */
export type RatscrewPublicView = Omit<RatscrewState, 'stacks' | 'burned' | 'lastEvent'> & {
  counts: Record<string, number>
  burnedCount: number
  lastEvent: RatscrewEvent | null
}

export type RatscrewAction =
  | { type: 'play' }
  | { type: 'slap'; moves: number }
  | { type: 'collect' }

export type RatscrewError =
  | 'player-count'
  | 'not-a-player'
  | 'eliminated'
  | 'not-your-turn'
  | 'invalid-phase'
  | 'too-late'
  | 'too-early'
  | 'game-finished'

export type RatscrewResult = EngineResult<RatscrewState, RatscrewError>

function fail(error: RatscrewError): RatscrewResult {
  return { ok: false, error }
}

function shuffle<T>(items: T[], random: Random): T[] {
  const shuffled = [...items]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    ;[shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]]
  }
  return shuffled
}

/** Cartas que hay que poner ante una figura o un as: J 1, Q 2, K 3, A 4; 0 si no es figura. */
export function challengeCount(card: RatscrewCard): number {
  return card.rank >= 11 ? card.rank - 10 : 0
}

/** Variantes con las que se juega la partida. */
export function variantsOf(state: Pick<RatscrewState, 'variants'>): RatscrewVariants {
  return state.variants ?? CLASSIC_RATSCREW
}

/** Valor para «suma 10»: solo los números; el as vale 1 y las figuras no suman. */
function sumValue(card: RatscrewCard): number | null {
  if (card.rank === 14) return 1
  return card.rank <= 10 ? card.rank : null
}

/**
 * Golpe válido con las cartas de arriba del montón: dobles (5-5) o sándwich (5-K-5) y, con sus variantes, matrimonio
 * (reina y rey juntos), arriba y abajo (la de arriba igual que la de abajo, con 3 cartas o más) y suma 10.
 */
export function slapReason(pile: RatscrewCard[], variants: RatscrewVariants = CLASSIC_RATSCREW): SlapReason | null {
  const top = pile[pile.length - 1]
  if (!top) return null
  const below = pile[pile.length - 2]
  if (below && below.rank === top.rank) return 'double'
  if (pile.length >= 3 && pile[pile.length - 3].rank === top.rank) return 'sandwich'
  if (variants.marriage && below && [below.rank, top.rank].sort().join() === '12,13') return 'marriage'
  if (variants.topBottom && pile.length >= 3 && pile[0].rank === top.rank) return 'top-bottom'
  if (variants.sumTen && below) {
    const first = sumValue(below)
    const second = sumValue(top)
    if (first !== null && second !== null && first + second === 10) return 'sum-ten'
  }
  return null
}

export function startRatscrew(
  players: RatscrewPlayer[],
  random: Random = Math.random,
  now = 0,
  variants: RatscrewVariants = CLASSIC_RATSCREW,
): RatscrewResult {
  if (players.length < RATSCREW_MIN_PLAYERS || players.length > RATSCREW_MAX_PLAYERS) return fail('player-count')
  const deck = shuffle(createAmericanDeck(), random)
  const stacks: Record<string, RatscrewCard[]> = Object.fromEntries(players.map((player) => [player.id, [] as RatscrewCard[]]))
  // Se reparte todo: si no sale exacto, los primeros reciben una carta más.
  deck.forEach((card, index) => stacks[players[index % players.length].id].push(card))
  return {
    ok: true,
    state: withBotSlap({
      players,
      stacks,
      pile: [],
      burned: [],
      activePlayerId: players[0].id,
      challenge: null,
      phase: 'playing',
      claimantId: null,
      claimAt: null,
      eliminated: [],
      winnerId: null,
      moves: 0,
      lastEvent: null,
      botSlapAt: null,
      botSlapperId: null,
      ...(isClassic('ratscrew', readRatscrewVariants(variants)) ? {} : { variants: readRatscrewVariants(variants) }),
    }, random, now),
  }
}

/** Siguiente jugador después de `fromId` que tiene cartas y no está eliminado; `null` si no hay ninguno. */
function nextWithCards(state: RatscrewState, fromId: string): string | null {
  const start = state.players.findIndex((player) => player.id === fromId)
  for (let offset = 1; offset <= state.players.length; offset += 1) {
    const candidate = state.players[(start + offset) % state.players.length].id
    if (!state.eliminated.includes(candidate) && state.stacks[candidate].length > 0) return candidate
  }
  return null
}

/** Lo juega la máquina: un bot o un ausente por el que juega a petición del anfitrión. */
export function isMachinePlayer(state: Pick<RatscrewState, 'players' | 'autoPlay'>, playerId: string | null): boolean {
  if (!playerId) return false
  return state.players.some((player) => player.id === playerId && player.bot) || (state.autoPlay ?? []).includes(playerId)
}

/** Reflejos de los bots según la dificultad: espera mínima y máxima (ms) y probabilidad de no ver el golpe. */
const BOT_REFLEXES: Record<BotLevel, { min: number; max: number; miss: number }> = {
  easy: { min: 1300, max: 2400, miss: 0.3 },
  normal: { min: BOT_SLAP_MIN_MS, max: BOT_SLAP_MAX_MS, miss: 0 },
  hard: { min: 450, max: 900, miss: 0 },
}

/** Programa el golpe de un bot si el montón se puede golpear; si no, lo quita. */
function withBotSlap(state: RatscrewState, random: Random, now: number): RatscrewState {
  const bots = state.players.filter((player) => isMachinePlayer(state, player.id) && !state.eliminated.includes(player.id))
  if (state.phase === 'finished' || bots.length === 0 || !slapReason(state.pile, variantsOf(state))) return { ...state, botSlapAt: null, botSlapperId: null }
  const reflexes = BOT_REFLEXES[variantsOf(state).botLevel]
  // El bot fácil a veces no se da cuenta.
  if (random() < reflexes.miss) return { ...state, botSlapAt: null, botSlapperId: null }
  const slapper = bots[Math.floor(random() * bots.length)]
  const delay = reflexes.min + random() * (reflexes.max - reflexes.min)
  return { ...state, botSlapAt: now + Math.round(delay), botSlapperId: slapper.id }
}

/**
 * Pasa el turno a quien le toca de verdad: se salta a quien no tiene cartas. Si en un desafío el turno vuelve a quien
 * puso la figura, se lleva el montón.
 */
function settleTurn(state: RatscrewState, now: number): RatscrewState {
  if (state.phase !== 'playing' || state.stacks[state.activePlayerId]?.length > 0 && !state.eliminated.includes(state.activePlayerId)) return state
  const next = nextWithCards(state, state.activePlayerId)
  // Nadie tiene cartas: se lleva el montón quien puso la figura del desafío o, si no lo hay, quien jugó la última.
  if (!next) {
    const claimant = state.challenge?.challengerId ?? state.activePlayerId
    return { ...state, phase: 'claim', claimantId: claimant, claimAt: now, activePlayerId: claimant }
  }
  if (state.challenge && next === state.challenge.challengerId) {
    return { ...state, phase: 'claim', claimantId: next, claimAt: now, activePlayerId: next }
  }
  return { ...state, activePlayerId: next }
}

/** Quien gana el montón lo pone debajo del suyo (primero las cartas de abajo) y empieza la siguiente jugada. */
function takePile(state: RatscrewState, playerId: string): RatscrewState {
  const won = [...state.burned, ...state.pile]
  const stacks = { ...state.stacks, [playerId]: [...state.stacks[playerId], ...won] }
  const next: RatscrewState = {
    ...state,
    stacks,
    pile: [],
    burned: [],
    challenge: null,
    phase: 'playing',
    claimantId: null,
    claimAt: null,
    activePlayerId: playerId,
  }
  const othersWithCards = state.players.some((player) => player.id !== playerId && stacks[player.id].length > 0)
  return othersWithCards ? next : { ...next, phase: 'finished', winnerId: playerId }
}

function play(state: RatscrewState, playerId: string, now: number): RatscrewResult {
  if (state.phase !== 'playing') return fail('invalid-phase')
  if (state.activePlayerId !== playerId) return fail('not-your-turn')
  const [card, ...rest] = state.stacks[playerId]
  if (!card) return fail('not-your-turn')
  let next: RatscrewState = {
    ...state,
    stacks: { ...state.stacks, [playerId]: rest },
    pile: [...state.pile, card],
    lastEvent: { type: 'play', playerId, card },
  }
  const face = challengeCount(card)
  if (face > 0) {
    next = { ...next, challenge: { challengerId: playerId, remaining: face }, activePlayerId: nextWithCards(next, playerId) ?? playerId }
    if (next.activePlayerId === playerId) next = { ...next, phase: 'claim', claimantId: playerId, claimAt: now }
  } else if (state.challenge) {
    const remaining = state.challenge.remaining - 1
    next = remaining === 0
      ? { ...next, challenge: { ...state.challenge, remaining }, phase: 'claim', claimantId: state.challenge.challengerId, claimAt: now }
      : { ...next, challenge: { ...state.challenge, remaining } }
  } else {
    next = { ...next, activePlayerId: nextWithCards(next, playerId) ?? playerId }
  }
  return { ok: true, state: settleTurn(next, now) }
}

function slap(state: RatscrewState, playerId: string, seenMoves: number, now: number): RatscrewResult {
  if (state.phase === 'finished') return fail('game-finished')
  // El montón ha cambiado desde que lo vio: llegó tarde y no se penaliza.
  if (seenMoves !== state.moves) return fail('too-late')
  // Sin cartas en el montón no hay nada que golpear: otro se lo acaba de llevar y este golpe solo llegó más tarde.
  if (state.pile.length === 0) return fail('too-late')
  const reason = slapReason(state.pile, variantsOf(state))
  if (reason) {
    const cards = state.pile.length + state.burned.length
    return { ok: true, state: { ...takePile(state, playerId), lastEvent: { type: 'slap', playerId, valid: true, reason, cards } } }
  }
  const [burned, ...rest] = state.stacks[playerId]
  if (!burned) {
    // Sin cartas no puede pagar la penalización: queda fuera.
    const eliminated = [...state.eliminated, playerId]
    const remaining = state.players.filter((player) => !eliminated.includes(player.id))
    const next: RatscrewState = { ...state, eliminated, lastEvent: { type: 'slap', playerId, valid: false, burned: null, eliminated: true } }
    if (remaining.length === 1) return { ok: true, state: { ...next, phase: 'finished', winnerId: remaining[0].id } }
    return { ok: true, state: next }
  }
  // Con la variante, la penalización es de 2 cartas (o la única que le quede).
  const penalty = variantsOf(state).doublePenalty ? 2 : 1
  const paid = [burned, ...rest.slice(0, penalty - 1)]
  const next: RatscrewState = {
    ...state,
    stacks: { ...state.stacks, [playerId]: rest.slice(penalty - 1) },
    burned: [...state.burned, ...paid],
    lastEvent: { type: 'slap', playerId, valid: false, burned, eliminated: false, ...(paid.length > 1 ? { count: paid.length } : {}) },
  }
  return { ok: true, state: settleTurn(next, now) }
}

function collect(state: RatscrewState, now: number): RatscrewResult {
  if (state.phase !== 'claim' || !state.claimantId) return fail('invalid-phase')
  if (state.claimAt !== null && now < state.claimAt + CLAIM_DELAY_MS) return fail('too-early')
  const cards = state.pile.length + state.burned.length
  return { ok: true, state: { ...takePile(state, state.claimantId), lastEvent: { type: 'collect', playerId: state.claimantId, cards } } }
}

/**
 * Aplica una jugada. `play` solo el jugador activo; `slap` cualquiera que no esté eliminado, aunque no tenga cartas
 * (así vuelve a la partida); `collect` cualquiera, una vez pasada la espera tras ganar un desafío.
 */
export function applyRatscrewAction(
  state: RatscrewState,
  playerId: string,
  action: RatscrewAction,
  now: number,
  random: Random = Math.random,
): RatscrewResult {
  if (!state.players.some((player) => player.id === playerId)) return fail('not-a-player')
  if (state.eliminated.includes(playerId)) return fail('eliminated')
  if (state.phase === 'finished') return fail('game-finished')
  const result = action.type === 'play'
    ? play(state, playerId, now)
    : action.type === 'slap'
      ? slap(state, playerId, action.moves, now)
      : collect(state, now)
  if (!result.ok) return result
  return { ok: true, state: withBotSlap({ ...result.state, moves: state.moves + 1, updatedAt: now }, random, now) }
}

/**
 * Saca a un jugador (expulsado por el anfitrión): sus cartas quedan boca abajo debajo del montón para quien lo gane.
 * Si solo queda uno, gana.
 */
export function removeRatscrewPlayer(state: RatscrewState, playerId: string, now: number, random: Random = Math.random): RatscrewResult {
  if (!state.players.some((player) => player.id === playerId)) return fail('not-a-player')
  if (state.phase === 'finished') return fail('game-finished')
  const players = state.players.filter((player) => player.id !== playerId)
  const { [playerId]: removed = [], ...stacks } = state.stacks
  let next: RatscrewState = {
    ...state,
    players,
    stacks,
    burned: [...state.burned, ...removed],
    eliminated: state.eliminated.filter((id) => id !== playerId),
    autoPlay: (state.autoPlay ?? []).filter((id) => id !== playerId),
    challenge: state.challenge?.challengerId === playerId ? null : state.challenge,
    moves: state.moves + 1,
    updatedAt: now,
  }
  const left = players.filter((player) => !next.eliminated.includes(player.id))
  if (left.length === 1) return { ok: true, state: { ...next, phase: 'finished', winnerId: left[0].id, botSlapAt: null, botSlapperId: null } }
  if (next.claimantId === playerId) next = { ...next, phase: 'playing', claimantId: null, claimAt: null }
  if (next.activePlayerId === playerId || !players.some((player) => player.id === next.activePlayerId)) {
    const index = state.players.findIndex((player) => player.id === playerId)
    const after = players.find((_, offset) => offset >= index) ?? players[0]
    next = { ...next, activePlayerId: after.id }
  }
  // Si a quien le toca no tiene cartas, sigue el siguiente; si nadie tiene, se lleva el montón quien toque.
  if (next.phase === 'playing' && (next.stacks[next.activePlayerId]?.length ?? 0) === 0) {
    const holder = players.find((player) => (next.stacks[player.id]?.length ?? 0) > 0)
    next = holder
      ? { ...next, activePlayerId: holder.id }
      : { ...next, phase: 'claim', claimantId: next.activePlayerId, claimAt: now }
  }
  return { ok: true, state: withBotSlap(next, random, now) }
}

export function ratscrewPublicView(state: RatscrewState): RatscrewPublicView {
  const { stacks, burned, lastEvent, ...rest } = state
  // La carta de penalización va boca abajo: no se enseña.
  const event = lastEvent?.type === 'slap' && !lastEvent.valid ? { ...lastEvent, burned: null } : lastEvent
  return {
    ...rest,
    counts: Object.fromEntries(Object.entries(stacks).map(([id, stack]) => [id, stack.length])),
    burnedCount: burned.length,
    lastEvent: event,
  }
}

/** Cartas de cada jugador, contando las del montón y las de penalización como de nadie. */
export function cardCount(state: RatscrewState, playerId: string): number {
  return state.stacks[playerId]?.length ?? 0
}

/**
 * Siguiente jugada de un bot, si le toca a alguno y ya es el momento: golpear (si su golpe programado ha llegado),
 * poner carta en su turno o recoger el montón ganado. `null` si ningún bot tiene que hacer nada todavía.
 * `wait` dice cuántos ms faltan para que un bot pueda golpear.
 */
export function nextRatscrewBotMove(state: RatscrewState, now: number): { botId: string; action: RatscrewAction } | { wait: number } | null {
  if (state.phase === 'finished') return null
  if (state.botSlapAt !== null && state.botSlapperId) {
    if (now >= state.botSlapAt) return { botId: state.botSlapperId, action: { type: 'slap', moves: state.moves } }
    return { wait: state.botSlapAt - now }
  }
  const isBot = (id: string | null) => isMachinePlayer(state, id)
  if (state.phase === 'claim' && isBot(state.claimantId) && state.claimAt !== null) {
    const ready = state.claimAt + CLAIM_DELAY_MS
    return now >= ready ? { botId: state.claimantId as string, action: { type: 'collect' } } : { wait: ready - now }
  }
  if (state.phase === 'playing' && isBot(state.activePlayerId)) return { botId: state.activePlayerId, action: { type: 'play' } }
  return null
}
