import { useEffect, useState, type ReactNode } from 'react'
import type { SpanishSuit } from '../domain/chinchon'
import { CINQUILLO_SUITS, legalCinquilloCards, lineCards, type CinquilloCard, type CinquilloPublicView } from '../domain/cinquillo'
import { briscaSuitName } from './BriscaTable'
import { cardName } from './DigitalChinchonRoom'
import type { Language } from './language'
import { SpanishCardFace, SuitIcon } from './SpanishCard'
import { TurnCountdown } from './TurnCountdown'
import { VariantsSummary } from './VariantsPanel'

export const cinquilloCopy = {
  es: {
    title: 'Cinquillo',
    hand: (number: number) => `Mano ${number}`,
    target: (points: number) => `hasta ${points} puntos`,
    points: 'Puntos (menos es mejor)',
    table: 'Mesa',
    closed: 'Sin abrir: se abre con el 5',
    yourTurn: 'Te toca: pon una carta.',
    mustPass: 'No tienes ninguna carta que poner: pasa.',
    turnOf: (name: string) => `Turno de ${name}`,
    yourCards: 'Tus cartas',
    cards: (count: number) => count === 1 ? '1 carta' : `${count} cartas`,
    score: (points: number) => points === 1 ? '1 punto' : `${points} puntos`,
    you: 'tú',
    pass: 'Pasar',
    lastPlay: (name: string, card: string) => `${name} pone ${card}.`,
    lastPass: (name: string) => `${name} pasa.`,
    handEnded: (number: number, name: string) => `Fin de la mano ${number}: ${name} se queda sin cartas`,
    left: (name: string, cards: number, total: number) => `${name}: +${cards} (total ${total})`,
    nextHand: 'Siguiente mano',
    winner: (name: string) => `¡${name} gana la partida!`,
    invalidPlay: 'Esa carta no se puede poner: su fila todavía está cerrada (hace falta el 5 de ese palo) o no continúa ninguno de los dos extremos abiertos.',
  },
  en: {
    title: 'Cinquillo',
    hand: (number: number) => `Hand ${number}`,
    target: (points: number) => `up to ${points} points`,
    points: 'Points (fewer is better)',
    table: 'Table',
    closed: 'Not open yet: opens with the 5',
    yourTurn: 'Your turn: place a card.',
    mustPass: 'You have no card to place: pass.',
    turnOf: (name: string) => `${name}'s turn`,
    yourCards: 'Your cards',
    cards: (count: number) => count === 1 ? '1 card' : `${count} cards`,
    score: (points: number) => points === 1 ? '1 point' : `${points} points`,
    you: 'you',
    pass: 'Pass',
    lastPlay: (name: string, card: string) => `${name} places ${card}.`,
    lastPass: (name: string) => `${name} passes.`,
    handEnded: (number: number, name: string) => `End of hand ${number}: ${name} is out of cards`,
    left: (name: string, cards: number, total: number) => `${name}: +${cards} (total ${total})`,
    nextHand: 'Next hand',
    winner: (name: string) => `${name} wins the match!`,
    invalidPlay: 'That card cannot be placed: its row is still closed (it needs the 5 of that suit) or it does not continue either open end.',
  },
  it: {
    title: 'Cinquillo',
    hand: (number: number) => `Mano ${number}`,
    target: (points: number) => `fino a ${points} punti`,
    points: 'Punti (meno è meglio)',
    table: 'Tavolo',
    closed: 'Non ancora aperto: si apre con il 5',
    yourTurn: 'Tocca a te: metti una carta.',
    mustPass: 'Non hai nessuna carta da mettere: passa.',
    turnOf: (name: string) => `Turno di ${name}`,
    yourCards: 'Le tue carte',
    cards: (count: number) => count === 1 ? '1 carta' : `${count} carte`,
    score: (points: number) => points === 1 ? '1 punto' : `${points} punti`,
    you: 'tu',
    pass: 'Passa',
    lastPlay: (name: string, card: string) => `${name} mette ${card}.`,
    lastPass: (name: string) => `${name} passa.`,
    handEnded: (number: number, name: string) => `Fine della mano ${number}: ${name} resta senza carte`,
    left: (name: string, cards: number, total: number) => `${name}: +${cards} (totale ${total})`,
    nextHand: 'Mano successiva',
    winner: (name: string) => `${name} vince la partita!`,
    invalidPlay: 'Quella carta non si può mettere: la sua fila è ancora chiusa (serve il 5 di quel seme) o non continua nessuno dei due estremi aperti.',
  },
  eu: {
    title: 'Cinquillo',
    hand: (number: number) => `${number}. eskua`,
    target: (points: number) => `${points} puntura arte`,
    points: 'Puntuak (gutxiago hobe)',
    table: 'Mahaia',
    closed: 'Ireki gabe: 5arekin irekitzen da',
    yourTurn: 'Zure txanda: jarri karta bat.',
    mustPass: 'Ez duzu jartzeko kartarik: pasatu.',
    turnOf: (name: string) => `${name}(r)en txanda`,
    yourCards: 'Zure kartak',
    cards: (count: number) => `${count} karta`,
    score: (points: number) => `${points} puntu`,
    you: 'zu',
    pass: 'Pasatu',
    lastPlay: (name: string, card: string) => `${name}(e)k ${card} jarri du.`,
    lastPass: (name: string) => `${name}(e)k pasatu du.`,
    handEnded: (number: number, name: string) => `${number}. eskuaren amaiera: ${name} kartarik gabe geratu da`,
    left: (name: string, cards: number, total: number) => `${name}: +${cards} (guztira ${total})`,
    nextHand: 'Hurrengo eskua',
    winner: (name: string) => `${name}(e)k irabazi du partida!`,
    invalidPlay: 'Karta hori ezin da jarri: bere lerroa itxita dago oraindik (palu horretako 5a behar da) edo ez du irekitako bi muturretako bat ere jarraitzen.',
  },
} as const

