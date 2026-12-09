import type { ReactNode } from 'react'
import type { SpanishSuit } from '../domain/chinchon'
import { canSingTute, canSwapSevenWith, handsToWin, legalCardsFor, sideOf, singableSuits, songPoints, type TuteCard, type TutePublicView } from '../domain/tute'
import { briscaCopy, briscaSuitName } from './BriscaTable'
import { cardName } from './DigitalChinchonRoom'
import type { Language } from './language'
import { CardBack, SpanishCardFace, SuitIcon } from './SpanishCard'
import { TurnCountdown } from './TurnCountdown'
import { VariantsSummary } from './VariantsPanel'

/** Textos de la mesa: los de la Brisca más los cantes. */
export const tuteCopy = {
  es: {
    ...briscaCopy.es,
    title: 'Tute',
    mustFollow: 'Sin mazo hay arrastre: solo puedes jugar las cartas resaltadas.',
    sing: (points: number, suit: string) => `Cantar las ${points} en ${suit}`,
    singTute: 'Cantar tute',
    songs: 'Cantes',
    song: (name: string, points: number, suit: string) => `${name}: ${points} en ${suit}`,
    canSing: 'Has ganado la baza: puedes cantar antes de salir.',
    tuteBy: (name: string) => `${name} canta tute y gana la mano.`,
    lastBonus: 'Incluye cartas, cantes y 10 de últimas.',
    trumpShown: (name: string) => `Triunfo: la última carta de ${name}`,
  },
  en: {
    ...briscaCopy.en,
    title: 'Tute',
    mustFollow: 'No deck, so you must follow: you can only play the highlighted cards.',
    sing: (points: number, suit: string) => `Declare ${points} in ${suit}`,
    singTute: 'Declare tute',
    songs: 'Declarations',
    song: (name: string, points: number, suit: string) => `${name}: ${points} in ${suit}`,
    canSing: 'You won the trick: you may declare before leading.',
    tuteBy: (name: string) => `${name} declares tute and wins the hand.`,
    lastBonus: 'Includes cards, declarations and 10 for the last trick.',
    trumpShown: (name: string) => `Trump: ${name}'s last card`,
  },
  it: {
    ...briscaCopy.it,
    title: 'Tute',
    mustFollow: 'Senza mazzo c’è l’obbligo: puoi giocare solo le carte evidenziate.',
    sing: (points: number, suit: string) => `Accusa le ${points} a ${suit}`,
    singTute: 'Accusa il tute',
    songs: 'Accuse',
    song: (name: string, points: number, suit: string) => `${name}: ${points} a ${suit}`,
    canSing: 'Hai vinto la presa: puoi accusare prima di uscire.',
    tuteBy: (name: string) => `${name} accusa il tute e vince la mano.`,
    lastBonus: 'Include carte, accuse e 10 dell’ultima presa.',
    trumpShown: (name: string) => `Briscola: l’ultima carta di ${name}`,
  },
  eu: {
    ...briscaCopy.eu,
    title: 'Tute',
    mustFollow: 'Sortarik gabe arrastrea dago: nabarmendutako kartak bakarrik joka ditzakezu.',
    sing: (points: number, suit: string) => `Kantatu ${points}ko kantua (${suit})`,
    singTute: 'Kantatu tutea',
    songs: 'Kantuak',
    song: (name: string, points: number, suit: string) => `${name}: ${points} (${suit})`,
    canSing: 'Baza irabazi duzu: atera aurretik kanta dezakezu.',
    tuteBy: (name: string) => `${name}(e)k tutea kantatu eta eskua irabazi du.`,
    lastBonus: 'Kartak, kantuak eta azken bazaren 10ak barne.',
    trumpShown: (name: string) => `Triunfoa: ${name}(r)en azken karta`,
  },
}

/** Nombre de un bando: el jugador o la pareja («Ana y Cris»). */
export function tuteSideName(view: Pick<TutePublicView, 'sides' | 'seats'>, side: number, language: Language): string {
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  return view.sides[side].map(nameOf).join(tuteCopy[language].and)
}

type Props = {
  view: TutePublicView
  hand: TuteCard[]
  meId: string
  language: Language
  pending?: boolean
  countdown?: number | null
  onPlay: (cardId: string) => void
  onSing: (suit: SpanishSuit) => void
  onTute: () => void
  onSwap: () => void
  onNextHand: () => void
  label: string
  actions?: ReactNode
  top?: ReactNode
}

