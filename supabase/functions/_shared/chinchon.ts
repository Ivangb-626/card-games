// Reglas de cartas de Chinchón. Sin dependencias salvo las variantes: se comparte tal cual con la Edge Function.
import { CLASSIC_CHINCHON, type ChinchonVariants } from './variants.ts'

/** Variantes que cambian cómo se cierra y cuánto vale el cierre. */
export type ClosingRules = Pick<ChinchonVariants, 'jokerChinchon' | 'closeOnlyAtZero'>

export type SpanishSuit = 'oros' | 'copas' | 'espadas' | 'bastos'

export type ChinchonCard = {
  id: string
  suit: SpanishSuit | 'comodin'
  /** 1–7, 10 (sota), 11 (caballo), 12 (rey); 0 en los comodines. */
  rank: number
}

export type HandArrangement = {
  melds: ChinchonCard[][]
  loose: ChinchonCard[]
  points: number
}

/** Comodines que el jugador quiere combinar con una carta concreta de su mano: id del comodín → id de la carta. */
export type JokerPins = Record<string, string>

export const SPANISH_SUITS: SpanishSuit[] = ['oros', 'copas', 'espadas', 'bastos']
/** En la baraja de 40 cartas el 7 y la sota van seguidos. */
export const RANK_ORDER = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]
export const JOKER_COUNT = 2
export const JOKER_POINTS = 25
export const HAND_SIZE = 7
export const MAX_CLOSING_LOOSE_POINTS = 5
export const CLOSE_BONUS = -10
export const CHINCHON_BONUS = -50

/** Baraja de 40 cartas más los dos comodines; `withJokers: false` para la variante sin comodines. */
export function createSpanishDeck(withJokers = true): ChinchonCard[] {
  const cards = SPANISH_SUITS.flatMap((suit) => RANK_ORDER.map((rank) => ({ id: `${suit}-${rank}`, suit, rank })))
  const jokers = Array.from({ length: withJokers ? JOKER_COUNT : 0 }, (_, index) => ({ id: `comodin-${index + 1}`, suit: 'comodin' as const, rank: 0 }))
  return [...cards, ...jokers]
}

export function shuffleCards<T>(cards: T[], random: () => number = Math.random): T[] {
  const shuffled = [...cards]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled
}

export function isJoker(card: ChinchonCard): boolean {
  return card.suit === 'comodin'
}

export function cardPoints(card: ChinchonCard): number {
  if (isJoker(card)) return JOKER_POINTS
  return card.rank >= 10 ? 10 : card.rank
}

function rankPosition(card: ChinchonCard): number {
  return RANK_ORDER.indexOf(card.rank)
}

/**
 * Combinación válida: 3 o más cartas, con los dos comodines como mucho y al menos una carta real.
 * Grupo: mismo número (máximo 4 cartas); una sola carta real con dos comodines cuenta como grupo.
 * Escalera: mismo palo y seguidas; cada comodín cubre un hueco o un extremo.
 */
export function isValidMeld(cards: ChinchonCard[]): boolean {
  if (cards.length < 3) return false
  const jokers = cards.filter(isJoker).length
  const real = cards.filter((card) => !isJoker(card))
  if (jokers > JOKER_COUNT || real.length < 1) return false

  if (real.every((card) => card.rank === real[0].rank)) {
    return cards.length <= SPANISH_SUITS.length && new Set(real.map((card) => card.suit)).size === real.length
  }

  if (!real.every((card) => card.suit === real[0].suit)) return false
  const positions = real.map(rankPosition).sort((first, second) => first - second)
  if (new Set(positions).size !== positions.length) return false
  const span = positions[positions.length - 1] - positions[0] + 1
  return span - real.length <= jokers && cards.length <= RANK_ORDER.length
}

function sumPoints(cards: ChinchonCard[]): number {
  return cards.reduce((total, card) => total + cardPoints(card), 0)
}

