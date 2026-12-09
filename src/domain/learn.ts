// Modo «Aprender» (Fase 12): lecciones guiadas de cada juego, con cartas preparadas en la mesa. Cada paso explica algo
// y, si tiene opciones, solo acepta la correcta. Los textos están en la interfaz (`ui/learnCopy.ts`); aquí van las
// cartas, las opciones y la respuesta. `rule` dice qué regla del juego ilustra el paso: los tests comprueban con los
// motores que la respuesta es la buena.
import { CLOSE_BONUS, type ChinchonCard, type SpanishSuit } from './chinchon.ts'
import { pokerCard, type PokerCard, type PokerRank, type PokerSuit } from './pokerCards.ts'

export type LearnGame = 'chinchon' | 'brisca' | 'escoba' | 'tute' | 'cinquillo' | 'sieteymedio' | 'blackjack' | 'ocho' | 'hearts' | 'spades' | 'gin' | 'klondike' | 'mus' | 'poker' | 'ratscrew'

export const LEARN_GAMES: LearnGame[] = ['chinchon', 'brisca', 'escoba', 'tute', 'cinquillo', 'sieteymedio', 'blackjack', 'ocho', 'hearts', 'spades', 'gin', 'klondike', 'mus', 'poker', 'ratscrew']

/** Cartas de cada juego: españolas en el Chinchón, la Brisca, la Escoba, el Tute, el Cinquillo, el Siete y medio y el Mus, y americanas en el póker y el Egyptian Ratscrew. */
export type LearnCard<G extends LearnGame = LearnGame> = G extends 'chinchon' | 'brisca' | 'escoba' | 'tute' | 'cinquillo' | 'sieteymedio' | 'mus' ? ChinchonCard : PokerCard

/** Fila de cartas en la mesa (la mano, el descarte, el montón…); `id` da su título. */
export type LessonRow<C> = { id: string; cards: C[] }

/** Opción del paso: una o varias cartas, o un botón con texto (`id` da el texto; `label`, un texto fijo como «−10»). */
export type LessonChoice<C> = { id: string; cards?: C[]; label?: string }

/**
 * Regla del juego que ilustra el paso, para comprobar la respuesta con el motor:
 * - `meld`: la carta elegida forma combinación con las de la mesa.
 * - `max-points`: la carta que más puntos suma suelta.
 * - `draw`: robar del descarte si la carta visible ayuda.
 * - `best-discard` / `close`: el descarte que deja menos puntos o el que permite cerrar.
 * - `close-bonus`: lo que se apunta quien cierra sin cartas sueltas.
 * - `category`: la jugada de póker de la mano.
 * - `compare`: qué mano de póker gana.
 * - `challenge`: cuántas cartas se ponen ante una figura.
 * - `slap`: si se puede golpear el montón.
 * - `brisca-points`: la carta de la Brisca que más puntos vale.
 * - `brisca-trick`: la carta que gana la baza con ese triunfo.
 * - `brisca-bot`: la jugada que haría el bot normal (la que dan las pistas).
 * - `escoba-value`: lo que vale para sumar 15 la carta de la fila `card`.
 * - `escoba-capture`: las cartas de la mesa que suman 15 con la de la fila `card`.
 * - `escoba-sweep`: la carta que se lleva toda la mesa.
 * - `escoba-bot`: la jugada que haría el bot normal con esa mesa.
 * - `tute-sing`: el cante válido que más vale con ese triunfo.
 * - `cinquillo-legal`: la única carta que se puede poner con las de la fila `table` en la mesa.
 * - `cinquillo-bot`: la carta que pondría el bot normal con esa mano.
 * - `siete-value`: cuánto suman las cartas de la fila `hand` (la opción `halves-N` son N medios puntos).
 * - `siete-bust`: la mano que se pasa de siete y medio.
 * - `siete-bot`: pedir o plantarse como el bot normal con la fila `hand`.
 * - `mus-juego`: la mano del Mus que tiene juego (31 o más).
 * - `tute-follow`: la única carta que se puede jugar sin mazo (asistir y ganar, o fallar).
 * - `strategy`: un consejo de juego, sin una regla que lo decida.
 */
export type LessonRule = 'meld' | 'max-points' | 'draw' | 'best-discard' | 'close' | 'close-bonus' | 'category' | 'compare' | 'challenge' | 'slap' | 'brisca-points' | 'brisca-trick' | 'brisca-bot' | 'escoba-value' | 'escoba-capture' | 'escoba-sweep' | 'escoba-bot' | 'tute-sing' | 'tute-follow' | 'cinquillo-legal' | 'cinquillo-bot' | 'siete-value' | 'siete-bust' | 'siete-bot' | 'mus-juego' | 'strategy'

export type LessonStep<C> = {
  id: string
  rows: LessonRow<C>[]
  /** Sin opciones, el paso solo explica y se pasa con «Siguiente». */
  choices: LessonChoice<C>[]
  answer?: string
  rule?: LessonRule
}

