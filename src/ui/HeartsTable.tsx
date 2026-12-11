import { useEffect, useState, type ReactNode } from 'react'
import { HEARTS_PASS_COUNT, legalHeartsCards, type HeartsPublicView } from '../domain/hearts'
import type { PokerCard } from '../domain/pokerCards'
import { americanCardName, AmericanCardFace } from './AmericanCard'
import type { Language } from './language'

export const heartsCopy = {
  es: { title: 'Corazones', hand: (n: number, target: number) => `Mano ${n} · hasta ${target} puntos`, yourCards: 'Tus cartas', direction: { left: 'Pasa 3 cartas a tu izquierda', right: 'Pasa 3 cartas a tu derecha', across: 'Pasa 3 cartas al jugador de enfrente', none: 'Esta mano no se pasan cartas' }, passPrompt: `Elige ${HEARTS_PASS_COUNT} cartas para pasar.`, pass: 'Pasar cartas', passed: 'Ya has pasado tus cartas: esperando a los demás.', waitPass: (name: string) => `Esperando a que ${name} elija sus cartas`, yourTurn: 'Te toca: juega una carta.', turnOf: (name: string) => `Turno de ${name}`, you: 'tú', cards: (n: number) => `${n} cartas`, broken: 'Corazones rotos', unbroken: 'Corazones sin romper', lastTrick: (name: string) => `Última baza: ${name}`, points: (n: number) => `+${n}`, next: 'Siguiente mano', moon: (name: string) => `¡${name} dispara a la luna! Los demás suman 26.`, handEnded: 'Fin de la mano', winner: (name: string) => `¡${name} gana la partida!`, winners: (name: string) => `¡Empate! Ganan ${name}.`, and: ' y ', trick: 'Baza en la mesa', taken: (n: number) => `${n} pts`, invalidPlay: 'Esa carta no se puede jugar ahora: si tienes cartas del palo que abrió la baza, tienes que jugar una de ellas; si no, no puedes abrir con un corazón hasta que se hayan roto.' },
  en: { title: 'Hearts', hand: (n: number, target: number) => `Hand ${n} · up to ${target} points`, yourCards: 'Your cards', direction: { left: 'Pass 3 cards to your left', right: 'Pass 3 cards to your right', across: 'Pass 3 cards across', none: 'No passing this hand' }, passPrompt: `Choose ${HEARTS_PASS_COUNT} cards to pass.`, pass: 'Pass cards', passed: 'You have passed your cards: waiting for the others.', waitPass: (name: string) => `Waiting for ${name} to choose`, yourTurn: 'Your turn: play a card.', turnOf: (name: string) => `${name}'s turn`, you: 'you', cards: (n: number) => `${n} cards`, broken: 'Hearts broken', unbroken: 'Hearts not broken', lastTrick: (name: string) => `Last trick: ${name}`, points: (n: number) => `+${n}`, next: 'Next hand', moon: (name: string) => `${name} shoots the moon! Everyone else scores 26.`, handEnded: 'Hand over', winner: (name: string) => `${name} wins the match!`, winners: (name: string) => `A tie! ${name} win.`, and: ' and ', trick: 'Current trick', taken: (n: number) => `${n} pts`, invalidPlay: 'That card cannot be played now: if you hold a card of the suit that led the trick, you must play one of those; otherwise, you cannot lead with a heart until hearts are broken.' },
  it: { title: 'Cuori', hand: (n: number, target: number) => `Mano ${n} · fino a ${target} punti`, yourCards: 'Le tue carte', direction: { left: 'Passa 3 carte a sinistra', right: 'Passa 3 carte a destra', across: 'Passa 3 carte al giocatore di fronte', none: 'In questa mano non si passano carte' }, passPrompt: `Scegli ${HEARTS_PASS_COUNT} carte da passare.`, pass: 'Passa le carte', passed: 'Hai passato le carte: si aspettano gli altri.', waitPass: (name: string) => `In attesa che ${name} scelga`, yourTurn: 'Tocca a te: gioca una carta.', turnOf: (name: string) => `Tocca a ${name}`, you: 'tu', cards: (n: number) => `${n} carte`, broken: 'Cuori rotti', unbroken: 'Cuori non rotti', lastTrick: (name: string) => `Ultima presa: ${name}`, points: (n: number) => `+${n}`, next: 'Mano successiva', moon: (name: string) => `${name} spara alla luna! Gli altri fanno 26.`, handEnded: 'Fine della mano', winner: (name: string) => `${name} vince la partita!`, winners: (name: string) => `Pareggio! Vincono ${name}.`, and: ' e ', trick: 'Presa sul tavolo', taken: (n: number) => `${n} pt`, invalidPlay: 'Quella carta non si può giocare ora: se hai una carta del seme con cui è stata aperta la presa, devi giocarne una; altrimenti non puoi aprire con un cuore finché i cuori non sono rotti.' },
  eu: { title: 'Bihotzak', hand: (n: number, target: number) => `${n}. eskua · ${target} punturaino`, yourCards: 'Zure kartak', direction: { left: 'Pasatu 3 karta ezkerrera', right: 'Pasatu 3 karta eskuinera', across: 'Pasatu 3 karta aurrekoari', none: 'Esku honetan ez da kartarik pasatzen' }, passPrompt: `Aukeratu ${HEARTS_PASS_COUNT} karta pasatzeko.`, pass: 'Pasatu kartak', passed: 'Kartak pasatu dituzu: besteen zain.', waitPass: (name: string) => `${name}(r)en aukeraketaren zain`, yourTurn: 'Zure txanda: jokatu karta bat.', turnOf: (name: string) => `${name}(r)en txanda`, you: 'zu', cards: (n: number) => `${n} karta`, broken: 'Bihotzak hautsita', unbroken: 'Bihotzak hautsi gabe', lastTrick: (name: string) => `Azken baza: ${name}`, points: (n: number) => `+${n}`, next: 'Hurrengo eskua', moon: (name: string) => `${name}(e)k ilargira tiro egin du! Besteek 26 dituzte.`, handEnded: 'Eskuaren amaiera', winner: (name: string) => `${name}(e)k partida irabazi du`, winners: (name: string) => `Berdinketa! ${name}(e)k irabazi dute.`, and: ' eta ', trick: 'Mahaiko baza', taken: (n: number) => `${n} pt`, invalidPlay: 'Karta hori ezin da orain jokatu: baza irekitako paluko karta bat baduzu, horietako bat jokatu behar duzu; bestela, ezin duzu bihotz batekin ireki bihotzak hautsi arte.' },
} as const

