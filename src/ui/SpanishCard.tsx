import { useId } from 'react'
import { rankLabel, type ChinchonCard, type SpanishSuit } from '../domain/chinchon'

// Cartas dibujadas en SVG propio: índices en las esquinas, palos repetidos según el número
// y figuras propias (sota, caballo y rey) de cuerpo entero que sostienen su palo. La caja 50×70 mantiene la proporción de la carta.
const WIDTH = 50
const HEIGHT = 70
const CENTER_X = WIDTH / 2
const CENTER_Y = HEIGHT / 2
const FACE = '#fbf8f1'

/** `useId` devuelve `:r0:`; los dos puntos dan problemas en `url(#…)` de algunos navegadores. */
function svgId(id: string): string {
  return `card${id.replace(/[^A-Za-z0-9_-]/g, '')}`
}

/** `fill` para los palos; `ink` para índices y trazos, con contraste AA sobre el fondo de la carta. */
const SUIT_COLORS: Record<SpanishSuit, { fill: string; ink: string; tint: string }> = {
  oros: { fill: '#e7ad2c', ink: '#7a5200', tint: '#f6ead0' },
  copas: { fill: '#df5143', ink: '#a3241a', tint: '#f7e1dd' },
  espadas: { fill: '#5277d6', ink: '#24408f', tint: '#e2e8f6' },
  bastos: { fill: '#47a35d', ink: '#1f6b33', tint: '#e0efe3' },
}

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[25, 35]],
  2: [[25, 21], [25, 49]],
  3: [[25, 18], [25, 35], [25, 52]],
  4: [[18, 21], [32, 21], [18, 49], [32, 49]],
  5: [[18, 21], [32, 21], [25, 35], [18, 49], [32, 49]],
  6: [[18, 19], [32, 19], [18, 35], [32, 35], [18, 51], [32, 51]],
  7: [[18, 19], [32, 19], [25, 27], [18, 35], [32, 35], [18, 51], [32, 51]],
}

/** Símbolo del palo centrado en (0, 0) dentro de una caja de 10×10. */
function SuitShape({ suit }: { suit: SpanishSuit }) {
  const { fill, ink } = SUIT_COLORS[suit]
  const stroke = { stroke: ink, strokeWidth: 0.6, strokeLinejoin: 'round' as const }
  switch (suit) {
    case 'oros':
      return (
        <g>
          <circle r="4.6" fill={fill} {...stroke} />
          <circle r="2.7" fill="none" stroke={ink} strokeWidth="0.6" />
          <circle r="0.9" fill={ink} />
        </g>
      )
    case 'copas':
      return (
        <g>
          <path d="M-4,-4.6 H4 Q4,0.6 0.9,1.6 V3 H2.6 V4.7 H-2.6 V3 H-0.9 V1.6 Q-4,0.6 -4,-4.6 Z" fill={fill} {...stroke} />
          <path d="M-3,-3.4 H3" stroke={FACE} strokeWidth="0.6" strokeLinecap="round" opacity="0.7" />
        </g>
      )
    case 'espadas':
      return (
        <g fill={fill} {...stroke}>
          <path d="M0,-5 L1.2,-3.5 V1.6 H-1.2 V-3.5 Z" />
          <rect x="-3.3" y="1.5" width="6.6" height="1.3" rx="0.5" />
          <rect x="-0.65" y="2.8" width="1.3" height="1.6" />
          <circle cy="4.6" r="0.75" />
        </g>
      )
    case 'bastos':
      return (
        <g fill={fill} {...stroke}>
          <path d="M-1.9,4.8 L-1.1,-2.8 Q-0.4,-5.3 1.8,-4.4 Q3,-3.4 1.9,-1.3 L1.3,4.8 Z" />
          <circle cx="-1.6" cy="-0.6" r="0.85" />
          <circle cx="1.9" cy="1.5" r="0.75" />
        </g>
      )
  }
}

/** Símbolo de un palo suelto, para etiquetas pequeñas como la del comodín. */
export function SuitIcon({ suit }: { suit: SpanishSuit }) {
  return (
    <svg className="suit-icon" viewBox="-5.5 -5.5 11 11" aria-hidden="true" focusable="false">
      <SuitShape suit={suit} />
    </svg>
  )
}

