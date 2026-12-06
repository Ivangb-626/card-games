import { useState } from 'react'
import type { PokerPot, PokerResult } from '../domain/poker'
import type { pokerCopy } from './physicalPokerCopy'

type Props = {
  t: typeof pokerCopy[keyof typeof pokerCopy]
  pots: PokerPot[]
  nameOf: (id: string) => string
  /** Simula el reparto para enseñarlo antes de confirmar. */
  preview: (winners: string[][]) => PokerResult
  pending: boolean
  onConfirm: (winners: string[][]) => void
  errorText: (code: string) => string
}

/** El administrador elige quién gana cada bote (varios si hay empate), revisa el reparto y lo confirma. */
export function PokerAwardPots({ t, pots, nameOf, preview, pending, onConfirm, errorText }: Props) {
  const [winners, setWinners] = useState<string[][]>(() => pots.map(() => []))
  const [reviewing, setReviewing] = useState(false)
  const result = reviewing ? preview(winners) : null

  return (
    <section className="poker-award" aria-labelledby="pk-award-title">
      <h2 id="pk-award-title">{reviewing ? t.reviewTitle : t.showdown}</h2>
      {!reviewing ? (
        <>
          {pots.map((pot, potIndex) => (
            <fieldset key={potIndex}>
              <legend>{t.winnersOf(potIndex === 0 ? t.mainPot : t.sidePot(potIndex), pot.amount)}</legend>
              {pot.eligible.map((id) => {
                const selected = winners[potIndex]?.includes(id) ?? false
                return (
                  <button
                    key={id}
                    className={selected ? 'button primary' : 'button secondary'}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setWinners((current) => current.map((ids, index) => index !== potIndex
                      ? ids
                      : ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]))}
                  >{nameOf(id)}</button>
                )
              })}
            </fieldset>
          ))}
          <div className="poker-action-buttons">
            <button className="button primary" type="button" disabled={winners.some((ids) => ids.length === 0)} onClick={() => setReviewing(true)}>{t.review}</button>
          </div>
        </>
      ) : (
        <>
          {result?.ok && (
            <ul className="poker-award-review">
              {result.state.lastResult?.awards.map((award) => <li key={award.playerId}>{t.receives(nameOf(award.playerId), award.amount)}</li>)}
            </ul>
          )}
          {result && !result.ok && <p className="form-error" role="alert">{errorText(result.error)}</p>}
          <div className="poker-action-buttons">
            <button className="button primary" type="button" disabled={!result?.ok || pending} onClick={() => onConfirm(winners)}>{t.confirmAward}</button>
            <button className="button secondary" type="button" onClick={() => setReviewing(false)}>{t.correct}</button>
          </div>
        </>
      )}
    </section>
  )
}
