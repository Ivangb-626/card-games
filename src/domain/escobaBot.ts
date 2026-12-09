// Bot de la Escoba. Juega con la misma información que una persona: sus cartas y la mesa; nunca mira el mazo ni las
// manos ajenas. Lo usan Todo en uno, la Edge Function y las pistas de «Aprender».
import {
  captureOptions,
  escobaVariantsOf,
  ESCOBA_SUM,
  SEVEN_OF_OROS,
  sumOf,
  type EscobaAction,
  type EscobaCard,
  type EscobaState,
} from './escoba.ts'
import type { Random } from './gameEngine.ts'
import type { BotLevel } from './variants.ts'

/** Por qué el bot elige su jugada (las pistas lo cuentan). */
export type EscobaReason = 'escoba' | 'capture' | 'drop-safe' | 'drop'

export type EscobaChoice = { action: EscobaAction; reason: EscobaReason; card: EscobaCard; captured: EscobaCard[] }

/** Lo que vale tener una carta al contar la mano: los oros, los sietes y, sobre todo, el 7 de oros. */
function worth(card: EscobaCard, primera: boolean): number {
  return 2
    + (card.suit === 'oros' ? 2 : 0)
    + (card.rank === 7 ? 6 : 0)
    + (primera && card.rank === 6 ? 2 : 0)
    + (card.id === SEVEN_OF_OROS ? 20 : 0)
}

/** Riesgo de dejar la mesa así: si suma de 5 a 14, el siguiente puede hacer escoba con una sola carta. */
function risk(table: EscobaCard[]): number {
  if (table.length === 0) return 0
  const left = ESCOBA_SUM - sumOf(table)
  return left >= 1 && left <= 10 ? 15 : 0
}

/**
 * Jugada para `playerId` en su turno. Normal: valora cada carta con cada grupo que puede llevarse (escoba, cuántas
 * cartas, oros, sietes y el 7 de oros) y lo que deja en la mesa para el siguiente; sin nada que llevarse, suelta la
 * carta que menos vale sin dejar escoba fácil. Fácil: la mitad de las veces juega al azar.
 */
export function chooseEscobaPlay(state: EscobaState, playerId: string, level: BotLevel = 'normal', random: Random = Math.random): EscobaChoice | null {
  if (state.phase !== 'playing' || state.activePlayerId !== playerId) return null
  const hand = state.hands[playerId] ?? []
  if (hand.length === 0) return null
  const primera = escobaVariantsOf(state).primera
  const moves = hand.flatMap((card) => {
    const options = captureOptions(state.table, card)
    return options.length > 0 ? options.map((captured) => ({ card, captured })) : [{ card, captured: [] as EscobaCard[] }]
  })
  const choice = (move: { card: EscobaCard; captured: EscobaCard[] }): EscobaChoice => {
    const left = state.table.filter((card) => !move.captured.includes(card))
    const reason: EscobaReason = move.captured.length === 0 ? (risk([...left, move.card]) === 0 ? 'drop-safe' : 'drop') : left.length === 0 ? 'escoba' : 'capture'
    return { action: { type: 'play', cardId: move.card.id, capture: move.captured.map((card) => card.id) }, reason, card: move.card, captured: move.captured }
  }
  if (level === 'easy' && random() < 0.5) return choice(moves[Math.floor(random() * moves.length)])

  const score = (move: { card: EscobaCard; captured: EscobaCard[] }) => {
    if (move.captured.length === 0) return -worth(move.card, primera) - risk([...state.table, move.card])
    const left = state.table.filter((card) => !move.captured.includes(card))
    const gained = [move.card, ...move.captured].reduce((sum, card) => sum + worth(card, primera), 0)
    return 100 + (left.length === 0 ? 100 : 0) + gained - risk(left)
  }
  const best = moves.reduce((top, move) => score(move) > score(top) ? move : top)
  return choice(best)
}

/** Siguiente jugada de algún bot (o de un ausente en `autoPlay`), o `null` si no le toca a ninguno. */
export function nextEscobaBotAction(state: EscobaState, autoPlay: string[] = [], random: Random = Math.random): { botId: string; action: EscobaAction } | null {
  if (state.phase !== 'playing') return null
  const seat = state.seats.find((candidate) => candidate.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  // La dificultad es la de los bots; por un ausente juega como el normal.
  const level = seat.bot ? escobaVariantsOf(state).botLevel : 'normal'
  const choice = chooseEscobaPlay(state, seat.id, level, random)
  return choice && { botId: seat.id, action: choice.action }
}