export type Lesson<C> = { id: string; steps: LessonStep<C>[] }

const sp = (suit: SpanishSuit, rank: number): ChinchonCard => ({ id: `${suit}-${rank}`, suit, rank })
const joker: ChinchonCard = { id: 'comodin-1', suit: 'comodin', rank: 0 }
/** Opción de una sola carta, con la carta como identificador. */
const pick = <C extends { id: string }>(card: C): LessonChoice<C> => ({ id: card.id, cards: [card] })

const SUITS: Record<string, PokerSuit> = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' }
const RANKS: Record<string, PokerRank> = { A: 14, K: 13, Q: 12, J: 11, T: 10, 9: 9, 8: 8, 7: 7, 6: 6, 5: 5, 4: 4, 3: 3, 2: 2 }
/** Cartas americanas en notación corta: `As Kh Td` es as de picas, rey de corazones y diez de diamantes. */
const am = (cards: string): PokerCard[] => cards.split(' ').map((code) => { const rankCode = code.length === 3 ? code.slice(0, 2) : code[0]; return pokerCard(RANKS[rankCode], SUITS[code[code.length - 1]]) })

const turnHand = [sp('oros', 1), sp('oros', 2), sp('copas', 5), sp('copas', 6), sp('espadas', 12), sp('bastos', 3), sp('bastos', 11)]
const discardHand = [sp('copas', 5), sp('copas', 6), sp('copas', 7), sp('oros', 1), sp('espadas', 1), sp('bastos', 1), sp('oros', 12), sp('espadas', 6)]
const closeHand = [sp('copas', 5), sp('copas', 6), sp('copas', 7), sp('oros', 1), sp('espadas', 1), sp('bastos', 1), sp('oros', 12), sp('espadas', 2)]

const CHINCHON_LESSONS: Lesson<ChinchonCard>[] = [
  {
    id: 'cards',
    steps: [
      { id: 'deck', rows: [{ id: 'deck', cards: [sp('oros', 1), sp('copas', 7), sp('espadas', 10), sp('bastos', 11), sp('oros', 12), joker] }], choices: [] },
      { id: 'points', rule: 'max-points', rows: [], choices: [pick(sp('oros', 7)), pick(sp('copas', 11)), pick(joker)], answer: joker.id },
    ],
  },
  {
    id: 'melds',
    steps: [
      { id: 'group', rule: 'meld', rows: [{ id: 'hand', cards: [sp('oros', 7), sp('copas', 7)] }], choices: [pick(sp('espadas', 7)), pick(sp('oros', 6)), pick(sp('bastos', 12))], answer: 'espadas-7' },
      { id: 'run', rule: 'meld', rows: [{ id: 'hand', cards: [sp('copas', 4), sp('copas', 5)] }], choices: [pick(sp('oros', 6)), pick(sp('copas', 6)), pick(sp('bastos', 4))], answer: 'copas-6' },
      { id: 'seven-jack', rule: 'meld', rows: [{ id: 'hand', cards: [sp('bastos', 6), sp('bastos', 7)] }], choices: [pick(sp('bastos', 11)), pick(sp('oros', 10)), pick(sp('bastos', 10))], answer: 'bastos-10' },
      { id: 'joker', rule: 'meld', rows: [{ id: 'hand', cards: [sp('oros', 3), sp('oros', 4)] }], choices: [pick(sp('copas', 5)), pick(joker), pick(sp('espadas', 3))], answer: joker.id },
    ],
  },
  {
    id: 'turn',
    steps: [
      {
        id: 'draw',
        rule: 'draw',
        rows: [{ id: 'hand', cards: turnHand }, { id: 'discard', cards: [sp('copas', 7)] }],
        choices: [{ id: 'draw-deck' }, { id: 'draw-discard' }],
        answer: 'draw-discard',
      },
      { id: 'discard', rule: 'best-discard', rows: [], choices: discardHand.map(pick), answer: 'oros-12' },
    ],
  },
  {
    id: 'closing',
    steps: [
      { id: 'close', rule: 'close', rows: [], choices: closeHand.map(pick), answer: 'oros-12' },
      {
        id: 'bonus',
        rule: 'close-bonus',
        rows: [],
        choices: [{ id: '0', label: '0' }, { id: String(CLOSE_BONUS), label: `−${-CLOSE_BONUS}` }, { id: '10', label: '+10' }],
        answer: String(CLOSE_BONUS),
      },
      { id: 'chinchon', rows: [{ id: 'hand', cards: [1, 2, 3, 4, 5, 6, 7].map((rank) => sp('copas', rank)) }], choices: [] },
    ],
  },
]

