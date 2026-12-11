import { useEffect, useState, type ReactNode } from 'react'
import { canPlayOcho, OCHO_WILD_RANK, type OchoPublicView } from '../domain/ocho'
import { POKER_SUITS, type PokerCard, type PokerSuit } from '../domain/pokerCards'
import { americanCardName, americanSuitName, AmericanCardFace, SUIT_GLYPHS } from './AmericanCard'
import type { Language } from './language'
import { CardBack } from './SpanishCard'

export const ochoCopy = {
  es: { title: 'Ocho loco', hand: (n: number, target: number) => `Mano ${n} · hasta ${target} puntos`, yourCards: 'Tus cartas', draw: 'Robar', stockLeft: (n: number) => `Mazo: ${n}`, suitNow: 'Palo en vigor', yourTurn: 'Te toca: juega una carta del palo o número de la mesa, o un 8.', mustDraw: 'No tienes carta que jugar: roba.', turnOf: (name: string) => `Turno de ${name}`, you: 'tú', cards: (n: number) => `${n} cartas`, chooseSuit: 'Elige el palo para el 8', next: 'Siguiente mano', handWon: (name: string) => `${name} se queda sin cartas`, blocked: (name: string) => `Mano bloqueada: gana ${name}`, points: (n: number) => `+${n}`, winner: (name: string) => `¡${name} gana la partida!`, winners: (name: string) => `¡Empate! Ganan ${name}.`, and: ' y ', invalidPlay: (suit: string, rank: string) => `Esa carta no es del palo en vigor (${suit}) ni del número de la mesa (${rank}), y no es un 8.` },
  en: { title: 'Crazy Eights', hand: (n: number, target: number) => `Hand ${n} · up to ${target} points`, yourCards: 'Your cards', draw: 'Draw', stockLeft: (n: number) => `Stock: ${n}`, suitNow: 'Current suit', yourTurn: 'Your turn: play a card of the suit or rank on the table, or an 8.', mustDraw: 'You have nothing to play: draw.', turnOf: (name: string) => `${name}'s turn`, you: 'you', cards: (n: number) => `${n} cards`, chooseSuit: 'Choose the suit for the 8', next: 'Next hand', handWon: (name: string) => `${name} is out of cards`, blocked: (name: string) => `Blocked hand: ${name} wins`, points: (n: number) => `+${n}`, winner: (name: string) => `${name} wins the match!`, winners: (name: string) => `A tie! ${name} win.`, and: ' and ', invalidPlay: (suit: string, rank: string) => `That card is neither the current suit (${suit}) nor the table's rank (${rank}), and it is not an 8.` },
  it: { title: 'Otto matto', hand: (n: number, target: number) => `Mano ${n} · fino a ${target} punti`, yourCards: 'Le tue carte', draw: 'Pesca', stockLeft: (n: number) => `Mazzo: ${n}`, suitNow: 'Seme in vigore', yourTurn: 'Tocca a te: gioca una carta dello stesso seme o numero, o un 8.', mustDraw: 'Non hai carte da giocare: pesca.', turnOf: (name: string) => `Tocca a ${name}`, you: 'tu', cards: (n: number) => `${n} carte`, chooseSuit: 'Scegli il seme per l’8', next: 'Mano successiva', handWon: (name: string) => `${name} finisce le carte`, blocked: (name: string) => `Mano bloccata: vince ${name}`, points: (n: number) => `+${n}`, winner: (name: string) => `${name} vince la partita!`, winners: (name: string) => `Pareggio! Vincono ${name}.`, and: ' e ', invalidPlay: (suit: string, rank: string) => `Quella carta non è del seme in vigore (${suit}) né dello stesso numero (${rank}), e non è un 8.` },
  eu: { title: 'Zortzi eroa', hand: (n: number, target: number) => `${n}. eskua · ${target} punturaino`, yourCards: 'Zure kartak', draw: 'Hartu', stockLeft: (n: number) => `Mazoa: ${n}`, suitNow: 'Indarrean dagoen pala', yourTurn: 'Zure txanda: jokatu mahaiko palu edo zenbakiko karta bat, edo 8 bat.', mustDraw: 'Ez daukazu jokatzeko kartarik: hartu.', turnOf: (name: string) => `${name}(r)en txanda`, you: 'zu', cards: (n: number) => `${n} karta`, chooseSuit: 'Aukeratu 8aren palua', next: 'Hurrengo eskua', handWon: (name: string) => `${name} kartarik gabe geratu da`, blocked: (name: string) => `Esku blokeatua: ${name}(e)k irabazi du`, points: (n: number) => `+${n}`, winner: (name: string) => `${name}(e)k partida irabazi du`, winners: (name: string) => `Berdinketa! ${name}(e)k irabazi dute.`, and: ' eta ', invalidPlay: (suit: string, rank: string) => `Karta hori ez da indarrean dagoen palukoa (${suit}) ez mahaiko zenbaki berekoa (${rank}), eta ez da 8a.` },
} as const