function combinationsOf(items: ChinchonCard[], size: number): ChinchonCard[][] {
  if (size === 0) return [[]]
  if (size > items.length) return []
  const [first, ...rest] = items
  return [
    ...combinationsOf(rest, size - 1).map((combination) => [first, ...combination]),
    ...combinationsOf(rest, size),
  ]
}

/** Anclajes aplicables a esta mano: el comodín y su carta tienen que estar en ella. */
function activePins(hand: ChinchonCard[], pins: JokerPins): [string, string][] {
  const ids = new Set(hand.map((card) => card.id))
  return Object.entries(pins).filter(([jokerId, anchorId]) =>
    jokerId !== anchorId && ids.has(jokerId) && ids.has(anchorId) && isJoker(hand.find((card) => card.id === jokerId) as ChinchonCard))
}

/**
 * Recorre todas las formas de repartir la mano en combinaciones y cartas sueltas
 * y devuelve la de menos puntos sueltos entre las que cumplen `accept`. A igualdad, la de menos
 * cartas sueltas y después la de menos combinaciones: una escalera de 6 o 7 va entera, no en dos de 3. Cada comodín anclado tiene que acabar en la combinación de su carta.
 */
function searchArrangement(
  hand: ChinchonCard[],
  accept: (loose: ChinchonCard[]) => boolean,
  pins: JokerPins = {},
): HandArrangement | null {
  let best: HandArrangement | null = null
  const anchors = new Map(activePins(hand, pins))
  const respectsPins = (meld: ChinchonCard[]) =>
    meld.every((card) => !anchors.has(card.id) || meld.some((other) => other.id === anchors.get(card.id)))

  const visit = (remaining: ChinchonCard[], melds: ChinchonCard[][], loose: ChinchonCard[]) => {
    if (remaining.length === 0) {
      if (!accept(loose) || loose.some((card) => anchors.has(card.id))) return
      const points = sumPoints(loose)
      const better = !best
        || points < best.points
        || (points === best.points && loose.length < best.loose.length)
        || (points === best.points && loose.length === best.loose.length && melds.length < best.melds.length)
      if (better) {
        best = { melds: melds.map((meld) => [...meld]), loose: [...loose], points }
      }
      return
    }

    const [first, ...rest] = remaining
    visit(rest, melds, [...loose, first])
    for (let size = 2; size <= rest.length; size += 1) {
      for (const others of combinationsOf(rest, size)) {
        const meld = [first, ...others]
        if (!isValidMeld(meld) || !respectsPins(meld)) continue
        const used = new Set(others.map((card) => card.id))
        visit(rest.filter((card) => !used.has(card.id)), [...melds, meld], loose)
      }
    }
  }

  visit(hand, [], [])
  return best
}

/** Mejor reparto de la mano; si los anclajes de comodín no se pueden cumplir, se ignoran. */
export function bestArrangement(hand: ChinchonCard[], pins: JokerPins = {}): HandArrangement {
  return (activePins(hand, pins).length > 0 ? searchArrangement(hand, () => true, pins) : null)
    ?? searchArrangement(hand, () => true)
    ?? { melds: [], loose: [...hand], points: sumPoints(hand) }
}

/**
 * Mano tal como la ha organizado el jugador: solo las combinaciones que él ha atado (ids de carta), sin buscar otras;
 * el resto de cartas quedan sueltas. Las combinaciones que ya no son válidas, tienen cartas que no están en la mano o
 * repiten carta se ignoran. Es lo que se muestra: el jugador decide cómo agrupa (decisión del 2026-12-07).
 */
export function manualArrangement(hand: ChinchonCard[], fixed: string[][]): HandArrangement {
  const used = new Set<string>()
  const melds: ChinchonCard[][] = []
  for (const ids of fixed) {
    const cards = ids.map((id) => hand.find((card) => card.id === id))
    if (cards.some((card) => !card) || ids.some((id) => used.has(id))) continue
    const meld = cards as ChinchonCard[]
    if (!isValidMeld(meld)) continue
    melds.push(meld)
    ids.forEach((id) => used.add(id))
  }
  const loose = hand.filter((card) => !used.has(card.id))
  return { melds, loose, points: sumPoints(loose) }
}

