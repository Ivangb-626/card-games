import type { ReactNode } from 'react'
import { bustChance, formatHalves, handTotal, type SieteCard, type SieteOutcome, type SietePublicView } from '../domain/sieteYMedio'
import { cardName } from './DigitalChinchonRoom'
import type { Language } from './language'
import { CardBack, SpanishCardFace } from './SpanishCard'
import { TurnCountdown } from './TurnCountdown'
import { VariantsSummary } from './VariantsPanel'

export const sieteCopy = {
  es: {
    title: 'Siete y medio',
    half: 'y medio',
    hand: (number: number, total: number) => `Mano ${number} de ${total}`,
    bank: 'Banca',
    bankTotal: (total: string) => `La banca tiene ${total}`,
    bankBust: (total: string) => `La banca se pasa con ${total}`,
    points: (count: number) => count === 1 ? '1 punto' : `${count} puntos`,
    you: 'tú',
    yourCards: 'Tus cartas',
    yourTotal: (total: string) => `Llevas ${total}`,
    chance: (percent: number) => `Si pides, te pasas con un ${percent} % de probabilidad.`,
    hit: 'Pedir carta',
    stand: 'Plantarse',
    yourTurn: 'Te toca: pide carta o plántate.',
    turnOf: (name: string) => `Turno de ${name}`,
    standing: 'plantado',
    bust: 'se pasa',
    hidden: 'carta tapada',
    outcomes: { lost: 'pierde', won: 'gana (+1)', 'seven-and-half': 'siete y medio (+2)' } satisfies Record<SieteOutcome, string>,
    handEnded: (number: number) => `Fin de la mano ${number}`,
    nextHand: 'Siguiente mano',
    winner: (names: string) => `¡${names} gana la partida!`,
    winners: (names: string) => `¡Empate! Ganan ${names}.`,
    and: ' y ',
  },
  en: {
    title: 'Seven and a half',
    half: 'and a half',
    hand: (number: number, total: number) => `Hand ${number} of ${total}`,
    bank: 'Bank',
    bankTotal: (total: string) => `The bank has ${total}`,
    bankBust: (total: string) => `The bank goes bust with ${total}`,
    points: (count: number) => count === 1 ? '1 point' : `${count} points`,
    you: 'you',
    yourCards: 'Your cards',
    yourTotal: (total: string) => `You have ${total}`,
    chance: (percent: number) => `If you hit, there is a ${percent}% chance of going bust.`,
    hit: 'Hit',
    stand: 'Stand',
    yourTurn: 'Your turn: hit or stand.',
    turnOf: (name: string) => `${name}'s turn`,
    standing: 'stands',
    bust: 'bust',
    hidden: 'face-down card',
    outcomes: { lost: 'loses', won: 'wins (+1)', 'seven-and-half': 'seven and a half (+2)' } satisfies Record<SieteOutcome, string>,
    handEnded: (number: number) => `End of hand ${number}`,
    nextHand: 'Next hand',
    winner: (names: string) => `${names} wins the match!`,
    winners: (names: string) => `A tie! ${names} win.`,
    and: ' and ',
  },
  it: {
    title: 'Sette e mezzo',
    half: 'e mezzo',
    hand: (number: number, total: number) => `Mano ${number} di ${total}`,
    bank: 'Banco',
    bankTotal: (total: string) => `Il banco ha ${total}`,
    bankBust: (total: string) => `Il banco sballa con ${total}`,
    points: (count: number) => count === 1 ? '1 punto' : `${count} punti`,
    you: 'tu',
    yourCards: 'Le tue carte',
    yourTotal: (total: string) => `Hai ${total}`,
    chance: (percent: number) => `Se chiedi carta, sballi con una probabilità del ${percent} %.`,
    hit: 'Carta',
    stand: 'Stai',
    yourTurn: 'Tocca a te: chiedi carta o stai.',
    turnOf: (name: string) => `Turno di ${name}`,
    standing: 'sta',
    bust: 'sballa',
    hidden: 'carta coperta',
    outcomes: { lost: 'perde', won: 'vince (+1)', 'seven-and-half': 'sette e mezzo (+2)' } satisfies Record<SieteOutcome, string>,
    handEnded: (number: number) => `Fine della mano ${number}`,
    nextHand: 'Mano successiva',
    winner: (names: string) => `${names} vince la partita!`,
    winners: (names: string) => `Pareggio! Vincono ${names}.`,
    and: ' e ',
  },
  eu: {
    title: 'Zazpi eta erdi',
    half: 'eta erdi',
    hand: (number: number, total: number) => `${number}. eskua (${total}etik)`,
    bank: 'Banka',
    bankTotal: (total: string) => `Bankak ${total} ditu`,
    bankBust: (total: string) => `Banka pasatu egin da ${total}rekin`,
    points: (count: number) => `${count} puntu`,
    you: 'zu',
    yourCards: 'Zure kartak',
    yourTotal: (total: string) => `${total} dituzu`,
    chance: (percent: number) => `Karta eskatzen baduzu, % ${percent}eko probabilitatea duzu pasatzeko.`,
    hit: 'Eskatu karta',
    stand: 'Gelditu',
    yourTurn: 'Zure txanda: eskatu karta edo gelditu.',
    turnOf: (name: string) => `${name}(r)en txanda`,
    standing: 'geldituta',
    bust: 'pasatu da',
    hidden: 'karta estalia',
    outcomes: { lost: 'galdu du', won: 'irabazi du (+1)', 'seven-and-half': 'zazpi eta erdi (+2)' } satisfies Record<SieteOutcome, string>,
    handEnded: (number: number) => `${number}. eskuaren amaiera`,
    nextHand: 'Hurrengo eskua',
    winner: (names: string) => `${names}(e)k irabazi du partida!`,
    winners: (names: string) => `Berdinketa! ${names}(e)k irabazi dute.`,
    and: ' eta ',
  },
} as const

