import { createSpanishDeck, shuffleCards, type ChinchonCard } from './chinchon.ts'
import type { BotMove, EngineResult, Random } from './gameEngine.ts'

export const MUS_PLAYERS = 4
export const MUS_HAND_SIZE = 4
export const MUS_JUEGO_MIN = 31
export const MUS_MIN_BET = 2
export const MUS_LANCES = ['grande', 'chica', 'pares', 'juego'] as const
export type MusLance = (typeof MUS_LANCES)[number]
export type MusTarget = 30 | 40
export type MusBestOf = 1 | 3 | 5
export type MusSetup = { target?: MusTarget; bestOf?: MusBestOf }
export type MusPhase = 'mus' | 'discard' | 'lance' | 'hand-ended' | 'finished'
export type MusTeam = 0 | 1
export type MusSeat = { id: string; name: string; bot?: true }
export type MusAction =
  | { type: 'mus' }
  | { type: 'no-mus' }
  | { type: 'discard'; cardIds: string[] }
  | { type: 'pass' }
  | { type: 'bet'; amount: number }
  | { type: 'ordago' }
  | { type: 'accept' }
  | { type: 'reject' }
  | { type: 'next-hand' }

/** Envite en curso: lo que se pide ahora, lo que se pedía antes (lo que se gana si no se quiere) y quién lo hizo. */
export type MusBet = { stake: number; previous: number; by: MusTeam; ordago: boolean }
export type MusLanceHow = 'pass' | 'accepted' | 'rejected' | 'only-team' | 'ordago' | 'nobody'
export type MusLanceResult = { lance: MusLance; punto: boolean; how: MusLanceHow; winnerTeam: MusTeam | null; stones: number; bonus: number }

export type MusState = {
  seats: MusSeat[]
  target: MusTarget
  bestOf: MusBestOf
  game: number
  hand: number
  mano: number
  phase: MusPhase
  hands: Record<string, ChinchonCard[]>
  deck: ChinchonCard[]
  discardPile: ChinchonCard[]
  musVotes: Record<string, 'mus' | 'no-mus'>
  /** Veces que se ha repartido de nuevo en esta mano: tras tres, ya no hay mus. */
  musRounds: number
  lance: MusLance | null
  /** Se juega al punto porque nadie tiene juego. */
  punto: boolean
  eligible: string[]
  declared: Record<string, boolean>
  passed: string[]
  bet: MusBet | null
  activePlayerId: string
  stones: [number, number]
  games: [number, number]
  results: MusLanceResult[]
  revealed: Record<string, ChinchonCard[]> | null
  /** Equipo que ha ganado el juego que acaba de terminar, hasta que empiece el siguiente. */
  gameWinner: MusTeam | null
  winners: string[]
  turnStartedAt?: number
}

export type MusError = 'player-count' | 'unknown-player' | 'not-your-turn' | 'wrong-phase' | 'card-not-in-hand' | 'invalid-bet' | 'nothing-to-answer' | 'cannot-pass' | 'hand-not-ended'
export type MusResult = EngineResult<MusState, MusError>

export const musTeamOf = (state: Pick<MusState, 'seats'>, id: string): MusTeam => (state.seats.findIndex((seat) => seat.id === id) % 2) as MusTeam
export const musTeamMembers = (state: Pick<MusState, 'seats'>, team: MusTeam) => state.seats.filter((_, index) => index % 2 === team).map((seat) => seat.id)

// Valores de las cartas: los treses cuentan como reyes y los doses como ases.
/** Fuerza de la carta en grande y chica: rey (y tres) 8, caballo 7, sota 6, 7 5, 6 4, 5 3, 4 2, as (y dos) 1. */
export const musStrength = (card: ChinchonCard): number => card.rank === 3 || card.rank === 12 ? 8 : card.rank === 11 ? 7 : card.rank === 10 ? 6 : card.rank === 2 || card.rank === 1 ? 1 : card.rank - 2
/** Puntos para el juego: figuras y treses 10, ases y doses 1, el resto su número. */
export const musValue = (card: ChinchonCard): number => card.rank >= 10 || card.rank === 3 ? 10 : card.rank === 2 ? 1 : card.rank
export const musTotal = (cards: ChinchonCard[]) => cards.reduce((sum, card) => sum + musValue(card), 0)

