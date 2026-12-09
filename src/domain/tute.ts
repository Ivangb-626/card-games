// Tute con robo (Fase 16, decisiones del 2026-12-09): baraja española de 40 cartas, de 2 a 4 jugadores (con 4, por
// parejas enfrentadas). Con 2 o 3 jugadores se reparten 8 cartas y se roba del mazo, cuya última carta marca el triunfo;
// con 3 se quita el 2 de oros. Con 4 se reparten las 10 cartas y el triunfo es la última de quien reparte. Mientras
// quede mazo se juega libre; sin mazo hay que asistir y ganar si se puede, y fallar con triunfo sin el palo (las reglas
// de la baza son las de la Brisca). Quien gana una baza puede cantar 20 (rey y caballo de un palo) o 40 (de triunfo) y,
// con los cuatro reyes o los cuatro caballos, cantar tute y ganar la mano. Cada mano suma las cartas ganadas (120), los
// cantes y 10 de últimas; la partida, quien gana antes la mitad más una de las manos. Se comparte con la Edge Function.
import {
  briscaPoints,
  createBriscaDeck,
  handWinner,
  handsToWin as briscaHandsToWin,
  legalCardsFor as briscaLegalCards,
  winningPlay,
  type BriscaPlay,
} from './brisca.ts'
import { shuffleCards, type ChinchonCard, type SpanishSuit } from './chinchon.ts'
import type { EngineResult, Random } from './gameEngine.ts'
import { CLASSIC_BRISCA, CLASSIC_TUTE, type TuteVariants } from './variants.ts'

export type TuteCard = ChinchonCard
export type TutePlay = BriscaPlay

export const TUTE_MIN_PLAYERS = 2
export const TUTE_MAX_PLAYERS = 4
/** Puntos de últimas: para quien gana la última baza. */
export const LAST_TRICK_BONUS = 10
export const SING_POINTS = 20
export const TRUMP_SING_POINTS = 40
export const TUTE_SUITS: SpanishSuit[] = ['oros', 'copas', 'espadas', 'bastos']

export type TuteSeat = { id: string; name: string; bot?: true }

export type TutePhase = 'playing' | 'hand-ended' | 'finished'

/** Cante hecho en la mano: el palo (20 o 40) o el tute. */
export type TuteSong = { playerId: string; suit: SpanishSuit; points: number }

/** Resultado de una mano: puntos de cada bando (cartas, cantes y últimas), quién la gana y si fue con tute. */
export type TuteHandResult = { points: number[]; winner: number | null; tuteBy: string | null }

export type TuteState = {
  seats: TuteSeat[]
  /** Bandos: un jugador cada uno o, con 4, las parejas (asientos 1 y 3, 2 y 4). */
  sides: string[][]
  variants: TuteVariants
  hand: number
  handsWon: number[]
  phase: TutePhase
  /** Mazo boca abajo: se roba por el principio; con mazo, la última carta es la de triunfo, boca arriba. */
  deck: TuteCard[]
  /** Carta que marca el triunfo: la última del mazo o, sin mazo desde el reparto, la última de quien reparte. */
  trumpCard: TuteCard
  trumpSuit: SpanishSuit
  hands: Record<string, TuteCard[]>
  trick: TutePlay[]
  lastTrick: { plays: TutePlay[]; winnerId: string } | null
  activePlayerId: string
  /** Quien reparte (rota en cada mano); sale el siguiente. */
  dealerId: string
  won: Record<string, TuteCard[]>
  songs: TuteSong[]
  /** Quien acaba de ganar la baza y aún puede cantar antes de salir. */
  canSing: string | null
  lastHand: TuteHandResult | null
  winner: number | null
  turnStartedAt?: number
}

export type TuteAction =
  | { type: 'play'; cardId: string }
  | { type: 'sing'; suit: SpanishSuit }
  | { type: 'tute' }
  | { type: 'swap-seven' }
  | { type: 'next-hand' }

export type TuteError =
  | 'player-count'
  | 'not-playing'
  | 'not-your-turn'
  | 'card-not-in-hand'
  | 'must-follow'
  | 'cannot-sing'
  | 'cannot-swap'
  | 'hand-not-ended'
  | 'unknown-player'

export type TuteResult = EngineResult<TuteState, TuteError>