type Props = {
  view: SietePublicView
  hand: SieteCard[]
  meId: string
  language: Language
  pending?: boolean
  countdown?: number | null
  onHit: () => void
  onStand: () => void
  onNextHand: () => void
  label: string
  actions?: ReactNode
  top?: ReactNode
}

const Card = ({ card, language }: { card: SieteCard; language: Language }) => (
  <span className={`dc-card suit-${card.suit}`} role="img" aria-label={cardName(card, language)}><SpanishCardFace card={card} /></span>
)

/** Mesa del Siete y medio: la banca, los jugadores con sus cartas a la vista y las de quien mira. */
export function SieteTable({ view, hand, meId, language, pending = false, countdown = null, onHit, onStand, onNextHand, label, actions, top }: Props) {
  const t = sieteCopy[language]
  const total = (halves: number) => formatHalves(halves, t.half)
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  const myTurn = view.phase === 'playing' && view.activePlayerId === meId
  const bankTotal = handTotal(view.bank)
  const winners = view.winners.map(nameOf).join(t.and)

  return (
    <div className="digital-room-panel brisca-table">
      {top}
      <div className="brisca-head">
        <div>
          <p className="eyebrow">{t.title} · {label}</p>
          <h1>{t.hand(view.hand, view.variants.hands)}</h1>
          <VariantsSummary game="sieteymedio" variants={view.variants} language={language} />
        </div>
      </div>

      <section className="brisca-felt siete-bank" aria-label={t.bank}>
        <h2>{t.bank}</h2>
        <div className="siete-cards">{view.bank.map((card) => <Card key={card.id} card={card} language={language} />)}</div>
        <p className="brisca-note">{bankTotal > 15 ? t.bankBust(total(bankTotal)) : t.bankTotal(total(bankTotal))}</p>
      </section>

      <ol className="brisca-seats siete-seats">
        {view.seats.map((seat) => {
          const active = view.phase === 'playing' && view.activePlayerId === seat.id
          const shown = view.shown[seat.id] ?? []
          const outcome = view.phase !== 'playing' ? view.lastHand?.outcomes[seat.id] : undefined
          const status = outcome ? t.outcomes[outcome] : handTotal(shown) > 15 ? t.bust : view.done.includes(seat.id) ? t.standing : null
          return (
            <li key={seat.id} className={`brisca-seat${active ? ' is-active' : ''}${seat.id === meId ? ' is-me' : ''}`}>
              <strong>{seat.name}{seat.id === meId && ` (${t.you})`}</strong>
              <div className="siete-cards is-small">
                {view.hidden[seat.id] > 0 && <span className="dc-card" role="img" aria-label={t.hidden}><CardBack /></span>}
                {shown.map((card) => <Card key={card.id} card={card} language={language} />)}
              </div>
              <small>{t.points(view.scores[seat.id] ?? 0)}{status && ` · ${status}`}</small>
              {active && <TurnCountdown left={countdown} language={language} />}
            </li>
          )
        })}
      </ol>

      {view.phase === 'playing' && (
        <p className={`dc-status${myTurn ? ' is-my-turn' : ''}`} role="status">{myTurn ? t.yourTurn : t.turnOf(nameOf(view.activePlayerId))}</p>
      )}

      {hand.length > 0 && (
        <section className="brisca-hand" aria-label={t.yourCards}>
          <h2>{t.yourCards} · {t.yourTotal(total(handTotal(hand)))}</h2>
          <div className="brisca-hand-cards">{hand.map((card) => <Card key={card.id} card={card} language={language} />)}</div>
          {myTurn && (
            <>
              <p className="brisca-note">{t.chance(Math.round(bustChance(view, hand) * 100))}</p>
              <div className="dc-actions">
                <button className="button primary" type="button" disabled={pending || view.deckCount === 0} onClick={onHit}>{t.hit}</button>
                <button className="button secondary" type="button" disabled={pending} onClick={onStand}>{t.stand}</button>
              </div>
            </>
          )}
        </section>
      )}

      {view.phase !== 'playing' && view.lastHand && (
        <section className="brisca-result" aria-live="polite">
          <h2>{view.phase === 'finished' ? (view.winners.length === 1 ? t.winner(winners) : t.winners(winners)) : t.handEnded(view.hand)}</h2>
          <p>{view.lastHand.bank > 15 ? t.bankBust(total(view.lastHand.bank)) : t.bankTotal(total(view.lastHand.bank))}</p>
          {view.phase === 'hand-ended' && <button className="button primary" type="button" disabled={pending} onClick={onNextHand}>{t.nextHand}</button>}
        </section>
      )}

      {actions && <div className="dc-actions">{actions}</div>}
    </div>
  )
}