/**
 * Reparto con las combinaciones que el jugador ha fijado a mano (ids de carta). Las que ya no son válidas o tienen
 * cartas que no están en la mano se ignoran, igual que las que repiten carta; el resto de cartas se reparte de la
 * mejor forma. Solo cambia cómo se muestra la mano: cerrar y puntuar siguen usando el mejor reparto posible.
 */
export function arrangementWithFixedMelds(hand: ChinchonCard[], fixed: string[][], pins: JokerPins = {}): HandArrangement {
  const used = new Set<string>()
  const melds: ChinchonCard[][] = []
  for (const ids of fixed) {
    const cards = ids.map((id) => hand.find((card) => card.id === id))
    if (cards.some((card) => !card) || ids.some((id) => used.has(id))) continue
    const meld = cards as ChinchonCard[]
    if (!isValidMeld(meld)) continue
    melds.push(meld)
    ids.forEach((id) => used.add(id))
  }
  const rest = bestArrangement(hand.filter((card) => !used.has(card.id)), pins)
  return { melds: [...melds, ...rest.melds], loose: rest.loose, points: rest.points }
}

/** Indica si el comodín puede combinarse con esa carta de la mano. */
export function canPinJoker(hand: ChinchonCard[], jokerId: string, anchorId: string): boolean {
  return activePins(hand, { [jokerId]: anchorId }).length > 0 && searchArrangement(hand, () => true, { [jokerId]: anchorId }) !== null
}

export function minimumUnmatchedPoints(hand: ChinchonCard[]): number {
  return bestArrangement(hand).points
}

function canCloseWith(loose: ChinchonCard[]): boolean {
  return loose.length === 0 || (loose.length === 1 && !isJoker(loose[0]) && cardPoints(loose[0]) <= MAX_CLOSING_LOOSE_POINTS)
}

/** Cartas sueltas con las que se puede cerrar: ninguna con la variante «cerrar solo con 0». */
function closingAccepts(rules: ClosingRules): (loose: ChinchonCard[]) => boolean {
  return rules.closeOnlyAtZero ? (loose) => loose.length === 0 : canCloseWith
}

/**
 * Cierre válido: como mucho una carta suelta, que no sea comodín y valga 5 o menos (ninguna con «cerrar solo con 0»).
 * Respeta los anclajes de comodín si con ellos se puede cerrar; si no, los ignora.
 */
export function closingArrangement(hand: ChinchonCard[], pins: JokerPins = {}, rules: ClosingRules = CLASSIC_CHINCHON): HandArrangement | null {
  const accept = closingAccepts(rules)
  return (activePins(hand, pins).length > 0 ? searchArrangement(hand, accept, pins) : null)
    ?? searchArrangement(hand, accept)
}

/**
 * Combinaciones válidas de la mano que incluyen una carta, de la más larga a la más corta. Sirven para elegir con
 * qué cartas va atada: por ejemplo, el 7 de oros en el trío de sietes o en la escalera 5-6-7.
 */
export function meldsWithCard(hand: ChinchonCard[], cardId: string): ChinchonCard[][] {
  const card = hand.find((candidate) => candidate.id === cardId)
  if (!card) return []
  const others = hand.filter((candidate) => candidate.id !== cardId)
  const melds: ChinchonCard[][] = []
  for (let mask = 1; mask < 1 << others.length; mask += 1) {
    const chosen = others.filter((_, index) => mask & (1 << index))
    if (chosen.length < 2) continue
    const meld = [card, ...chosen]
    if (isValidMeld(meld)) melds.push(sortCards(meld))
  }
  return melds.sort((first, second) => second.length - first.length || sumPoints(second) - sumPoints(first))
}