export function tuteVariantsOf(state: Pick<TuteState, 'variants'>): TuteVariants {
  return state.variants ?? CLASSIC_TUTE
}

export const handsToWin = (variants: TuteVariants) => briscaHandsToWin({ ...CLASSIC_BRISCA, bestOf: variants.bestOf })

export function sideOf(state: Pick<TuteState, 'sides'>, playerId: string): number {
  return state.sides.findIndex((side) => side.includes(playerId))
}

/** Lo que hace falta para saber qué se puede jugar: está tanto en el estado como en la vista pública. */
export type TuteTurnInfo = {
  trick: TutePlay[]
  trumpSuit: SpanishSuit
  deckCount: number
  trumpCard: TuteCard
  variants: TuteVariants
  phase: TutePhase
  activePlayerId: string
  canSing: string | null
  songs: TuteSong[]
}

const turnInfo = (state: TuteState): TuteTurnInfo => ({
  trick: state.trick,
  trumpSuit: state.trumpSuit,
  deckCount: state.deck.length,
  trumpCard: state.trumpCard,
  variants: tuteVariantsOf(state),
  phase: state.phase,
  activePlayerId: state.activePlayerId,
  canSing: state.canSing,
  songs: state.songs,
})

/** Cartas de `hand` que se pueden jugar: libres con mazo; sin mazo, arrastre. */
export function legalCardsFor(hand: TuteCard[], info: Pick<TuteTurnInfo, 'trick' | 'trumpSuit' | 'deckCount'>): TuteCard[] {
  return briscaLegalCards(hand, { ...info, trumpCard: null, variants: { ...CLASSIC_BRISCA, arrastre: true }, phase: 'playing', activePlayerId: '' })
}

export function legalTuteCards(state: TuteState, playerId: string): TuteCard[] {
  return legalCardsFor(state.hands[playerId] ?? [], turnInfo(state))
}

/** Palos que `playerId` puede cantar ahora: tiene rey y caballo, no se han cantado y acaba de ganar la baza. */
export function singableSuits(hand: TuteCard[], playerId: string, info: Pick<TuteTurnInfo, 'phase' | 'activePlayerId' | 'canSing' | 'trick' | 'songs'>): SpanishSuit[] {
  if (info.phase !== 'playing' || info.activePlayerId !== playerId || info.canSing !== playerId || info.trick.length > 0) return []
  return TUTE_SUITS.filter((suit) => !info.songs.some((song) => song.suit === suit)
    && hand.some((card) => card.suit === suit && card.rank === 12)
    && hand.some((card) => card.suit === suit && card.rank === 11))
}

/** Puede cantar tute: tiene los cuatro reyes o los cuatro caballos y acaba de ganar la baza. */
export function canSingTute(hand: TuteCard[], playerId: string, info: Pick<TuteTurnInfo, 'phase' | 'activePlayerId' | 'canSing' | 'trick'>): boolean {
  if (info.phase !== 'playing' || info.activePlayerId !== playerId || info.canSing !== playerId || info.trick.length > 0) return false
  return [12, 11].some((rank) => hand.filter((card) => card.rank === rank).length === 4)
}

/** Se puede cambiar el 7 de triunfo por la carta de triunfo: en su turno, antes de jugar, si queda mazo además de ella. */
export function canSwapSevenWith(hand: TuteCard[], playerId: string, info: Pick<TuteTurnInfo, 'phase' | 'variants' | 'activePlayerId' | 'deckCount' | 'trumpCard' | 'trumpSuit' | 'trick'>): boolean {
  return info.phase === 'playing'
    && info.variants.sevenSwap
    && info.activePlayerId === playerId
    && info.deckCount > 1
    && info.trumpCard.rank !== 7
    && hand.some((card) => card.suit === info.trumpSuit && card.rank === 7)
}

export const songPoints = (suit: SpanishSuit, trumpSuit: SpanishSuit) => suit === trumpSuit ? TRUMP_SING_POINTS : SING_POINTS

function sidesFor(seats: TuteSeat[]): string[][] {
  return seats.length === 4 ? [[seats[0].id, seats[2].id], [seats[1].id, seats[3].id]] : seats.map((seat) => [seat.id])
}

function turnOrder(seats: TuteSeat[], firstId: string): string[] {
  const start = seats.findIndex((seat) => seat.id === firstId)
  return seats.map((_, index) => seats[(start + index) % seats.length].id)
}

