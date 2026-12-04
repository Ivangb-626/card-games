import { adjustChips, CHIP_COLORS, CHIP_DENOMINATIONS, chipBreakdown, toChipCounts, type ChipCounts } from '../domain/pokerChips'
import { CHIP_LABELS } from './pokerChipVisuals'

/** Fichas de un jugador; el importe se muestra aparte para los lectores de pantalla. */
export function ChipPile({ counts }: { counts: ChipCounts }) {
  return (
    <span className="chip-pile" aria-hidden="true">
      {[...CHIP_DENOMINATIONS].reverse().filter((value) => counts[value] > 0).map((value) => (
        <span className="chip-column" key={value}>
          <span className={`chip chip-${CHIP_COLORS[value]}`}>{CHIP_LABELS[value]}</span>
          {counts[value] > 1 && <small>×{counts[value]}</small>}
        </span>
      ))}
    </span>
  )
}

/** Fichas de un jugador ajustadas a su stack; sin fichas guardadas, se reparten a partir del stack. */
export function chipsFor(saved: ChipCounts | undefined, stack: number): ChipCounts {
  return adjustChips(saved ?? toChipCounts(chipBreakdown(stack)), stack)
}
