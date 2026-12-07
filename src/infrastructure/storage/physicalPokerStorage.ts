import {
  type PokerHand,
  type PokerHandAction,
  type PokerHandSeat,
  type PokerLogEntry,
  type PokerPhase,
  type PokerPlayer,
  type PokerSeat,
  type PokerState,
  type PokerStreet,
} from '../../domain/poker'
import { CHIP_DENOMINATIONS, emptyChipCounts, type ChipCounts } from '../../domain/pokerChips'
import { readPokerVariants } from '../../domain/variants'

const STORAGE_KEY = 'card-games:physical-poker'
const STORAGE_VERSION = 1
const CHIPS_KEY = 'card-games:physical-poker-chips'
const CHIPS_VERSION = 1
/** Asientos guardados como máximo, contando a los expulsados que siguen en la clasificación. */
const MAX_STORED_PLAYERS = 64

export type PhysicalPokerLoadResult =
  | { ok: true; state: PokerState | null }
  | { ok: false; error: 'unavailable' | 'invalid-data' }

const PHASES: PokerPhase[] = ['betting', 'showdown', 'between-hands', 'finished']
const STREETS: PokerStreet[] = ['preflop', 'flop', 'turn', 'river']
const STATUSES: PokerPlayer['status'][] = ['playing', 'busted', 'expelled']
const BETTING_TYPES: PokerHandAction['type'][] = ['fold', 'check', 'call', 'bet', 'raise', 'all-in']

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isChips(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 80
}

function readSeat(value: unknown): PokerSeat | null {
  if (!isRecord(value) || !isId(value.id) || typeof value.name !== 'string' || !value.name.trim()) return null
  return { id: value.id, name: value.name.trim() }
}

function readPlayers(value: unknown): PokerPlayer[] | null {
  if (!Array.isArray(value) || value.length < 2 || value.length > MAX_STORED_PLAYERS) return null
  const players: PokerPlayer[] = []
  for (const item of value) {
    const seat = readSeat(item)
    if (!seat || !isRecord(item) || !isChips(item.stack) || !isChips(item.rebuys)) return null
    if (!STATUSES.includes(item.status as PokerPlayer['status'])) return null
    players.push({ ...seat, stack: item.stack, status: item.status as PokerPlayer['status'], rebuys: item.rebuys })
  }
  return new Set(players.map((player) => player.id)).size === players.length ? players : null
}

function readHandSeat(value: unknown): PokerHandSeat | null {
  if (!isRecord(value) || !isChips(value.committed) || !isChips(value.bet)) return null
  if (typeof value.folded !== 'boolean' || typeof value.allIn !== 'boolean') return null
  if (value.actedAt !== null && !isChips(value.actedAt)) return null
  return { committed: value.committed, bet: value.bet, folded: value.folded, allIn: value.allIn, actedAt: value.actedAt as number | null }
}

/** Jugadas de la mano. Las partidas guardadas antes de existir no las tienen; una jugada ilegible se descarta. */
function readHandActions(value: unknown, ids: string[]): PokerHandAction[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is PokerHandAction => isRecord(item) && typeof item.playerId === 'string' && ids.includes(item.playerId)
    && BETTING_TYPES.includes(item.type as PokerHandAction['type']) && isChips(item.to) && STREETS.includes(item.street as PokerStreet))
    .map(({ playerId, type, to, street }) => ({ playerId, type, to, street }))
}

function readHand(value: unknown, playerIds: Set<string>): PokerHand | null {
  if (!isRecord(value) || !Array.isArray(value.order) || value.order.length < 2) return null
  const order = value.order as unknown[]
  if (!order.every((id) => isId(id) && playerIds.has(id)) || new Set(order).size !== order.length) return null
  const ids = order as string[]
  const inHand = (id: unknown) => typeof id === 'string' && ids.includes(id)
  if (!inHand(value.buttonId) || !inHand(value.smallBlindId) || !inHand(value.bigBlindId)) return null
  if (value.previousButtonId !== null && !(isId(value.previousButtonId) && playerIds.has(value.previousButtonId))) return null
  if (value.activePlayerId !== null && !inHand(value.activePlayerId)) return null
  if (!Number.isSafeInteger(value.number) || (value.number as number) < 1) return null
  if (!STREETS.includes(value.street as PokerStreet) || !isChips(value.currentBet) || !isChips(value.minRaise)) return null
  if (!isRecord(value.seats) || !isRecord(value.startStacks)) return null
  const seats: Record<string, PokerHandSeat> = {}
  const startStacks: Record<string, number> = {}
  for (const id of ids) {
    const seat = readHandSeat(value.seats[id])
    const start = value.startStacks[id]
    if (!seat || !isChips(start)) return null
    seats[id] = seat
    startStacks[id] = start
  }
  return {
    number: value.number as number,
    buttonId: value.buttonId as string,
    previousButtonId: value.previousButtonId as string | null,
    smallBlindId: value.smallBlindId as string,
    bigBlindId: value.bigBlindId as string,
    street: value.street as PokerStreet,
    order: ids,
    seats,
    currentBet: value.currentBet,
    minRaise: value.minRaise,
    activePlayerId: value.activePlayerId as string | null,
    startStacks,
    actions: readHandActions(value.actions, ids),
  }
}