const POKER_LESSONS: Lesson<PokerCard>[] = [
  {
    id: 'basics',
    steps: [
      { id: 'deal', rows: [{ id: 'hole', cards: am('As Ks') }, { id: 'board', cards: am('Qs Js 2d 7c Ts') }], choices: [] },
      {
        id: 'category',
        rule: 'category',
        rows: [{ id: 'hole', cards: am('8h 8c') }, { id: 'board', cards: am('8d Ks Kh 3c 2d') }],
        choices: [{ id: 'three-of-a-kind' }, { id: 'full-house' }, { id: 'two-pair' }],
        answer: 'full-house',
      },
    ],
  },
  {
    id: 'ranking',
    steps: [
      { id: 'flush-straight', rule: 'compare', rows: [], choices: [{ id: 'a', cards: am('2h 6h 9h Jh Kh') }, { id: 'b', cards: am('5c 6d 7s 8h 9c') }], answer: 'a' },
      { id: 'trips-two-pair', rule: 'compare', rows: [], choices: [{ id: 'a', cards: am('Ks Kd 4c 4h 9s') }, { id: 'b', cards: am('3s 3h 3d Qc 7d') }], answer: 'b' },
      { id: 'pairs', rule: 'compare', rows: [], choices: [{ id: 'a', cards: am('Ac Ad 7s 5h 2c') }, { id: 'b', cards: am('Kc Kh Qs Jd 9c') }], answer: 'a' },
    ],
  },
  {
    id: 'betting',
    steps: [
      { id: 'blinds', rows: [], choices: [] },
      { id: 'strong', rule: 'strategy', rows: [{ id: 'hole', cards: am('As Ah') }], choices: [{ id: 'fold' }, { id: 'call' }, { id: 'raise' }], answer: 'raise' },
      { id: 'weak', rule: 'strategy', rows: [{ id: 'hole', cards: am('7d 2c') }], choices: [{ id: 'fold' }, { id: 'call' }, { id: 'raise' }], answer: 'fold' },
      { id: 'free', rule: 'strategy', rows: [{ id: 'hole', cards: am('4c 9d') }, { id: 'board', cards: am('Ks Qh Jc 2h 6s') }], choices: [{ id: 'fold' }, { id: 'check' }, { id: 'bet' }], answer: 'check' },
    ],
  },
]

const RATSCREW_LESSONS: Lesson<PokerCard>[] = [
  {
    id: 'play',
    steps: [
      { id: 'turns', rows: [{ id: 'pile', cards: am('7c') }], choices: [] },
      { id: 'king', rule: 'challenge', rows: [{ id: 'pile', cards: am('4d Kc') }], choices: ['1', '2', '3', '4'].map((id) => ({ id, label: id })), answer: '3' },
      { id: 'ace', rule: 'challenge', rows: [{ id: 'pile', cards: am('9s Ah') }], choices: ['1', '2', '3', '4'].map((id) => ({ id, label: id })), answer: '4' },
    ],
  },
  {
    id: 'slap',
    steps: [
      { id: 'double', rule: 'slap', rows: [{ id: 'pile', cards: am('9s 5d 5c') }], choices: [{ id: 'slap' }, { id: 'wait' }], answer: 'slap' },
      { id: 'sandwich', rule: 'slap', rows: [{ id: 'pile', cards: am('5h Ks 5c') }], choices: [{ id: 'slap' }, { id: 'wait' }], answer: 'slap' },
      { id: 'nothing', rule: 'slap', rows: [{ id: 'pile', cards: am('Jd 5h 6s') }], choices: [{ id: 'slap' }, { id: 'wait' }], answer: 'wait' },
    ],
  },
]

