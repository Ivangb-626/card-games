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
