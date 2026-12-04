// Evaluador de manos de Texas Hold'em: la mejor jugada de 5 cartas entre las 7 disponibles, con el ranking
// estándar y desempate por kickers. Sin dependencias para que la Edge Function lo use tal cual.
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

export type PokerHandValue = {
  category: PokerHandCategory
  /** Rangos que deciden un empate, de más a menos importante. */
  tiebreak: number[]
  /** Las 5 cartas de la jugada, ordenadas como se leen (primero el trío, luego la pareja…). */
  cards: PokerCard[]
}

/** Escalera más alta de unos rangos distintos y ordenados de mayor a menor; la rueda A-2-3-4-5 vale 5. */
function straightHigh(ranks: number[]): number | null {
  const unique = [...new Set(ranks)]
  if (unique.length !== 5) return null
  if (unique[0] - unique[4] === 4) return unique[0]
  return unique.join() === '14,5,4,3,2' ? 5 : null
}

function evaluateFive(cards: PokerCard[]): PokerHandValue {
  const sorted = [...cards].sort((first, second) => second.rank - first.rank)
  const ranks = sorted.map((card) => card.rank)
  const flush = sorted.every((card) => card.suit === sorted[0].suit)
  const high = straightHigh(ranks)
  if (high !== null) {
    // En la rueda, el as va al final.
    const ordered = high === 5 ? [...sorted.slice(1), sorted[0]] : sorted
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
export function comparePokerHands(first: PokerHandValue, second: PokerHandValue): number {
  const byCategory = CATEGORY_ORDER.indexOf(first.category) - CATEGORY_ORDER.indexOf(second.category)
  if (byCategory !== 0) return byCategory
  for (let index = 0; index < first.tiebreak.length; index += 1) {
    const difference = first.tiebreak[index] - (second.tiebreak[index] ?? 0)
    if (difference !== 0) return difference
  }
  return 0
}

/** Mejor jugada de 5 cartas entre 5, 6 o 7. */
export function evaluatePokerHand(cards: PokerCard[]): PokerHandValue {
  if (cards.length < 5 || cards.length > 7) throw new Error('evaluatePokerHand necesita entre 5 y 7 cartas')
  return fiveCardCombinations(cards)
    .map(evaluateFive)
    .reduce((best, value) => comparePokerHands(value, best) > 0 ? value : best)
}

function fiveCardCombinations(cards: PokerCard[], start = 0, chosen: PokerCard[] = []): PokerCard[][] {
  if (chosen.length === 5) return [chosen]
  const combinations: PokerCard[][] = []
  for (let index = start; index <= cards.length - (5 - chosen.length); index += 1) {
    combinations.push(...fiveCardCombinations(cards, index + 1, [...chosen, cards[index]]))
  }
  return combinations
}

/** Ids de los jugadores con la mejor mano (varios si empatan). */
export function bestPokerHands(values: Record<string, PokerHandValue>, candidates: string[]): string[] {
  let winners: string[] = []
  for (const id of candidates) {
    const comparison = winners.length === 0 ? 1 : comparePokerHands(values[id], values[winners[0]])
    if (comparison > 0) winners = [id]
    else if (comparison === 0) winners.push(id)
  }
  return winners
}