function Pip({ suit, x, y, size }: { suit: SpanishSuit; x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 10})`}>
      <SuitShape suit={suit} />
    </g>
  )
}

const OUTLINE = '#2b2233'
const SKIN = '#f2c7a0'
const HAIR = '#6b4423'
const GOLD = '#e7ad2c'
const IVORY = '#fffaf0'
/** Color secundario de la ropa de cada figura, para que no sea de un solo tono. */
const SECOND_COLORS: Record<SpanishSuit, string> = { oros: '#df5143', copas: '#5277d6', espadas: '#e7ad2c', bastos: '#c2492f' }

const line = { stroke: OUTLINE, strokeWidth: 0.5, strokeLinejoin: 'round' as const }
const limb = (color: string, width = 2.6) => ({ fill: 'none', stroke: color, strokeWidth: width, strokeLinecap: 'round' as const })

function Face({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={SKIN} {...line} />
      <circle cx={x - r * 0.38} cy={y} r="0.42" fill={OUTLINE} />
      <circle cx={x + r * 0.38} cy={y} r="0.42" fill={OUTLINE} />
      <path d={`M${x - 0.9},${y + r * 0.5} Q${x},${y + r * 0.72} ${x + 0.9},${y + r * 0.5}`} {...limb(OUTLINE, 0.4)} />
    </g>
  )
}

/** Sota: paje de pie con gorra de pluma que alza el palo. */
function Sota({ suit }: { suit: SpanishSuit }) {
  const main = SUIT_COLORS[suit].fill
  const second = SECOND_COLORS[suit]
  return (
    <g>
      <ellipse cx="25" cy="60.5" rx="9" ry="1.4" fill={OUTLINE} opacity="0.18" />
      <rect x="21.4" y="43" width="2.9" height="15.5" fill={second} {...line} />
      <rect x="25.7" y="43" width="2.9" height="15.5" fill={second} {...line} />
      <ellipse cx="22.3" cy="58.8" rx="2.5" ry="1.2" fill={OUTLINE} />
      <ellipse cx="27.7" cy="58.8" rx="2.5" ry="1.2" fill={OUTLINE} />
      <path d="M19.3,24.5 H30.7 L33.4,44.6 H16.6 Z" fill={main} {...line} />
      <path d="M17,42.4 H33.1 L33.4,44.6 H16.6 Z" fill={GOLD} {...line} />
      <path d="M25,24.6 V42.3" stroke={IVORY} strokeWidth="1.3" opacity="0.8" />
      <rect x="18.4" y="33" width="13.2" height="1.8" fill={OUTLINE} />
      <rect x="24" y="32.7" width="2" height="2.4" rx="0.4" fill={GOLD} />
      <path d="M19.6,25.6 L16.6,36.4" {...limb(main)} />
      <circle cx="16.4" cy="37.4" r="1.3" fill={SKIN} {...line} />
      <path d="M30.4,25.6 L33.6,19.6" {...limb(main)} />
      <circle cx="33.9" cy="18.6" r="1.3" fill={SKIN} {...line} />
      <Pip suit={suit} x={33.4} y={12.6} size={9} />
      <rect x="23.8" y="20.8" width="2.4" height="3" fill={SKIN} />
      <ellipse cx="25" cy="24.3" rx="4.4" ry="1.4" fill={IVORY} {...line} />
      <path d="M21.1,18.6 Q20.6,13.6 25,13.4 Q29.4,13.6 28.9,18.6 Z" fill={HAIR} />
      <Face x={25} y={17.8} r={3.6} />
      <ellipse cx="25" cy="14.2" rx="4.9" ry="1.7" fill={second} {...line} />
      <path d="M28.3,13.6 Q31.6,10.6 30.6,7.4 Q29.4,10.2 27,12.8 Z" fill={IVORY} {...line} />
    </g>
  )
}

/** Caballo: jinete sobre un caballo que mira a la izquierda, con el palo en alto. */
function Caballo({ suit }: { suit: SpanishSuit }) {
  const main = SUIT_COLORS[suit].fill
  const second = SECOND_COLORS[suit]
  const horse = '#efe7da'
  return (
    <g>
      <ellipse cx="25.5" cy="60.5" rx="11" ry="1.4" fill={OUTLINE} opacity="0.18" />
      <path d="M35.6,40.6 Q39.6,45 37.4,54" {...limb(HAIR, 2.2)} />
      {[[19.8, 0], [23, 0.6], [30.4, -0.6], [33.4, 0]].map(([x, lean]) => (
        <g key={x}>
          <path d={`M${x - 1.2},45 L${x - 1.1 + lean},56 H${x + 1.1 + lean} L${x + 1.2},45 Z`} fill={horse} {...line} />
          <rect x={x - 1.4 + lean} y="55.8" width="2.8" height="1.8" rx="0.5" fill={OUTLINE} />
        </g>
      ))}
      <ellipse cx="26.6" cy="42.8" rx="10.2" ry="5.8" fill={horse} {...line} />
      <path d="M17.2,43.4 Q15.6,36 18,30.8 L22.8,32.4 Q22.2,37 24.4,41.2 Z" fill={horse} {...line} />
      <path d="M18,30.8 Q15.2,30.6 12.8,35.6 Q12.2,37.6 14,37.9 Q15.8,37.8 17.2,35.8 Q19.8,34.6 22,33 Z" fill={horse} {...line} />
      <path d="M18.4,31 L18.8,28.2 L20.4,30.8 Z" fill={horse} {...line} />
      <circle cx="16.4" cy="33" r="0.5" fill={OUTLINE} />
      <path d="M19.2,30.2 Q23.8,32 23.8,40" {...limb(HAIR, 1.8)} />
      <path d="M14.6,36.8 L19.4,34" stroke={OUTLINE} strokeWidth="0.5" />
      <path d="M21.6,38.2 H31.4 L30.4,46.6 H22.6 Z" fill={second} {...line} />
      <path d="M22.3,44.6 H30.7 L30.4,46.6 H22.6 Z" fill={GOLD} {...line} />
      <path d="M26.2,38.6 L24.6,45.4" {...limb(main, 2.6)} />
      <rect x="23.2" y="45" width="2.6" height="2.6" rx="0.6" fill={OUTLINE} />
      <path d="M23,28 H29.4 L30,39 H22.2 Z" fill={main} {...line} />
      <rect x="22.4" y="34.2" width="7.4" height="1.4" fill={OUTLINE} />
      <path d="M23.6,29.4 L19.4,34" {...limb(main, 2.4)} />
      <circle cx="19.2" cy="34.2" r="1.2" fill={SKIN} {...line} />
      <path d="M28.8,29.4 L32.6,23.8" {...limb(main, 2.4)} />
      <circle cx="33" cy="22.9" r="1.2" fill={SKIN} {...line} />
      <Pip suit={suit} x={33.4} y={17.4} size={8.4} />
      <Face x={26.2} y={24.2} r={3.2} />
      <path d="M22.4,22.6 Q22.6,18.6 26.2,18.4 Q29.8,18.6 30,22.6 Z" fill={second} {...line} />
      <path d="M21.2,22.6 H31.2" stroke={OUTLINE} strokeWidth="1" strokeLinecap="round" />
      <path d="M26.2,18.6 Q24.6,14.6 27.4,12.4 Q27.4,15.6 26.8,18.6 Z" fill={IVORY} {...line} />
    </g>
  )
}

/** Rey: figura de pie con corona, barba y manto con armiño, que sostiene el palo. */
function Rey({ suit }: { suit: SpanishSuit }) {
  const main = SUIT_COLORS[suit].fill
  const second = SECOND_COLORS[suit]
  const ermine = [[23.6, 32], [26.4, 37], [23.8, 42], [26.2, 47], [24, 52], [26, 56.4]]
  return (
    <g>
      <ellipse cx="25" cy="60.5" rx="11" ry="1.4" fill={OUTLINE} opacity="0.18" />
      <path d="M17.2,26 H32.8 L36,59 H14 Z" fill={main} {...line} />
      <path d="M14.3,56.8 H35.7 L36,59 H14 Z" fill={GOLD} {...line} />
      <path d="M22.8,26 H27.2 L28.6,59 H21.4 Z" fill={IVORY} {...line} />
      {ermine.map(([x, y]) => <path key={y} d={`M${x},${y - 0.8} V${y + 0.8} M${x - 0.6},${y} H${x + 0.6}`} stroke={OUTLINE} strokeWidth="0.45" />)}
      <path d="M16,27.4 Q25,32.4 34,27.4 L33.2,24.6 Q25,28.4 16.8,24.6 Z" fill={second} {...line} />
      <path d="M18,28 L20.8,37" {...limb(second, 2.6)} />
      <circle cx="21" cy="37.8" r="1.3" fill={SKIN} {...line} />
      <path d="M32,28 L33.6,35.4" {...limb(second, 2.6)} />
      <circle cx="33.7" cy="36.3" r="1.3" fill={SKIN} {...line} />
      <path d="M33.7,35 V29.6" stroke={GOLD} strokeWidth="1" strokeLinecap="round" />
      <Pip suit={suit} x={33.7} y={25} size={8.4} />
      <Face x={25} y={18.8} r={3.6} />
      <path d="M21.4,19.4 Q21.6,26.4 25,26.8 Q28.4,26.4 28.6,19.4 Q27.4,22.6 25,22.6 Q22.6,22.6 21.4,19.4 Z" fill={HAIR} {...line} />
      <path d="M23.6,21.4 Q25,20.6 26.4,21.4" {...limb(HAIR, 0.9)} />
      <path d="M20.8,16.4 V10.8 L22.8,13.6 L25,9.4 L27.2,13.6 L29.2,10.8 V16.4 Z" fill={GOLD} {...line} />
      <circle cx="25" cy="14.4" r="0.9" fill={SECOND_COLORS.copas} />
      <circle cx="22.4" cy="15" r="0.6" fill={SECOND_COLORS.oros} />
      <circle cx="27.6" cy="15" r="0.6" fill={SECOND_COLORS.oros} />
    </g>
  )
}

const FIGURES: Record<number, (props: { suit: SpanishSuit }) => JSX.Element> = { 10: Sota, 11: Caballo, 12: Rey }

function Index({ label, color }: { label: string; color: string }) {
  const text = (rotate: boolean) => (
    <text
      x="3.4"
      y="12.6"
      fill={color}
      fontFamily="'DM Mono', monospace"
      fontSize="12.5"
      fontWeight="600"
      transform={rotate ? `rotate(180 ${CENTER_X} ${CENTER_Y})` : undefined}
    >{label}</text>
  )
  return <>{text(false)}{text(true)}</>
}

function Frame({ fill, stroke }: { fill: string; stroke: string }) {
  return <rect x="0.75" y="0.75" width={WIDTH - 1.5} height={HEIGHT - 1.5} rx="4.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
}

/** Anverso de una carta española o de un comodín. Es decorativo: el nombre accesible lo pone quien lo usa. */
export function SpanishCardFace({ card }: { card: ChinchonCard }) {
  const gradientId = svgId(useId())
  if (card.suit === 'comodin') {
    return (
      <svg className="card-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f6c453" />
            <stop offset="1" stopColor="#f08068" />
          </linearGradient>
        </defs>
        <Frame fill={`url(#${gradientId})`} stroke="#b9852a" />
        <rect x="7" y="7" width={WIDTH - 14} height={HEIGHT - 14} rx="3" fill="none" stroke="#17191f" strokeOpacity="0.35" strokeWidth="0.8" strokeDasharray="2 1.6" />
        <path
          transform={`translate(${CENTER_X} ${CENTER_Y}) scale(1.6)`}
          d="M0,-8 L2.35,-3.2 L7.6,-2.5 L3.8,1.2 L4.7,6.5 L0,4 L-4.7,6.5 L-3.8,1.2 L-7.6,-2.5 L-2.35,-3.2 Z"
          fill="#17191f"
        />
        <Index label={rankLabel(card)} color="#17191f" />
      </svg>
    )
  }

  const suit = card.suit
  const colors = SUIT_COLORS[suit]
  const Figure = FIGURES[card.rank]
  return (
    <svg className="card-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
      <Frame fill={FACE} stroke={colors.ink} />
      {Figure ? (
        <g>
          <rect x="11.5" y="5.5" width="27" height="59" rx="2.5" fill={colors.tint} stroke={colors.ink} strokeWidth="0.7" />
          <Figure suit={suit} />
        </g>
      ) : (
        (PIP_LAYOUTS[card.rank] ?? []).map(([x, y], index) => (
          <Pip key={index} suit={suit} x={x} y={y} size={card.rank === 1 ? 20 : 9} />
        ))
      )}
      <Index label={rankLabel(card)} color={colors.ink} />
      {/* Modo para daltonismo: la inicial del palo bajo el número (oculta salvo con la clase `color-blind`). */}
      <text className="cb-suit" x="3.6" y="23" fill={colors.ink} fontFamily="'DM Mono', monospace" fontSize="9" fontWeight="700">{SUIT_INITIALS[suit]}</text>
    </svg>
  )
}