// En la Brisca, la fila `trump` lleva la carta de triunfo y la fila `trick`, lo que ya hay jugado en la baza.
const BRISCA_LESSONS: Lesson<ChinchonCard>[] = [
  {
    id: 'cards',
    steps: [
      { id: 'deck', rows: [{ id: 'deck', cards: [sp('oros', 1), sp('copas', 3), sp('espadas', 12), sp('bastos', 11), sp('oros', 10), sp('copas', 7)] }], choices: [] },
      { id: 'points', rule: 'brisca-points', rows: [], choices: [pick(sp('copas', 12)), pick(sp('oros', 3)), pick(sp('bastos', 11))], answer: 'oros-3' },
    ],
  },
  {
    id: 'tricks',
    steps: [
      { id: 'suit', rule: 'brisca-trick', rows: [{ id: 'trump', cards: [sp('copas', 5)] }, { id: 'trick', cards: [sp('oros', 7)] }], choices: [pick(sp('bastos', 1)), pick(sp('oros', 12)), pick(sp('oros', 6))], answer: 'oros-12' },
      { id: 'order', rule: 'brisca-trick', rows: [{ id: 'trump', cards: [sp('bastos', 4)] }, { id: 'trick', cards: [sp('espadas', 12)] }], choices: [pick(sp('espadas', 11)), pick(sp('espadas', 3)), pick(sp('oros', 1))], answer: 'espadas-3' },
      { id: 'trump', rule: 'brisca-trick', rows: [{ id: 'trump', cards: [sp('copas', 5)] }, { id: 'trick', cards: [sp('oros', 1)] }], choices: [pick(sp('oros', 3)), pick(sp('copas', 2)), pick(sp('espadas', 12))], answer: 'copas-2' },
    ],
  },
  {
    id: 'play',
    steps: [
      {
        id: 'swap',
        rule: 'strategy',
        rows: [{ id: 'trump', cards: [sp('copas', 1)] }, { id: 'hand', cards: [sp('copas', 7), sp('oros', 4), sp('bastos', 5)] }],
        choices: [{ id: 'swap-seven' }, { id: 'keep' }],
        answer: 'swap-seven',
      },
      { id: 'dump', rule: 'brisca-bot', rows: [{ id: 'trump', cards: [sp('copas', 6)] }, { id: 'trick', cards: [sp('oros', 4)] }], choices: [pick(sp('copas', 1)), pick(sp('oros', 2)), pick(sp('bastos', 5))], answer: 'oros-2' },
      { id: 'rich', rule: 'brisca-bot', rows: [{ id: 'trump', cards: [sp('copas', 6)] }, { id: 'trick', cards: [sp('oros', 1)] }], choices: [pick(sp('bastos', 5)), pick(sp('copas', 4)), pick(sp('espadas', 6))], answer: 'copas-4' },
      { id: 'pairs', rows: [], choices: [] },
    ],
  },
]

// En la Escoba, la fila `table` lleva las cartas de la mesa y la fila `card`, la carta que se juega.
const ESCOBA_LESSONS: Lesson<ChinchonCard>[] = [
  {
    id: 'cards',
    steps: [
      { id: 'deck', rows: [{ id: 'deck', cards: [sp('oros', 1), sp('copas', 5), sp('espadas', 7), sp('bastos', 10), sp('oros', 11), sp('copas', 12)] }], choices: [] },
      {
        id: 'value',
        rule: 'escoba-value',
        rows: [{ id: 'card', cards: [sp('bastos', 11)] }],
        choices: [{ id: 'value-7', label: '7' }, { id: 'value-9', label: '9' }, { id: 'value-11', label: '11' }],
        answer: 'value-9',
      },
    ],
  },
  {
    id: 'capture',
    steps: [
      {
        id: 'sum',
        rule: 'escoba-capture',
        rows: [{ id: 'table', cards: [sp('oros', 4), sp('copas', 3), sp('espadas', 2), sp('bastos', 12)] }, { id: 'card', cards: [sp('copas', 5)] }],
        choices: [{ id: 'take-1', cards: [sp('oros', 4), sp('copas', 3), sp('espadas', 2)] }, { id: 'take-2', cards: [sp('bastos', 12)] }, { id: 'take-3', cards: [sp('oros', 4), sp('copas', 3)] }],
        answer: 'take-2',
      },
      {
        id: 'several',
        rule: 'escoba-capture',
        rows: [{ id: 'table', cards: [sp('oros', 2), sp('espadas', 3), sp('bastos', 6), sp('copas', 11)] }, { id: 'card', cards: [sp('oros', 12)] }],
        choices: [{ id: 'take-1', cards: [sp('bastos', 6)] }, { id: 'take-2', cards: [sp('copas', 11)] }, { id: 'take-3', cards: [sp('oros', 2), sp('espadas', 3)] }],
        answer: 'take-3',
      },
      {
        id: 'sweep',
        rule: 'escoba-sweep',
        rows: [{ id: 'table', cards: [sp('oros', 3), sp('copas', 4)] }],
        choices: [pick(sp('oros', 7)), pick(sp('espadas', 10)), pick(sp('bastos', 1))],
        answer: 'espadas-10',
      },
    ],
  },
  {
    id: 'points',
    steps: [
      { id: 'count', rows: [{ id: 'deck', cards: [sp('oros', 7), sp('copas', 7), sp('oros', 2), sp('espadas', 5)] }], choices: [] },
      {
        id: 'seven',
        rule: 'escoba-bot',
        rows: [{ id: 'table', cards: [sp('oros', 7), sp('espadas', 4), sp('copas', 3), sp('espadas', 5)] }],
        choices: [pick(sp('bastos', 12)), pick(sp('copas', 1))],
        answer: 'copas-1',
      },
      {
        id: 'safe',
        rule: 'escoba-bot',
        rows: [{ id: 'table', cards: [sp('espadas', 6)] }],
        choices: [pick(sp('oros', 7)), pick(sp('bastos', 12)), pick(sp('copas', 2))],
        answer: 'bastos-12',
      },
      { id: 'pairs', rows: [], choices: [] },
    ],
  },
]

