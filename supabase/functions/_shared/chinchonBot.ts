// Bot del Chinchón digital. Juega con la misma información que un jugador: sus cartas, la carta visible del
// descarte y las cartas ya descartadas. Nunca mira el mazo ni las manos ajenas. Lo ejecuta la Edge Function.
import {
  bestArrangement,
  closingArrangement,
  closingPoints,
  createSpanishDeck,
  extendMeld,
  type ChinchonCard,
  type ClosingRules,
} from './chinchon.ts'
import { CLASSIC_CHINCHON, type BotLevel } from './variants.ts'
import type { Random } from './gameEngine.ts'
import { canRejoin } from './physicalGame.ts'
import { closingMelds, inFirstLap, variantsOf, type DigitalAction, type DigitalChinchonState, type DigitalSeat } from './digitalChinchon.ts'

/** Ventaja que el bot da a poder cerrar frente a quedarse con los mismos puntos sin cerrar. */
const CLOSE_VALUE = 20

export function isBotSeat(seat: DigitalSeat | undefined): boolean {
  return seat?.bot === true
}

function withoutCard(hand: ChinchonCard[], cardId: string): ChinchonCard[] {
  return hand.filter((card) => card.id !== cardId)
}

type Discard = { cardId: string; close: boolean; score: number }

/**
 * Mejor forma de deshacerse de una carta de una mano de 8: cerrar si se puede (con la menor puntuación) o, si no,
 * descartar la carta que deja menos puntos sueltos. A igualdad, se descarta la que más vale.
 */
export function bestDiscard(hand: ChinchonCard[], canClose = true, rules: ClosingRules = CLASSIC_CHINCHON): Discard {
  return rankDiscards(hand, canClose, rules)[0]
}

/** Todas las formas de deshacerse de una carta, de la mejor a la peor (el mismo criterio que `bestDiscard`). */
export function rankDiscards(hand: ChinchonCard[], canClose = true, rules: ClosingRules = CLASSIC_CHINCHON): Discard[] {
  const options = hand.map((card): Discard => {
    const rest = withoutCard(hand, card.id)
    const closing = canClose ? closingArrangement(rest, {}, rules) : null
    return closing
      ? { cardId: card.id, close: true, score: closingPoints(rest, closing, rules) - CLOSE_VALUE }
      : { cardId: card.id, close: false, score: bestArrangement(rest).points }
  })
  return options.sort((first, second) => first.score - second.score || cardValue(hand, second.cardId) - cardValue(hand, first.cardId))
}

/**
 * Descarte según la dificultad. Fácil: a veces tira una de las tres mejores al azar, aunque no sea la mejor. Difícil:
 * entre las que dejan casi lo mismo (1 punto), tira la de un número que ya está en el descarte, que a los demás les
 * sirve menos.
 */
function levelDiscard(hand: ChinchonCard[], canClose: boolean, state: DigitalChinchonState, level: BotLevel, random: Random): Discard {
  const ranked = rankDiscards(hand, canClose, variantsOf(state))
  if (ranked[0].close) return ranked[0]
  if (level === 'easy') return random() < 0.5 ? ranked[Math.floor(random() * Math.min(3, ranked.length))] : ranked[0]
  if (level === 'hard') {
    const seen = new Set(state.discard.map((card) => card.rank))
    const near = ranked.filter((option) => !option.close && option.score <= ranked[0].score + 1)
    return near.find((option) => seen.has(hand.find((card) => card.id === option.cardId)!.rank)) ?? ranked[0]
  }
  return ranked[0]
}

function cardValue(hand: ChinchonCard[], cardId: string): number {
  const card = hand.find((candidate) => candidate.id === cardId)!
  return card.suit === 'comodin' ? -1 : card.rank
}

/** Cartas que el bot no ha visto: ni en su mano ni en el descarte. Pueden estar en el mazo o en otras manos. */
function unseenCards(state: DigitalChinchonState, botId: string): ChinchonCard[] {
  const seen = new Set([...state.hands[botId], ...state.discard].map((card) => card.id))
  return createSpanishDeck(!variantsOf(state).noJokers).filter((card) => !seen.has(card.id))
}

