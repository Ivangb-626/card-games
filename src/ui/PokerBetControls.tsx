import { useEffect, useRef, useState, type MouseEvent } from 'react'
import type { PokerAvailableActions, PokerBettingAction } from '../domain/poker'
import {
  addChipCounts,
  CHIP_COLORS,
  CHIP_DENOMINATIONS,
  chipCountsTotal,
  emptyChipCounts,
  exchangeChip,
  exchangeOptions,
  fewestChips,
  splitChips,
  type ChipCounts,
  type ChipDenomination,
} from '../domain/pokerChips'
import type { Language } from './language'
import { CHIP_LABELS, chipsForFlight, flyChips } from './pokerChipVisuals'

const copy = {
  es: {
    fold: 'Retirarse',
    check: 'Pasar',
    call: (amount: number) => `Igualar ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    yourChips: (amount: number) => `Tus fichas · ${amount}`,
    yourChipsHint: 'Toca una ficha para ponerla en la apuesta.',
    exchangeHint: 'Toca la ficha que quieres cambiar.',
    exchange: 'Cambiar fichas',
    exchangeDone: 'Terminar de cambiar',
    exchangeFor: (value: number) => `Cambiar una de ${value} por:`,
    exchangeOption: (count: number, value: number) => `${count} de ${value}`,
    noExchange: (value: number) => `La ficha de ${value} no se puede cambiar por otras más pequeñas.`,
    yourBet: 'Tu apuesta',
    emptyBet: 'Todavía no has puesto fichas.',
    addChip: (value: number, left: number) => `Poner una ficha de ${value} (te quedan ${left})`,
    pickChip: (value: number, left: number) => `Cambiar una ficha de ${value} (tienes ${left})`,
    returnChip: (value: number, count: number) => `Devolver una ficha de ${value} (hay ${count} en la apuesta)`,
    putting: (amount: number, total: number) => `Pones ${amount} · apuesta total ${total}`,
    presetMin: 'Mínimo',
    presetCall: 'Igualar',
    presetHalf: '½ bote',
    alreadyIn: (amount: number) => `Ya puestas en esta calle: ${amount}`,
    minimumReady: 'Ya tienes puesto el mínimo para seguir: confírmalo o añade más fichas.',
    presetPot: 'Bote',
    clear: 'Recoger fichas',
    betTo: (amount: number) => `Apostar ${amount}`,
    raiseTo: (amount: number) => `Subir a ${amount}`,
    missing: (amount: number) => `Faltan ${amount} para igualar.`,
    minRaise: (amount: number) => `La subida mínima es hasta ${amount}.`,
    onlyCall: 'Ahora no se puede subir: solo igualar o retirarse.',
  },
  en: {
    fold: 'Fold',
    check: 'Check',
    call: (amount: number) => `Call ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    yourChips: (amount: number) => `Your chips · ${amount}`,
    yourChipsHint: 'Tap a chip to add it to your bet.',
    exchangeHint: 'Tap the chip you want to change.',
    exchange: 'Change chips',
    exchangeDone: 'Done changing',
    exchangeFor: (value: number) => `Change one ${value} for:`,
    exchangeOption: (count: number, value: number) => `${count} × ${value}`,
    noExchange: (value: number) => `The ${value} chip cannot be changed for smaller ones.`,
    yourBet: 'Your bet',
    emptyBet: 'No chips in yet.',
    addChip: (value: number, left: number) => `Add a ${value} chip (${left} left)`,
    pickChip: (value: number, left: number) => `Change a ${value} chip (you have ${left})`,
    returnChip: (value: number, count: number) => `Take back a ${value} chip (${count} in the bet)`,
    putting: (amount: number, total: number) => `Putting in ${amount} · total bet ${total}`,
    presetMin: 'Minimum',
    presetCall: 'Call',
    presetHalf: '½ pot',
    alreadyIn: (amount: number) => `Already in this street: ${amount}`,
    minimumReady: 'The minimum to stay in is already in: confirm it or add more chips.',
    presetPot: 'Pot',
    clear: 'Take chips back',
    betTo: (amount: number) => `Bet ${amount}`,
    raiseTo: (amount: number) => `Raise to ${amount}`,
    missing: (amount: number) => `${amount} more to call.`,
    minRaise: (amount: number) => `The minimum raise is to ${amount}.`,
    onlyCall: 'You cannot raise now: only call or fold.',
  },
}

