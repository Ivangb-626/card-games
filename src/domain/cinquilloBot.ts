// Bot del Cinquillo. Juega con la misma información que una persona: sus cartas y la mesa. Lo usan Todo en uno, la
// Edge Function y las pistas de «Aprender».
import { CINQUILLO_RANKS, cinquilloVariantsOf, legalCinquilloCards, type CinquilloAction, type CinquilloCard, type CinquilloState } from './cinquillo.ts'
import type { Random } from './gameEngine.ts'
import type { BotLevel } from './variants.ts'

/** Por qué el bot elige su jugada (las pistas lo cuentan). */
export type CinquilloReason = 'only-option' | 'unlock' | 'safe' | 'pass'

export type CinquilloChoice = { action: CinquilloAction; reason: CinquilloReason; card?: CinquilloCard }

const FIVE = CINQUILLO_RANKS.indexOf(5)

/** Cartas del palo que quedan más allá de `card`, en su dirección (con el 5, hacia los dos lados). */
function beyond(card: CinquilloCard): number[] {
  const index = CINQUILLO_RANKS.indexOf(card.rank)
  const below = Array.from({ length: index }, (_, position) => position)
  const above = Array.from({ length: CINQUILLO_RANKS.length - index - 1 }, (_, position) => index + 1 + position)
  return index === FIVE ? [...below, ...above] : index < FIVE ? below : above
}

/**
 * Jugada para `playerId`. Normal: pone la carta que más cartas propias le acerca (las que tiene más allá en su palo) y,
 * a igualdad, la que menos camino abre a los demás. Fácil: la mitad de las veces, una carta posible al azar.
 */
export function chooseCinquilloPlay(state: CinquilloState, playerId: string, level: BotLevel = 'normal', random: Random = Math.random): CinquilloChoice | null {
  if (state.phase !== 'playing' || state.activePlayerId !== playerId) return null
  const hand = state.hands[playerId] ?? []
  const legal = legalCinquilloCards(hand, state.table)
  if (legal.length === 0) return { action: { type: 'pass' }, reason: 'pass' }
  const pick = (card: CinquilloCard, reason: CinquilloReason): CinquilloChoice => ({ action: { type: 'play', cardId: card.id }, reason, card })
  if (legal.length === 1) return pick(legal[0], 'only-option')
  if (level === 'easy' && random() < 0.5) {
    const card = legal[Math.floor(random() * legal.length)]
    return pick(card, 'safe')
  }
  const owned = (card: CinquilloCard) => {
    const ranks = beyond(card).map((index) => CINQUILLO_RANKS[index])
    const mine = hand.filter((other) => other.suit === card.suit && ranks.includes(other.rank)).length
    return { mine, others: ranks.length - mine }
  }
  const score = (card: CinquilloCard) => {
    const { mine, others } = owned(card)
    return mine * 10 - others
  }
  const best = legal.reduce((top, card) => score(card) > score(top) ? card : top)
  return pick(best, owned(best).mine > 0 ? 'unlock' : 'safe')
}

/** Siguiente jugada de algún bot (o de un ausente en `autoPlay`), o `null` si no le toca a ninguno. */
export function nextCinquilloBotAction(state: CinquilloState, autoPlay: string[] = [], random: Random = Math.random): { botId: string; action: CinquilloAction } | null {
  if (state.phase !== 'playing') return null
  const seat = state.seats.find((candidate) => candidate.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  const level = seat.bot ? cinquilloVariantsOf(state).botLevel : 'normal'
  const choice = chooseCinquilloPlay(state, seat.id, level, random)
  return choice && { botId: seat.id, action: choice.action }
}
