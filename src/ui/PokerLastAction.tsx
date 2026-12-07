import { handsUntilBlindsRise, pokerAnte, type PokerHand, type PokerHandAction, type PokerState } from '../domain/poker'
import type { PokerCopy } from './physicalPokerCopy'

/** Última jugada de un jugador en la calle en curso, para mostrarla en su asiento. */
export function streetAction(hand: PokerHand | null, playerId: string): PokerHandAction | null {
  if (!hand) return null
  const actions = (hand.actions ?? []).filter((action) => action.playerId === playerId && action.street === hand.street)
  return actions[actions.length - 1] ?? null
}

/** Etiqueta de la jugada de un asiento: la retirada y el all-in ya tienen su propia marca. */
export function streetActionBadge(t: PokerCopy, hand: PokerHand | null, playerId: string): string | null {
  const action = streetAction(hand, playerId)
  if (!action || action.type === 'fold' || action.type === 'all-in') return null
  return t.handAction(action.type, action.to)
}

/** Lo último que ha pasado en la mano, contado para todos (también lo que hacen los bots). */
export function PokerLastAction({ t, hand, nameOf }: { t: PokerCopy; hand: PokerHand | null; nameOf: (id: string) => string }) {
  const actions = hand?.actions ?? []
  const last = actions[actions.length - 1]
  if (!last) return null
  return (
    <p className="pk-last-action" key={actions.length} role="status" aria-live="polite">
      {t.lastHandAction(nameOf(last.playerId), last.type, last.to)}
    </p>
  )
}

/** Ciegas de la mesa con el ante y, si suben, cuántas manos faltan para que se doblen. */
export function blindsLine(t: PokerCopy, state: Pick<PokerState, 'config' | 'variants' | 'handNumber'>): string {
  const ante = pokerAnte(state)
  const rise = handsUntilBlindsRise(state)
  return [
    t.blindsNow(state.config.smallBlind, state.config.bigBlind),
    ante > 0 && t.anteNow(ante),
    rise !== null && t.blindsRiseIn(rise),
  ].filter(Boolean).join(' · ')
}
