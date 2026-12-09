// Bot del Tute. Juega con la misma información que una persona: sus cartas, la carta de triunfo y la baza en curso.
// Canta en cuanto puede (tute antes que nada; si no, las 40 antes que las 20) y, para jugar cartas, decide como el bot
// de la Brisca con arrastre (sin mazo hay que asistir y ganar). Lo usan Todo en uno, la Edge Function y las pistas.
import type { BriscaState } from './brisca.ts'
import { chooseBriscaPlay, type BriscaReason } from './briscaBot.ts'
import type { SpanishSuit } from './chinchon.ts'
import type { Random } from './gameEngine.ts'
import { canSingTute, singableSuits, songPoints, tuteVariantsOf, type TuteAction, type TuteCard, type TuteState } from './tute.ts'
import { CLASSIC_BRISCA, type BotLevel } from './variants.ts'

/** Por qué el bot elige su jugada (las pistas lo cuentan). */
export type TuteReason = BriscaReason | 'sing' | 'tute'

export type TuteChoice = { action: TuteAction; reason: TuteReason; card?: TuteCard; suit?: SpanishSuit; points?: number }

/** La partida vista como una de Brisca con arrastre, para reutilizar su bot en la baza. */
function asBrisca(state: TuteState): BriscaState {
  const variants = tuteVariantsOf(state)
  return {
    seats: state.seats,
    sides: state.sides,
    variants: { ...CLASSIC_BRISCA, arrastre: true, sevenSwap: variants.sevenSwap, botLevel: variants.botLevel },
    hand: state.hand,
    handsWon: state.handsWon,
    phase: state.phase,
    deck: state.deck,
    trumpSuit: state.trumpSuit,
    hands: state.hands,
    trick: state.trick,
    lastTrick: state.lastTrick,
    activePlayerId: state.activePlayerId,
    starterId: state.dealerId,
    won: state.won,
    lastHand: null,
    winner: state.winner,
  }
}

export function chooseTutePlay(state: TuteState, playerId: string, level: BotLevel = 'normal', random: Random = Math.random): TuteChoice | null {
  if (state.phase !== 'playing' || state.activePlayerId !== playerId) return null
  const hand = state.hands[playerId] ?? []
  const info = { ...state, deckCount: state.deck.length }
  if (canSingTute(hand, playerId, info)) return { action: { type: 'tute' }, reason: 'tute' }
  const suits = singableSuits(hand, playerId, info)
  if (suits.length > 0) {
    const suit = [...suits].sort((first, second) => songPoints(second, state.trumpSuit) - songPoints(first, state.trumpSuit))[0]
    return { action: { type: 'sing', suit }, reason: 'sing', suit, points: songPoints(suit, state.trumpSuit) }
  }
  const choice = chooseBriscaPlay(asBrisca(state), playerId, level, random)
  if (!choice) return null
  return { action: choice.action.type === 'swap-seven' ? { type: 'swap-seven' } : choice.action as TuteAction, reason: choice.reason, card: choice.card }
}

/** Siguiente jugada de algún bot (o de un ausente en `autoPlay`), o `null` si no le toca a ninguno. */
export function nextTuteBotAction(state: TuteState, autoPlay: string[] = [], random: Random = Math.random): { botId: string; action: TuteAction } | null {
  if (state.phase !== 'playing') return null
  const seat = state.seats.find((candidate) => candidate.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  const level = seat.bot ? tuteVariantsOf(state).botLevel : 'normal'
  const choice = chooseTutePlay(state, seat.id, level, random)
  return choice && { botId: seat.id, action: choice.action }
}