// En el Tute, la fila `trump` lleva la carta de triunfo y la fila `trick`, lo que ya hay jugado en la baza.
const TUTE_LESSONS: Lesson<ChinchonCard>[] = [
  {
    id: 'basics',
    steps: [
      { id: 'deck', rows: [{ id: 'deck', cards: [sp('oros', 1), sp('copas', 3), sp('espadas', 12), sp('bastos', 11), sp('oros', 10)] }], choices: [] },
      { id: 'free', rows: [{ id: 'trump', cards: [sp('bastos', 6)] }], choices: [] },
    ],
  },
  {
    id: 'songs',
    steps: [
      {
        id: 'twenty',
        rule: 'tute-sing',
        rows: [{ id: 'trump', cards: [sp('copas', 5)] }],
        choices: [{ id: 'pair-1', cards: [sp('espadas', 12), sp('bastos', 11)] }, { id: 'pair-2', cards: [sp('oros', 12), sp('oros', 11)] }, { id: 'pair-3', cards: [sp('copas', 10), sp('copas', 11)] }],
        answer: 'pair-2',
      },
      {
        id: 'forty',
        rule: 'tute-sing',
        rows: [{ id: 'trump', cards: [sp('copas', 5)] }],
        choices: [{ id: 'pair-1', cards: [sp('oros', 12), sp('oros', 11)] }, { id: 'pair-2', cards: [sp('copas', 12), sp('copas', 11)] }],
        answer: 'pair-2',
      },
      { id: 'tute', rows: [{ id: 'hand', cards: [sp('oros', 12), sp('copas', 12), sp('espadas', 12), sp('bastos', 12)] }], choices: [] },
    ],
  },
  {
    id: 'arrastre',
    steps: [
      { id: 'follow', rule: 'tute-follow', rows: [{ id: 'trump', cards: [sp('copas', 5)] }, { id: 'trick', cards: [sp('oros', 7)] }], choices: [pick(sp('oros', 4)), pick(sp('oros', 3)), pick(sp('copas', 2))], answer: 'oros-3' },
      { id: 'cut', rule: 'tute-follow', rows: [{ id: 'trump', cards: [sp('copas', 5)] }, { id: 'trick', cards: [sp('espadas', 1)] }], choices: [pick(sp('oros', 4)), pick(sp('copas', 2)), pick(sp('bastos', 12))], answer: 'copas-2' },
      { id: 'last', rows: [], choices: [] },
    ],
  },
]

// En el Cinquillo, la fila `table` lleva las cartas que ya hay en la mesa.
const CINQUILLO_LESSONS: Lesson<ChinchonCard>[] = [
  {
    id: 'basics',
    steps: [
      { id: 'deck', rows: [{ id: 'deck', cards: [sp('oros', 5), sp('copas', 5), sp('espadas', 5), sp('bastos', 5)] }], choices: [] },
      { id: 'first', rule: 'cinquillo-legal', rows: [{ id: 'table', cards: [] }], choices: [pick(sp('copas', 5)), pick(sp('oros', 5)), pick(sp('oros', 6))], answer: 'oros-5' },
    ],
  },
  {
    id: 'lines',
    steps: [
      { id: 'next', rule: 'cinquillo-legal', rows: [{ id: 'table', cards: [sp('oros', 4), sp('oros', 5), sp('oros', 6)] }], choices: [pick(sp('oros', 2)), pick(sp('copas', 6)), pick(sp('oros', 7))], answer: 'oros-7' },
      { id: 'open', rule: 'cinquillo-legal', rows: [{ id: 'table', cards: [sp('oros', 5)] }], choices: [pick(sp('copas', 4)), pick(sp('copas', 5)), pick(sp('oros', 3))], answer: 'copas-5' },
      { id: 'jump', rule: 'cinquillo-legal', rows: [{ id: 'table', cards: [sp('oros', 5), sp('oros', 6), sp('oros', 7)] }], choices: [pick(sp('oros', 11)), pick(sp('oros', 10)), pick(sp('oros', 12))], answer: 'oros-10' },
    ],
  },
  {
    id: 'strategy',
    steps: [
      { id: 'unlock', rule: 'cinquillo-bot', rows: [{ id: 'table', cards: [sp('oros', 5), sp('oros', 6)] }], choices: [pick(sp('oros', 7)), pick(sp('copas', 5)), pick(sp('copas', 4))], answer: 'copas-5' },
      { id: 'points', rows: [], choices: [] },
    ],
  },
]

