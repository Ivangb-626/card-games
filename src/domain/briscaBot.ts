// Bot de la Brisca. Juega con la misma información que una persona: sus cartas, la carta de triunfo y la baza en
// curso; nunca mira el mazo ni las manos ajenas. Lo usan Todo en uno, la Edge Function y las pistas de «Aprender».
import {
  briscaPoints,
  briscaStrength,
  canSwapSeven,
  trumpCard,
  legalBriscaCards,
  sideOf,
  winningPlay,
  briscaVariantsOf,
  type BriscaAction,
  type BriscaCard,
  type BriscaState,
} from './brisca.ts'
import type { Random } from './gameEngine.ts'
import type { BotLevel } from './variants.ts'

/** Por qué el bot elige su jugada (las pistas lo cuentan). */
export type BriscaReason =
  | 'swap-seven'
  | 'lead-low'
  | 'win-cheap'
  | 'win-trump'
  | 'partner-winning'
  | 'dump-low'
  | 'only-option'

export type BriscaChoice = { action: BriscaAction; reason: BriscaReason; card?: BriscaCard }

/** Puntos que dan la baza a quien la gane: con esto el bot decide si merece la pena gastar triunfo. */
const TRUMP_WORTH = 10

/** Lo que cuesta soltar una carta: sus puntos, y más si es triunfo (sirve para ganar bazas después). */
function cost(card: BriscaCard, trump: string): number {
  return briscaPoints(card) * 3 + briscaStrength(card) + (card.suit === trump ? 30 : 0)
}

const cheapest = (cards: BriscaCard[], trump: string) => [...cards].sort((first, second) => cost(first, trump) - cost(second, trump))[0]

/**
 * Jugada para `playerId` en su turno. Normal: cambia el 7 si puede; al salir, suelta su carta más barata; al seguir,
 * gana con la más barata del palo si puede, falla con triunfo si la baza vale la pena, no gasta si su compañero va
 * ganando y, si no, suelta lo que menos cuesta. Fácil: la mitad de las veces juega una carta al azar.
 */
export function chooseBriscaPlay(state: BriscaState, playerId: string, level: BotLevel = 'normal', random: Random = Math.random): BriscaChoice | null {
  if (state.phase !== 'playing' || state.activePlayerId !== playerId) return null
  // El cambio es legal con cualquier carta de triunfo, pero solo compensa si es mejor que el 7 (as, tres o figura).
  const trump = trumpCard(state)
  if (canSwapSeven(state, playerId) && trump && briscaStrength(trump) > briscaStrength({ ...trump, rank: 7 })) return { action: { type: 'swap-seven' }, reason: 'swap-seven' }
  const legal = legalBriscaCards(state, playerId)
  if (legal.length === 0) return null
  const trumpSuit = state.trumpSuit
  const pick = (card: BriscaCard, reason: BriscaReason): BriscaChoice => ({ action: { type: 'play', cardId: card.id }, reason, card })
  if (legal.length === 1) return pick(legal[0], 'only-option')
  if (level === 'easy' && random() < 0.5) return pick(legal[Math.floor(random() * legal.length)], 'dump-low')

  if (state.trick.length === 0) {
    // Al salir, mejor no arriesgar cartas que valen puntos ni triunfos.
    return pick(cheapest(legal, trumpSuit), 'lead-low')
  }

  const best = winningPlay(state.trick, trumpSuit)!
  const lastToPlay = state.trick.length === state.seats.length - 1
  const mySide = sideOf(state, playerId)
  if (state.sides[mySide].length > 1 && best.playerId !== playerId && sideOf(state, best.playerId) === mySide) {
    // Va ganando el compañero: si es el último en jugar, le carga puntos; si no, no gasta nada.
    const loaded = legal.filter((card) => card.suit !== trumpSuit).sort((first, second) => briscaPoints(second) - briscaPoints(first))[0]
    return lastToPlay && loaded && briscaPoints(loaded) > 0 ? pick(loaded, 'partner-winning') : pick(cheapest(legal, trumpSuit), 'partner-winning')
  }

  const trickPoints = state.trick.reduce((sum, item) => sum + briscaPoints(item.card), 0)
  const winners = legal.filter((card) => card.suit === best.card.suit ? briscaStrength(card) > briscaStrength(best.card) : card.suit === trumpSuit)
  const sameSuit = winners.filter((card) => card.suit === best.card.suit && card.suit !== trumpSuit)
  if (sameSuit.length > 0) return pick(cheapest(sameSuit, trumpSuit), 'win-cheap')
  const trumps = winners.filter((card) => card.suit === trumpSuit)
  const worth = trickPoints + (lastToPlay ? 0 : 2)
  if (trumps.length > 0 && (worth >= TRUMP_WORTH || briscaVariantsOf(state).arrastre)) return pick(cheapest(trumps, trumpSuit), 'win-trump')
  return pick(cheapest(legal, trumpSuit), 'dump-low')
}

/** Siguiente jugada de algún bot (o de un ausente en `autoPlay`), o `null` si no le toca a ninguno. */
export function nextBriscaBotAction(state: BriscaState, autoPlay: string[] = [], random: Random = Math.random): { botId: string; action: BriscaAction } | null {
  if (state.phase !== 'playing') return null
  const seat = state.seats.find((candidate) => candidate.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  // La dificultad es la de los bots; por un ausente juega como el normal.
  const level = seat.bot ? briscaVariantsOf(state).botLevel : 'normal'
  const choice = chooseBriscaPlay(state, seat.id, level, random)
  return choice && { botId: seat.id, action: choice.action }
}
