// Fichas de póker de Card Games: denominaciones fijas con color propio y reparto visual de un importe.
// El motor trabaja con importes enteros; las fichas solo sirven para representarlos.

export const CHIP_DENOMINATIONS = [1, 5, 10, 25, 100, 500, 1000] as const

export type ChipDenomination = (typeof CHIP_DENOMINATIONS)[number]

export type ChipColor = 'white' | 'red' | 'blue' | 'green' | 'black' | 'purple' | 'yellow'

export const CHIP_COLORS: Record<ChipDenomination, ChipColor> = {
  1: 'white',
  5: 'red',
  10: 'blue',
  25: 'green',
  100: 'black',
  500: 'purple',
  1000: 'yellow',
}

export type ChipStack = { denomination: ChipDenomination; count: number }

/** Fichas de cada denominación inferior que se reservan para tener cambio. */
const CHANGE_RESERVE = 5

export type ChipCounts = Record<ChipDenomination, number>

export function emptyChipCounts(): ChipCounts {
  return { 1: 0, 5: 0, 10: 0, 25: 0, 100: 0, 500: 0, 1000: 0 }
}

export function toChipCounts(stacks: ChipStack[]): ChipCounts {
  const counts = emptyChipCounts()
  for (const stack of stacks) counts[stack.denomination] += stack.count
  return counts
}

export function chipCountsTotal(counts: ChipCounts): number {
  return CHIP_DENOMINATIONS.reduce((sum, denomination) => sum + denomination * counts[denomination], 0)
}

/** Un importe con el menor número de fichas posible, como al empujar una apuesta: 40 da 25, 10 y 5. */
export function fewestChips(amount: number): ChipStack[] {
  if (!Number.isSafeInteger(amount) || amount <= 0) return []
  const stacks: ChipStack[] = []
  let remaining = amount
  for (const denomination of [...CHIP_DENOMINATIONS].reverse()) {
    const count = Math.floor(remaining / denomination)
    if (count > 0) stacks.push({ denomination, count })
    remaining -= count * denomination
  }
  return stacks
}

/**
 * Reparte un importe en fichas, de mayor a menor denominación. Solo usa denominaciones de como mucho una
 * quinta parte del importe y reserva fichas pequeñas para apostar con comodidad: 1.000 da 8×100, 6×25,
 * 2×10, 5×5 y 5×1.
 */
export function chipBreakdown(amount: number): ChipStack[] {
  if (!Number.isSafeInteger(amount) || amount <= 0) return []
  const usable = CHIP_DENOMINATIONS.filter((value) => value === 1 || value * CHANGE_RESERVE <= amount).reverse()
  const stacks: ChipStack[] = []
  let remaining = amount
  usable.forEach((denomination, index) => {
    const smaller = usable[index + 1]
    const reserve = smaller ? Math.min(remaining, CHANGE_RESERVE * smaller) : 0
    const count = Math.floor((remaining - reserve) / denomination)
    if (count > 0) stacks.push({ denomination, count })
    remaining -= count * denomination
  })
  return stacks
}

export function addChipCounts(first: ChipCounts, second: ChipCounts): ChipCounts {
  const counts = emptyChipCounts()
  for (const denomination of CHIP_DENOMINATIONS) counts[denomination] = first[denomination] + second[denomination]
  return counts
}

/**
 * Saca un importe de un montón de fichas, de mayor a menor. Si no sale exacto, cambia la ficha más pequeña
 * que lo cubre, como se haría en la mesa. Devuelve `null` si el montón no llega.
 */
export function splitChips(counts: ChipCounts, amount: number): { taken: ChipCounts; rest: ChipCounts } | null {
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > chipCountsTotal(counts)) return null
  const taken = emptyChipCounts()
  const rest = { ...counts }
  let remaining = amount
  for (const denomination of [...CHIP_DENOMINATIONS].reverse()) {
    const count = Math.min(rest[denomination], Math.floor(remaining / denomination))
    rest[denomination] -= count
    taken[denomination] += count
    remaining -= count * denomination
  }
  if (remaining > 0) {
    const broken = CHIP_DENOMINATIONS.find((denomination) => denomination > remaining && rest[denomination] > 0)!
    rest[broken] -= 1
    return {
      taken: addChipCounts(taken, toChipCounts(fewestChips(remaining))),
      rest: addChipCounts(rest, toChipCounts(fewestChips(broken - remaining))),
    }
  }
  return { taken, rest }
}

/** Ajusta las fichas de un jugador a su stack: añade lo que ha ganado o retira lo que ha pagado. */
export function adjustChips(counts: ChipCounts, stack: number): ChipCounts {
  const total = chipCountsTotal(counts)
  if (total === stack) return counts
  if (total < stack) return addChipCounts(counts, toChipCounts(fewestChips(stack - total)))
  return splitChips(counts, total - stack)!.rest
}

/** Cambios posibles de una ficha por otras más pequeñas iguales, sin pasar de 20 fichas. */
export const MAX_EXCHANGE_CHIPS = 20

export function exchangeOptions(denomination: ChipDenomination): ChipStack[] {
  return CHIP_DENOMINATIONS
    .filter((smaller) => smaller < denomination && denomination % smaller === 0 && denomination / smaller <= MAX_EXCHANGE_CHIPS)
    .reverse()
    .map((smaller) => ({ denomination: smaller, count: denomination / smaller }))
}

/** Fichas más grandes que se pueden formar juntando fichas iguales de un valor: 4 de 25 dan una de 100. */
export function combineOptions(counts: ChipCounts, denomination: ChipDenomination): ChipStack[] {
  return CHIP_DENOMINATIONS
    .filter((larger) => larger > denomination && larger % denomination === 0
      && larger / denomination <= MAX_EXCHANGE_CHIPS && counts[denomination] >= larger / denomination)
    .map((larger) => ({ denomination: larger, count: larger / denomination }))
}

/** Junta varias fichas iguales en una más grande; `null` si no hay suficientes o el cambio no es válido. */
export function combineChips(counts: ChipCounts, from: ChipDenomination, to: ChipDenomination): ChipCounts | null {
  const option = combineOptions(counts, from).find((candidate) => candidate.denomination === to)
  if (!option) return null
  return { ...counts, [from]: counts[from] - option.count, [to]: counts[to] + 1 }
}

/** Cambia una ficha por varias más pequeñas; `null` si no tiene esa ficha o el cambio no es válido. */
export function exchangeChip(counts: ChipCounts, from: ChipDenomination, to: ChipDenomination): ChipCounts | null {
  const option = exchangeOptions(from).find((candidate) => candidate.denomination === to)
  if (!option || counts[from] === 0) return null
  return { ...counts, [from]: counts[from] - 1, [to]: counts[to] + option.count }
}
