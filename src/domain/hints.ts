// Pistas de la partida de prueba del modo «Aprender» (Fase 12): la jugada que haría el bot normal en el lugar de la
// persona, con lo que hace falta para explicarla. Usan la misma información que tiene la persona: sus cartas y la mesa.
import { briscaPoints, trumpCard, type BriscaState } from './brisca.ts'
import { chooseBriscaPlay, type BriscaReason } from './briscaBot.ts'
import { bestArrangement, type ChinchonCard } from './chinchon.ts'
import type { EscobaState } from './escoba.ts'
import { chooseEscobaPlay, type EscobaReason } from './escobaBot.ts'
import type { TuteState } from './tute.ts'
import type { CinquilloState } from './cinquillo.ts'
import { bustChance, sietePublicView, type SieteState } from './sieteYMedio.ts'
import { chooseSietePlay } from './sieteYMedioBot.ts'
import { chooseCinquilloPlay, type CinquilloReason } from './cinquilloBot.ts'
import { chooseTutePlay } from './tuteBot.ts'
import { nextChinchonBotAction } from './chinchonBot.ts'
import { inFirstLap, type DigitalChinchonState } from './digitalChinchon.ts'
import type { DigitalPokerState } from './digitalPoker.ts'
import type { Random } from './gameEngine.ts'
import { pokerVariantsOf } from './poker.ts'
import type { PokerCard } from './pokerCards.ts'
import { choosePokerBotAction, pokerEquity } from './pokerBot.ts'
import { slapReason, variantsOf as ratscrewVariantsOf, type RatscrewState, type SlapReason } from './ratscrew.ts'

export type ChinchonHint =
  | { type: 'draw-deck'; top: ChinchonCard | null }
  | { type: 'draw-discard'; top: ChinchonCard }
  | { type: 'discard'; card: ChinchonCard; loose: number; firstLap: boolean }
  | { type: 'close'; card: ChinchonCard }
  | { type: 'lay-off'; card: ChinchonCard }
  | { type: 'lay-off-ready' }
  | { type: 'wait' }

/** Pista del Chinchón para `playerId`, o `wait` si ahora no tiene que hacer nada. */
export function chinchonHint(state: DigitalChinchonState, playerId: string): ChinchonHint {
  // Solo juega la persona (como el bot normal): así no responde por un bot que también tenga que ligar.
  const asPlayer: DigitalChinchonState = { ...state, seats: state.seats.map((seat) => ({ ...seat, bot: undefined })) }
  const move = nextChinchonBotAction(asPlayer, [playerId])
  if (!move || move.botId !== playerId) return { type: 'wait' }
  const hand = state.hands[playerId] ?? []
  const find = (cardId: string) => hand.find((card) => card.id === cardId)
  const top = state.discard[state.discard.length - 1] ?? null
  const action = move.action
  switch (action.type) {
    case 'draw-deck': return { type: 'draw-deck', top }
    case 'draw-discard': return top ? { type: 'draw-discard', top } : { type: 'draw-deck', top }
    case 'close': return { type: 'close', card: find(action.cardId)! }
    case 'discard': {
      const card = find(action.cardId)!
      return { type: 'discard', card, loose: bestArrangement(hand.filter((other) => other.id !== card.id)).points, firstLap: inFirstLap(state) }
    }
    case 'lay-off': return { type: 'lay-off', card: find(action.cardId)! }
    case 'lay-off-ready': return { type: 'lay-off-ready' }
    default: return { type: 'wait' }
  }
}

export type PokerHint =
  | { type: 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'all-in'; equity: number; toCall: number; pot: number }
  | { type: 'wait' }

/** Pista del póker: la decisión del bot normal y la probabilidad de ganar con la que la toma. */
export function pokerHint(state: DigitalPokerState, playerId: string, random: Random = Math.random): PokerHint {
  const { poker, deal } = state
  const hand = poker.hand
  if (poker.phase !== 'betting' || !hand || hand.activePlayerId !== playerId || !deal) return { type: 'wait' }
  const hole: PokerCard[] = deal.holes[playerId] ?? []
  const action = choosePokerBotAction(poker, playerId, hole, deal.board, random, 'normal')
  if (!action) return { type: 'wait' }
  const variants = pokerVariantsOf(poker)
  const opponents = hand.order.filter((id) => id !== playerId && !hand.seats[id].folded).length
  const equity = pokerEquity(hole, deal.board, opponents, random, undefined, { shortDeck: variants.shortDeck, omaha: variants.omaha })
  const pot = hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0)
  const toCall = Math.max(0, hand.currentBet - hand.seats[playerId].bet)
  const type = action.type === 'bet' || action.type === 'raise' || action.type === 'all-in' || action.type === 'call' || action.type === 'check' || action.type === 'fold' ? action.type : 'check'
  return { type, equity, toCall, pot }
}

