// Evaluador de manos de póker: la mejor jugada de 5 cartas entre las 7 disponibles (Texas Hold'em) o con exactamente
// dos cartas propias y tres de la mesa (Omaha), con desempate por kickers. Con short deck cambia el ranking: el trío
// gana a la escalera, el color gana al full y A-6-7-8-9 es escalera. Sin dependencias para la Edge Function.
import type { PokerCard } from './pokerCards.ts'

export type PokerHandCategory =
  | 'high-card'
  | 'pair'
  | 'two-pair'
  | 'three-of-a-kind'
  | 'straight'
  | 'flush'
  | 'full-house'
  | 'four-of-a-kind'
  | 'straight-flush'

const CATEGORY_ORDER: PokerHandCategory[] = [
  'high-card', 'pair', 'two-pair', 'three-of-a-kind', 'straight', 'flush', 'full-house', 'four-of-a-kind', 'straight-flush',
]
/** Short deck: el trío gana a la escalera y el color, al full. */
const SHORT_DECK_ORDER: PokerHandCategory[] = [
  'high-card', 'pair', 'two-pair', 'straight', 'three-of-a-kind', 'full-house', 'flush', 'four-of-a-kind', 'straight-flush',
]

/** Reglas que cambian cómo se valoran las manos (variantes del póker). */
export type PokerHandRules = {
  /** Baraja de 36 cartas (del 6 al as) con su propio ranking. */
  shortDeck?: boolean
  /** Cuatro cartas propias: se usan exactamente dos con tres de la mesa. */
  omaha?: boolean
}

const rankingOf = (shortDeck = false) => shortDeck ? SHORT_DECK_ORDER : CATEGORY_ORDER

export type PokerHandValue = {
  category: PokerHandCategory
  /** Rangos que deciden un empate, de más a menos importante. */
  tiebreak: number[]
  /** Las 5 cartas de la jugada, ordenadas como se leen (primero el trío, luego la pareja…). */
  cards: PokerCard[]
}

/**
 * Escalera más alta de unos rangos distintos y ordenados de mayor a menor; la rueda A-2-3-4-5 vale 5 y, con short deck,
 * A-6-7-8-9 vale 9.
 */
function straightHigh(ranks: number[], shortDeck = false): number | null {
  const unique = [...new Set(ranks)]
  if (unique.length !== 5) return null
  if (unique[0] - unique[4] === 4) return unique[0]
  if (shortDeck) return unique.join() === '14,9,8,7,6' ? 9 : null
  return unique.join() === '14,5,4,3,2' ? 5 : null
}

function evaluateFive(cards: PokerCard[], shortDeck = false): PokerHandValue {
  const sorted = [...cards].sort((first, second) => second.rank - first.rank)
  const ranks = sorted.map((card) => card.rank)
  const flush = sorted.every((card) => card.suit === sorted[0].suit)
  const high = straightHigh(ranks, shortDeck)
  if (high !== null) {
    // En la rueda, el as va al final.
    const ordered = high !== 14 && ranks[0] === 14 ? [...sorted.slice(1), sorted[0]] : sorted
    return { category: flush ? 'straight-flush' : 'straight', tiebreak: [high], cards: ordered }
  }
  if (flush) return { category: 'flush', tiebreak: ranks, cards: sorted }

  const counts = new Map<number, number>()
  for (const rank of ranks) counts.set(rank, (counts.get(rank) ?? 0) + 1)
  const groups = [...counts.entries()].sort((first, second) => second[1] - first[1] || second[0] - first[0])
  const tiebreak = groups.map(([rank]) => rank)
  const ordered = groups.flatMap(([rank]) => sorted.filter((card) => card.rank === rank))
  const shape = groups.map(([, count]) => count).join('')
  const category: PokerHandCategory = shape === '41' ? 'four-of-a-kind'
    : shape === '32' ? 'full-house'
    : shape === '311' ? 'three-of-a-kind'
    : shape === '221' ? 'two-pair'
    : shape === '2111' ? 'pair'
    : 'high-card'
  return { category, tiebreak, cards: ordered }
}

