import { useEffect, type CSSProperties, type ReactNode } from 'react'
import type { PokerCard } from '../domain/pokerCards'
import { CLAIM_DELAY_MS, type RatscrewEvent, type RatscrewPublicView, type SlapReason } from '../domain/ratscrew'
import { AmericanCardFace, americanCardName } from './AmericanCard'
import type { Language } from './language'
import { PlayerAvatar } from './PlayerAvatar'
import { CardBack } from './SpanishCard'

export const ratscrewCopy = {
  es: {
    title: 'Egyptian Ratscrew',
    rulesTitle: 'Cómo se juega',
    rules: [
      'Por turnos, cada uno pone la carta de arriba de su montón en el centro, sin mirarla.',
      'Si sale una J, Q, K o A, el siguiente tiene que poner 1, 2, 3 o 4 cartas. Si no saca otra figura, quien la puso se lleva el montón.',
      'Golpea el montón cuando haya dobles (5-5) o sándwich (5-K-5): el primero que golpea se lo lleva.',
      'Golpear sin motivo cuesta una carta. Sin cartas, quedas fuera; mientras tanto puedes volver golpeando bien.',
    ],
    play: 'Poner carta',
    slap: '¡Golpe!',
    yourTurn: 'Te toca poner carta',
    turnOf: (name: string) => `Turno de ${name}`,
    challenge: (who: string, name: string, count: number) => `${who} ha sacado figura: ${name} tiene que poner ${count === 1 ? '1 carta' : `${count} cartas`}.`,
    claim: (name: string) => `${name} se lleva el montón…`,
    cards: (count: number) => count === 1 ? '1 carta' : `${count} cartas`,
    burned: (count: number) => `+${count} boca abajo`,
    emptyPile: 'Montón vacío',
    pile: 'Montón central',
    out: 'Fuera',
    noCards: 'Sin cartas',
    you: 'tú',
    played: (name: string, card: string) => `${name} pone ${card}.`,
    slapWon: (name: string, reason: SlapReason, count: number) => `¡${name} golpea! ${({ double: 'Dobles', sandwich: 'Sándwich', marriage: 'Matrimonio', 'top-bottom': 'Arriba y abajo', 'sum-ten': 'Suma 10' })[reason]}: se lleva ${count} cartas.`,
    slapWrong: (name: string, count = 1) => `${name} golpea sin motivo y pierde ${count === 1 ? 'una carta' : `${count} cartas`}.`,
    slapOut: (name: string) => `${name} golpea sin cartas y queda fuera.`,
    collected: (name: string, count: number) => `${name} gana el desafío y se lleva ${count} cartas.`,
    winner: (name: string) => `¡${name} gana la partida!`,
    keysTitle: 'Teclas',
    keys: (play: string, slap: string) => `${play}: poner carta · ${slap}: golpe`,
    tooLate: 'Tarde: el montón ya había cambiado.',
    tapToSlap: 'Toca el montón para golpear',
    slapPile: 'Golpear el montón',
    paused: 'La partida está en pausa hasta que vuelva quien falta.',
  },
  en: {
    title: 'Egyptian Ratscrew',
    rulesTitle: 'How to play',
    rules: [
      'Take turns putting the top card of your face-down stack in the middle, without looking.',
      'If a J, Q, K or A comes up, the next player must put down 1, 2, 3 or 4 cards. If no face card follows, whoever played it takes the pile.',
      'Slap the pile on a double (5-5) or a sandwich (5-K-5): the first to slap takes it.',
      'A wrong slap costs one card. With no cards you are out, but you can get back in with a good slap.',
    ],
    play: 'Play card',
    slap: 'Slap!',
    yourTurn: 'Your turn to play',
    turnOf: (name: string) => `${name}'s turn`,
    challenge: (who: string, name: string, count: number) => `${who} played a face card: ${name} must put down ${count === 1 ? '1 card' : `${count} cards`}.`,
    claim: (name: string) => `${name} takes the pile…`,
    cards: (count: number) => count === 1 ? '1 card' : `${count} cards`,
    burned: (count: number) => `+${count} face down`,
    emptyPile: 'Empty pile',
    pile: 'Middle pile',
    out: 'Out',
    noCards: 'No cards',
    you: 'you',
    played: (name: string, card: string) => `${name} plays ${card}.`,
    slapWon: (name: string, reason: SlapReason, count: number) => `${name} slaps! ${({ double: 'Double', sandwich: 'Sandwich', marriage: 'Marriage', 'top-bottom': 'Top and bottom', 'sum-ten': 'Adds up to 10' })[reason]}: takes ${count} cards.`,
    slapWrong: (name: string, count = 1) => `${name} slaps for nothing and loses ${count === 1 ? 'a card' : `${count} cards`}.`,
    slapOut: (name: string) => `${name} slaps with no cards and is out.`,
    collected: (name: string, count: number) => `${name} wins the challenge and takes ${count} cards.`,
    winner: (name: string) => `${name} wins the game!`,
    keysTitle: 'Keys',
    keys: (play: string, slap: string) => `${play}: play card · ${slap}: slap`,
    tooLate: 'Too late: the pile had already changed.',
    tapToSlap: 'Tap the pile to slap',
    slapPile: 'Slap the pile',
    paused: 'The game is paused until whoever is missing comes back.',
  },
} as const

