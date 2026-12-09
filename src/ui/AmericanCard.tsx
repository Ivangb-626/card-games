// Cartas de la baraja americana con diseño propio en SVG, a la misma escala que las españolas.
import type { PokerCard, PokerSuit } from '../domain/pokerCards'
import { pokerRankLabel } from '../domain/pokerCards'
import type { Language } from './language'

const WIDTH = 50
const HEIGHT = 70
const FACE = '#fbf8f1'

/** Colores de palo desde variables CSS: el ajuste «cuatro colores» pinta diamantes en azul y tréboles en verde. */
const SUIT_COLORS: Record<PokerSuit, string> = {
  hearts: 'var(--suit-hearts, #c8333f)',
  diamonds: 'var(--suit-diamonds, #c8333f)',
  spades: 'var(--suit-spades, #17191f)',
  clubs: 'var(--suit-clubs, #17191f)',
}

/** Palo dibujado en una caja de 20×20: igual en todos los dispositivos, sin depender de fuentes ni emojis. */
function SuitShape({ suit, x, y, size }: { suit: PokerSuit; x: number; y: number; size: number }) {
  const scale = size / 20
  const fill = SUIT_COLORS[suit]
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${scale})`} style={{ fill }}>
      {suit === 'hearts' && <path d="M10 17.5C10 17.5 2 12 2 6.6C2 3.6 4.3 2 6.4 2C8.1 2 9.3 3 10 4.4C10.7 3 11.9 2 13.6 2C15.7 2 18 3.6 18 6.6C18 12 10 17.5 10 17.5Z" />}
      {suit === 'diamonds' && <path d="M10 1.5L16.8 10L10 18.5L3.2 10Z" />}
      {suit === 'spades' && <path d="M10 1.5C10 1.5 2 7.6 2 11.8C2 14.4 4 15.8 6 15.8C7.4 15.8 8.5 15.2 9.2 14.3L8.1 18.5H11.9L10.8 14.3C11.5 15.2 12.6 15.8 14 15.8C16 15.8 18 14.4 18 11.8C18 7.6 10 1.5 10 1.5Z" />}
      {suit === 'clubs' && (
        <>
          <circle cx="10" cy="5.6" r="3.7" />
          <circle cx="5.4" cy="11.2" r="3.7" />
          <circle cx="14.6" cy="11.2" r="3.7" />
          <path d="M9 10.5L8.1 18.5H11.9L11 10.5Z" />
        </>
      )}
    </g>
  )
}

/** Posiciones de los símbolos en las cartas numéricas, dentro del marco central. */
const PIPS: Record<number, [number, number][]> = {
  2: [[25, 18], [25, 52]],
  3: [[25, 16], [25, 35], [25, 54]],
  4: [[17, 18], [33, 18], [17, 52], [33, 52]],
  5: [[17, 18], [33, 18], [25, 35], [17, 52], [33, 52]],
  6: [[17, 18], [33, 18], [17, 35], [33, 35], [17, 52], [33, 52]],
  7: [[17, 18], [33, 18], [25, 26.5], [17, 35], [33, 35], [17, 52], [33, 52]],
  8: [[17, 18], [33, 18], [25, 26.5], [17, 35], [33, 35], [25, 43.5], [17, 52], [33, 52]],
  9: [[17, 16], [33, 16], [17, 28.7], [33, 28.7], [25, 35], [17, 41.3], [33, 41.3], [17, 54], [33, 54]],
  10: [[17, 16], [33, 16], [25, 22.3], [17, 28.7], [33, 28.7], [17, 41.3], [33, 41.3], [25, 47.7], [17, 54], [33, 54]],
}

const FACE_LETTERS: Record<number, string> = { 11: 'J', 12: 'Q', 13: 'K' }

function Index({ card }: { card: PokerCard }) {
  const label = card.rank === 10 ? '10' : pokerRankLabel(card.rank)
  const color = SUIT_COLORS[card.suit]
  const corner = (rotate: boolean) => (
    <g transform={rotate ? `rotate(180 ${WIDTH / 2} ${HEIGHT / 2})` : undefined}>
      <text x="5.6" y="10.4" textAnchor="middle" style={{ fill: color }} fontSize={label.length > 1 ? 7.4 : 9} fontWeight="700" fontFamily="'DM Mono', ui-monospace, monospace">{label}</text>
      <SuitShape suit={card.suit} x={5.6} y={15.4} size={6} />
    </g>
  )
  return <>{corner(false)}{corner(true)}</>
}

/** Anverso de una carta americana. Es decorativo: el nombre accesible lo pone quien lo usa. */
export function AmericanCardFace({ card }: { card: PokerCard }) {
  const color = SUIT_COLORS[card.suit]
  const letter = FACE_LETTERS[card.rank]
  return (
    <svg className="card-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
      <rect x="0.75" y="0.75" width={WIDTH - 1.5} height={HEIGHT - 1.5} rx="4.5" fill={FACE} style={{ stroke: color }} strokeOpacity="0.55" strokeWidth="1.5" />
      {letter ? (
        <g>
          <rect x="11.5" y="8" width="27" height="54" rx="2.5" style={{ fill: color, stroke: color }} fillOpacity="0.08" strokeWidth="0.7" />
          <text x="25" y="38" textAnchor="middle" style={{ fill: color }} fontSize="20" fontWeight="700" fontFamily="Georgia, 'Times New Roman', serif">{letter}</text>
          <SuitShape suit={card.suit} x={25} y={49} size={9} />
        </g>
      ) : card.rank === 14 ? (
        <SuitShape suit={card.suit} x={25} y={35} size={22} />
      ) : (
        (PIPS[card.rank] ?? []).map(([x, y], index) => <SuitShape key={index} suit={card.suit} x={x} y={y} size={9} />)
      )}
      <Index card={card} />
      {/* Modo para daltonismo: el palo, grande, en la esquina de abajo a la izquierda (oculto sin la clase `color-blind`). */}
      <text className="cb-suit" x="3" y={HEIGHT - 4} style={{ fill: color }} fontSize="12" fontWeight="700">{SUIT_GLYPHS[card.suit]}</text>
    </svg>
  )
}

export const SUIT_GLYPHS: Record<PokerSuit, string> = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' }

const RANK_NAMES: Record<Language, Record<number, string>> = {
  es: { 11: 'Jota', 12: 'Reina', 13: 'Rey', 14: 'As' },
  en: { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' },
  it: { 11: 'Fante', 12: 'Regina', 13: 'Re', 14: 'Asso' },
  eu: { 11: 'Txanka', 12: 'Erregina', 13: 'Errege', 14: 'Bateko' },
}

const SUIT_NAMES: Record<Language, Record<PokerSuit, string>> = {
  es: { spades: 'picas', hearts: 'corazones', diamonds: 'diamantes', clubs: 'tréboles' },
  en: { spades: 'spades', hearts: 'hearts', diamonds: 'diamonds', clubs: 'clubs' },
  it: { spades: 'picche', hearts: 'cuori', diamonds: 'quadri', clubs: 'fiori' },
  eu: { spades: 'pikak', hearts: 'bihotzak', diamonds: 'diamanteak', clubs: 'hirustak' },
}

export const americanSuitName = (suit: PokerSuit, language: Language): string => SUIT_NAMES[language][suit]

export function americanCardName(card: PokerCard, language: Language): string {
  const rank = RANK_NAMES[language][card.rank] ?? String(card.rank)
  const suit = SUIT_NAMES[language][card.suit]
  return { es: `${rank} de ${suit}`, en: `${rank} of ${suit}`, it: `${rank} di ${suit}`, eu: `${suit} ${rank}` }[language]
}