const SIETE_LESSONS: Lesson<ChinchonCard>[] = [
  {
    id: 'basics',
    steps: [
      { id: 'deck', rows: [{ id: 'deck', cards: [sp('oros', 1), sp('copas', 7), sp('espadas', 10), sp('bastos', 11), sp('oros', 12)] }], choices: [] },
      { id: 'value', rule: 'siete-value', rows: [{ id: 'hand', cards: [sp('oros', 4), sp('copas', 11)] }], choices: [{ id: 'halves-8' }, { id: 'halves-9' }, { id: 'halves-10' }], answer: 'halves-9' },
      {
        id: 'bust',
        rule: 'siete-bust',
        rows: [],
        choices: [{ id: 'hand-1', cards: [sp('oros', 5), sp('copas', 2)] }, { id: 'hand-2', cards: [sp('oros', 7), sp('copas', 12)] }, { id: 'hand-3', cards: [sp('oros', 4), sp('copas', 4)] }],
        answer: 'hand-3',
      },
    ],
  },
  {
    id: 'bank',
    steps: [
      { id: 'rules', rows: [{ id: 'bank', cards: [sp('bastos', 6), sp('oros', 10)] }], choices: [] },
      { id: 'points', rows: [{ id: 'hand', cards: [sp('copas', 7), sp('espadas', 11)] }], choices: [] },
    ],
  },
  {
    id: 'strategy',
    steps: [
      { id: 'low', rule: 'siete-bot', rows: [{ id: 'hand', cards: [sp('oros', 3), sp('copas', 10)] }], choices: [{ id: 'hit' }, { id: 'stand' }], answer: 'hit' },
      { id: 'high', rule: 'siete-bot', rows: [{ id: 'hand', cards: [sp('oros', 6)] }], choices: [{ id: 'hit' }, { id: 'stand' }], answer: 'stand' },
    ],
  },
]

// El Mus solo tiene contador (Fase 19): sus lecciones explican el juego y no hay partida de prueba.
const MUS_LESSONS: Lesson<ChinchonCard>[] = [
  {
    id: 'basics',
    steps: [
      { id: 'deck', rows: [{ id: 'deck', cards: [sp('oros', 3), sp('copas', 12), sp('espadas', 2), sp('bastos', 1)] }], choices: [] },
      { id: 'lances', rows: [], choices: [] },
    ],
  },
  {
    id: 'juego',
    steps: [
      { id: 'count', rows: [{ id: 'deck', cards: [sp('oros', 12), sp('copas', 11), sp('espadas', 10), sp('bastos', 1)] }], choices: [] },
      {
        id: 'which',
        rule: 'mus-juego',
        rows: [],
        choices: [
          { id: 'hand-1', cards: [sp('oros', 12), sp('copas', 7), sp('espadas', 6), sp('bastos', 5)] },
          { id: 'hand-2', cards: [sp('oros', 12), sp('copas', 3), sp('espadas', 11), sp('bastos', 1)] },
          { id: 'hand-3', cards: [sp('oros', 10), sp('copas', 11), sp('espadas', 4), sp('bastos', 5)] },
        ],
        answer: 'hand-2',
      },
    ],
  },
  {
    id: 'stones',
    steps: [
      { id: 'amarracos', rows: [], choices: [] },
      { id: 'ordago', rows: [], choices: [] },
    ],
  },
]

const BLACKJACK_LESSONS: Lesson<PokerCard>[] = [
  { id: 'basics', steps: [
    { id: 'deck', rows: [{ id: 'deck', cards: am('As Kh 7d 2c') }], choices: [] },
    { id: 'ace', rule: 'strategy', rows: [{ id: 'hand', cards: am('As 9h') }], choices: [{ id: 'total-10' }, { id: 'total-20' }, { id: 'total-21' }], answer: 'total-20' },
    { id: 'blackjack', rule: 'strategy', rows: [{ id: 'hand', cards: am('As Kh') }], choices: [{ id: 'ordinary' }, { id: 'blackjack' }, { id: 'bust' }], answer: 'blackjack' },
  ] },
  { id: 'turn', steps: [
    { id: 'hit', rule: 'strategy', rows: [{ id: 'hand', cards: am('8s 3h') }], choices: [{ id: 'hit' }, { id: 'stand' }], answer: 'hit' },
    { id: 'stand', rule: 'strategy', rows: [{ id: 'hand', cards: am('Ts 7h') }], choices: [{ id: 'hit' }, { id: 'stand' }], answer: 'stand' },
  ] },
  { id: 'dealer', steps: [
    { id: 'rules', rows: [{ id: 'dealer', cards: am('9s 7h') }], choices: [] },
    { id: 'result', rows: [], choices: [] },
  ] },
]

