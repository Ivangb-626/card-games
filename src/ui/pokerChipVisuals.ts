import { CHIP_COLORS, fewestChips, type ChipDenomination } from '../domain/pokerChips'
import { motionEnabled } from './useCardMotion'

export const CHIP_LABELS: Record<ChipDenomination, string> = { 1: '1', 5: '5', 10: '10', 25: '25', 100: '100', 500: '500', 1000: '1K' }

const FLIGHT_MS = 560
const FLIGHT_SIZE = 30
/** Fichas que vuelan como mucho en un mismo movimiento, para que se vea claro sin saturar. */
const MAX_FLYING_CHIPS = 6

type FlightOptions = { delay?: number; stagger?: number }

/** Fichas que representan un importe en una animación: una por ficha, de mayor a menor. */
export function chipsForFlight(amount: number): ChipDenomination[] {
  return fewestChips(amount).flatMap((stack) => Array<ChipDenomination>(stack.count).fill(stack.denomination)).slice(0, MAX_FLYING_CHIPS)
}

function center(element: Element): { x: number; y: number } {
  const box = element.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

/**
 * Hace volar fichas de un elemento a otro con un pequeño arco, por encima de la página. Las fichas son copias
 * decorativas que desaparecen al llegar; no se anima nada si las animaciones están desactivadas.
 */
export function flyChips(from: Element | null, to: Element | null, chips: ChipDenomination[], options: FlightOptions = {}): void {
  if (!from || !to || chips.length === 0 || !motionEnabled()) return
  const start = center(from)
  const end = center(to)
  chips.slice(0, MAX_FLYING_CHIPS).forEach((denomination, index) => {
    const chip = document.createElement('span')
    chip.className = `chip chip-${CHIP_COLORS[denomination]} chip-flight`
    chip.textContent = CHIP_LABELS[denomination]
    chip.setAttribute('aria-hidden', 'true')
    chip.style.left = `${start.x - FLIGHT_SIZE / 2}px`
    chip.style.top = `${start.y - FLIGHT_SIZE / 2}px`
    document.body.appendChild(chip)
    // Cada ficha cae en un punto algo distinto, como al empujar un puñado.
    const spread = (index % 3 - 1) * 8
    const dx = end.x - start.x + spread
    const dy = end.y - start.y - (index % 2) * 4
    const lift = Math.min(80, 30 + Math.hypot(dx, dy) * 0.15)
    const animation = chip.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx / 2}px, ${dy / 2 - lift}px) scale(1.15)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.9)`, opacity: 0.85 },
    ], {
      duration: FLIGHT_MS,
      delay: (options.delay ?? 0) + index * (options.stagger ?? 60),
      easing: 'cubic-bezier(.22,1,.36,1)',
      fill: 'both',
    })
    const remove = () => chip.remove()
    animation.onfinish = remove
    animation.oncancel = remove
  })
}