type Props = { view: HeartsPublicView; hand: PokerCard[] | undefined; meId: string; language: Language; pending?: boolean; onPass: (cardIds: string[]) => void; onPlay: (cardId: string) => void; onNextHand: () => void; label: string; actions?: ReactNode; top?: ReactNode }

export function HeartsTable({ view, hand = [], meId, language, pending = false, onPass, onPlay, onNextHand, label, actions, top }: Props) {
  const t = heartsCopy[language]
  const [chosen, setChosen] = useState<string[]>([])
  const [reason, setReason] = useState<string | null>(null)
  useEffect(() => { setReason(null) }, [view.activePlayerId, view.trick.length])
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  const myTurn = (view.phase === 'playing' || view.phase === 'passing') && view.activePlayerId === meId
  const passing = view.phase === 'passing'
  const legal = new Set(view.phase === 'playing' && myTurn ? legalHeartsCards(hand, view.trick, view.tricksPlayed, view.heartsBroken).map((card) => card.id) : [])
  const winners = view.winners.map(nameOf).join(t.and)
  const toggle = (id: string) => setChosen((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < HEARTS_PASS_COUNT ? [...current, id] : current)
  const Card = ({ card, language: lang }: { card: PokerCard; language: Language }) => <span className="dc-card pk-card" role="img" aria-label={americanCardName(card, lang)}><AmericanCardFace card={card} /></span>
  return <div className="digital-room-panel brisca-table">
    <div className="brisca-head"><div><p className="eyebrow">{t.title} · {label}</p><h1>{t.hand(view.hand, view.target)}</h1></div></div>
    {top}
    <section className="brisca-felt" aria-label={t.trick}>
      {view.trick.length > 0 ? <div className="siete-cards">{view.trick.map((entry) => <figure key={entry.card.id}><Card card={entry.card} language={language} /><figcaption>{nameOf(entry.playerId)}</figcaption></figure>)}</div> : view.lastTrick && !passing && <p className="brisca-note">{t.lastTrick(nameOf(view.lastTrick.winnerId))}</p>}
      <p className="brisca-note">{view.heartsBroken ? t.broken : t.unbroken}{passing && ` · ${t.direction[view.direction]}`}</p>
    </section>
    <ol className="brisca-seats">{view.seats.map((seat) => <li key={seat.id} className={`brisca-seat${view.phase !== 'hand-ended' && view.phase !== 'finished' && view.activePlayerId === seat.id ? ' is-active' : ''}${seat.id === meId ? ' is-me' : ''}`}><strong>{seat.name}{seat.id === meId && ` (${t.you})`}</strong><small>{t.cards(view.counts[seat.id] ?? 0)} · {view.scores[seat.id] ?? 0} ({t.taken(view.taken[seat.id] ?? 0)}){view.lastHand && view.phase !== 'playing' && view.phase !== 'passing' ? ` ${t.points(view.lastHand.points[seat.id] ?? 0)}` : ''}</small></li>)}</ol>
    {passing && <p className={`dc-status${myTurn ? ' is-my-turn' : ''}`} role="status">{view.passed.includes(meId) ? t.passed : myTurn ? t.passPrompt : t.waitPass(nameOf(view.activePlayerId))}</p>}
    {view.phase === 'playing' && <p className={`dc-status${myTurn ? ' is-my-turn' : ''}`} role="status">{myTurn ? t.yourTurn : t.turnOf(nameOf(view.activePlayerId))}</p>}
    {hand.length > 0 && <section className="brisca-hand" aria-label={t.yourCards}><h2>{t.yourCards}</h2><div className="brisca-hand-cards">{hand.map((card) => {
      const selectable = passing ? myTurn && !view.passed.includes(meId) && !pending : legal.has(card.id) && !pending
      const clickDisabled = passing ? !selectable : !myTurn || pending
      const play = () => {
        if (passing) { toggle(card.id); return }
        if (!legal.has(card.id)) { setReason(t.invalidPlay); return }
        setReason(null)
        onPlay(card.id)
      }
      return <button key={card.id} className={`dc-card pk-card${chosen.includes(card.id) && passing ? ' is-selected' : ''}${(passing ? myTurn : view.phase === 'playing' && myTurn) && !selectable ? ' is-muted' : ''}`} type="button" disabled={clickDisabled} aria-pressed={passing ? chosen.includes(card.id) : undefined} aria-label={americanCardName(card, language)} onClick={play}><AmericanCardFace card={card} /></button>
    })}</div>
      {reason && <p className="dc-hint" role="status">{reason}</p>}
      {passing && myTurn && !view.passed.includes(meId) && <div className="dc-actions"><button className="button primary" type="button" disabled={pending || chosen.length !== HEARTS_PASS_COUNT} onClick={() => { onPass(chosen); setChosen([]) }}>{t.pass}</button></div>}</section>}
    {(view.phase === 'hand-ended' || view.phase === 'finished') && view.lastHand && <section className="brisca-result" aria-live="polite"><h2>{view.phase === 'finished' ? (view.winners.length === 1 ? t.winner(winners) : t.winners(winners)) : t.handEnded}</h2>{view.lastHand.moon && <p>{t.moon(nameOf(view.lastHand.moon))}</p>}{view.phase === 'hand-ended' && <button className="button primary" type="button" onClick={onNextHand}>{t.next}</button>}</section>}
    {actions && <div className="dc-actions">{actions}</div>}
  </div>
}