const OCHO_LESSONS: Lesson<PokerCard>[] = [
  { id: 'basics', steps: [
    { id: 'goal', rows: [{ id: 'hand', cards: am('Kh 7d 2c 8s 5h') }], choices: [] },
    { id: 'match', rule: 'strategy', rows: [{ id: 'table', cards: am('5h') }, { id: 'hand', cards: am('9s 5c Kd') }], choices: [pick(am('9s')[0]), pick(am('5c')[0]), pick(am('Kd')[0])], answer: '5c' },
    { id: 'suit', rule: 'strategy', rows: [{ id: 'table', cards: am('5h') }, { id: 'hand', cards: am('9s 2h Kd') }], choices: [pick(am('9s')[0]), pick(am('2h')[0]), pick(am('Kd')[0])], answer: '2h' },
  ] },
  { id: 'eights', steps: [
    { id: 'wild', rows: [{ id: 'hand', cards: am('8s') }], choices: [] },
    { id: 'keep', rule: 'strategy', rows: [{ id: 'table', cards: am('5h') }, { id: 'hand', cards: am('8s 5c 9d') }], choices: [pick(am('8s')[0]), pick(am('5c')[0]), pick(am('9d')[0])], answer: '5c' },
    { id: 'choose', rule: 'strategy', rows: [{ id: 'hand', cards: am('8s 3h 6h 9h') }], choices: [{ id: 'suit-hearts' }, { id: 'suit-spades' }, { id: 'suit-clubs' }], answer: 'suit-hearts' },
  ] },
  { id: 'scoring', steps: [
    { id: 'points', rule: 'strategy', rows: [{ id: 'hand', cards: am('8c Kd 3s') }], choices: [{ id: 'points-63' }, { id: 'points-13' }, { id: 'points-61' }], answer: 'points-63' },
    { id: 'end', rows: [], choices: [] },
  ] },
]

const HEARTS_LESSONS: Lesson<PokerCard>[] = [
  { id: 'basics', steps: [
    { id: 'goal', rows: [{ id: 'hand', cards: am('Qs 5h 9c') }], choices: [] },
    { id: 'points', rule: 'strategy', rows: [{ id: 'trick', cards: am('Qs 5h 9c') }], choices: [{ id: 'points-14' }, { id: 'points-1' }, { id: 'points-27' }], answer: 'points-14' },
  ] },
  { id: 'tricks', steps: [
    { id: 'follow', rule: 'strategy', rows: [{ id: 'trick', cards: am('7d') }, { id: 'hand', cards: am('3d Kd 9h') }], choices: [pick(am('3d')[0]), pick(am('9h')[0]), pick(am('Kd')[0])], answer: '3d' },
    { id: 'void', rule: 'strategy', rows: [{ id: 'trick', cards: am('7d') }, { id: 'hand', cards: am('Qs 4c 9h') }], choices: [pick(am('Qs')[0]), pick(am('4c')[0]), pick(am('9h')[0])], answer: 'Qs' },
  ] },
  { id: 'passing', steps: [
    { id: 'queen', rule: 'strategy', rows: [{ id: 'hand', cards: am('Qs 3d 4c') }], choices: [pick(am('Qs')[0]), pick(am('3d')[0]), pick(am('4c')[0])], answer: 'Qs' },
    { id: 'moon', rows: [], choices: [] },
  ] },
]

const SPADES_LESSONS: Lesson<PokerCard>[] = [
  { id: 'basics', steps: [
    { id: 'goal', rows: [{ id: 'hand', cards: am('As Ks 7s Ah Kd 4c') }], choices: [] },
    { id: 'bid', rule: 'strategy', rows: [{ id: 'hand', cards: am('As Kh Ad Qs 9s 7s 5s 4c 3c 2d 8h 6h 3h') }], choices: [{ id: 'bid-1' }, { id: 'bid-5' }, { id: 'bid-11' }], answer: 'bid-5' },
  ] },
  { id: 'tricks', steps: [
    { id: 'trump', rule: 'strategy', rows: [{ id: 'trick', cards: am('Ah 2s') }, { id: 'hand', cards: am('Kh 5s 9c') }], choices: [pick(am('Kh')[0]), pick(am('5s')[0]), pick(am('9c')[0])], answer: 'Kh' },
    { id: 'partner', rule: 'strategy', rows: [{ id: 'trick', cards: am('Kd 3d') }, { id: 'hand', cards: am('9d Ad 4c') }], choices: [pick(am('9d')[0]), pick(am('Ad')[0]), pick(am('4c')[0])], answer: '9d' },
  ] },
  { id: 'scoring', steps: [
    { id: 'contract', rule: 'strategy', rows: [], choices: [{ id: 'points-71' }, { id: 'points-70' }, { id: 'points-30' }], answer: 'points-71' },
    { id: 'end', rows: [], choices: [] },
  ] },
]