/** Inicial de cada palo para el modo para daltonismo. */
const SUIT_INITIALS: Record<SpanishSuit, string> = { oros: 'O', copas: 'C', espadas: 'E', bastos: 'B' }

/** Reverso propio: retícula diagonal con un rombo central. */
/** Reverso de las cartas. Sus colores salen del ajuste «Reverso de las cartas» (variables `--back-*`). */
export function CardBack() {
  const patternId = svgId(useId())
  return (
    <svg className="card-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" style={{ fill: 'var(--back-bg, #2b2742)' }} />
          <path d="M0,0 H6 M0,0 V6" style={{ stroke: 'var(--back-line, #4a4270)' }} strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect x="0.75" y="0.75" width={WIDTH - 1.5} height={HEIGHT - 1.5} rx="4.5" fill={`url(#${patternId})`} style={{ stroke: 'var(--back-frame, #625889)' }} strokeWidth="1.5" />
      <rect x="4.5" y="4.5" width={WIDTH - 9} height={HEIGHT - 9} rx="2.5" fill="none" style={{ stroke: 'var(--back-accent, #f1bd42)' }} strokeOpacity="0.6" strokeWidth="0.7" />
      <path d={`M${CENTER_X},${CENTER_Y - 10} L${CENTER_X + 7},${CENTER_Y} L${CENTER_X},${CENTER_Y + 10} L${CENTER_X - 7},${CENTER_Y} Z`} style={{ fill: 'var(--back-bg, #2b2742)', stroke: 'var(--back-accent, #f1bd42)' }} strokeWidth="1" />
      <circle cx={CENTER_X} cy={CENTER_Y} r="2.2" style={{ fill: 'var(--back-accent, #f1bd42)' }} />
    </svg>
  )
}