export type RatscrewSeatInfo = { id: string; name: string; avatar?: string | null; color?: string | null; avatarUrl?: string | null }

function PileCard({ card, language, index }: { card: PokerCard; language: Language; index: number }) {
  return (
    <span className="dc-card pk-card rs-pile-card" style={{ '--rs-offset': index } as CSSProperties} role="img" aria-label={americanCardName(card, language)}>
      <AmericanCardFace card={card} />
    </span>
  )
}

/** Frase para el último suceso de la mesa. */
export function describeEvent(event: RatscrewEvent | null, nameOf: (id: string) => string, language: Language): string | null {
  const t = ratscrewCopy[language]
  if (!event) return null
  if (event.type === 'play') return t.played(nameOf(event.playerId), americanCardName(event.card, language))
  if (event.type === 'collect') return t.collected(nameOf(event.playerId), event.cards)
  if (event.valid) return t.slapWon(nameOf(event.playerId), event.reason, event.cards)
  return event.eliminated ? t.slapOut(nameOf(event.playerId)) : t.slapWrong(nameOf(event.playerId), event.count)
}

type Props = {
  view: RatscrewPublicView
  seats: RatscrewSeatInfo[]
  language: Language
  /** Jugadores que se controlan desde este dispositivo, con sus controles. */
  controls: ReactNode
  /** Quién es «tú» en este dispositivo (resalta su asiento). */
  meIds: string[]
  /** Aviso del dispositivo (por ejemplo, un golpe que llegó tarde). */
  notice?: string | null
  /** Golpear tocando el montón central (solo si en este dispositivo juega una persona). */
  onSlapPile?: () => void
}