type Props = {
  view: CinquilloPublicView
  hand: CinquilloCard[]
  meId: string
  language: Language
  pending?: boolean
  countdown?: number | null
  onPlay: (cardId: string) => void
  onPass: () => void
  onNextHand: () => void
  label: string
  actions?: ReactNode
  top?: ReactNode
}

/** Mesa del Cinquillo: puntos, las cuatro líneas de palos, la última jugada y las cartas de quien mira. */
export function CinquilloTable({ view, hand, meId, language, pending = false, countdown = null, onPlay, onPass, onNextHand, label, actions, top }: Props) {
  const t = cinquilloCopy[language]
  const [reason, setReason] = useState<string | null>(null)
  useEffect(() => { setReason(null) }, [view.activePlayerId, view.table])
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  const myTurn = view.phase === 'playing' && view.activePlayerId === meId
  const legal = new Set(legalCinquilloCards(hand, view.table).map((card) => card.id))
  const move = view.lastMove

  return (
    <div className="digital-room-panel brisca-table">
      {top}
      <div className="brisca-head">
        <div>
          <p className="eyebrow">{t.title} · {label}</p>
          <h1>{t.hand(view.hand)} <small>· {t.target(view.variants.target)}</small></h1>
          <VariantsSummary game="cinquillo" variants={view.variants} language={language} />
        </div>
      </div>

      <ol className="brisca-seats" aria-label={t.points}>
        {view.seats.map((seat) => {
          const active = view.phase === 'playing' && view.activePlayerId === seat.id
          return (
            <li key={seat.id} className={`brisca-seat${active ? ' is-active' : ''}${seat.id === meId ? ' is-me' : ''}`}>
              <strong>{seat.name}{seat.id === meId && ` (${t.you})`}</strong>
              <small>{t.cards(view.handCounts[seat.id] ?? 0)} · {t.score(view.scores[seat.id] ?? 0)}</small>
              {active && <TurnCountdown left={countdown} language={language} />}
            </li>
          )
        })}
      </ol>

      <section className="brisca-felt cinquillo-felt" aria-label={t.table}>
        {CINQUILLO_SUITS.map((suit: SpanishSuit) => {
          const line = lineCards(view.table, suit)
          return (
            <div className="cinquillo-line" key={suit}>
              <span className="cinquillo-suit" title={briscaSuitName(suit, language)}><SuitIcon suit={suit} /><span className="sr-only">{briscaSuitName(suit, language)}</span></span>
              {line.length === 0 ? <p className="brisca-note">{t.closed}</p> : (
                <div className="cinquillo-cards">
                  {line.map((card) => (
                    <span key={card.id} className={`dc-card suit-${card.suit}`} role="img" aria-label={cardName(card, language)}><SpanishCardFace card={card} /></span>
                  ))}
                </div>
              )}
            </div>
          )
        })}
        {move && (
          <p className="brisca-last" aria-live="polite">{move.card ? t.lastPlay(nameOf(move.playerId), cardName(move.card, language)) : t.lastPass(nameOf(move.playerId))}</p>
        )}
      </section>

      {view.phase === 'playing' && (
        <p className={`dc-status${myTurn ? ' is-my-turn' : ''}`} role="status">
          {myTurn ? (legal.size > 0 ? t.yourTurn : t.mustPass) : t.turnOf(nameOf(view.activePlayerId))}
        </p>
      )}

      {hand.length > 0 && (
        <section className="brisca-hand" aria-label={t.yourCards}>
          <h2>{t.yourCards}</h2>
          <div className="brisca-hand-cards">
            {hand.map((card) => (
              <button
                key={card.id}
                className={`dc-card suit-${card.suit}${myTurn && !legal.has(card.id) ? ' is-muted' : ''}`}
                type="button"
                disabled={!myTurn || pending}
                aria-label={cardName(card, language)}
                onClick={() => { if (!legal.has(card.id)) { setReason(t.invalidPlay); return } setReason(null); onPlay(card.id) }}
              >
                <SpanishCardFace card={card} />
              </button>
            ))}
          </div>
          {reason && <p className="dc-hint" role="status">{reason}</p>}
          {myTurn && legal.size === 0 && <button className="button primary" type="button" disabled={pending} onClick={onPass}>{t.pass}</button>}
        </section>
      )}

      {view.phase !== 'playing' && view.lastHand && (
        <section className="brisca-result" aria-live="polite">
          <h2>{view.phase === 'finished' && view.winner ? t.winner(nameOf(view.winner)) : t.handEnded(view.hand, nameOf(view.lastHand.winnerId))}</h2>
          <ul>
            {view.seats.map((seat) => (
              <li key={seat.id} className={seat.id === (view.winner ?? view.lastHand?.winnerId) ? 'is-winner' : undefined}>
                <strong>{t.left(seat.name, view.lastHand?.cardsLeft[seat.id] ?? 0, view.scores[seat.id] ?? 0)}</strong>
              </li>
            ))}
          </ul>
          {view.phase === 'hand-ended' && <button className="button primary" type="button" disabled={pending} onClick={onNextHand}>{t.nextHand}</button>}
        </section>
      )}

      {actions && <div className="dc-actions">{actions}</div>}
    </div>
  )
}
