import { useEffect, useRef } from 'react'
import type { PokerHandResult } from '../domain/poker'
import type { PokerCopy } from './physicalPokerCopy'
import { chipsForFlight, flyChips } from './pokerChipVisuals'

type Props = {
  t: PokerCopy
  result: PokerHandResult
  nameOf: (id?: string) => string
  /** Última mano animada, para no repetir la animación al volver a la pestaña. */
  animatedHand: { current: number | null }
}

/**
 * Resumen de una mano terminada: cómo acabó, quién se llevó cada bote y cuántas fichas ganó o perdió cada
 * jugador. Al mostrarse por primera vez, las fichas vuelan del bote a cada ganador.
 */
export function PokerHandSummary({ t, result, nameOf, animatedHand }: Props) {
  const potRef = useRef<HTMLParagraphElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const total = result.pots.reduce((sum, pot) => sum + pot.amount, 0)
  const winners = new Set(result.awards.map((award) => award.playerId))

  useEffect(() => {
    if (animatedHand.current === result.handNumber) return
    animatedHand.current = result.handNumber
    result.awards.forEach((award, index) => {
      const target = tableRef.current?.querySelector(`[data-player="${CSS.escape(award.playerId)}"] .poker-summary-diff`) ?? null
      flyChips(potRef.current, target, chipsForFlight(award.amount), { delay: 250 + index * 350, stagger: 80 })
    })
  }, [result.handNumber])

  const howItEnded = result.manual
    ? t.manualText
    : result.uncontested ? t.uncontestedText(nameOf(result.awards[0]?.playerId)) : t.showdownText

  return (
    <section className="poker-summary" aria-labelledby="poker-summary-title">
      <div className="poker-summary-head">
        <div>
          <h2 id="poker-summary-title">{t.summaryTitle(result.handNumber)}</h2>
          <p className="poker-note">{howItEnded}</p>
        </div>
        <p className="poker-pot" ref={potRef}><span>{t.totalPot}</span> <strong>{total}</strong></p>
      </div>
      {!result.uncontested && (
        <>
          <h3>{t.potsTitle}</h3>
          <ul className="poker-summary-pots">
            {result.pots.map((pot, index) => {
              // Con Hi-Lo cada bote aparece en dos mitades: la baja no cuenta como bote nuevo.
              const potNumber = result.pots.slice(0, index + 1).filter((item) => item.half !== 'low').length - 1
              const label = `${potNumber === 0 ? t.mainPot : t.sidePot(potNumber)}${pot.half ? ` · ${t.potHalf[pot.half]}` : ''}`
              return <li key={index}>{t.potTo(label, pot.amount, pot.winners.map(nameOf).join(t.and))}</li>
            })}
          </ul>
        </>
      )}
      <h3>{t.chipsTitle}</h3>
      <div className="poker-table-scroll">
        <table className="poker-summary-table" ref={tableRef}>
          <thead>
            <tr>
              <th scope="col">{t.colPlayer}</th>
              <th scope="col">{t.colBefore}</th>
              <th scope="col">{t.colAfter}</th>
              <th scope="col">{t.colDiff}</th>
            </tr>
          </thead>
          <tbody>
            {result.players.map((row) => {
              const diff = row.after - row.before
              const award = result.awards.findIndex((candidate) => candidate.playerId === row.playerId)
              return (
                <tr
                  key={row.playerId}
                  data-player={row.playerId}
                  className={award >= 0 ? 'is-winner' : undefined}
                  style={award >= 0 ? { animationDelay: `${700 + award * 350}ms` } : undefined}
                >
                  <th scope="row">
                    {nameOf(row.playerId)}
                    {winners.has(row.playerId) && <span className="poker-badges"><span className="is-win">{t.winner}</span></span>}
                    {row.folded && <span className="poker-badges"><span>{t.folded}</span></span>}
                    {row.after === 0 && <span className="poker-badges"><span>{t.busted}</span></span>}
                  </th>
                  <td>{row.before}</td>
                  <td>{row.after}</td>
                  <td className={`poker-summary-diff${diff > 0 ? ' is-up' : diff < 0 ? ' is-down' : ''}`}>
                    {diff > 0 ? `+${diff}` : diff}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