const nextPlayer = (seats: TuteSeat[], playerId: string) => turnOrder(seats, playerId)[1]

/** Cartas por jugador: con 4 se reparte toda la baraja; con 2 o 3, 8 y se roba. */
export const tuteHandSize = (players: number) => players === 4 ? 10 : 8

type DealBase = Omit<TuteState, 'deck' | 'hands' | 'trumpCard' | 'trumpSuit' | 'trick' | 'won' | 'activePlayerId' | 'songs' | 'canSing' | 'lastTrick'>

function dealHand(state: DealBase, random: Random): TuteState {
  const deck = shuffleCards(createBriscaDeck(state.seats.length), random)
  const first = nextPlayer(state.seats, state.dealerId)
  const order = turnOrder(state.seats, first)
  const hands: Record<string, TuteCard[]> = Object.fromEntries(state.seats.map((seat) => [seat.id, [] as TuteCard[]]))
  for (let round = 0; round < tuteHandSize(state.seats.length); round += 1) for (const id of order) hands[id].push(deck.shift()!)
  // Sin mazo, marca el triunfo la última carta que recibe quien reparte, que la enseña.
  const trumpCard = deck.length > 0 ? deck[deck.length - 1] : hands[state.dealerId][hands[state.dealerId].length - 1]
  return {
    ...state,
    deck,
    hands,
    trumpCard,
    trumpSuit: trumpCard.suit as SpanishSuit,
    trick: [],
    lastTrick: null,
    won: Object.fromEntries(state.seats.map((seat) => [seat.id, [] as TuteCard[]])),
    songs: [],
    canSing: null,
    activePlayerId: first,
  }
}