type Props = { view: OchoPublicView; hand: PokerCard[] | undefined; meId: string; language: Language; pending?: boolean; onPlay: (cardId: string, suit?: PokerSuit) => void; onDraw: () => void; onNextHand: () => void; label: string; actions?: ReactNode; top?: ReactNode }

export function OchoTable({ view, hand = [], meId, language, pending = false, onPlay, onDraw, onNextHand, label, actions, top }: Props) {
  const t = ochoCopy[language]
  const [choosing, setChoosing] = useState<string | null>(null)
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  const myTurn = view.phase === 'playing' && view.activePlayerId === meId
  const [reason, setReason] = useState<string | null>(null)
  useEffect(() => { setReason(null) }, [view.activePlayerId, view.top.id])
  const playable = (card: PokerCard) => myTurn && !pending && canPlayOcho(card, view.top, view.suit)
  const canPlay = myTurn && hand.some((card) => canPlayOcho(card, view.top, view.suit))
  const winners = view.winners.map(nameOf).join(t.and)
  const rankLabel = view.top.rank === 14 ? 'A' : view.top.rank === 11 ? 'J' : view.top.rank === 12 ? 'Q' : view.top.rank === 13 ? 'K' : String(view.top.rank)
  const play = (card: PokerCard) => {
    if (myTurn && !pending && !canPlayOcho(card, view.top, view.suit)) { setReason(t.invalidPlay(americanSuitName(view.suit, language), rankLabel)); return }
    setReason(null)
    if (card.rank === OCHO_WILD_RANK) setChoosing(card.id); else onPlay(card.id)
  }
  return <div className="digital-room-panel brisca-table">
    <div className="brisca-head"><div><p className="eyebrow">{t.title} · {label}</p><h1>{t.hand(view.hand, view.target)}</h1></div></div>
    {top}
    <section className="brisca-felt" aria-label={t.title}>
      <div className="siete-cards"><span className="dc-card pk-card" role="img" aria-label={americanCardName(view.top, language)}><AmericanCardFace card={view.top} /></span>{view.stockCount > 0 && <span className="dc-card"><CardBack /></span>}</div>
      <p className="brisca-note">{t.stockLeft(view.stockCount)} · {t.suitNow}: <strong aria-label={americanSuitName(view.suit, language)}>{SUIT_GLYPHS[view.suit]}</strong></p>
    </section>
    <ol className="brisca-seats">{view.seats.map((seat) => <li key={seat.id} className={`brisca-seat${view.phase === 'playing' && view.activePlayerId === seat.id ? ' is-active' : ''}${seat.id === meId ? ' is-me' : ''}`}><strong>{seat.name}{seat.id === meId && ` (${t.you})`}</strong><small>{t.cards(view.counts[seat.id] ?? 0)} · {view.scores[seat.id] ?? 0}{view.lastHand && view.phase !== 'playing' ? ` (${t.points(view.lastHand.points[seat.id] ?? 0)})` : ''}</small></li>)}</ol>
    {view.phase === 'playing' && <p className={`dc-status${myTurn ? ' is-my-turn' : ''}`} role="status">{myTurn ? (canPlay ? t.yourTurn : t.mustDraw) : t.turnOf(nameOf(view.activePlayerId))}</p>}
    {hand.length > 0 && <section className="brisca-hand" aria-label={t.yourCards}><h2>{t.yourCards}</h2><div className="brisca-hand-cards">{hand.map((card) => <button key={card.id} className={`dc-card pk-card${myTurn && !playable(card) ? ' is-muted' : ''}`} type="button" disabled={!myTurn || pending} aria-label={americanCardName(card, language)} onClick={() => play(card)}><AmericanCardFace card={card} /></button>)}</div>
      {reason && <p className="dc-hint" role="status">{reason}</p>}
      {choosing && <fieldset className="variants-choice"><legend>{t.chooseSuit}</legend>{POKER_SUITS.map((suit) => {
        const red = suit === 'hearts' || suit === 'diamonds'
        return (
          <button key={suit} className="button secondary ocho-suit-choice" type="button" onClick={() => { onPlay(choosing, suit); setChoosing(null) }}>
            <span className="ocho-suit-glyph" aria-hidden="true" style={red ? { color: 'var(--suit-hearts, #e2574c)' } : undefined}>{SUIT_GLYPHS[suit]}</span>
            {americanSuitName(suit, language)}
          </button>
        )
      })}</fieldset>}
      {myTurn && !canPlay && <div className="dc-actions"><button className="button primary" type="button" disabled={pending} onClick={onDraw}>{t.draw}</button></div>}</section>}
    {view.phase !== 'playing' && view.lastHand && <section className="brisca-result" aria-live="polite"><h2>{view.phase === 'finished' ? (view.winners.length === 1 ? t.winner(winners) : t.winners(winners)) : (view.lastHand.blocked ? t.blocked(nameOf(view.lastHand.winnerId)) : t.handWon(nameOf(view.lastHand.winnerId)))}</h2>{view.phase === 'hand-ended' && <button className="button primary" type="button" onClick={onNextHand}>{t.next}</button>}</section>}
    {actions && <div className="dc-actions">{actions}</div>}
  </div>
}
