import { useEffect, useState, type ReactNode } from 'react'
import { captureOptions, escobaValue, sideOf, type EscobaCard, type EscobaPublicView } from '../domain/escoba'
import { cardName } from './DigitalChinchonRoom'
import type { Language } from './language'
import { CardBack, SpanishCardFace } from './SpanishCard'
import { TurnCountdown } from './TurnCountdown'
import { VariantsSummary } from './VariantsPanel'

export const escobaCopy = {
  es: {
    title: 'Escoba',
    hand: (number: number) => `Mano ${number}`,
    target: (points: number) => `a ${points} puntos`,
    points: 'Puntos de la partida',
    deck: (count: number) => `Mazo · ${count}`,
    deckEmpty: 'Sin mazo',
    table: 'Mesa',
    tableEmpty: 'La mesa está vacía.',
    yourTurn: 'Te toca: elige una carta.',
    turnOf: (name: string) => `Turno de ${name}`,
    yourCards: 'Tus cartas',
    cards: (count: number) => count === 1 ? '1 carta' : `${count} cartas`,
    taken: (count: number) => count === 1 ? 'se ha llevado 1' : `se ha llevado ${count}`,
    escobas: (count: number) => count === 1 ? '1 escoba' : `${count} escobas`,
    dealer: 'reparte',
    you: 'tú',
    partner: 'Pareja',
    chosen: (card: string, value: number) => `Has elegido ${card} (vale ${value}). Te faltan ${15 - value} para sumar 15.`,
    take: (cards: string) => `Llevarse ${cards}`,
    drop: 'Dejarla en la mesa',
    noCapture: 'Con esta carta no sumas 15: solo puedes dejarla en la mesa.',
    lastCapture: (name: string, card: string, cards: string) => `${name} juega ${card} y se lleva ${cards}.`,
    lastDrop: (name: string, card: string) => `${name} deja ${card} en la mesa.`,
    lastDeal: (name: string) => `Las cartas de la mesa sumaban 15: son para ${name}, que reparte.`,
    escoba: (count: number) => count === 2 ? '¡Dos escobas!' : '¡Escoba!',
    handEnded: (number: number) => `Fin de la mano ${number}`,
    columns: { player: 'Jugador', escobas: 'Escobas', cards: 'Cartas', oros: 'Oros', sevenOfOros: '7 de oros', sevens: 'Sietes', primera: 'Primera', total: 'Mano', match: 'Partida' },
    nextHand: 'Siguiente mano',
    winner: (name: string) => `¡${name} gana la partida!`,
    and: ' y ',
    list: (items: string[]) => items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}` : items[0] ?? '',
  },
  en: {
    title: 'Escoba',
    hand: (number: number) => `Hand ${number}`,
    target: (points: number) => `to ${points} points`,
    points: 'Match points',
    deck: (count: number) => `Deck · ${count}`,
    deckEmpty: 'No deck',
    table: 'Table',
    tableEmpty: 'The table is empty.',
    yourTurn: 'Your turn: choose a card.',
    turnOf: (name: string) => `${name}'s turn`,
    yourCards: 'Your cards',
    cards: (count: number) => count === 1 ? '1 card' : `${count} cards`,
    taken: (count: number) => `has taken ${count}`,
    escobas: (count: number) => count === 1 ? '1 sweep' : `${count} sweeps`,
    dealer: 'deals',
    you: 'you',
    partner: 'Pair',
    chosen: (card: string, value: number) => `You chose ${card} (worth ${value}). You need ${15 - value} more to make 15.`,
    take: (cards: string) => `Take ${cards}`,
    drop: 'Leave it on the table',
    noCapture: 'This card cannot make 15: you can only leave it on the table.',
    lastCapture: (name: string, card: string, cards: string) => `${name} plays ${card} and takes ${cards}.`,
    lastDrop: (name: string, card: string) => `${name} leaves ${card} on the table.`,
    lastDeal: (name: string) => `The table cards made 15: they go to ${name}, the dealer.`,
    escoba: (count: number) => count === 2 ? 'Two sweeps!' : 'Sweep!',
    handEnded: (number: number) => `End of hand ${number}`,
    columns: { player: 'Player', escobas: 'Sweeps', cards: 'Cards', oros: 'Coins', sevenOfOros: '7 of coins', sevens: 'Sevens', primera: 'Primiera', total: 'Hand', match: 'Match' },
    nextHand: 'Next hand',
    winner: (name: string) => `${name} wins the match!`,
    and: ' and ',
    list: (items: string[]) => items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0] ?? '',
  },
  it: {
    title: 'Scopa del 15',
    hand: (number: number) => `Mano ${number}`,
    target: (points: number) => `a ${points} punti`,
    points: 'Punti della partita',
    deck: (count: number) => `Mazzo · ${count}`,
    deckEmpty: 'Mazzo finito',
    table: 'Tavolo',
    tableEmpty: 'Il tavolo è vuoto.',
    yourTurn: 'Tocca a te: scegli una carta.',
    turnOf: (name: string) => `Turno di ${name}`,
    yourCards: 'Le tue carte',
    cards: (count: number) => count === 1 ? '1 carta' : `${count} carte`,
    taken: (count: number) => count === 1 ? 'ne ha prese 1' : `ne ha prese ${count}`,
    escobas: (count: number) => count === 1 ? '1 scopa' : `${count} scope`,
    dealer: 'distribuisce',
    you: 'tu',
    partner: 'Coppia',
    chosen: (card: string, value: number) => `Hai scelto ${card} (vale ${value}). Ti mancano ${15 - value} per fare 15.`,
    take: (cards: string) => `Prendi ${cards}`,
    drop: 'Lasciala sul tavolo',
    noCapture: 'Con questa carta non fai 15: puoi solo lasciarla sul tavolo.',
    lastCapture: (name: string, card: string, cards: string) => `${name} gioca ${card} e prende ${cards}.`,
    lastDrop: (name: string, card: string) => `${name} lascia ${card} sul tavolo.`,
    lastDeal: (name: string) => `Le carte del tavolo facevano 15: sono di ${name}, che distribuisce.`,
    escoba: (count: number) => count === 2 ? 'Due scope!' : 'Scopa!',
    handEnded: (number: number) => `Fine della mano ${number}`,
    columns: { player: 'Giocatore', escobas: 'Scope', cards: 'Carte', oros: 'Denari', sevenOfOros: '7 di denari', sevens: 'Sette', primera: 'Primiera', total: 'Mano', match: 'Partita' },
    nextHand: 'Mano successiva',
    winner: (name: string) => `${name} vince la partita!`,
    and: ' e ',
    list: (items: string[]) => items.length > 1 ? `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}` : items[0] ?? '',
  },
  eu: {
    title: 'Escoba',
    hand: (number: number) => `${number}. eskua`,
    target: (points: number) => `${points} puntura`,
    points: 'Partidako puntuak',
    deck: (count: number) => `Sorta · ${count}`,
    deckEmpty: 'Sortarik gabe',
    table: 'Mahaia',
    tableEmpty: 'Mahaia hutsik dago.',
    yourTurn: 'Zure txanda: aukeratu karta bat.',
    turnOf: (name: string) => `${name}(r)en txanda`,
    yourCards: 'Zure kartak',
    cards: (count: number) => `${count} karta`,
    taken: (count: number) => `${count} hartu ditu`,
    escobas: (count: number) => `${count} escoba`,
    dealer: 'banatzen du',
    you: 'zu',
    partner: 'Bikotea',
    chosen: (card: string, value: number) => `${card} aukeratu duzu (${value} balio du). ${15 - value} falta zaizkizu 15 batzeko.`,
    take: (cards: string) => `Hartu ${cards}`,
    drop: 'Utzi mahaian',
    noCapture: 'Karta honekin ezin duzu 15 batu: mahaian utzi baino ezin duzu.',
    lastCapture: (name: string, card: string, cards: string) => `${name}(e)k ${card} jokatu eta ${cards} hartu ditu.`,
    lastDrop: (name: string, card: string) => `${name}(e)k ${card} utzi du mahaian.`,
    lastDeal: (name: string) => `Mahaiko kartek 15 egiten zuten: ${name}(r)entzat dira, banatzen baitu.`,
    escoba: (count: number) => count === 2 ? 'Bi escoba!' : 'Escoba!',
    handEnded: (number: number) => `${number}. eskuaren amaiera`,
    columns: { player: 'Jokalaria', escobas: 'Escobak', cards: 'Kartak', oros: 'Urreak', sevenOfOros: 'Urreetako 7a', sevens: 'Zazpikoak', primera: 'Lehena', total: 'Eskua', match: 'Partida' },
    nextHand: 'Hurrengo eskua',
    winner: (name: string) => `${name}(e)k irabazi du partida!`,
    and: ' eta ',
    list: (items: string[]) => items.length > 1 ? `${items.slice(0, -1).join(', ')} eta ${items[items.length - 1]}` : items[0] ?? '',
  },
} as const