/** Positivo si `first` gana, negativo si gana `second` y 0 si empatan. */
export function comparePokerHands(first: PokerHandValue, second: PokerHandValue, shortDeck = false): number {
  const ranking = rankingOf(shortDeck)
  const byCategory = ranking.indexOf(first.category) - ranking.indexOf(second.category)
  if (byCategory !== 0) return byCategory
  for (let index = 0; index < first.tiebreak.length; index += 1) {
    const difference = first.tiebreak[index] - (second.tiebreak[index] ?? 0)
    if (difference !== 0) return difference
  }
  return 0
}

/** Posiciones de cada combinación de 5 cartas entre 5, 6 o 7, calculadas una sola vez. */
const COMBINATIONS: Record<number, number[][]> = Object.fromEntries([5, 6, 7].map((size) => {
  const combinations: number[][] = []
  const pick = (start: number, chosen: number[]) => {
    if (chosen.length === 5) {
      combinations.push(chosen)
      return
    }
    for (let index = start; index <= size - (5 - chosen.length); index += 1) pick(index + 1, [...chosen, index])
  }
  pick(0, [])
  return [size, combinations]
}))

/**
 * Puntuación numérica de 5 cartas: mayor es mejor y empatan las manos que empatan. Equivale a la categoría y el
 * desempate de `evaluateFive`, pero sin crear objetos, para las simulaciones del bot.
 */
/** Posición de cada categoría (en el orden estándar) dentro del ranking de short deck. */
const SHORT_DECK_RANK = CATEGORY_ORDER.map((category) => SHORT_DECK_ORDER.indexOf(category))

function scoreFive(cards: PokerCard[], positions: number[], shortDeck = false): number {
  const ranks = positions.map((position) => cards[position].rank as number)
  // Orden de mayor a menor por inserción: son 5 cartas.
  for (let index = 1; index < 5; index += 1) {
    const rank = ranks[index]
    let slot = index - 1
    while (slot >= 0 && ranks[slot] < rank) {
      ranks[slot + 1] = ranks[slot]
      slot -= 1
    }
    ranks[slot + 1] = rank
  }
  const suit = cards[positions[0]].suit
  const flush = positions.every((position) => cards[position].suit === suit)
  const distinct = ranks[0] !== ranks[1] && ranks[1] !== ranks[2] && ranks[2] !== ranks[3] && ranks[3] !== ranks[4]
  const wheel = shortDeck ? ranks[0] === 14 && ranks[1] === 9 && ranks[4] === 6 : ranks[0] === 14 && ranks[1] === 5
  const high = !distinct ? 0 : ranks[0] - ranks[4] === 4 ? ranks[0] : wheel ? ranks[1] : 0
  const encode = (category: number, tiebreak: number[]) => {
    let score = shortDeck ? SHORT_DECK_RANK[category] : category
    for (let index = 0; index < 5; index += 1) score = score * 15 + (tiebreak[index] ?? 0)
    return score
  }
  if (high) return encode(flush ? 8 : 4, [high])
  if (flush) return encode(5, ranks)
  // Grupos de cartas iguales, ya juntas por estar ordenadas: [cantidad, rango].
  const groups: [number, number][] = []
  for (const rank of ranks) {
    const last = groups[groups.length - 1]
    if (last && last[1] === rank) last[0] += 1
    else groups.push([1, rank])
  }
  groups.sort((first, second) => second[0] - first[0] || second[1] - first[1])
  const top = groups[0][0]
  const category = top === 4 ? 7 : top === 3 ? (groups[1][0] === 2 ? 6 : 3) : top === 2 ? (groups[1][0] === 2 ? 2 : 1) : 0
  return encode(category, groups.map((group) => group[1]))
}

/** Puntuación de la mejor jugada de 5 entre 5, 6 o 7 cartas: sirve para comparar manos rápidamente. */
export function pokerHandScore(cards: PokerCard[], shortDeck = false): number {
  const combinations = COMBINATIONS[cards.length]
  if (!combinations) throw new Error('pokerHandScore necesita entre 5 y 7 cartas')
  let best = -1
  for (const positions of combinations) best = Math.max(best, scoreFive(cards, positions, shortDeck))
  return best
}

/** Mejor jugada de 5 cartas entre 5, 6 o 7. */
export function evaluatePokerHand(cards: PokerCard[], shortDeck = false): PokerHandValue {
  const combinations = COMBINATIONS[cards.length]
  if (!combinations) throw new Error('evaluatePokerHand necesita entre 5 y 7 cartas')
  let best = combinations[0]
  let bestScore = -1
  for (const positions of combinations) {
    const score = scoreFive(cards, positions, shortDeck)
    if (score > bestScore) {
      best = positions
      bestScore = score
    }
  }
  return evaluateFive(best.map((position) => cards[position]), shortDeck)
}

