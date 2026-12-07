// Bot del póker digital. Juega con la misma información que un jugador: sus cartas, la mesa y las apuestas.
// Nunca mira la baraja ni las cartas ajenas. Lo ejecuta la Edge Function.
import { pokerAvailableActions, pokerVariantsOf, type PokerBettingAction, type PokerState } from './poker.ts'
import { createAmericanDeck, type PokerCard } from './pokerCards.ts'
import { playerHandScore, type PokerHandRules } from './pokerHands.ts'
import type { Random } from './gameEngine.ts'
import type { BotLevel } from './variants.ts'

/** Manos simuladas para estimar la probabilidad de ganar. */
export const POKER_BOT_SIMULATIONS = 400

/**
 * Probabilidad de ganar la mano contra `opponents` rivales con cartas desconocidas: reparte al azar las cartas de
 * los rivales y lo que falta de mesa, muchas veces, y cuenta las victorias (un empate cuenta la parte que toca).
 * `rules`: short deck (otra baraja y otro ranking) y Omaha (4 cartas propias). Con Hi-Lo solo mira la mano alta.
 */
export function pokerEquity(
  hole: PokerCard[],
  board: PokerCard[],
  opponents: number,
  random: Random,
  simulations = POKER_BOT_SIMULATIONS,
  rules: PokerHandRules = {},
): number {
  if (opponents <= 0) return 1
  const known = new Set([...hole, ...board].map((card) => card.id))
  const unseen = createAmericanDeck(rules.shortDeck).filter((card) => !known.has(card.id))
  const holeSize = rules.omaha ? 4 : 2
  const needed = Math.min(unseen.length, opponents * holeSize + (5 - board.length))
  let won = 0
  for (let run = 0; run < simulations; run += 1) {
    // Fisher-Yates parcial: solo se barajan las cartas que hacen falta.
    const pool = [...unseen]
    for (let index = 0; index < needed; index += 1) {
      const pick = index + Math.floor(random() * (pool.length - index))
      ;[pool[index], pool[pick]] = [pool[pick], pool[index]]
    }
    const fullBoard = [...board, ...pool.slice(opponents * holeSize, needed)]
    const mine = playerHandScore(hole, fullBoard, rules)
    let beaten = false
    let ties = 0
    for (let opponent = 0; opponent < opponents && !beaten; opponent += 1) {
      const theirs = playerHandScore(pool.slice(opponent * holeSize, (opponent + 1) * holeSize), fullBoard, rules)
      if (theirs > mine) beaten = true
      else if (theirs === mine) ties += 1
    }
    if (!beaten) won += 1 / (ties + 1)
  }
  return won / simulations
}

/**
 * Decisión del bot en su turno. Mide su fuerza frente a lo que le tocaría en un reparto justo (1 entre los que
 * siguen en la mano): apuesta o sube con manos claramente mejores, iguala si la probabilidad de ganar compensa lo
 * que cuesta (las «pot odds») y si no, pasa o se retira.
 */
/**
 * Cómo juega cada dificultad: cuántas manos simula, cuánto se equivoca al estimar, desde qué fuerza apuesta o sube y si
 * a veces apuesta de farol. `normal` es el bot de siempre.
 */
const BOT_STYLE: Record<BotLevel, { simulations: number; noise: number; bet: [number, number]; raise: [number, number]; bluff: number }> = {
  easy: { simulations: 0.4, noise: 0.18, bet: [2.0, 1.6], raise: [2.2, 1.8], bluff: 0 },
  normal: { simulations: 1, noise: 0, bet: [1.6, 1.25], raise: [1.8, 1.4], bluff: 0 },
  hard: { simulations: 1.5, noise: 0, bet: [1.45, 1.15], raise: [1.6, 1.3], bluff: 0.12 },
}

/**
 * `level`: la dificultad del bot; por un jugador al que se le acabó el tiempo juega como el normal.
 */
export function choosePokerBotAction(
  state: PokerState,
  botId: string,
  hole: PokerCard[],
  board: PokerCard[],
  random: Random,
  level: BotLevel = 'normal',
): PokerBettingAction | null {
  const hand = state.hand
  const available = pokerAvailableActions(state, botId)
  if (!hand || !available) return null
  const opponents = hand.order.filter((id) => id !== botId && !hand.seats[id].folded).length
  const variants = pokerVariantsOf(state)
  const style = BOT_STYLE[level]
  // Omaha valora 60 combinaciones por mano: con menos simulaciones basta para decidir.
  const simulations = Math.round((variants.omaha ? POKER_BOT_SIMULATIONS / 2 : POKER_BOT_SIMULATIONS) * style.simulations)
  const estimated = pokerEquity(hole, board, opponents, random, simulations, { shortDeck: variants.shortDeck, omaha: variants.omaha })
  // El bot fácil se equivoca al valorar su mano.
  const equity = Math.min(1, Math.max(0, estimated + (random() * 2 - 1) * style.noise))
  const strength = equity * (opponents + 1)
  const pot = hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0)
  const toCall = available.callAmount

  const raiseTo = (fraction: number): PokerBettingAction | null => {
    const raise = available.raise
    if (!raise) return null
    const target = Math.round(hand.currentBet + Math.max(state.config.bigBlind, (pot + toCall) * fraction))
    const to = Math.min(raise.max, Math.max(raise.min, target))
    // Llegar al máximo solo es all-in si el máximo es todo su stack: con límite de apuesta puede ser menos.
    const allIn = hand.seats[botId].bet + (state.players.find((player) => player.id === botId)?.stack ?? 0)
    return to >= raise.max && raise.max === allIn ? { type: 'all-in' } : { type: raise.kind, to }
  }

  if (toCall === 0) {
    // Nadie ha apostado: apuesta con una mano fuerte, y más cuanto más fuerte. El difícil a veces va de farol.
    if (strength >= style.bet[0]) return raiseTo(0.8) ?? { type: 'check' }
    if (strength >= style.bet[1]) return raiseTo(0.5) ?? { type: 'check' }
    if (opponents <= 2 && random() < style.bluff) return raiseTo(0.5) ?? { type: 'check' }
    return { type: 'check' }
  }

  const potOdds = toCall / (pot + toCall)
  if (strength >= style.raise[0] || equity >= 0.85) return raiseTo(0.9) ?? { type: 'call' }
  if (strength >= style.raise[1] && equity >= potOdds * 1.5) return raiseTo(0.6) ?? { type: 'call' }
  if (equity >= potOdds) return { type: 'call' }
  return available.canCheck ? { type: 'check' } : { type: 'fold' }
}