/**
 * Roba del descarte si la carta visible le deja al menos tan bien como lo que cabe esperar de robar del mazo,
 * calculado sobre todas las cartas que no ha visto.
 */
function chooseDraw(state: DigitalChinchonState, botId: string): DigitalAction {
  const hand = state.hands[botId]
  const top = state.discard[state.discard.length - 1]
  if (!top) return { type: 'draw-deck' }
  const canClose = !inFirstLap(state)
  const rules = variantsOf(state)
  const fromDiscard = bestDiscard([...hand, top], canClose, rules)
  // Coger la carta para volver a tirarla no mejora nada.
  if (fromDiscard.cardId === top.id) return { type: 'draw-deck' }
  const unseen = unseenCards(state, botId)
  if (unseen.length === 0) return { type: 'draw-discard' }
  const expected = unseen.reduce((sum, card) => sum + bestDiscard([...hand, card], canClose, rules).score, 0) / unseen.length
  return fromDiscard.score <= expected ? { type: 'draw-discard' } : { type: 'draw-deck' }
}

/** Carta que más puntos le quita al ligarla a las combinaciones del que ha cerrado, o `null` si ninguna mejora. */
function chooseLayOff(state: DigitalChinchonState, botId: string): DigitalAction | null {
  const closing = state.closing!
  const laid = new Set(closing.layOffs.filter((item) => item.playerId === botId).map((item) => item.card.id))
  const remaining = state.hands[botId].filter((card) => !laid.has(card.id))
  const current = bestArrangement(remaining).points
  const melds = closingMelds(closing)
  let best: { cardId: string; meldIndex: number; points: number } | null = null
  for (const card of remaining) {
    const meldIndex = melds.findIndex((meld) => extendMeld(meld, card) !== null)
    if (meldIndex === -1) continue
    const points = bestArrangement(withoutCard(remaining, card.id)).points
    if (points < current && (!best || points < best.points)) best = { cardId: card.id, meldIndex, points }
  }
  return best ? { type: 'lay-off', cardId: best.cardId, meldIndex: best.meldIndex } : null
}

/**
 * Siguiente jugada de algún bot, o `null` si ningún bot tiene que actuar. Es una sola acción cada vez, para que
 * la mesa muestre cada paso: robar, descartar o cerrar, ligar una carta, darse por listo o reengancharse.
 * `autoPlayIds`: jugadores ausentes por los que el anfitrión ha pedido que juegue el bot (no se reenganchan solos).
 */
export function nextChinchonBotAction(
  state: DigitalChinchonState,
  autoPlayIds: string[] = [],
  random: Random = Math.random,
): { botId: string; action: DigitalAction } | null {
  const bot = (id: string) => isBotSeat(state.seats.find((seat) => seat.id === id)) || autoPlayIds.includes(id)

  if (state.phase === 'playing' && bot(state.activePlayerId)) {
    const botId = state.activePlayerId
    // La dificultad es la de los bots; por un ausente (o un turno agotado) juega como siempre.
    const level = isBotSeat(state.seats.find((seat) => seat.id === botId)) ? variantsOf(state).botLevel : 'normal'
    // El bot fácil nunca coge del descarte.
    if (!state.hasDrawn) return { botId, action: level === 'easy' ? { type: 'draw-deck' } : chooseDraw(state, botId) }
    const choice = levelDiscard(state.hands[botId], !inFirstLap(state), state, level, random)
    return { botId, action: choice.close ? { type: 'close', cardId: choice.cardId } : { type: 'discard', cardId: choice.cardId } }
  }

  if (state.phase === 'laying-off' && state.closing) {
    const closing = state.closing
    const botId = state.turnOrder.find((id) => bot(id) && id !== closing.closerId && !closing.ready.includes(id))
    if (!botId) return null
    return { botId, action: chooseLayOff(state, botId) ?? { type: 'lay-off-ready' } }
  }

  if (state.phase === 'round-ended') {
    // Reengancharse siempre le conviene: vuelve a jugar con la puntuación más alta de los que siguen.
    const botId = state.seats.find((seat) => isBotSeat(seat) && canRejoin(state.scoreboard, seat.id))?.id
    return botId ? { botId, action: { type: 'rejoin' } } : null
  }

  return null
}