export function startTute(seats: TuteSeat[], random: Random, variants: TuteVariants = CLASSIC_TUTE): TuteResult {
  if (seats.length < TUTE_MIN_PLAYERS || seats.length > TUTE_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  const dealerId = seats[Math.floor(random() * seats.length)].id
  const sides = sidesFor(seats)
  return {
    ok: true,
    state: dealHand({ seats, sides, variants, hand: 1, handsWon: sides.map(() => 0), phase: 'playing', dealerId, lastHand: null, winner: null }, random),
  }
}

/** Puntos de cada bando: cartas ganadas, cantes y, a quien ganó la última baza, las últimas. */
export function tuteSidePoints(state: Pick<TuteState, 'sides' | 'won' | 'songs'>, lastWinnerId: string | null): number[] {
  return state.sides.map((side) => side.reduce((sum, id) => sum
    + (state.won[id] ?? []).reduce((total, card) => total + briscaPoints(card), 0)
    + state.songs.filter((song) => song.playerId === id).reduce((total, song) => total + song.points, 0)
    + (id === lastWinnerId ? LAST_TRICK_BONUS : 0), 0))
}

/** Cierra la mano con un ganador por puntos o, con tute, el bando de quien lo cantó. */
function endHand(state: TuteState, points: number[], winner: number | null, tuteBy: string | null): TuteState {
  const handsWon = state.handsWon.map((count, index) => index === winner ? count + 1 : count)
  const matchWinner = handsWon.findIndex((count) => count >= handsToWin(tuteVariantsOf(state)))
  return {
    ...state,
    handsWon,
    canSing: null,
    lastHand: { points, winner, tuteBy },
    phase: matchWinner >= 0 ? 'finished' : 'hand-ended',
    winner: matchWinner >= 0 ? matchWinner : null,
  }
}

function play(state: TuteState, playerId: string, cardId: string): TuteResult {
  const card = state.hands[playerId].find((candidate) => candidate.id === cardId)
  if (!card) return { ok: false, error: 'card-not-in-hand' }
  if (!legalTuteCards(state, playerId).some((candidate) => candidate.id === cardId)) return { ok: false, error: 'must-follow' }
  const hands = { ...state.hands, [playerId]: state.hands[playerId].filter((candidate) => candidate.id !== cardId) }
  const trick = [...state.trick, { playerId, card }]
  if (trick.length < state.seats.length) return { ok: true, state: { ...state, hands, trick, canSing: null, activePlayerId: nextPlayer(state.seats, playerId) } }

  // Baza completa: se la lleva quien la gana y, si queda mazo, roban todos empezando por él.
  const winnerId = winningPlay(trick, state.trumpSuit)!.playerId
  const won = { ...state.won, [winnerId]: [...state.won[winnerId], ...trick.map((item) => item.card)] }
  const deck = [...state.deck]
  const drawn = { ...hands }
  if (deck.length > 0) for (const id of turnOrder(state.seats, winnerId)) drawn[id] = [...drawn[id], deck.shift()!]
  const next: TuteState = { ...state, hands: drawn, deck, trick: [], won, lastTrick: { plays: trick, winnerId }, activePlayerId: winnerId, canSing: winnerId }
  if (Object.values(drawn).some((cards) => cards.length > 0)) return { ok: true, state: next }
  const points = tuteSidePoints(next, winnerId)
  return { ok: true, state: endHand(next, points, handWinner(points), null) }
}

function sing(state: TuteState, playerId: string, suit: SpanishSuit): TuteResult {
  if (!singableSuits(state.hands[playerId], playerId, turnInfo(state)).includes(suit)) return { ok: false, error: 'cannot-sing' }
  // Un cante por baza ganada.
  return { ok: true, state: { ...state, songs: [...state.songs, { playerId, suit, points: songPoints(suit, state.trumpSuit) }], canSing: null } }
}

function singTute(state: TuteState, playerId: string): TuteResult {
  if (!canSingTute(state.hands[playerId], playerId, turnInfo(state))) return { ok: false, error: 'cannot-sing' }
  const side = sideOf(state, playerId)
  return { ok: true, state: endHand(state, tuteSidePoints(state, null), side, playerId) }
}

function swapSeven(state: TuteState, playerId: string): TuteResult {
  if (!canSwapSevenWith(state.hands[playerId], playerId, turnInfo(state))) return { ok: false, error: 'cannot-swap' }
  const seven = state.hands[playerId].find((card) => card.suit === state.trumpSuit && card.rank === 7)!
  return {
    ok: true,
    state: {
      ...state,
      deck: [...state.deck.slice(0, -1), seven],
      trumpCard: seven,
      hands: { ...state.hands, [playerId]: state.hands[playerId].map((card) => card.id === seven.id ? state.trumpCard : card) },
    },
  }
}

export function applyTuteAction(state: TuteState, playerId: string, action: TuteAction, random: Random = Math.random): TuteResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  if (action.type === 'next-hand') {
    if (state.phase !== 'hand-ended') return { ok: false, error: 'hand-not-ended' }
    return { ok: true, state: dealHand({ ...state, hand: state.hand + 1, phase: 'playing', dealerId: nextPlayer(state.seats, state.dealerId), lastHand: null }, random) }
  }
  if (state.phase !== 'playing') return { ok: false, error: 'not-playing' }
  if (state.activePlayerId !== playerId) return { ok: false, error: 'not-your-turn' }
  switch (action.type) {
    case 'play': return play(state, playerId, action.cardId)
    case 'sing': return sing(state, playerId, action.suit)
    case 'tute': return singTute(state, playerId)
    case 'swap-seven': return swapSeven(state, playerId)
  }
}

/** Expulsión desde la sala: el asiento lo juega la máquina hasta el final, para no romper las parejas ni el reparto. */
export function tuteSeatToBot(state: TuteState, playerId: string): TuteResult {
  if (!state.seats.some((seat) => seat.id === playerId)) return { ok: false, error: 'unknown-player' }
  return { ok: true, state: { ...state, seats: state.seats.map((seat) => seat.id === playerId ? { ...seat, bot: true } : seat) } }
}

/** Lo que ven todos: sin el mazo ni las manos; cuántas cartas tiene cada uno, la de triunfo, las bazas y los cantes. */
export type TutePublicView = Omit<TuteState, 'deck' | 'hands' | 'won'> & {
  deckCount: number
  handCounts: Record<string, number>
  tricksWon: Record<string, number>
}

export function tutePublicView(state: TuteState): TutePublicView {
  const { deck, hands, won, ...rest } = state
  return {
    ...rest,
    deckCount: deck.length,
    handCounts: Object.fromEntries(Object.entries(hands).map(([id, cards]) => [id, cards.length])),
    tricksWon: Object.fromEntries(Object.entries(won).map(([id, cards]) => [id, cards.length / state.seats.length])),
  }
}
