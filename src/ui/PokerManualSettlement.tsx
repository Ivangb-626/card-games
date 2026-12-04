import { useState } from 'react'
import { POKER_MAX_REASON_LENGTH, type PokerHand, type PokerPlayer } from '../domain/poker'
import type { PokerCopy } from './physicalPokerCopy'

type Props = {
  t: PokerCopy
  hand: PokerHand
  /** Jugadores sentados: cualquiera puede recibir fichas, juegue o no la mano. */
  players: PokerPlayer[]
  onSubmit: (pot: number, payouts: Record<string, number>, reason: string) => void
  onCancel: () => void
}

/** Un campo vacío cuenta como 0; uno con decimales o negativo no es válido. */
function isValidAmount(value: string | undefined): boolean {
  if (value === undefined || value.trim() === '') return true
  const amount = Number(value)
  return Number.isSafeInteger(amount) && amount >= 0
}

function amountOf(value: string | undefined): number {
  return value === undefined || value.trim() === '' || !isValidAmount(value) ? 0 : Number(value)
}

/**
 * Reparto a mano del bote: el administrador escribe cuántas fichas recibe cada jugador y puede corregir el
 * total del bote. Solo se puede confirmar cuando el reparto suma exactamente el total y hay un motivo.
 */
export function PokerManualSettlement({ t, hand, players, onSubmit, onCancel }: Props) {
  const realPot = hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0)
  const live = hand.order.filter((id) => !hand.seats[id].folded)
  const [potDraft, setPotDraft] = useState(String(realPot))
  const [payouts, setPayouts] = useState<Record<string, string>>({})
  const [reason, setReason] = useState('')
  const pot = amountOf(potDraft)
  const potValid = potDraft.trim() !== '' && isValidAmount(potDraft)
  const payoutsValid = players.every((player) => isValidAmount(payouts[player.id]))
  const paid = players.reduce((sum, player) => sum + amountOf(payouts[player.id]), 0)
  const balanced = potValid && payoutsValid && paid === pot

  const allTo = (id: string) => setPayouts({ [id]: String(pot) })
  const splitLive = () => {
    const share = Math.floor(pot / live.length)
    const odd = pot - share * live.length
    // Como en un empate, la ficha sobrante va al primero a la izquierda del botón.
    setPayouts(Object.fromEntries(live.map((id, index) => [id, String(share + (index < odd ? 1 : 0))])))
  }

  return (
    <form
      className="poker-settle"
      onSubmit={(event) => {
        event.preventDefault()
        if (!balanced || !reason.trim()) return
        onSubmit(pot, Object.fromEntries(players.map((player) => [player.id, amountOf(payouts[player.id])])), reason)
      }}
    >
      <p className="poker-note">{t.settleIntro}</p>
      <div className="poker-settle-pot">
        <label htmlFor="poker-settle-pot">{t.settlePot}</label>
        <input id="poker-settle-pot" type="number" inputMode="numeric" min={0} step={1} value={potDraft} aria-invalid={!potValid} onChange={(event) => setPotDraft(event.target.value)} />
        <small>{t.settleRealPot(realPot)}</small>
      </div>
      <div className="poker-settle-quick">
        <button className="text-button" type="button" onClick={splitLive} disabled={live.length === 0}>{t.settleSplit}</button>
        <button className="text-button" type="button" onClick={() => setPayouts({})}>{t.settleClear}</button>
      </div>
      <ul className="poker-settle-players">
        {players.map((player) => {
          const seat = hand.seats[player.id]
          return (
            <li key={player.id} className={seat && !seat.folded ? 'is-live' : undefined}>
              <label htmlFor={`poker-settle-${player.id}`}>
                <strong>{player.name}</strong>
                <small>{seat ? `${t.settleBet(seat.committed)}${seat.folded ? ` · ${t.folded}` : ''}` : t.settleOut}</small>
              </label>
              <input
                id={`poker-settle-${player.id}`}
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                placeholder="0"
                value={payouts[player.id] ?? ''}
                aria-invalid={!isValidAmount(payouts[player.id])}
                onChange={(event) => setPayouts((current) => ({ ...current, [player.id]: event.target.value }))}
              />
              <button className="text-button" type="button" onClick={() => allTo(player.id)}>{t.settleAllTo} {player.name}</button>
            </li>
          )
        })}
      </ul>
      <p className={`poker-settle-sum${balanced ? ' is-ok' : ''}`} aria-live="polite">
        {t.settleSum(paid, pot)}
        {potValid && paid < pot && <small>{t.settleLeft(pot - paid)}</small>}
        {potValid && paid > pot && <small>{t.settleOver(paid - pot)}</small>}
        {(!potValid || !payoutsValid) && <small>{t.settleInvalid}</small>}
      </p>
      <label htmlFor="poker-settle-reason">{t.reason}</label>
      <input id="poker-settle-reason" value={reason} maxLength={POKER_MAX_REASON_LENGTH} onChange={(event) => setReason(event.target.value)} />
      <div className="poker-modal-actions">
        <button className="button primary" type="submit" disabled={!balanced || !reason.trim()}>{t.settleConfirm}</button>
        <button className="button secondary" type="button" onClick={onCancel}>{t.cancel}</button>
      </div>
    </form>
  )
}