/** Mesa del Egyptian Ratscrew: asientos, montón central, desafío en marcha y último suceso. */
export function RatscrewTable({ view, seats, language, controls, meIds, notice, onSlapPile }: Props) {
  const t = ratscrewCopy[language]
  const nameOf = (id: string) => seats.find((seat) => seat.id === id)?.name ?? '?'
  const top = view.pile.slice(-3)
  const eventText = describeEvent(view.lastEvent, nameOf, language)
  const status = view.phase === 'finished' && view.winnerId
    ? t.winner(nameOf(view.winnerId))
    : view.phase === 'claim' && view.claimantId
      ? t.claim(nameOf(view.claimantId))
      : view.challenge
        ? t.challenge(nameOf(view.challenge.challengerId), nameOf(view.activePlayerId), view.challenge.remaining)
        : meIds.includes(view.activePlayerId) ? t.yourTurn : t.turnOf(nameOf(view.activePlayerId))

  return (
    <div className="rs-table">
      <ol className="rs-seats" aria-label={t.title}>
        {view.players.map((player) => {
          const seat = seats.find((candidate) => candidate.id === player.id)
          const out = view.eliminated.includes(player.id)
          const count = view.counts[player.id] ?? 0
          const active = view.phase === 'playing' && view.activePlayerId === player.id
          // Quien acaba de llevarse el montón o de golpear en falso se marca un momento (la clave reinicia la animación).
          const event = view.lastEvent
          const won = event && event.playerId === player.id && (event.type === 'collect' || (event.type === 'slap' && event.valid))
          const missed = event?.type === 'slap' && !event.valid && event.playerId === player.id
          return (
            <li
              key={`${player.id}-${won || missed ? view.moves : 0}`}
              data-reaction-seat={player.id}
              className={`rs-seat${active ? ' is-active' : ''}${out ? ' is-out' : ''}${meIds.includes(player.id) ? ' is-me' : ''}${won ? ' is-winner' : ''}${missed ? ' is-miss' : ''}`}
              aria-current={active ? 'true' : undefined}
            >
              <strong className="member-name">
                <PlayerAvatar name={player.name} avatar={seat?.avatar} color={seat?.color} photoUrl={seat?.avatarUrl} />
                {player.name}{meIds.length === 1 && meIds[0] === player.id ? ` (${t.you})` : ''}
              </strong>
              <span className="rs-seat-count">{out ? t.out : count === 0 ? t.noCards : t.cards(count)}</span>
            </li>
          )
        })}
      </ol>

      <section className="rs-pile-area" aria-label={t.pile}>
        <div
          // Claves propias del montón: si coincidieran con las de la línea de suceso (hermanas), React dejaría copias viejas.
          key={view.lastEvent?.type === 'slap' || view.lastEvent?.type === 'collect' ? `pile-${view.moves}` : 'pile'}
          className={`rs-pile${view.lastEvent?.type === 'slap' && view.lastEvent.valid ? ' is-slapped' : ''}${view.lastEvent?.type === 'collect' ? ' is-collected' : ''}${onSlapPile ? ' is-tappable' : ''}`}
          role={onSlapPile ? 'button' : undefined}
          tabIndex={onSlapPile ? 0 : undefined}
          aria-label={onSlapPile ? t.slapPile : undefined}
          onPointerDown={onSlapPile ? (event) => { event.preventDefault(); onSlapPile() } : undefined}
          onKeyDown={onSlapPile ? (event) => { if (event.key === 'Enter') onSlapPile() } : undefined}
        >
          {view.lastEvent?.type === 'slap' && view.lastEvent.valid && <span className="rs-slap-hand" aria-hidden="true">✋</span>}
          {top.length === 0
            ? <span className="rs-pile-empty">{t.emptyPile}</span>
            : top.map((card, index) => <PileCard key={card.id} card={card} language={language} index={index - top.length + 1} />)}
          {view.burnedCount > 0 && <span className="rs-burned"><span className="dc-card pk-card rs-burned-card" aria-hidden="true"><CardBack /></span>{t.burned(view.burnedCount)}</span>}
        </div>
        <p className={`rs-status${view.phase === 'claim' ? ' is-claim' : ''}`} role="status" aria-live="polite">{status}</p>
        {/* Las líneas de suceso y aviso siempre ocupan su sitio: si aparecieran y desaparecieran, la mesa cambiaría de alto. */}
        <p className="rs-event" key={`event-${view.moves}`}>{eventText}</p>
        <p className="rs-notice" role="alert">{notice}</p>
        {onSlapPile && view.phase !== 'finished' && <p className="rs-tap-hint">{t.tapToSlap}</p>}
      </section>

      {view.phase !== 'finished' && <div className="rs-controls">{controls}</div>}
    </div>
  )
}

/** Teclas de un jugador en este dispositivo: poner carta y golpear. */
export function useRatscrewKeys(bindings: { play: string; slap: string; onPlay: () => void; onSlap: () => void }[], enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || target?.closest('input, textarea, select')) return
      const key = event.key.toLowerCase()
      for (const binding of bindings) {
        if (key === binding.play) { event.preventDefault(); binding.onPlay(); return }
        if (key === binding.slap) { event.preventDefault(); binding.onSlap(); return }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
}

/** Cuánto falta (ms) para poder recoger el montón ganado en un desafío, según la hora de la última jugada. */
export function claimWaitMs(view: RatscrewPublicView): number | null {
  if (view.phase !== 'claim' || view.claimAt === null) return null
  return Math.max(0, view.claimAt + CLAIM_DELAY_MS - (view.updatedAt ?? view.claimAt))
}
