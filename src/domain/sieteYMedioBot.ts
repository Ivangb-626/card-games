// Bot del Siete y medio. Decide con lo que ve una persona: sus cartas, las que están boca arriba y la de la banca.
// Lo usan Todo en uno, la Edge Function y las pistas de «Aprender».
import type { Random } from './gameEngine.ts'
import { handTotal, sieteVariantsOf, type SieteAction, type SieteState } from './sieteYMedio.ts'
import type { BotLevel } from './variants.ts'

/** Hasta cuánto pide carta (en medios puntos): el normal, con 5 o menos; el fácil se planta antes, con 4. */
const HIT_UP_TO: Record<BotLevel, number> = { easy: 8, normal: 10, hard: 10 }

export type SieteChoice = { action: SieteAction; total: number }

export function chooseSietePlay(state: SieteState, playerId: string, level: BotLevel = 'normal', random: Random = Math.random): SieteChoice | null {
  if (state.phase !== 'playing' || state.activePlayerId !== playerId) return null
  const total = handTotal(state.hands[playerId] ?? [])
  // El fácil, a veces, arriesga una carta más.
  const limit = level === 'easy' && random() < 0.3 ? HIT_UP_TO.normal + 2 : HIT_UP_TO[level]
  return { action: { type: total <= limit && state.deck.length > 0 ? 'hit' : 'stand' }, total }
}

/** Siguiente jugada de algún bot (o de un ausente en `autoPlay`), o `null` si no le toca a ninguno. */
export function nextSieteBotAction(state: SieteState, autoPlay: string[] = [], random: Random = Math.random): { botId: string; action: SieteAction } | null {
  if (state.phase !== 'playing') return null
  const seat = state.seats.find((candidate) => candidate.id === state.activePlayerId)
  if (!seat || (!seat.bot && !autoPlay.includes(seat.id))) return null
  const level = seat.bot ? sieteVariantsOf(state).botLevel : 'normal'
  const choice = chooseSietePlay(state, seat.id, level, random)
  return choice && { botId: seat.id, action: choice.action }
}