/**
 * Cierre con las combinaciones que el jugador ha fijado, si con ellas también puede cerrar y no puntúa peor que con
 * el mejor cierre; si no, el mejor cierre. Así, lo que queda en la mesa para ligar es lo que el jugador eligió.
 */
export function preferredClosingArrangement(
  hand: ChinchonCard[],
  fixed: string[][],
  pins: JokerPins = {},
  rules: ClosingRules = CLASSIC_CHINCHON,
): HandArrangement | null {
  const best = closingArrangement(hand, pins, rules)
  if (!best || fixed.length === 0) return best
  const preferred = arrangementWithFixedMelds(hand, fixed, pins)
  if (!closingAccepts(rules)(preferred.loose)) return best
  return closingPoints(hand, preferred, rules) <= closingPoints(hand, best, rules) ? preferred : best
}

/**
 * Chinchón: las 7 cartas seguidas del mismo palo. Sin comodín en las reglas clásicas; con la variante
 * `jokerChinchon`, también una escalera de 7 con comodín (siete cartas en una combinación solo pueden ser escalera).
 */
export function isChinchon(hand: ChinchonCard[], rules: ClosingRules = CLASSIC_CHINCHON): boolean {
  if (hand.length !== HAND_SIZE) return false
  if (hand.some(isJoker)) return rules.jokerChinchon && isValidMeld(hand)
  if (!hand.every((card) => card.suit === hand[0].suit)) return false
  const positions = hand.map(rankPosition).sort((first, second) => first - second)
  return positions.every((position, index) => index === 0 || position === positions[index - 1] + 1)
}

/** Puntos de quien cierra: -50 con chinchón, -10 sin cartas sueltas o el valor de su carta suelta. */
export function closingPoints(hand: ChinchonCard[], arrangement: HandArrangement, rules: ClosingRules = CLASSIC_CHINCHON): number {
  if (isChinchon(hand, rules)) return CHINCHON_BONUS
  return arrangement.loose.length === 0 ? CLOSE_BONUS : arrangement.points
}

/**
 * Combinación ya colocada en la mesa: el comodín ocupa una posición fija.
 * En las escaleras, `low` y `high` son posiciones de RANK_ORDER.
 */
export type PlacedMeld =
  /**
   * `jokerSuits`: palos que representan los comodines del grupo, en el orden de sus cartas; esos palos ya no se
   * pueden ligar. `jokerSuit` es el del primero (las partidas guardadas antes de admitir dos comodines solo traen ese).
   */
  | { kind: 'group'; rank: number; cards: ChinchonCard[]; jokerSuit?: SpanishSuit; jokerSuits?: SpanishSuit[] }
  | { kind: 'run'; suit: SpanishSuit; low: number; high: number; cards: ChinchonCard[] }

/** Extremo de la escalera que ocupa un comodín que no tapa ningún hueco. */
export type JokerEnd = 'low' | 'high'

function runBounds(real: ChinchonCard[]): { low: number; high: number } {
  const positions = real.map(rankPosition)
  return { low: Math.min(...positions), high: Math.max(...positions) }
}

/** Comodines de una escalera que no tapan ningún hueco y van en los extremos. */
function spareJokers(cards: ChinchonCard[]): number {
  const real = cards.filter((card) => !isJoker(card))
  const { low, high } = runBounds(real)
  return cards.length - real.length - (high - low + 1 - real.length)
}

function isGroupMeld(cards: ChinchonCard[]): boolean {
  const real = cards.filter((card) => !isJoker(card))
  return real.every((card) => card.rank === real[0].rank)
}