/** Nombre de un bando: el jugador o la pareja («Ana y Cris»). */
export function escobaSideName(view: Pick<EscobaPublicView, 'sides' | 'seats'>, side: number, language: Language): string {
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  return view.sides[side].map(nameOf).join(escobaCopy[language].and)
}

type Props = {
  view: EscobaPublicView
  /** Cartas de quien mira; vacío si no juega. */
  hand: EscobaCard[]
  /** Quién mira la mesa. */
  meId: string
  language: Language
  pending?: boolean
  /** Segundos que quedan del turno, con temporizador. */
  countdown?: number | null
  /** Juega `cardId` llevándose las cartas `capture` de la mesa (vacío: la deja en la mesa). */
  onPlay: (cardId: string, capture: string[]) => void
  onNextHand: () => void
  /** Etiqueta del modo («Todo en uno», «Sala ABC123»…). */
  label: string
  /** Acciones de abajo: salir, revancha… */
  actions?: ReactNode
  /** Encima de la mesa (pistas de la partida de prueba…). */
  top?: ReactNode
}

/** Mesa de la Escoba: puntos de la partida, mazo, cartas de la mesa, última jugada y las cartas de quien mira. */
export function EscobaTable({ view, hand, meId, language, pending = false, countdown = null, onPlay, onNextHand, label, actions, top }: Props) {
  const t = escobaCopy[language]
  const nameOf = (id: string) => view.seats.find((seat) => seat.id === id)?.name ?? '?'
  const cardsText = (cards: EscobaCard[]) => t.list(cards.map((card) => cardName(card, language)))
  const myTurn = view.phase === 'playing' && view.activePlayerId === meId
  const mySide = sideOf(view, meId)
  const pairs = view.sides.some((side) => side.length > 1)
  const [chosenId, setChosenId] = useState<string | null>(null)
  // Cada jugada nueva borra la carta elegida.
  const turnKey = `${view.hand}-${view.activePlayerId}-${view.table.length}-${view.deckCount}`
  useEffect(() => setChosenId(null), [turnKey])
  const chosen = myTurn ? hand.find((card) => card.id === chosenId) ?? null : null
  const options = chosen ? captureOptions(view.table, chosen) : []
  const move = view.lastMove

  return (
    <div className="digital-room-panel escoba-table">
      {top}
      <div className="brisca-head">
        <div>
          <p className="eyebrow">{t.title} · {label}</p>
          <h1>{t.hand(view.hand)} <small>· {t.target(view.variants.target)}</small></h1>
          <VariantsSummary game="escoba" variants={view.variants} language={language} />
        </div>
        <div className="brisca-score" aria-label={t.points}>
          {view.sides.map((side, index) => (
            <p key={index} className={index === mySide ? 'is-mine' : undefined}>
              <span>{escobaSideName(view, index, language)}</span>
              <strong>{view.scores[index]}<small>/{view.variants.target}</small></strong>
            </p>
          ))}
        </div>
      </div>

      <ol className="brisca-seats">
        {view.seats.map((seat) => {
          const active = view.phase === 'playing' && view.activePlayerId === seat.id
          const side = sideOf(view, seat.id)
          const escobas = view.escobas[seat.id] ?? 0
          return (
            <li key={seat.id} className={`brisca-seat${active ? ' is-active' : ''}${seat.id === meId ? ' is-me' : ''}`}>
              <strong>{seat.name}{seat.id === meId && ` (${t.you})`}{seat.id === view.dealerId && <small> · {t.dealer}</small>}</strong>
              {pairs && <span className={`brisca-team team-${side}`}>{t.partner} {side + 1}</span>}
              <small>{t.cards(view.handCounts[seat.id] ?? 0)} · {t.taken(view.capturedCounts[seat.id] ?? 0)}{escobas > 0 && ` · ${t.escobas(escobas)}`}</small>
              {active && <TurnCountdown left={countdown} language={language} />}
            </li>
          )
        })}
      </ol>

      <div className="brisca-felt escoba-felt">
        <div className="brisca-stock">
          {view.deckCount > 0 && <span className="dc-card brisca-deck" aria-hidden="true"><CardBack /></span>}
          <p className="brisca-stock-label"><span>{view.deckCount > 0 ? t.deck(view.deckCount) : t.deckEmpty}</span></p>
        </div>
        <section className="escoba-table-cards" aria-label={t.table}>
          {view.table.length === 0 ? <p className="brisca-note">{t.tableEmpty}</p> : view.table.map((card) => {
            const inOption = options.some((option) => option.includes(card))
            return (
              <span key={card.id} className={`dc-card suit-${card.suit}${chosen && !inOption ? ' is-muted' : ''}`} role="img" aria-label={`${cardName(card, language)} (${escobaValue(card)})`}>
                <SpanishCardFace card={card} />
              </span>
            )
          })}
        </section>
        {move && (
          <p className="brisca-last" aria-live="polite">
            {move.card === null ? t.lastDeal(nameOf(move.playerId))
              : move.captured.length > 0 ? t.lastCapture(nameOf(move.playerId), cardName(move.card, language), cardsText(move.captured))
              : t.lastDrop(nameOf(move.playerId), cardName(move.card, language))}
            {move.escobas > 0 && <strong className="escoba-sweep"> {t.escoba(move.escobas)}</strong>}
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
            {hand.map((card) => (
              <button
                key={card.id}
                className={`dc-card suit-${card.suit}${card.id === chosen?.id ? ' is-selected' : ''}`}
                type="button"
                disabled={!myTurn || pending}
                aria-pressed={card.id === chosen?.id}
                aria-label={`${cardName(card, language)} (${escobaValue(card)})`}
                onClick={() => setChosenId(card.id === chosenId ? null : card.id)}
              >
                <SpanishCardFace card={card} />
              </button>
            ))}
          </div>
          {chosen && (
            <div className="escoba-choices">
              <p className="brisca-note">{t.chosen(cardName(chosen, language), escobaValue(chosen))}</p>
              {options.map((option) => (
                <button key={option.map((card) => card.id).join()} className="button primary" type="button" disabled={pending} onClick={() => onPlay(chosen.id, option.map((card) => card.id))}>
                  {t.take(cardsText(option))}{options.length === 1 && option.length === view.table.length ? ` · ${t.escoba(1)}` : ''}
                </button>
              ))}
              {options.length === 0 && <p className="brisca-note">{t.noCapture}</p>}
              <button className="button secondary" type="button" disabled={pending} onClick={() => onPlay(chosen.id, [])}>{t.drop}</button>
            </div>
          )}
        </section>
      )}

      {view.phase !== 'playing' && view.lastHand && (
        <section className="brisca-result" aria-live="polite">
          <h2>{view.phase === 'finished' && view.winner !== null ? t.winner(escobaSideName(view, view.winner, language)) : t.handEnded(view.hand)}</h2>
          <div className="escoba-result-scroll">
            <table className="escoba-result">
              <thead>
                <tr>
                  <th scope="col">{t.columns.player}</th>
                  <th scope="col">{t.columns.escobas}</th>
                  <th scope="col">{t.columns.cards}</th>
                  <th scope="col">{t.columns.oros}</th>
                  <th scope="col">{t.columns.sevenOfOros}</th>
                  <th scope="col">{view.variants.primera ? t.columns.primera : t.columns.sevens}</th>
                  <th scope="col">{t.columns.total}</th>
                  <th scope="col">{t.columns.match}</th>
                </tr>
              </thead>
              <tbody>
                {view.lastHand.tallies.map((tally, index) => {
                  const points = view.lastHand!.points[index]
                  const cell = (shown: string | number, point: number) => <td className={point > 0 ? 'is-point' : undefined}>{shown}{point > 0 && <small> +{point}</small>}</td>
                  return (
                    <tr key={index} className={index === view.winner ? 'is-winner' : undefined}>
                      <th scope="row">{escobaSideName(view, index, language)}</th>
                      {cell(tally.escobas, points.escobas)}
                      {cell(tally.cards, points.cards)}
                      {cell(tally.oros, points.oros)}
                      {cell(tally.sevenOfOros ? '✓' : '—', points.sevenOfOros)}
                      {cell(view.variants.primera ? tally.primera : tally.sevens, points.sevens)}
                      <td><strong>{points.total}</strong></td>
                      <td><strong>{view.scores[index]}</strong></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {view.phase === 'hand-ended' && <button className="button primary" type="button" disabled={pending} onClick={onNextHand}>{t.nextHand}</button>}
        </section>
      )}

      {actions && <div className="dc-actions">{actions}</div>}
    </div>
  )
}