const sortedDesc = (cards: ChinchonCard[]) => cards.map(musStrength).sort((a, b) => b - a)

/** Pares de una mano: 0 nada, 1 pareja, 2 medias, 3 duples; con las fuerzas para desempatar. */
export function musPares(cards: ChinchonCard[]): { type: 0 | 1 | 2 | 3; key: number[] } {
  const counts = new Map<number, number>()
  for (const card of cards) counts.set(musStrength(card), (counts.get(musStrength(card)) ?? 0) + 1)
  const groups = [...counts.entries()].map(([strength, count]) => ({ strength, count })).sort((a, b) => b.count - a.count || b.strength - a.strength)
  if (groups[0].count === 4) return { type: 3, key: [groups[0].strength, groups[0].strength] }
  if (groups[0].count === 3) return { type: 2, key: [groups[0].strength] }
  if (groups[0].count === 2 && groups[1]?.count === 2) return { type: 3, key: [Math.max(groups[0].strength, groups[1].strength), Math.min(groups[0].strength, groups[1].strength)] }
  if (groups[0].count === 2) return { type: 1, key: [groups[0].strength] }
  return { type: 0, key: [] }
}

const JUEGO_ORDER = [31, 32, 40, 37, 36, 35, 34, 33]
export const musHasJuego = (cards: ChinchonCard[]) => musTotal(cards) >= MUS_JUEGO_MIN
/** Lo que vale el juego de la mano para el marcador: 3 con 31 y 2 con el resto. */
export const musJuegoBonus = (cards: ChinchonCard[]) => musTotal(cards) === 31 ? 3 : 2
export const musParesBonus = (cards: ChinchonCard[]) => musPares(cards).type

const compareKeys = (a: number[], b: number[]) => { for (let i = 0; i < Math.max(a.length, b.length); i += 1) { const diff = (a[i] ?? 0) - (b[i] ?? 0); if (diff !== 0) return diff } return 0 }

/** Quién gana el lance de entre los participantes (en orden desde la mano, que gana los empates). */
export function musLanceWinner(lance: MusLance, punto: boolean, order: string[], hands: Record<string, ChinchonCard[]>): string {
  let best = order[0]
  for (const id of order.slice(1)) {
    const a = hands[id]; const b = hands[best]
    let better = false
    if (lance === 'grande') better = compareKeys(sortedDesc(a), sortedDesc(b)) > 0
    else if (lance === 'chica') better = compareKeys(sortedDesc(a).reverse(), sortedDesc(b).reverse()) < 0
    else if (lance === 'pares') { const pa = musPares(a); const pb = musPares(b); better = pa.type !== pb.type ? pa.type > pb.type : compareKeys(pa.key, pb.key) > 0 }
    else if (punto) better = musTotal(a) > musTotal(b)
    else better = JUEGO_ORDER.indexOf(musTotal(a)) < JUEGO_ORDER.indexOf(musTotal(b))
    if (better) best = id
  }
  return best
}

const orderFromMano = (state: Pick<MusState, 'seats' | 'mano'>) => state.seats.map((_, i) => state.seats[(state.mano + i) % state.seats.length].id)
const other = (team: MusTeam): MusTeam => (team === 0 ? 1 : 0)
const needGames = (bestOf: MusBestOf) => Math.ceil(bestOf / 2)

function dealHand(base: Pick<MusState, 'seats' | 'target' | 'bestOf' | 'game' | 'hand' | 'mano' | 'stones' | 'games'>, random: Random): MusState {
  const deck = shuffleCards(createSpanishDeck(false), random)
  const hands: Record<string, ChinchonCard[]> = {}
  base.seats.forEach((seat, index) => { hands[seat.id] = deck.slice(index * MUS_HAND_SIZE, (index + 1) * MUS_HAND_SIZE) })
  return { ...base, phase: 'mus', hands, deck: deck.slice(MUS_PLAYERS * MUS_HAND_SIZE), discardPile: [], musVotes: {}, musRounds: 0, lance: null, punto: false, eligible: [], declared: {}, passed: [], bet: null, activePlayerId: base.seats[base.mano].id, results: [], revealed: null, gameWinner: null, winners: [] }
}