/** Extremos posibles para los comodines sobrantes de una escalera (vacío si no hay que elegir). */
export function jokerEndOptions(cards: ChinchonCard[]): JokerEnd[] {
  if (!isValidMeld(cards) || !cards.some(isJoker) || isGroupMeld(cards)) return []
  if (spareJokers(cards) === 0) return []
  const { low, high } = runBounds(cards.filter((card) => !isJoker(card)))
  return [low > 0 ? 'low' as const : null, high < RANK_ORDER.length - 1 ? 'high' as const : null]
    .filter((end): end is JokerEnd => end !== null)
}

/**
 * Palos que puede representar el primer comodín de un grupo (los que faltan entre las cartas reales).
 * Vacío si no hay nada que elegir: los comodines ocupan todos los palos que faltan.
 */
export function jokerSuitOptions(cards: ChinchonCard[]): SpanishSuit[] {
  if (!isValidMeld(cards) || !cards.some(isJoker) || !isGroupMeld(cards)) return []
  const real = cards.filter((card) => !isJoker(card))
  const missing = SPANISH_SUITS.filter((suit) => !real.some((card) => card.suit === suit))
  return missing.length > cards.filter(isJoker).length ? missing : []
}

/** Palos que representan los comodines de un grupo colocado. */
export function groupJokerSuits(meld: PlacedMeld): SpanishSuit[] {
  if (meld.kind !== 'group') return []
  return meld.jokerSuits ?? (meld.jokerSuit ? [meld.jokerSuit] : [])
}

/**
 * Coloca una combinación. En una escalera, los comodines sobrantes van al extremo `jokerEnd` y, si no caben, al otro.
 * En un grupo, el primer comodín representa `jokerSuit` (si está libre) y el resto, los siguientes palos libres.
 */
export function placeMeld(cards: ChinchonCard[], jokerEnd: JokerEnd = 'low', jokerSuit?: SpanishSuit): PlacedMeld | null {
  if (!isValidMeld(cards)) return null
  const real = cards.filter((card) => !isJoker(card))
  const jokers = cards.length - real.length
  if (isGroupMeld(cards)) {
    if (jokers === 0) return { kind: 'group', rank: real[0].rank, cards: [...cards] }
    const missing = SPANISH_SUITS.filter((suit) => !real.some((card) => card.suit === suit))
    const first = jokerSuit && missing.includes(jokerSuit) ? jokerSuit : missing[0]
    const jokerSuits = [first, ...missing.filter((suit) => suit !== first)].slice(0, jokers)
    return { kind: 'group', rank: real[0].rank, cards: [...cards], jokerSuit: jokerSuits[0], jokerSuits }
  }

  let { low, high } = runBounds(real)
  const options = jokerEndOptions(cards)
  const preferred = options.includes(jokerEnd) ? jokerEnd : options[0]
  for (let spare = spareJokers(cards); spare > 0; spare -= 1) {
    const goLow = preferred === 'low' ? low > 0 : high === RANK_ORDER.length - 1
    if (goLow) low -= 1
    else high += 1
  }
  return { kind: 'run', suit: real[0].suit as SpanishSuit, low, high, cards: [...cards] }
}

/**
 * Liga una carta a una combinación colocada respetando la posición de los comodines; null si no encaja.
 * Un comodín ligado a una escalera va al extremo `jokerEnd` si está libre; si no se indica, al superior.
 */