const GIN_LESSONS: Lesson<PokerCard>[] = [
  { id: 'basics', steps: [
    { id: 'goal', rows: [{ id: 'hand', cards: am('As 2s 3s 7h 7d 7c 9c Kd') }], choices: [] },
    { id: 'melds', rule: 'strategy', rows: [{ id: 'hand', cards: am('As 2s 3s 7h 7d 7c 9c Kd') }], choices: [{ id: 'points-19' }, { id: 'points-10' }, { id: 'points-29' }], answer: 'points-19' },
  ] },
  { id: 'turn', steps: [
    { id: 'draw', rule: 'strategy', rows: [{ id: 'discard', cards: am('4s') }, { id: 'hand', cards: am('2s 3s 9d Kh') }], choices: [{ id: 'draw-discard' }, { id: 'draw-deck' }], answer: 'draw-discard' },
    { id: 'discard', rule: 'strategy', rows: [{ id: 'hand', cards: am('As 2s 3s 7h 7d 7c 9c Kd') }], choices: [pick(am('Kd')[0]), pick(am('7h')[0]), pick(am('2s')[0])], answer: 'Kd' },
  ] },
  { id: 'knocking', steps: [
    { id: 'knock', rule: 'strategy', rows: [{ id: 'hand', cards: am('As 2s 3s 7h 7d 7c 9c Tc Jc 6h') }], choices: [{ id: 'knock-yes' }, { id: 'knock-no' }], answer: 'knock-yes' },
    { id: 'score', rule: 'strategy', rows: [], choices: [{ id: 'points-16' }, { id: 'points-4' }, { id: 'points-25' }], answer: 'points-16' },
    { id: 'end', rows: [], choices: [] },
  ] },
]

const KLONDIKE_LESSONS: Lesson<PokerCard>[] = [
  { id: 'basics', steps: [
    { id: 'goal', rows: [{ id: 'table', cards: am('Ah 2h 3h Ks') }], choices: [] },
    { id: 'stack', rule: 'strategy', rows: [{ id: 'table', cards: am('Qh') }], choices: [pick(am('Js')[0]), pick(am('Jh')[0]), pick(am('Ts')[0])], answer: 'Js' },
  ] },
  { id: 'foundations', steps: [
    { id: 'found', rule: 'strategy', rows: [{ id: 'table', cards: am('Ah 2h') }], choices: [pick(am('3h')[0]), pick(am('3s')[0]), pick(am('4h')[0])], answer: '3h' },
    { id: 'reveal', rule: 'strategy', rows: [{ id: 'table', cards: am('8h 7s') }], choices: [{ id: 'play-covered' }, { id: 'draw-deck' }], answer: 'play-covered' },
  ] },
  { id: 'special', steps: [
    { id: 'king', rule: 'strategy', rows: [], choices: [pick(am('Kh')[0]), pick(am('Qs')[0]), pick(am('Jd')[0])], answer: 'Kh' },
    { id: 'stock', rows: [], choices: [] },
  ] },
]

export const LESSONS: { [G in LearnGame]: Lesson<LearnCard<G>>[] } = {
  chinchon: CHINCHON_LESSONS,
  brisca: BRISCA_LESSONS,
  escoba: ESCOBA_LESSONS,
  tute: TUTE_LESSONS,
  cinquillo: CINQUILLO_LESSONS,
  sieteymedio: SIETE_LESSONS,
  blackjack: BLACKJACK_LESSONS,
  ocho: OCHO_LESSONS,
  hearts: HEARTS_LESSONS,
  spades: SPADES_LESSONS,
  gin: GIN_LESSONS,
  klondike: KLONDIKE_LESSONS,
  mus: MUS_LESSONS,
  poker: POKER_LESSONS,
  ratscrew: RATSCREW_LESSONS,
}

/** Juegos con partida de prueba al acabar las lecciones: todos menos el Mus, que solo tiene contador. */
export const hasPractice = (game: LearnGame) => game !== 'mus'

/** Si la opción elegida es la correcta. Un paso sin opciones no tiene respuesta que acertar. */
export function isCorrectChoice(step: Pick<LessonStep<unknown>, 'answer'>, choiceId: string): boolean {
  return step.answer !== undefined && step.answer === choiceId
}

// Progreso: lecciones completadas en este dispositivo (decisión del 2026-12-08). No es historial de partidas ni
// estadística: solo marca qué lecciones ya se hicieron.

/** Identificador de una lección en el progreso: `juego/lección`. */
export type LessonKey = `${LearnGame}/${string}`

export const lessonKey = (game: LearnGame, lessonId: string): LessonKey => `${game}/${lessonId}`

const KNOWN_KEYS = new Set<string>(LEARN_GAMES.flatMap((game) => LESSONS[game].map((lesson) => lessonKey(game, lesson.id))))

/** Lee el progreso guardado: solo lecciones que existen, sin repetidas. */
export function readLearnProgress(value: unknown): LessonKey[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((key): key is LessonKey => typeof key === 'string' && KNOWN_KEYS.has(key)))]
}

export function completeLesson(progress: LessonKey[], key: LessonKey): LessonKey[] {
  return progress.includes(key) ? progress : [...progress, key]
}

/** Lecciones completadas de un juego y cuántas tiene. */
export function gameProgress(progress: LessonKey[], game: LearnGame): { done: number; total: number } {
  const lessons = LESSONS[game]
  return { done: lessons.filter((lesson) => progress.includes(lessonKey(game, lesson.id))).length, total: lessons.length }
}