type Props = {
  language: Language
  available: PokerAvailableActions
  /** Fichas del jugador; suman exactamente su stack. */
  chips: ChipCounts
  /** Lo que ya ha puesto en esta calle (por ejemplo, la ciega). */
  seatBet: number
  currentBet: number
  potTotal: number
  /** Se llama al cambiar fichas, con todas las del jugador (las del montón y las de la apuesta). */
  onChipsChange: (chips: ChipCounts) => void
  /** `chipsLeft`: fichas que le quedan si la jugada sale de la apuesta con fichas. */
  onAction: (action: PokerBettingAction, chipsLeft?: ChipCounts) => void
}

type Chips = { inventory: ChipCounts; tray: ChipCounts }

export type ChipBetDecision =
  | { kind: 'action'; action: PokerBettingAction }
  | { kind: 'missing'; amount: number }
  | { kind: 'min-raise'; amount: number }
  | { kind: 'only-call' }

/** Qué jugada forman las fichas puestas: `putting` se suma a lo que el jugador ya tiene en la calle. */
export function chipBetDecision(
  available: PokerAvailableActions,
  stack: number,
  seatBet: number,
  currentBet: number,
  putting: number,
): ChipBetDecision | null {
  if (putting <= 0) return null
  const to = seatBet + putting
  if (putting >= stack) {
    return to > currentBet && !available.canAllIn ? { kind: 'only-call' } : { kind: 'action', action: { type: 'all-in' } }
  }
  if (to < currentBet) return { kind: 'missing', amount: currentBet - to }
  if (to === currentBet) return { kind: 'action', action: { type: 'call' } }
  if (!available.raise) return { kind: 'only-call' }
  if (to < available.raise.min) return { kind: 'min-raise', amount: available.raise.min }
  return { kind: 'action', action: { type: available.raise.kind, to } }
}

/**
 * Lo mínimo para seguir en la mano, que la bandeja trae ya puesto: igualar si hay algo que igualar o, si
 * nadie ha apostado en la calle, la apuesta mínima. Con la opción de la ciega grande no se pone nada.
 */
export function minimumPutting(available: PokerAvailableActions, stack: number, seatBet: number, currentBet: number): number {
  const toCall = currentBet - seatBet
  if (toCall > 0) return Math.min(toCall, stack)
  if (currentBet === 0 && available.raise?.kind === 'bet') return Math.min(available.raise.min - seatBet, stack)
  return 0
}

function initialChips(playerChips: ChipCounts, putting: number): Chips {
  const split = splitChips(playerChips, putting)
  return split ? { inventory: split.rest, tray: split.taken } : { inventory: playerChips, tray: emptyChipCounts() }
}

/**
 * Apuesta con fichas: el jugador ve las suyas, elige cuáles poner y puede cambiar una ficha por otras más
 * pequeñas. Nunca puede poner más de las que tiene. Se monta de nuevo en cada turno con lo mínimo ya puesto.
 */