/** Cada combinación de Omaha: dos cartas propias y tres de la mesa. */
function omahaFives(hole: PokerCard[], board: PokerCard[]): PokerCard[][] {
  const fives: PokerCard[][] = []
  for (let a = 0; a < hole.length; a += 1) {
    for (let b = a + 1; b < hole.length; b += 1) {
      for (let c = 0; c < board.length; c += 1) {
        for (let d = c + 1; d < board.length; d += 1) {
          for (let e = d + 1; e < board.length; e += 1) fives.push([hole[a], hole[b], board[c], board[d], board[e]])
        }
      }
    }
  }
  return fives
}

const FIVE = [0, 1, 2, 3, 4]

/** Puntuación de la mejor jugada de una mano con las reglas de la partida (para las simulaciones del bot). */
export function playerHandScore(hole: PokerCard[], board: PokerCard[], rules: PokerHandRules = {}): number {
  if (!rules.omaha) return pokerHandScore([...hole, ...board], rules.shortDeck)
  let best = -1
  for (const five of omahaFives(hole, board)) best = Math.max(best, scoreFive(five, FIVE, rules.shortDeck))
  return best
}

/**
 * Mejor jugada de una mano con las reglas de la partida, o `null` si aún no hay cartas suficientes en la mesa (hacen
 * falta 3). En Omaha, con exactamente dos cartas propias y tres de la mesa.
 */
export function playerHandValue(hole: PokerCard[], board: PokerCard[], rules: PokerHandRules = {}): PokerHandValue | null {
  if (board.length < 3) return null
  if (!rules.omaha) return evaluatePokerHand([...hole, ...board], rules.shortDeck)
  let best: PokerCard[] = []
  let bestScore = -1
  for (const five of omahaFives(hole, board)) {
    const score = scoreFive(five, FIVE, rules.shortDeck)
    if (score > bestScore) {
      best = five
      bestScore = score
    }
  }
  return evaluateFive(best, rules.shortDeck)
}

/** Ids de los jugadores con la mejor mano (varios si empatan). */
export function bestPokerHands(values: Record<string, PokerHandValue>, candidates: string[], shortDeck = false): string[] {
  let winners: string[] = []
  for (const id of candidates) {
    const comparison = winners.length === 0 ? 1 : comparePokerHands(values[id], values[winners[0]], shortDeck)
    if (comparison > 0) winners = [id]
    else if (comparison === 0) winners.push(id)
  }
  return winners
}

/**
 * Mano baja de Omaha Hi-Lo («8 o menos»): cinco rangos distintos de 8 o menos (el as vale 1) con exactamente dos
 * cartas propias y tres de la mesa. Las escaleras y los colores no cuentan. Devuelve los rangos de mayor a menor (la
 * menor gana) o `null` si no hay mano baja.
 */
export function omahaLowValue(hole: PokerCard[], board: PokerCard[]): number[] | null {
  let best: number[] | null = null
  for (const five of omahaFives(hole, board)) {
    const ranks = five.map((card) => card.rank === 14 ? 1 : card.rank as number)
    if (ranks.some((rank) => rank > 8) || new Set(ranks).size !== 5) continue
    const sorted = ranks.sort((first, second) => second - first)
    if (!best || compareLow(sorted, best) < 0) best = sorted
  }
  return best
}

/** Negativo si `first` es mejor mano baja (menor) que `second`. */
function compareLow(first: number[], second: number[]): number {
  for (let index = 0; index < first.length; index += 1) {
    if (first[index] !== second[index]) return first[index] - second[index]
  }
  return 0
}

/** Ids con la mejor mano baja entre los candidatos (varios si empatan); vacío si ninguno tiene. */
export function bestLowHands(lows: Record<string, number[] | null>, candidates: string[]): string[] {
  let winners: string[] = []
  for (const id of candidates) {
    const low = lows[id]
    if (!low) continue
    const comparison = winners.length === 0 ? -1 : compareLow(low, lows[winners[0]]!)
    if (comparison < 0) winners = [id]
    else if (comparison === 0) winners.push(id)
  }
  return winners
}