export function startMus(seats: MusSeat[], setup: MusSetup = {}, random: Random = Math.random): MusResult {
  if (seats.length !== MUS_PLAYERS) return { ok: false, error: 'player-count' }
  return { ok: true, state: dealHand({ seats, target: setup.target === 30 ? 30 : 40, bestOf: setup.bestOf === 1 || setup.bestOf === 5 ? setup.bestOf : 3, game: 1, hand: 1, mano: 0, stones: [0, 0], games: [0, 0] }, random) }
}

/** Reparte `count` cartas del mazo; si se acaba, baraja el descarte. */
function drawCards(state: MusState, count: number, random: Random): { cards: ChinchonCard[]; deck: ChinchonCard[]; discardPile: ChinchonCard[] } {
  let deck = state.deck
  let discardPile = state.discardPile
  if (deck.length < count) { deck = [...deck, ...shuffleCards(discardPile, random)]; discardPile = [] }
  return { cards: deck.slice(0, count), deck: deck.slice(count), discardPile }
}

function endHand(state: MusState): MusState {
  return { ...state, phase: 'hand-ended', lance: null, eligible: [], bet: null, passed: [], revealed: state.hands, activePlayerId: state.seats[state.mano].id }
}

/** Suma piedras a un equipo y acaba el juego (y la partida) si llega al objetivo. */
function award(state: MusState, team: MusTeam, stones: number, wholeGame = false): MusState {
  const total = wholeGame ? state.target : Math.min(state.target, state.stones[team] + stones)
  const next: MusState = { ...state, stones: team === 0 ? [total, state.stones[1]] : [state.stones[0], total] }
  if (total < state.target) return next
  const games: [number, number] = team === 0 ? [state.games[0] + 1, state.games[1]] : [state.games[0], state.games[1] + 1]
  const matchOver = games[team] >= needGames(state.bestOf)
  return { ...endHand(next), games, gameWinner: team, phase: matchOver ? 'finished' : 'hand-ended', winners: matchOver ? musTeamMembers(state, team) : [] }
}

function nextLance(state: MusState): MusState {
  const index = state.lance ? MUS_LANCES.indexOf(state.lance) : -1
  if (state.phase === 'hand-ended' || state.phase === 'finished') return state
  if (index === MUS_LANCES.length - 1) return endHand(state)
  return beginLance({ ...state, bet: null, passed: [] }, MUS_LANCES[index + 1])
}

function beginLance(state: MusState, lance: MusLance): MusState {
  const order = orderFromMano(state)
  const declared: Record<string, boolean> = {}
  let eligible = order
  let punto = false
  if (lance === 'pares') { for (const id of order) declared[id] = musPares(state.hands[id]).type > 0; eligible = order.filter((id) => declared[id]) }
  if (lance === 'juego') { for (const id of order) declared[id] = musHasJuego(state.hands[id]); eligible = order.filter((id) => declared[id]); if (eligible.length === 0) { eligible = order; punto = true } }
  const teams = new Set(eligible.map((id) => musTeamOf(state, id)))
  const base = { ...state, lance, punto, eligible, declared, passed: [], bet: null }
  if (teams.size === 0) return nextLance({ ...base, results: [...state.results, { lance, punto, how: 'nobody', winnerTeam: null, stones: 0, bonus: 0 }] })
  if (teams.size === 1) {
    const team = [...teams][0]
    const bonus = lance === 'pares' ? eligible.reduce((sum, id) => sum + musParesBonus(state.hands[id]), 0) : eligible.reduce((sum, id) => sum + musJuegoBonus(state.hands[id]), 0)
    return nextLance(award({ ...base, results: [...state.results, { lance, punto, how: 'only-team', winnerTeam: team, stones: 0, bonus }] }, team, bonus))
  }
  return { ...base, phase: 'lance', activePlayerId: eligible[0] }
}

/** Resuelve el lance enseñando cartas: gana quien las tenga mejores y se lleva lo apostado más los puntos de pares o juego. */
function showdown(state: MusState, stake: number, how: MusLanceHow): MusState {
  const lance = state.lance!
  const winner = musLanceWinner(lance, state.punto, state.eligible, state.hands)
  const team = musTeamOf(state, winner)
  const winners = state.eligible.filter((id) => musTeamOf(state, id) === team)
  const bonus = lance === 'pares' ? winners.reduce((sum, id) => sum + musParesBonus(state.hands[id]), 0) : lance === 'juego' && !state.punto ? winners.reduce((sum, id) => sum + musJuegoBonus(state.hands[id]), 0) : 0
  const ordago = how === 'ordago'
  const result: MusLanceResult = { lance, punto: state.punto, how, winnerTeam: team, stones: ordago ? state.target : stake, bonus: ordago ? 0 : bonus }
  const awarded = award({ ...state, results: [...state.results, result] }, team, stake + bonus, ordago)
  return awarded.phase === 'hand-ended' || awarded.phase === 'finished' ? awarded : nextLance(awarded)
}