export function PokerBetControls({ language, available, chips: playerChips, seatBet, currentBet, potTotal, onChipsChange, onAction }: Props) {
  const t = copy[language]
  const minimum = minimumPutting(available, chipCountsTotal(playerChips), seatBet, currentBet)
  const [chips, setChips] = useState<Chips>(() => initialChips(playerChips, minimum))
  const [exchanging, setExchanging] = useState(false)
  const [exchangeFrom, setExchangeFrom] = useState<ChipDenomination | null>(null)
  const rackRef = useRef<HTMLDivElement>(null)
  const trayRef = useRef<HTMLDivElement>(null)
  const stack = chipCountsTotal(chips.inventory) + chipCountsTotal(chips.tray)
  const putting = chipCountsTotal(chips.tray)
  const to = seatBet + putting

  // Si para poner el mínimo ha hecho falta cambiar una ficha, el jugador tiene ahora otras fichas.
  useEffect(() => {
    const all = addChipCounts(chips.inventory, chips.tray)
    if (CHIP_DENOMINATIONS.some((value) => all[value] !== playerChips[value])) onChipsChange(all)
  }, [])

  /** El bote de la cabecera de la mesa, adonde van las fichas al confirmar la jugada. */
  const potElement = () => document.querySelector('.poker-pot')
  const chipsOf = (counts: ChipCounts) =>
    [...CHIP_DENOMINATIONS].reverse().flatMap((value) => Array<ChipDenomination>(Math.min(counts[value], 3)).fill(value))

  const act = (action: PokerBettingAction, flying: ChipDenomination[], chipsLeft?: ChipCounts) => {
    if (action.type !== 'fold' && action.type !== 'check') {
      flyChips(putting > 0 ? trayRef.current : rackRef.current, potElement(), flying)
    }
    onAction(action, chipsLeft)
  }

  const move = (denomination: ChipDenomination, from: keyof Chips, event?: MouseEvent<HTMLButtonElement>) => {
    const target = from === 'inventory' ? 'tray' : 'inventory'
    flyChips(event?.currentTarget.querySelector('.chip') ?? null, from === 'inventory' ? trayRef.current : rackRef.current, [denomination])
    setChips((current) => current[from][denomination] === 0 ? current : {
      [from]: { ...current[from], [denomination]: current[from][denomination] - 1 },
      [target]: { ...current[target], [denomination]: current[target][denomination] + 1 },
    } as Chips)
  }

  /** Pone en la apuesta un importe, cambiando una ficha si hace falta, como haría el jugador en la mesa. */
  const putAmount = (amount: number) => {
    const all = addChipCounts(chips.inventory, chips.tray)
    const split = splitChips(all, amount)
    if (!split) return
    if (amount > 0) flyChips(rackRef.current, trayRef.current, chipsOf(split.taken))
    setChips({ inventory: split.rest, tray: split.taken })
    // Si ha hecho falta cambiar una ficha, el jugador tiene ahora otras fichas.
    if (CHIP_DENOMINATIONS.some((value) => split.taken[value] + split.rest[value] !== all[value])) {
      onChipsChange(addChipCounts(split.rest, split.taken))
    }
  }

  const exchange = (to: ChipDenomination) => {
    if (exchangeFrom === null) return
    const inventory = exchangeChip(chips.inventory, exchangeFrom, to)
    if (!inventory) return
    setChips({ ...chips, inventory })
    onChipsChange(addChipCounts(inventory, chips.tray))
    if (inventory[exchangeFrom] === 0) setExchangeFrom(null)
  }

  const decision = chipBetDecision(available, stack, seatBet, currentBet, putting)
  const decisionLabel = (action: PokerBettingAction) => {
    switch (action.type) {
      case 'all-in': return t.allIn(to)
      case 'call': return t.call(putting)
      case 'bet': return t.betTo(to)
      case 'raise': return t.raiseTo(to)
      default: return ''
    }
  }
  const hint = decision?.kind === 'missing' ? t.missing(decision.amount)
    : decision?.kind === 'min-raise' ? t.minRaise(decision.amount)
    : decision?.kind === 'only-call' ? t.onlyCall
    : null

  const presets = (() => {
    const toCall = currentBet - seatBet
    const call = toCall > 0 ? [{ label: t.presetCall, value: seatBet + Math.min(toCall, stack) }] : []
    if (!available.raise) return call
    const { min, max } = available.raise
    const clamp = (value: number) => Math.min(max, Math.max(min, Math.round(value)))
    return [
      ...call,
      { label: t.presetMin, value: min },
      { label: t.presetHalf, value: clamp(currentBet + (potTotal + toCall) / 2) },
      { label: t.presetPot, value: clamp(currentBet + potTotal + toCall) },
    ]
  })()

  const denominations = [...CHIP_DENOMINATIONS].reverse()
  const options = exchangeFrom === null ? [] : exchangeOptions(exchangeFrom)

  return (
    <div className="poker-bet">
      <div className="poker-action-buttons">
        <button className="button secondary" type="button" onClick={() => act({ type: 'fold' }, [])}>{t.fold}</button>
        {available.canCheck && <button className="button secondary" type="button" onClick={() => act({ type: 'check' }, [])}>{t.check}</button>}
        {available.canAllIn && (
          <button className="button secondary" type="button" onClick={() => act({ type: 'all-in' }, chipsForFlight(stack))}>{t.allIn(seatBet + stack)}</button>
        )}
      </div>

      <div className="poker-chip-area">
        <div ref={rackRef} className={exchanging ? 'poker-chip-rack is-exchanging' : 'poker-chip-rack'}>
          <p>{t.yourChips(stack - putting)} <small>{exchanging ? t.exchangeHint : t.yourChipsHint}</small></p>
          <div className="poker-chip-buttons">
            {denominations.filter((value) => chips.inventory[value] > 0).map((value) => (
              <button
                key={value}
                className="chip-button"
                type="button"
                aria-label={exchanging ? t.pickChip(value, chips.inventory[value]) : t.addChip(value, chips.inventory[value])}
                aria-pressed={exchanging ? exchangeFrom === value : undefined}
                onClick={(event) => exchanging ? setExchangeFrom(value) : move(value, 'inventory', event)}
              >
                <span className={`chip chip-${CHIP_COLORS[value]}`} aria-hidden="true">{CHIP_LABELS[value]}</span>
                <small aria-hidden="true">×{chips.inventory[value]}</small>
              </button>
            ))}
          </div>
          {exchanging && exchangeFrom !== null && (
            <div className="poker-exchange" role="group" aria-label={t.exchangeFor(exchangeFrom)}>
              {options.length === 0 ? <p className="poker-note">{t.noExchange(exchangeFrom)}</p> : (
                <>
                  <p>{t.exchangeFor(exchangeFrom)}</p>
                  <div className="poker-action-buttons">
                    {options.map((option) => (
                      <button key={option.denomination} className="button secondary" type="button" onClick={() => exchange(option.denomination)}>
                        <span className={`chip chip-${CHIP_COLORS[option.denomination]}`} aria-hidden="true">{CHIP_LABELS[option.denomination]}</span>
                        {t.exchangeOption(option.count, option.denomination)}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          <button
            className="text-button"
            type="button"
            aria-pressed={exchanging}
            onClick={() => {
              setExchanging((current) => !current)
              setExchangeFrom(null)
            }}
          >{exchanging ? t.exchangeDone : t.exchange}</button>
        </div>

        <div ref={trayRef} className="poker-chip-tray">
          <p>{t.yourBet}</p>
          {seatBet > 0 && (
            <div className="poker-chip-locked">
              <span className="poker-chip-buttons" aria-hidden="true">
                {fewestChips(seatBet).map((stack) => (
                  <span key={stack.denomination} className="chip-stack">
                    {Array.from({ length: Math.min(stack.count, 3) }, (_, index) => (
                      <span key={index} className={`chip chip-${CHIP_COLORS[stack.denomination]}`}>{CHIP_LABELS[stack.denomination]}</span>
                    ))}
                  </span>
                ))}
              </span>
              <small>{t.alreadyIn(seatBet)}</small>
            </div>
          )}
          {putting === 0 ? <p className="poker-note">{t.emptyBet}</p> : (
            <div className="poker-chip-buttons">
              {denominations.filter((value) => chips.tray[value] > 0).map((value) => (
                <button
                  key={value}
                  className="chip-button in-tray"
                  type="button"
                  aria-label={t.returnChip(value, chips.tray[value])}
                  onClick={(event) => move(value, 'tray', event)}
                >
                  <span className="chip-stack" aria-hidden="true">
                    {Array.from({ length: Math.min(chips.tray[value], 5) }, (_, index) => (
                      <span key={index} className={`chip chip-${CHIP_COLORS[value]}`}>{CHIP_LABELS[value]}</span>
                    ))}
                  </span>
                  <small aria-hidden="true">×{chips.tray[value]}</small>
                </button>
              ))}
            </div>
          )}
          <p className="poker-bet-total" aria-live="polite">{t.putting(putting, to)}</p>
        </div>
      </div>

      <div className="poker-presets">
        {presets.map((preset) => (
          <button key={preset.label} className="text-button" type="button" onClick={() => putAmount(preset.value - seatBet)}>
            {preset.label} · {preset.value}
          </button>
        ))}
        {putting > 0 && <button className="text-button" type="button" onClick={() => putAmount(0)}>{t.clear}</button>}
      </div>

      {putting > 0 && putting === minimum && decision?.kind === 'action' && <p className="poker-note">{t.minimumReady}</p>}
      {hint && <p className="poker-note" role="status">{hint}</p>}
      {decision?.kind === 'action' && (
        <button className="button primary poker-bet-submit" type="button" onClick={() => act(decision.action, chipsOf(chips.tray), chips.inventory)}>{decisionLabel(decision.action)}</button>
      )}
    </div>
  )
}