/** El registro y el último resultado solo se muestran: basta con comprobar su forma general. */
function readLog(value: unknown): PokerLogEntry[] | null {
  if (!Array.isArray(value)) return null
  const valid = value.every((entry) => isRecord(entry) && typeof entry.type === 'string'
    && isId(entry.actorId) && Number.isFinite(entry.at) && Number.isSafeInteger(entry.handNumber))
  return valid ? value as PokerLogEntry[] : null
}

function readState(value: unknown): PokerState | null {
  if (!isRecord(value) || value.mode !== 'physical') return null
  // Las partidas guardadas antes de fijar la ciega grande al doble de la pequeña se siguen pudiendo cargar.
  const config = value.config
  if (!isRecord(config) || !isChips(config.smallBlind) || config.smallBlind < 1 || !isChips(config.bigBlind)
    || config.bigBlind < config.smallBlind || !isChips(config.startingStack) || config.startingStack < config.bigBlind) return null
  const players = readPlayers(value.players)
  if (!players) return null
  const playerIds = new Set(players.map((player) => player.id))
  if (!isId(value.hostId) || !playerIds.has(value.hostId)) return null
  const phase = value.phase as PokerPhase
  if (!PHASES.includes(phase) || typeof value.paused !== 'boolean' || !isChips(value.handNumber)) return null
  if (value.buttonId !== null && !(isId(value.buttonId) && playerIds.has(value.buttonId))) return null

  const handInPlay = phase === 'betting' || phase === 'showdown'
  const hand = handInPlay ? readHand(value.hand, playerIds) : null
  if (handInPlay ? !hand : value.hand !== null) return null

  if (!Array.isArray(value.rebuyRequests) || !value.rebuyRequests.every((id) => playerIds.has(id as string))) return null
  if (!Array.isArray(value.joinRequests)) return null
  const joinRequests = value.joinRequests.map(readSeat)
  if (joinRequests.some((seat) => !seat)) return null
  const log = readLog(value.log)
  if (!log) return null
  // Un resultado de una versión anterior, sin el resumen por jugador, no se muestra.
  const lastResult = isRecord(value.lastResult) && Array.isArray(value.lastResult.players)
    && Array.isArray(value.lastResult.pots) && Array.isArray(value.lastResult.awards)
    ? value.lastResult as PokerState['lastResult']
    : null

  return {
    mode: 'physical',
    config: { startingStack: config.startingStack as number, smallBlind: config.smallBlind as number, bigBlind: config.bigBlind as number },
    hostId: value.hostId,
    players,
    phase,
    paused: value.paused,
    handNumber: value.handNumber,
    buttonId: value.buttonId as string | null,
    hand,
    rebuyRequests: value.rebuyRequests as string[],
    joinRequests: joinRequests as PokerSeat[],
    // El plazo para deshacer es de segundos: no sobrevive a una recarga.
    undo: null,
    log,
    lastResult,
    // Variantes de la partida (las guardadas antes no las tienen y juegan con las clásicas).
    ...(value.variants !== undefined ? { variants: readPokerVariants(value.variants) } : {}),
    ...(Number.isSafeInteger(value.blindsRaisedAt) ? { blindsRaisedAt: value.blindsRaisedAt as number } : {}),
  }
}

export function loadPhysicalPoker(): PhysicalPokerLoadResult {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return { ok: false, error: 'unavailable' }
  }
  if (raw === null) return { ok: true, state: null }
  try {
    const stored = JSON.parse(raw) as { version?: unknown; state?: unknown }
    if (stored.version !== STORAGE_VERSION) return { ok: false, error: 'invalid-data' }
    const state = readState(stored.state)
    return state ? { ok: true, state } : { ok: false, error: 'invalid-data' }
  } catch {
    return { ok: false, error: 'invalid-data' }
  }
}

export function savePhysicalPoker(state: PokerState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, state: { ...state, undo: null } }))
    return true
  } catch {
    return false
  }
}

export function clearPhysicalPoker(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    window.localStorage.removeItem(CHIPS_KEY)
  } catch {
    // Sin almacenamiento no hay nada que borrar.
  }
}

function readChipCounts(value: unknown): ChipCounts | null {
  if (!isRecord(value)) return null
  const counts = emptyChipCounts()
  for (const denomination of CHIP_DENOMINATIONS) {
    const count = value[denomination]
    if (!isChips(count)) return null
    counts[denomination] = count
  }
  return counts
}

/**
 * Fichas concretas de cada jugador (por ejemplo, tras cambiar una de 100 por cuatro de 25). Si faltan o no
 * son válidas se devuelve un objeto vacío: la mesa las vuelve a calcular a partir de cada stack.
 */
export function loadPokerChips(): Record<string, ChipCounts> {
  try {
    const raw = window.localStorage.getItem(CHIPS_KEY)
    if (raw === null) return {}
    const stored = JSON.parse(raw) as { version?: unknown; chips?: unknown }
    if (stored.version !== CHIPS_VERSION || !isRecord(stored.chips)) return {}
    const chips: Record<string, ChipCounts> = {}
    for (const [id, value] of Object.entries(stored.chips)) {
      const counts = readChipCounts(value)
      if (isId(id) && counts) chips[id] = counts
    }
    return chips
  } catch {
    return {}
  }
}

export function savePokerChips(chips: Record<string, ChipCounts>): boolean {
  try {
    window.localStorage.setItem(CHIPS_KEY, JSON.stringify({ version: CHIPS_VERSION, chips }))
    return true
  } catch {
    return false
  }
}