/** Siguiente participante del equipo contrario a `team`, a partir del jugador `from`, que debe responder al envite. */
function responder(state: MusState, from: string, team: MusTeam): string {
  const order = state.eligible
  const start = order.indexOf(from)
  for (let step = 1; step <= order.length; step += 1) { const id = order[(start + step) % order.length]; if (musTeamOf(state, id) !== team) return id }
  return from
}

export function applyMusAction(state: MusState, playerId: string, action: MusAction, random: Random = Math.random): MusResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    const mano = (state.mano + 1) % MUS_PLAYERS
    const reset = state.gameWinner !== null
    return { ok: true, state: dealHand({ seats: state.seats, target: state.target, bestOf: state.bestOf, game: reset ? state.game + 1 : state.game, hand: reset ? 1 : state.hand + 1, mano, stones: reset ? [0, 0] : state.stones, games: state.games }, random) }
  }
  if (state.phase === 'hand-ended' || state.phase === 'finished') return { ok: false, error: 'wrong-phase' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  const order = orderFromMano(state)
  const after = (id: string, list: string[]) => list[(list.indexOf(id) + 1) % list.length]

  if (action.type === 'mus' || action.type === 'no-mus') {
    if (state.phase !== 'mus') return { ok: false, error: 'wrong-phase' }
    if (action.type === 'no-mus') return { ok: true, state: beginLance({ ...state, musVotes: {} }, 'grande') }
    const musVotes = { ...state.musVotes, [playerId]: 'mus' as const }
    if (order.every((id) => musVotes[id] === 'mus')) return { ok: true, state: { ...state, musVotes: {}, phase: 'discard', activePlayerId: order[0] } }
    return { ok: true, state: { ...state, musVotes, activePlayerId: after(playerId, order) } }
  }

  if (action.type === 'discard') {
    if (state.phase !== 'discard') return { ok: false, error: 'wrong-phase' }
    const ids = [...new Set(action.cardIds)]
    const hand = state.hands[playerId]
    if (!ids.every((id) => hand.some((card) => card.id === id))) return { ok: false, error: 'card-not-in-hand' }
    const thrown = hand.filter((card) => ids.includes(card.id))
    const drawn = drawCards({ ...state, discardPile: [...state.discardPile, ...thrown] }, thrown.length, random)
    const hands = { ...state.hands, [playerId]: [...hand.filter((card) => !ids.includes(card.id)), ...drawn.cards] }
    const next = { ...state, hands, deck: drawn.deck, discardPile: drawn.discardPile }
    if (playerId === order[order.length - 1]) return { ok: true, state: { ...next, phase: 'mus', musRounds: state.musRounds + 1, activePlayerId: order[0] } }
    return { ok: true, state: { ...next, activePlayerId: after(playerId, order) } }
  }

  if (state.phase !== 'lance') return { ok: false, error: 'wrong-phase' }
  const team = musTeamOf(state, playerId)
  const bet = state.bet
  if (action.type === 'pass') {
    if (bet) return { ok: false, error: 'cannot-pass' }
    const passed = [...state.passed, playerId]
    if (passed.length >= state.eligible.length) return { ok: true, state: showdown({ ...state, passed }, 1, 'pass') }
    return { ok: true, state: { ...state, passed, activePlayerId: after(playerId, state.eligible) } }
  }
  if (action.type === 'bet') {
    if (!Number.isInteger(action.amount) || action.amount < MUS_MIN_BET || action.amount > state.target || (bet?.ordago ?? false)) return { ok: false, error: 'invalid-bet' }
    const next: MusBet = bet ? { stake: bet.stake + action.amount, previous: bet.stake, by: team, ordago: false } : { stake: action.amount, previous: 1, by: team, ordago: false }
    return { ok: true, state: { ...state, bet: next, activePlayerId: responder(state, playerId, team) } }
  }
  if (action.type === 'ordago') {
    if (bet?.ordago) return { ok: false, error: 'invalid-bet' }
    return { ok: true, state: { ...state, bet: { stake: state.target, previous: bet ? bet.stake : 1, by: team, ordago: true }, activePlayerId: responder(state, playerId, team) } }
  }
  if (!bet || bet.by === team) return { ok: false, error: 'nothing-to-answer' }
  if (action.type === 'accept') return { ok: true, state: showdown(state, bet.stake, bet.ordago ? 'ordago' : 'accepted') }
  const result: MusLanceResult = { lance: state.lance!, punto: state.punto, how: 'rejected', winnerTeam: bet.by, stones: bet.previous, bonus: 0 }
  const awarded = award({ ...state, results: [...state.results, result] }, bet.by, bet.previous)
  return { ok: true, state: awarded.phase === 'hand-ended' || awarded.phase === 'finished' ? awarded : nextLance(awarded) }
}

