import type { ReactNode } from 'react'
import { canSwapSevenWith, handsToWin, legalCardsFor, sideOf, type BriscaCard, type BriscaPublicView } from '../domain/brisca'
import { cardName } from './DigitalChinchonRoom'
import type { Language } from './language'
import { CardBack, SpanishCardFace, SuitIcon } from './SpanishCard'
import { TurnCountdown } from './TurnCountdown'
import { VariantsSummary } from './VariantsPanel'

const SUITS = {
  es: { oros: 'oros', copas: 'copas', espadas: 'espadas', bastos: 'bastos' },
  en: { oros: 'coins', copas: 'cups', espadas: 'swords', bastos: 'clubs' },
  it: { oros: 'denari', copas: 'coppe', espadas: 'spade', bastos: 'bastoni' },
  eu: { oros: 'urreak', copas: 'kopak', espadas: 'ezpatak', bastos: 'bastoiak' },
} as const

export const briscaCopy = {
  es: {
    title: 'Brisca',
    hand: (number: number) => `Mano ${number}`,
    bestOf: (count: number) => count === 1 ? 'a una mano' : `al mejor de ${count}`,
    trump: 'Triunfo',
    trumpOf: (suit: string) => `Triunfo: ${suit}`,
    deck: (count: number) => count === 1 ? 'Queda la de triunfo' : `Mazo · ${count}`,
    deckEmpty: 'Sin mazo',
    trick: 'Baza',
    lastTrick: (name: string) => `Última baza, para ${name}`,
    yourTurn: 'Te toca: juega una carta.',
    turnOf: (name: string) => `Turno de ${name}`,
    yourCards: 'Tus cartas',
    cards: (count: number) => count === 1 ? '1 carta' : `${count} cartas`,
    tricks: (count: number) => count === 1 ? '1 baza' : `${count} bazas`,
    you: 'tú',
    partner: 'Pareja',
    handsWon: 'Manos ganadas',
    swap: (card: string) => `Cambiar el 7 por la carta de triunfo (${card})`,
    mustFollow: 'Arrastre: solo puedes jugar las cartas resaltadas.',
    handEnded: (number: number) => `Fin de la mano ${number}`,
    handWinner: (name: string) => `Gana la mano ${name}.`,
    handTie: 'Empate: nadie gana la mano.',
    points: (count: number) => `${count} puntos`,
    nextHand: 'Siguiente mano',
    winner: (name: string) => `¡${name} gana la partida!`,
    and: ' y ',
  },
  en: {
    title: 'Brisca',
    hand: (number: number) => `Hand ${number}`,
    bestOf: (count: number) => count === 1 ? 'one hand' : `best of ${count}`,
    trump: 'Trump',
    trumpOf: (suit: string) => `Trump: ${suit}`,
    deck: (count: number) => count === 1 ? 'Only the trump card left' : `Deck · ${count}`,
    deckEmpty: 'No deck',
    trick: 'Trick',
    lastTrick: (name: string) => `Last trick, won by ${name}`,
    yourTurn: 'Your turn: play a card.',
    turnOf: (name: string) => `${name}'s turn`,
    yourCards: 'Your cards',
    cards: (count: number) => count === 1 ? '1 card' : `${count} cards`,
    tricks: (count: number) => count === 1 ? '1 trick' : `${count} tricks`,
    you: 'you',
    partner: 'Pair',
    handsWon: 'Hands won',
    swap: (card: string) => `Swap the 7 for the trump card (${card})`,
    mustFollow: 'Must follow: you can only play the highlighted cards.',
    handEnded: (number: number) => `End of hand ${number}`,
    handWinner: (name: string) => `${name} wins the hand.`,
    handTie: 'A draw: nobody wins the hand.',
    points: (count: number) => `${count} points`,
    nextHand: 'Next hand',
    winner: (name: string) => `${name} wins the match!`,
    and: ' and ',
  },
  it: {
    title: 'Briscola',
    hand: (number: number) => `Mano ${number}`,
    bestOf: (count: number) => count === 1 ? 'a una mano' : `al meglio di ${count}`,
    trump: 'Briscola',
    trumpOf: (suit: string) => `Briscola: ${suit}`,
    deck: (count: number) => count === 1 ? 'Resta la briscola' : `Mazzo · ${count}`,
    deckEmpty: 'Mazzo finito',
    trick: 'Presa',
    lastTrick: (name: string) => `Ultima presa, di ${name}`,
    yourTurn: 'Tocca a te: gioca una carta.',
    turnOf: (name: string) => `Turno di ${name}`,
    yourCards: 'Le tue carte',
    cards: (count: number) => count === 1 ? '1 carta' : `${count} carte`,
    tricks: (count: number) => count === 1 ? '1 presa' : `${count} prese`,
    you: 'tu',
    partner: 'Coppia',
    handsWon: 'Mani vinte',
    swap: (card: string) => `Cambia il 7 con la briscola scoperta (${card})`,
    mustFollow: 'Obbligo di rispondere: puoi giocare solo le carte evidenziate.',
    handEnded: (number: number) => `Fine della mano ${number}`,
    handWinner: (name: string) => `Vince la mano ${name}.`,
    handTie: 'Pareggio: nessuno vince la mano.',
    points: (count: number) => `${count} punti`,
    nextHand: 'Mano successiva',
    winner: (name: string) => `${name} vince la partita!`,
    and: ' e ',
  },
  eu: {
    title: 'Brisca',
    hand: (number: number) => `${number}. eskua`,
    bestOf: (count: number) => count === 1 ? 'esku batera' : `${count}etik onena`,
    trump: 'Triunfoa',
    trumpOf: (suit: string) => `Triunfoa: ${suit}`,
    deck: (count: number) => count === 1 ? 'Triunfo-karta bakarrik geratzen da' : `Sorta · ${count}`,
    deckEmpty: 'Sortarik gabe',
    trick: 'Baza',
    lastTrick: (name: string) => `Azken baza, ${name}(r)entzat`,
    yourTurn: 'Zure txanda: jokatu karta bat.',
    turnOf: (name: string) => `${name}(r)en txanda`,
    yourCards: 'Zure kartak',
    cards: (count: number) => `${count} karta`,
    tricks: (count: number) => `${count} baza`,
    you: 'zu',
    partner: 'Bikotea',
    handsWon: 'Irabazitako eskuak',
    swap: (card: string) => `Aldatu 7a triunfo-kartarekin (${card})`,
    mustFollow: 'Arrastrea: nabarmendutako kartak bakarrik joka ditzakezu.',
    handEnded: (number: number) => `${number}. eskuaren amaiera`,
    handWinner: (name: string) => `${name}(e)k irabazi du eskua.`,
    handTie: 'Berdinketa: inork ez du eskua irabazi.',
    points: (count: number) => `${count} puntu`,
    nextHand: 'Hurrengo eskua',
    winner: (name: string) => `${name}(e)k irabazi du partida!`,
    and: ' eta ',
  },
} as const