export function extendMeld(meld: PlacedMeld, card: ChinchonCard, jokerEnd?: JokerEnd): PlacedMeld | null {
  const fullOfJokers = meld.cards.filter(isJoker).length >= JOKER_COUNT
  if (meld.kind === 'group') {
    if (meld.cards.length >= SPANISH_SUITS.length) return null
    const taken = groupJokerSuits(meld)
    if (isJoker(card)) {
      if (fullOfJokers) return null
      const suit = SPANISH_SUITS.find((candidate) => !taken.includes(candidate) && !meld.cards.some((other) => other.suit === candidate))
      if (!suit) return null
      const jokerSuits = [...taken, suit]
      return { ...meld, cards: [...meld.cards, card], jokerSuit: jokerSuits[0], jokerSuits }
    }
    if (card.rank !== meld.rank || taken.includes(card.suit as SpanishSuit) || meld.cards.some((other) => other.suit === card.suit)) return null
    return { ...meld, cards: [...meld.cards, card] }
  }

  if (isJoker(card)) {
    if (fullOfJokers) return null
    if (jokerEnd === 'low' && meld.low > 0) return { ...meld, low: meld.low - 1, cards: [...meld.cards, card] }
    if (meld.high < RANK_ORDER.length - 1) return { ...meld, high: meld.high + 1, cards: [...meld.cards, card] }
    if (meld.low > 0) return { ...meld, low: meld.low - 1, cards: [...meld.cards, card] }
    return null
  }
  if (card.suit !== meld.suit) return null
  const position = rankPosition(card)
  if (position === meld.low - 1) return { ...meld, low: position, cards: [...meld.cards, card] }
  if (position === meld.high + 1) return { ...meld, high: position, cards: [...meld.cards, card] }
  return null
}

/** Extremos de una escalera colocada donde se puede ligar un comodín, con el número que representaría. */
export function layOffJokerEnds(meld: PlacedMeld): { end: JokerEnd; rank: number }[] {
  if (meld.kind !== 'run' || meld.cards.filter(isJoker).length >= JOKER_COUNT) return []
  const ends: { end: JokerEnd; rank: number }[] = []
  if (meld.low > 0) ends.push({ end: 'low', rank: RANK_ORDER[meld.low - 1] })
  if (meld.high < RANK_ORDER.length - 1) ends.push({ end: 'high', rank: RANK_ORDER[meld.high + 1] })
  return ends
}

/** Carta en orden de mesa; `as` (y `asSuit` en los grupos) es lo que representa el comodín. */
export type MeldSlot = { card: ChinchonCard; as: number | null; asSuit?: SpanishSuit }

/** Cartas en orden de mesa; `as` es el número que representa el comodín. */
export function orderedMeldCards(meld: PlacedMeld): MeldSlot[] {
  const jokers = meld.cards.filter(isJoker)
  if (meld.kind === 'group') {
    const real: MeldSlot[] = meld.cards.filter((card) => !isJoker(card)).map((card) => ({ card, as: null }))
    const suits = groupJokerSuits(meld)
    return [...real, ...jokers.map((joker, index) => ({ card: joker, as: meld.rank, asSuit: suits[index] }))]
  }
  const bySlot = new Map(meld.cards.filter((card) => !isJoker(card)).map((card) => [rankPosition(card), card]))
  const ordered: MeldSlot[] = []
  let nextJoker = 0
  for (let position = meld.low; position <= meld.high; position += 1) {
    const card = bySlot.get(position)
    if (card) ordered.push({ card, as: null })
    else if (jokers[nextJoker]) ordered.push({ card: jokers[nextJoker++], as: RANK_ORDER[position] })
  }
  return ordered
}

/** Número que representaría el comodín al colocar la escalera por un extremo concreto. */
export function jokerRankForEnd(cards: ChinchonCard[], end: JokerEnd): number | null {
  const placed = placeMeld(cards, end)
  if (!placed) return null
  return orderedMeldCards(placed).find((item) => item.as !== null)?.as ?? null
}

const RANK_LABELS: Record<number, string> = { 10: 'S', 11: 'C', 12: 'R' }

export function rankLabel(card: ChinchonCard): string {
  if (isJoker(card)) return '★'
  return RANK_LABELS[card.rank] ?? String(card.rank)
}

/** Orden de presentación: por palo y número, comodines al final. */
export function sortCards(cards: ChinchonCard[]): ChinchonCard[] {
  const suitOrder = (card: ChinchonCard) => isJoker(card) ? SPANISH_SUITS.length : SPANISH_SUITS.indexOf(card.suit as SpanishSuit)
  return [...cards].sort((first, second) => suitOrder(first) - suitOrder(second) || rankPosition(first) - rankPosition(second))
}