/** Qué cartas tirar: se quedan reyes, caballos y las que forman pares; se cambian las demás. */
export function botMusDiscard(hand: ChinchonCard[]): string[] {
  const pairs = new Map<number, number>()
  for (const card of hand) pairs.set(musStrength(card), (pairs.get(musStrength(card)) ?? 0) + 1)
  return hand.filter((card) => musStrength(card) < 7 && (pairs.get(musStrength(card)) ?? 0) < 2).map((card) => card.id)
}

/** Cuánto vale la mano en el lance, de 0 a 1. */
export function musEstimate(lance: MusLance, punto: boolean, hand: ChinchonCard[]): number {
  const weights = [0.4, 0.3, 0.2, 0.1]
  if (lance === 'grande') return sortedDesc(hand).reduce((sum, s, i) => sum + (s / 8) * weights[i], 0)
  if (lance === 'chica') return sortedDesc(hand).reverse().reduce((sum, s, i) => sum + ((9 - s) / 8) * weights[i], 0)
  if (lance === 'pares') { const pares = musPares(hand); return pares.type === 0 ? 0 : 0.35 + pares.type * 0.2 + (pares.key[0] ?? 0) / 80 }
  const total = musTotal(hand)
  if (punto) return Math.min(1, total / 31)
  return total === 31 ? 1 : total === 32 ? 0.9 : total === 40 ? 0.8 : 0.45 + (total - 33) * 0.04
}

export function botMusWantsNoMus(hand: ChinchonCard[], rounds: number): boolean {
  if (rounds >= 2) return true
  const pares = musPares(hand)
  return musHasJuego(hand) || pares.type >= 2 || hand.filter((card) => musStrength(card) === 8).length >= 3
}

function botBetting(state: MusState, id: string): MusAction {
  const estimate = musEstimate(state.lance!, state.punto, state.hands[id])
  const bet = state.bet
  if (!bet) {
    if (estimate >= 0.97) return { type: 'ordago' }
    return estimate >= 0.62 ? { type: 'bet', amount: estimate >= 0.8 ? 5 : MUS_MIN_BET } : { type: 'pass' }
  }
  if (bet.ordago) return estimate >= 0.9 ? { type: 'accept' } : { type: 'reject' }
  if (estimate >= 0.85 && bet.stake < 10) return { type: 'bet', amount: MUS_MIN_BET }
  return estimate >= (bet.stake > 5 ? 0.7 : 0.55) ? { type: 'accept' } : { type: 'reject' }
}

export function nextMusBotMove(state: MusState, autoPlay: string[] = []): BotMove<MusAction> | null {
  if (state.phase === 'hand-ended' || state.phase === 'finished') return null
  const seat = state.seats.find((item) => item.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  const hand = state.hands[seat.id]
  if (state.phase === 'mus') return { actorId: seat.id, action: { type: botMusWantsNoMus(hand, state.musRounds) ? 'no-mus' : 'mus' } }
  if (state.phase === 'discard') return { actorId: seat.id, action: { type: 'discard', cardIds: botMusDiscard(hand) } }
  return { actorId: seat.id, action: botBetting(state, seat.id) }
}

export type MusPublicView = Omit<MusState, 'hands' | 'deck' | 'discardPile'> & { counts: Record<string, number> }

export function musPublicView(state: MusState): MusPublicView {
  const { hands, deck, discardPile, ...rest } = state
  return { ...rest, counts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])) }
}
