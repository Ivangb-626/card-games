import { useRef, useState, type MouseEvent } from 'react'
import type { PokerAvailableActions, PokerBettingAction } from '../domain/poker'
import {
  addChipCounts,
  CHIP_COLORS,
  CHIP_DENOMINATIONS,
  chipCountsTotal,
  combineChips,
  combineOptions,
  emptyChipCounts,
  exchangeChip,
  exchangeOptions,
  fewestChips,
  splitChips,
  type ChipCounts,
  type ChipDenomination,
} from '../domain/pokerChips'
import type { Language } from './language'
import { CHIP_LABELS, flyChips } from './pokerChipVisuals'

const copy = {
  es: {
    fold: 'Retirarse',
    check: 'Pasar',
    call: (amount: number) => `Igualar ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    yourChips: (amount: number) => `Tus fichas · ${amount}`,
    yourChipsHint: 'Toca fichas para apostar o subir.',
    exchangeHint: 'Toca la ficha que quieres cambiar.',
    exchange: 'Cambiar fichas',
    exchangeDone: 'Terminar de cambiar',
    breakFor: (value: number) => `Cambiar una de ${value} por:`,
    joinInto: (count: number, value: number, into: number) => `Juntar ${count} de ${value} en una de ${into}`,
    exchangeOption: (count: number, value: number) => `${count} de ${value}`,
    noExchange: (value: number) => `La ficha de ${value} no se puede cambiar ahora.`,
    yourBet: 'Tu apuesta',
    alreadyIn: (amount: number) => `Ya puestas en esta ronda: ${amount}`,
    addChip: (value: number, left: number) => `Poner una ficha de ${value} (te quedan ${left})`,
    pickChip: (value: number, left: number) => `Cambiar una ficha de ${value} (tienes ${left})`,
    returnChip: (value: number, count: number) => `Devolver una ficha de ${value} (hay ${count} en la apuesta)`,
    putting: (amount: number, total: number) => `Pones ${amount} · apuesta total ${total}`,
    clear: 'Recoger fichas',
    betTo: (amount: number) => `Apostar ${amount}`,
    raiseTo: (amount: number) => `Subir a ${amount}`,
    missing: (amount: number) => `Faltan ${amount} para igualar`,
    minRaise: (amount: number) => `La subida mínima es hasta ${amount}`,
    onlyCall: 'Ahora no se puede subir',
  },
  en: {
    fold: 'Fold',
    check: 'Check',
    call: (amount: number) => `Call ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    yourChips: (amount: number) => `Your chips · ${amount}`,
    yourChipsHint: 'Tap chips to bet or raise.',
    exchangeHint: 'Tap the chip you want to change.',
    exchange: 'Change chips',
    exchangeDone: 'Done changing',
    breakFor: (value: number) => `Change one ${value} for:`,
    joinInto: (count: number, value: number, into: number) => `Join ${count} × ${value} into one ${into}`,
    exchangeOption: (count: number, value: number) => `${count} × ${value}`,
    noExchange: (value: number) => `The ${value} chip cannot be changed right now.`,
    yourBet: 'Your bet',
    alreadyIn: (amount: number) => `Already in this round: ${amount}`,
    addChip: (value: number, left: number) => `Add a ${value} chip (${left} left)`,
    pickChip: (value: number, left: number) => `Change a ${value} chip (you have ${left})`,
    returnChip: (value: number, count: number) => `Take back a ${value} chip (${count} in the bet)`,
    putting: (amount: number, total: number) => `Putting in ${amount} · total bet ${total}`,
    clear: 'Take chips back',
    betTo: (amount: number) => `Bet ${amount}`,
    raiseTo: (amount: number) => `Raise to ${amount}`,
    missing: (amount: number) => `${amount} more to call`,
    minRaise: (amount: number) => `The minimum raise is to ${amount}`,
    onlyCall: 'You cannot raise now',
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
  /** Se llama al cambiar fichas, con todas las del jugador (las del montón y las de la apuesta). */
  onChipsChange: (chips: ChipCounts) => void
  /** `chipsLeft`: fichas que le quedan al jugador tras la jugada. */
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
 * Apuesta con fichas, lo más sencilla posible: un botón grande para pasar o igualar, las fichas para apostar o
 * subir, y retirarse. Nunca se puede poner más de lo que se tiene. Se monta de nuevo en cada turno.
 */
export function PokerBetControls({ language, available, chips: playerChips, seatBet, currentBet, onChipsChange, onAction }: Props) {
  const t = copy[language]
  const [chips, setChips] = useState<Chips>(() => ({ inventory: playerChips, tray: emptyChipCounts() }))
  const [exchanging, setExchanging] = useState(false)
  const [exchangeFrom, setExchangeFrom] = useState<ChipDenomination | null>(null)
  const rackRef = useRef<HTMLDivElement>(null)
  const trayRef = useRef<HTMLDivElement>(null)
  const stack = chipCountsTotal(chips.inventory) + chipCountsTotal(chips.tray)
  const putting = chipCountsTotal(chips.tray)
  const to = seatBet + putting

  /** El bote de la cabecera de la mesa, adonde van las fichas al confirmar la jugada. */
  const potElement = () => document.querySelector('.poker-pot')
  const chipsOf = (counts: ChipCounts) =>
    [...CHIP_DENOMINATIONS].reverse().flatMap((value) => Array<ChipDenomination>(Math.min(counts[value], 3)).fill(value))

  const move = (denomination: ChipDenomination, from: keyof Chips, event?: MouseEvent<HTMLButtonElement>) => {
    const target = from === 'inventory' ? 'tray' : 'inventory'
    flyChips(event?.currentTarget.querySelector('.chip') ?? null, from === 'inventory' ? trayRef.current : rackRef.current, [denomination])
    setChips((current) => current[from][denomination] === 0 ? current : {
      [from]: { ...current[from], [denomination]: current[from][denomination] - 1 },
      [target]: { ...current[target], [denomination]: current[target][denomination] + 1 },
    } as Chips)
  }

  const changeInventory = (inventory: ChipCounts | null) => {
    if (!inventory || exchangeFrom === null) return
    setChips({ ...chips, inventory })
    onChipsChange(addChipCounts(inventory, chips.tray))
    if (inventory[exchangeFrom] === 0) setExchangeFrom(null)
  }

  /** El botón grande: con la bandeja vacía pasa o iguala; con fichas, confirma la apuesta que forman. */
  const decision = chipBetDecision(available, stack, seatBet, currentBet, putting)
  const main = (() => {
    if (putting === 0) {
      if (available.canCheck) return { label: t.check, action: { type: 'check' } as PokerBettingAction }
      if (available.callAmount > 0) {
        const allIn = available.callAmount >= stack
        return { label: allIn ? t.allIn(seatBet + stack) : t.call(available.callAmount), action: { type: 'call' } as PokerBettingAction }
      }
      return null
    }
    if (decision?.kind !== 'action') return null
    const action = decision.action
    const label = action.type === 'all-in' ? t.allIn(to)
      : action.type === 'call' ? t.call(putting)
      : action.type === 'bet' ? t.betTo(to)
      : t.raiseTo(to)
    return { label, action }
  })()
  const hint = decision?.kind === 'missing' ? t.missing(decision.amount)
    : decision?.kind === 'min-raise' ? t.minRaise(decision.amount)
    : decision?.kind === 'only-call' ? t.onlyCall
    : null

  const confirm = () => {
    if (!main) return
    if (main.action.type === 'check') return onAction(main.action)
    // Para igualar con la bandeja vacía se cogen las fichas justas del montón, cambiando una si hace falta.
    const paid = putting > 0 ? { rest: chips.inventory, taken: chips.tray } : splitChips(chips.inventory, Math.min(available.callAmount, stack))
    flyChips(putting > 0 ? trayRef.current : rackRef.current, potElement(), paid ? chipsOf(paid.taken) : [])
    onAction(main.action, paid?.rest)
  }

  const denominations = [...CHIP_DENOMINATIONS].reverse()
  const breaks = exchangeFrom === null ? [] : exchangeOptions(exchangeFrom)
  const joins = exchangeFrom === null ? [] : combineOptions(chips.inventory, exchangeFrom)

  return (
    <div className="poker-bet">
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
            <div className="poker-exchange" role="group" aria-label={t.breakFor(exchangeFrom)}>
              {breaks.length === 0 && joins.length === 0 && <p className="poker-note">{t.noExchange(exchangeFrom)}</p>}
              {breaks.length > 0 && (
                <>
                  <p>{t.breakFor(exchangeFrom)}</p>
                  <div className="poker-action-buttons">
                    {breaks.map((option) => (
                      <button key={option.denomination} className="button secondary" type="button" onClick={() => changeInventory(exchangeChip(chips.inventory, exchangeFrom, option.denomination))}>
                        <span className={`chip chip-${CHIP_COLORS[option.denomination]}`} aria-hidden="true">{CHIP_LABELS[option.denomination]}</span>
                        {t.exchangeOption(option.count, option.denomination)}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {joins.length > 0 && (
                <div className="poker-action-buttons">
                  {joins.map((option) => (
                    <button key={option.denomination} className="button secondary" type="button" onClick={() => changeInventory(combineChips(chips.inventory, exchangeFrom, option.denomination))}>
                      <span className={`chip chip-${CHIP_COLORS[option.denomination]}`} aria-hidden="true">{CHIP_LABELS[option.denomination]}</span>
                      {t.joinInto(option.count, exchangeFrom, option.denomination)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div ref={trayRef} className="poker-chip-tray">
          <p>{t.yourBet}</p>
          {seatBet > 0 && (
            <div className="poker-chip-locked">
              <span className="poker-chip-buttons" aria-hidden="true">
                {fewestChips(seatBet).map((pile) => (
                  <span key={pile.denomination} className="chip-stack">
                    {Array.from({ length: Math.min(pile.count, 3) }, (_, index) => (
                      <span key={index} className={`chip chip-${CHIP_COLORS[pile.denomination]}`}>{CHIP_LABELS[pile.denomination]}</span>
                    ))}
                  </span>
                ))}
              </span>
              <small>{t.alreadyIn(seatBet)}</small>
            </div>
          )}
          {putting > 0 && (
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
          {putting > 0 && <p className="poker-bet-total" aria-live="polite">{t.putting(putting, to)}</p>}
        </div>
      </div>

      <button className="button primary poker-bet-main" type="button" disabled={!main} onClick={confirm}>
        {main?.label ?? hint}
      </button>

      <div className="poker-bet-secondary">
        <button className="text-button is-danger" type="button" onClick={() => onAction({ type: 'fold' })}>{t.fold}</button>
        {putting > 0 && <button className="text-button" type="button" onClick={() => setChips({ inventory: addChipCounts(chips.inventory, chips.tray), tray: emptyChipCounts() })}>{t.clear}</button>}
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
    </div>
  )
}