/** Mesa del Tute: marcador de manos, mazo y triunfo, cantes, baza en curso y las cartas de quien mira. */
export function TuteTable({ view, hand, meId, language, pending = false, countdown = null, onPlay, onSing, onTute, onSwap, onNextHand, label, actions, top }: Props) {
  const t = tuteCopy[language]
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  const suitName = (suit: SpanishSuit) => briscaSuitName(suit, language)
  const myTurn = view.phase === 'playing' && view.activePlayerId === meId
  const legal = new Set(legalCardsFor(hand, view).map((card) => card.id))
  const restricted = myTurn && legal.size < hand.length
  const canSwap = canSwapSevenWith(hand, meId, view)
  const suits = singableSuits(hand, meId, view)
  const tute = canSingTute(hand, meId, view)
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
          <VariantsSummary game="tute" variants={view.variants} language={language} />
        </div>
        <div className="brisca-score" aria-label={t.handsWon}>
          {view.sides.map((_, index) => (
            <p key={index} className={index === mySide ? 'is-mine' : undefined}>
              <span>{tuteSideName(view, index, language)}</span>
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
          {view.deckCount > 1 && <span className="dc-card brisca-deck" aria-hidden="true"><CardBack /></span>}
          {/* Sin mazo desde el reparto, la carta de triunfo es de quien reparte, pero se enseña igual. */}
          <span className={`dc-card${view.deckCount > 0 ? ' brisca-trump-card' : ''} suit-${view.trumpCard.suit}`} role="img" aria-label={`${t.trump}: ${cardName(view.trumpCard, language)}`}>
            <SpanishCardFace card={view.trumpCard} />
          </span>
          <p className="brisca-stock-label">
            <span className="brisca-trump-suit"><SuitIcon suit={view.trumpSuit} /> {t.trumpOf(suitName(view.trumpSuit))}</span>
            <span>{view.deckCount > 0 ? t.deck(view.deckCount) : view.seats.length === 4 ? t.trumpShown(nameOf(view.dealerId)) : t.deckEmpty}</span>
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
        {view.songs.length > 0 && (
          <p className="brisca-last tute-songs">
            <strong>{t.songs}:</strong> {view.songs.map((song) => t.song(nameOf(song.playerId), song.points, suitName(song.suit))).join(' · ')}
          </p>
        )}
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
          {(suits.length > 0 || tute) && (
            <div className="tute-sing">
              <p className="brisca-note">{t.canSing}</p>
              {tute && <button className="button primary" type="button" disabled={pending} onClick={onTute}>{t.singTute}</button>}
              {suits.map((suit) => (
                <button key={suit} className="button secondary" type="button" disabled={pending} onClick={() => onSing(suit)}>{t.sing(songPoints(suit, view.trumpSuit), suitName(suit))}</button>
              ))}
            </div>
          )}
          {canSwap && (
            <button className="button secondary" type="button" disabled={pending} onClick={onSwap}>{t.swap(cardName(view.trumpCard, language))}</button>
          )}
        </section>
      )}

      {view.phase !== 'playing' && view.lastHand && (
        <section className="brisca-result" aria-live="polite">
          <h2>{view.phase === 'finished' && view.winner !== null ? t.winner(tuteSideName(view, view.winner, language)) : t.handEnded(view.hand)}</h2>
          {view.lastHand.tuteBy ? <p>{t.tuteBy(nameOf(view.lastHand.tuteBy))}</p> : (
            <>
              <ul>
                {view.lastHand.points.map((points, index) => (
                  <li key={index} className={index === view.lastHand?.winner ? 'is-winner' : undefined}>
                    <span>{tuteSideName(view, index, language)}</span> <strong>{t.points(points)}</strong>
                  </li>
                ))}
              </ul>
              <p className="brisca-note">{t.lastBonus}</p>
              <p>{view.lastHand.winner !== null ? t.handWinner(tuteSideName(view, view.lastHand.winner, language)) : t.handTie}</p>
            </>
          )}
          {view.phase === 'hand-ended' && <button className="button primary" type="button" disabled={pending} onClick={onNextHand}>{t.nextHand}</button>}
        </section>
      )}

      {actions && <div className="dc-actions">{actions}</div>}
    </div>
  )
}
