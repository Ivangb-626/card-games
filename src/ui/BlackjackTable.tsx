import type { ReactNode } from 'react'
import { handTotal, type BlackjackOutcome, type BlackjackPublicView } from '../domain/blackjack'
import type { PokerCard } from '../domain/pokerCards'
import { americanCardName, AmericanCardFace } from './AmericanCard'
import type { Language } from './language'
import { CardBack } from './SpanishCard'

export const blackjackCopy = {
  es: { title: 'Blackjack', hand: (n: number) => `Mano ${n} de 10`, dealer: 'Banca', yourCards: 'Tus cartas', hit: 'Pedir', stand: 'Plantarse', next: 'Siguiente mano', yourTurn: 'Te toca: pide carta o plántate.', turnOf: (name: string) => `Turno de ${name}`, hidden: 'carta tapada', you: 'tú', total: (n: number) => `Total ${n}`, outcomes: { lost: 'pierde', push: 'empate', won: 'gana (+1)', blackjack: 'blackjack (+2)' } satisfies Record<BlackjackOutcome, string>, winner: (name: string) => `¡${name} gana la partida!`, winners: (name: string) => `¡Empate! Ganan ${name}.`, and: ' y ' },
  en: { title: 'Blackjack', hand: (n: number) => `Hand ${n} of 10`, dealer: 'Dealer', yourCards: 'Your cards', hit: 'Hit', stand: 'Stand', next: 'Next hand', yourTurn: 'Your turn: hit or stand.', turnOf: (name: string) => `${name}'s turn`, hidden: 'face-down card', you: 'you', total: (n: number) => `Total ${n}`, outcomes: { lost: 'loses', push: 'push', won: 'wins (+1)', blackjack: 'blackjack (+2)' } satisfies Record<BlackjackOutcome, string>, winner: (name: string) => `${name} wins the match!`, winners: (name: string) => `A tie! ${name} win.`, and: ' and ' },
  it: { title: 'Blackjack', hand: (n: number) => `Mano ${n} di 10`, dealer: 'Banco', yourCards: 'Le tue carte', hit: 'Carta', stand: 'Stai', next: 'Mano successiva', yourTurn: 'Tocca a te: carta o stai.', turnOf: (name: string) => `Tocca a ${name}`, hidden: 'carta coperta', you: 'tu', total: (n: number) => `Totale ${n}`, outcomes: { lost: 'perde', push: 'pareggio', won: 'vince (+1)', blackjack: 'blackjack (+2)' } satisfies Record<BlackjackOutcome, string>, winner: (name: string) => `${name} vince la partita!`, winners: (name: string) => `Pareggio! Vincono ${name}.`, and: ' e ' },
  eu: { title: 'Blackjack', hand: (n: number) => `10etik ${n}. eskua`, dealer: 'Banka', yourCards: 'Zure kartak', hit: 'Eskatu', stand: 'Gelditu', next: 'Hurrengo eskua', yourTurn: 'Zure txanda: eskatu edo gelditu.', turnOf: (name: string) => `${name}(r)en txanda`, hidden: 'karta estalia', you: 'zu', total: (n: number) => `Guztira ${n}`, outcomes: { lost: 'galdu', push: 'berdinketa', won: 'irabazi (+1)', blackjack: 'blackjack (+2)' } satisfies Record<BlackjackOutcome, string>, winner: (name: string) => `${name}(e)k partida irabazi du`, winners: (name: string) => `Berdinketa! ${name}(e)k irabazi dute.`, and: ' eta ' },
} as const
const copy = blackjackCopy

type Props = { view: BlackjackPublicView; hand: PokerCard[]; meId: string; language: Language; onHit: () => void; onStand: () => void; onNextHand: () => void; label: string; actions?: ReactNode; top?: ReactNode }
const Card = ({ card, language }: { card: PokerCard; language: Language }) => <span className="dc-card pk-card" role="img" aria-label={americanCardName(card, language)}><AmericanCardFace card={card} /></span>

export function BlackjackTable({ view, hand, meId, language, onHit, onStand, onNextHand, label, actions, top }: Props) {
  const t = copy[language]
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  const myTurn = view.phase === 'playing' && view.activePlayerId === meId
  const winners = view.winners.map(nameOf).join(t.and)
  return <div className="digital-room-panel brisca-table">
    <div className="brisca-head"><div><p className="eyebrow">{t.title} · {label}</p><h1>{t.hand(view.hand)}</h1></div></div>
    {top}
    <section className="brisca-felt siete-bank" aria-label={t.dealer}>
      <h2>{t.dealer}</h2><div className="siete-cards">{view.dealerHidden > 0 && <span className="dc-card"><CardBack /> </span>}{view.dealerShown.map((card) => <Card key={card.id} card={card} language={language} />)}</div>
      {view.phase !== 'playing' && <p className="brisca-note">{t.total(view.lastHand?.dealerTotal ?? 0)}</p>}
    </section>
    <ol className="brisca-seats siete-seats">{view.seats.map((seat) => {
      const active = view.phase === 'playing' && view.activePlayerId === seat.id
      const cards = view.shown[seat.id] ?? []
      const outcome = view.phase !== 'playing' ? view.lastHand?.outcomes[seat.id] : undefined
      return <li key={seat.id} className={`brisca-seat${active ? ' is-active' : ''}${seat.id === meId ? ' is-me' : ''}`}><strong>{seat.name}{seat.id === meId && ` (${t.you})`}</strong><div className="siete-cards is-small">{cards.map((card) => <Card key={card.id} card={card} language={language} />)}</div><small>{outcome ? t.outcomes[outcome] : (view.phase === 'playing' ? '' : t.total(view.lastHand?.totals[seat.id] ?? 0))}</small></li>
    })}</ol>
    {view.phase === 'playing' && <p className={`dc-status${myTurn ? ' is-my-turn' : ''}`} role="status">{myTurn ? t.yourTurn : t.turnOf(nameOf(view.activePlayerId))}</p>}
    {hand.length > 0 && <section className="brisca-hand" aria-label={t.yourCards}><h2>{t.yourCards} · {t.total(handTotal(hand))}</h2><div className="brisca-hand-cards">{hand.map((card) => <Card key={card.id} card={card} language={language} />)}</div>{myTurn && <div className="dc-actions"><button className="button primary" type="button" onClick={onHit}>{t.hit}</button><button className="button secondary" type="button" onClick={onStand}>{t.stand}</button></div>}</section>}
    {view.phase !== 'playing' && <section className="brisca-result" aria-live="polite"><h2>{view.phase === 'finished' ? (view.winners.length === 1 ? t.winner(winners) : t.winners(winners)) : t.hand(view.hand)}</h2>{view.phase === 'hand-ended' && <button className="button primary" type="button" onClick={onNextHand}>{t.next}</button>}</section>}
    {actions && <div className="dc-actions">{actions}</div>}
  </div>
}