export type RatscrewHint =
  | { type: 'slap'; reason: SlapReason }
  | { type: 'play'; challenge: number }
  | { type: 'wait' }

/** Pista del Egyptian Ratscrew: golpear si se puede, poner carta si toca y, si no, esperar sin golpear. */
export function ratscrewHint(state: RatscrewState, playerId: string): RatscrewHint {
  if (state.phase === 'finished' || state.eliminated.includes(playerId)) return { type: 'wait' }
  const reason = slapReason(state.pile, ratscrewVariantsOf(state))
  if (reason) return { type: 'slap', reason }
  if (state.phase === 'playing' && state.activePlayerId === playerId) return { type: 'play', challenge: state.challenge?.remaining ?? 0 }
  return { type: 'wait' }
}

export type BriscaHint =
  | { type: Exclude<BriscaReason, 'swap-seven'>; card: ChinchonCard; trickPoints: number }
  | { type: 'swap-seven'; card: ChinchonCard }
  | { type: 'wait' }

/** Pista de la Brisca: la jugada del bot normal y los puntos que hay en la baza. */
export function briscaHint(state: BriscaState, playerId: string): BriscaHint {
  const choice = chooseBriscaPlay(state, playerId, 'normal')
  if (!choice) return { type: 'wait' }
  if (choice.reason === 'swap-seven') return { type: 'swap-seven', card: trumpCard(state)! }
  return { type: choice.reason, card: choice.card!, trickPoints: state.trick.reduce((sum, play) => sum + briscaPoints(play.card), 0) }
}

export type EscobaHint =
  | { type: EscobaReason; card: ChinchonCard; captured: ChinchonCard[] }
  | { type: 'wait' }

/** Pista de la Escoba: la jugada del bot normal y lo que se lleva con ella. */
export function escobaHint(state: EscobaState, playerId: string): EscobaHint {
  const choice = chooseEscobaPlay(state, playerId, 'normal')
  return choice ? { type: choice.reason, card: choice.card, captured: choice.captured } : { type: 'wait' }
}

export type TuteHint =
  | { type: 'tute' }
  | { type: 'sing'; suit: string; points: number }
  | { type: 'swap-seven'; card: ChinchonCard }
  | { type: Exclude<BriscaReason, 'swap-seven'>; card: ChinchonCard; trickPoints: number }
  | { type: 'wait' }

/** Pista del Tute: el cante o la jugada del bot normal, con los puntos que hay en la baza. */
export function tuteHint(state: TuteState, playerId: string): TuteHint {
  const choice = chooseTutePlay(state, playerId, 'normal')
  if (!choice) return { type: 'wait' }
  if (choice.reason === 'tute') return { type: 'tute' }
  if (choice.reason === 'sing') return { type: 'sing', suit: choice.suit!, points: choice.points! }
  if (choice.reason === 'swap-seven') return { type: 'swap-seven', card: state.trumpCard }
  return { type: choice.reason, card: choice.card!, trickPoints: state.trick.reduce((sum, play) => sum + briscaPoints(play.card), 0) }
}

export type CinquilloHint = { type: Exclude<CinquilloReason, 'pass'>; card: ChinchonCard } | { type: 'pass' } | { type: 'wait' }

/** Pista del Cinquillo: la carta que pondría el bot normal, o pasar. */
export function cinquilloHint(state: CinquilloState, playerId: string): CinquilloHint {
  const choice = chooseCinquilloPlay(state, playerId, 'normal')
  if (!choice) return { type: 'wait' }
  return choice.reason === 'pass' ? { type: 'pass' } : { type: choice.reason, card: choice.card! }
}

export type SieteHint = { type: 'hit' | 'stand'; total: number; percent: number } | { type: 'wait' }

/** Pista del Siete y medio: pedir o plantarse como el bot normal, con la probabilidad de pasarse al pedir. */
export function sieteHint(state: SieteState, playerId: string): SieteHint {
  const choice = chooseSietePlay(state, playerId, 'normal')
  if (!choice || choice.action.type === 'next-hand') return { type: 'wait' }
  return { type: choice.action.type, total: choice.total, percent: Math.round(bustChance(sietePublicView(state), state.hands[playerId]) * 100) }
}