export const briscaSuitName = (suit: keyof typeof SUITS.es, language: Language) => SUITS[language][suit]

/** Nombre de un bando: el jugador o la pareja («Ana y Cris»). */
export function briscaSideName(view: Pick<BriscaPublicView, 'sides' | 'seats'>, side: number, language: Language): string {
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  return view.sides[side].map(nameOf).join(briscaCopy[language].and)
}

type Props = {
  view: BriscaPublicView
  /** Cartas de quien mira; vacío si no juega. */
  hand: BriscaCard[]
  /** Quién mira la mesa. */
  meId: string
  language: Language
  pending?: boolean
  /** Segundos que quedan del turno, con temporizador. */
  countdown?: number | null
  onPlay: (cardId: string) => void
  onSwap: () => void
  onNextHand: () => void
  /** Etiqueta del modo («Todo en uno», «Sala ABC123»…). */
  label: string
  /** Acciones de abajo: salir, revancha… */
  actions?: ReactNode
  /** Encima de la mesa (pistas de la partida de prueba…). */
  top?: ReactNode
}

/** Mesa de la Brisca: marcador de manos, mazo y triunfo, baza en curso y las cartas de quien mira. */
export function BriscaTable({ view, hand, meId, language, pending = false, countdown = null, onPlay, onSwap, onNextHand, label, actions, top }: Props) {
  const t = briscaCopy[language]
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  const myTurn = view.phase === 'playing' && view.activePlayerId === meId
  const legal = new Set(legalCardsFor(hand, view).map((card) => card.id))
  const restricted = myTurn && legal.size < hand.length
  const canSwap = canSwapSevenWith(hand, meId, view)
  const mySide = sideOf(view, meId)
  const pairs = view.sides.some((side) => side.length > 1)
  const shownTrick = view.trick.length > 0 ? view.trick : view.lastTrick?.plays ?? []
  const showingLast = view.trick.length === 0 && view.lastTrick !== null

  return (
    <div className="digital-room-panel brisca-table">
      {top}
      <div className="brisca-head">
        <div>
          <p className="eyebrow">{t.title} · {label}</p>
          <h1>{t.hand(view.hand)} <small>· {t.bestOf(view.variants.bestOf)}</small></h1>
          <VariantsSummary game="brisca" variants={view.variants} language={language} />
        </div>
        <div className="brisca-score" aria-label={t.handsWon}>
          {view.sides.map((side, index) => (
            <p key={index} className={index === mySide ? 'is-mine' : undefined}>
              <span>{briscaSideName(view, index, language)}</span>
              <strong>{view.handsWon[index]}<small>/{handsToWin(view.variants)}</small></strong>
            </p>
          ))}
        </div>
      </div>

      <ol className="brisca-seats">
        {view.seats.map((seat) => {
          const active = view.phase === 'playing' && view.activePlayerId === seat.id
          const side = sideOf(view, seat.id)
          return (
            <li key={seat.id} className={`brisca-seat${active ? ' is-active' : ''}${seat.id === meId ? ' is-me' : ''}`}>
              <strong>{seat.name}{seat.id === meId && ` (${t.you})`}</strong>
              {pairs && <span className={`brisca-team team-${side}`}>{t.partner} {side + 1}</span>}
              <small>{t.cards(view.handCounts[seat.id] ?? 0)} · {t.tricks(view.tricksWon[seat.id] ?? 0)}</small>
              {active && <TurnCountdown left={countdown} language={language} />}
            </li>
          )
        })}
      </ol>

      <div className="brisca-felt">
        <div className="brisca-stock">
          {view.deckCount > 1 && (
            <span className="dc-card brisca-deck" aria-hidden="true"><CardBack /></span>
          )}
          {view.trumpCard ? (
            <span className={`dc-card brisca-trump-card suit-${view.trumpCard.suit}`} role="img" aria-label={`${t.trump}: ${cardName(view.trumpCard, language)}`}>
              <SpanishCardFace card={view.trumpCard} />
            </span>
          ) : null}
          <p className="brisca-stock-label">
            <span className="brisca-trump-suit"><SuitIcon suit={view.trumpSuit} /> {t.trumpOf(briscaSuitName(view.trumpSuit, language))}</span>
            <span>{view.deckCount > 0 ? t.deck(view.deckCount) : t.deckEmpty}</span>
          </p>
        </div>
        <div className={`brisca-trick${showingLast ? ' is-last' : ''}`} aria-label={t.trick}>
          {shownTrick.map((play) => (
            <figure key={play.card.id} className="brisca-play">
              <span className={`dc-card suit-${play.card.suit}`} role="img" aria-label={cardName(play.card, language)}><SpanishCardFace card={play.card} /></span>
              <figcaption>{nameOf(play.playerId)}</figcaption>
            </figure>
          ))}
          {showingLast && view.lastTrick && <p className="brisca-last">{t.lastTrick(nameOf(view.lastTrick.winnerId))}</p>}
        </div>
      </div>

      {view.phase === 'playing' && (
        <p className={`dc-status${myTurn ? ' is-my-turn' : ''}`} role="status">{myTurn ? t.yourTurn : t.turnOf(nameOf(view.activePlayerId))}</p>
      )}

      {hand.length > 0 && (
        <section className="brisca-hand" aria-label={t.yourCards}>
          <h2>{t.yourCards}</h2>
          <div className="brisca-hand-cards">
            {hand.map((card) => {
              const playable = myTurn && legal.has(card.id) && !pending
              return (
                <button
                  key={card.id}
                  className={`dc-card suit-${card.suit}${myTurn && !legal.has(card.id) ? ' is-muted' : ''}${card.suit === view.trumpSuit ? ' is-trump' : ''}`}
                  type="button"
                  disabled={!playable}
                  aria-label={cardName(card, language)}
                  onClick={() => onPlay(card.id)}
                >
                  <SpanishCardFace card={card} />
                </button>
              )
            })}
          </div>
          {restricted && <p className="brisca-note">{t.mustFollow}</p>}
          {canSwap && view.trumpCard && (
            <button className="button secondary" type="button" disabled={pending} onClick={onSwap}>{t.swap(cardName(view.trumpCard, language))}</button>
          )}
        </section>
      )}

      {view.phase !== 'playing' && view.lastHand && (
        <section className="brisca-result" aria-live="polite">
          <h2>{view.phase === 'finished' && view.winner !== null ? t.winner(briscaSideName(view, view.winner, language)) : t.handEnded(view.hand)}</h2>
          <ul>
            {view.lastHand.points.map((points, index) => (
              <li key={index} className={index === view.lastHand?.winner ? 'is-winner' : undefined}>
                <span>{briscaSideName(view, index, language)}</span> <strong>{t.points(points)}</strong>
              </li>
            ))}
          </ul>
          <p>{view.lastHand.winner !== null ? t.handWinner(briscaSideName(view, view.lastHand.winner, language)) : t.handTie}</p>
          {view.phase === 'hand-ended' && <button className="button primary" type="button" disabled={pending} onClick={onNextHand}>{t.nextHand}</button>}
        </section>
      )}

      {actions && <div className="dc-actions">{actions}</div>}
    </div>
  )
}
