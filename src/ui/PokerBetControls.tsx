import { useRef, useState, type MouseEvent } from 'react'
import type { PokerAvailableActions, PokerBettingAction } from '../domain/poker'
import {
  addChipCounts,
  applyExchange,
  CHIP_COLORS,
  CHIP_DENOMINATIONS,
  chipCountsTotal,
  emptyChipCounts,
  exchangeWays,
  fewestChips,
  MAX_EXCHANGE_QUANTITY,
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
    exchange: 'Cambiar fichas',
    exchangeDone: 'Terminar de cambiar',
    want: '¿Qué fichas quieres?',
    wantChip: (value: number) => `Quiero fichas de ${value}`,
    howMany: '¿Cuántas?',
    fewer: 'Una menos',
    more: 'Una más',
    waysTitle: (count: number, value: number) => `Para conseguir ${count} de ${value}:`,
    give: (chips: string) => `Dar ${chips}`,
    changeBack: (chips: string) => `te devuelven ${chips}`,
    noWays: 'Con tus fichas no se puede conseguir eso. Prueba con menos o con otro valor.',
    chipList: (count: number, value: number) => `${count} de ${value}`,
    and: ' y ',
    yourBet: 'Tu apuesta',
    alreadyIn: (amount: number) => `Ya puestas en esta ronda: ${amount}`,
    addChip: (value: number, left: number) => `Poner una ficha de ${value} (te quedan ${left})`,
    returnChip: (value: number, count: number) => `Devolver una ficha de ${value} (hay ${count} en la apuesta)`,
    putting: (amount: number, total: number) => `Pones ${amount} · apuesta total ${total}`,
    clear: 'Recoger fichas',
    betTo: (amount: number) => `Apostar ${amount}`,
    raiseTo: (amount: number) => `Subir a ${amount}`,
    missing: (amount: number) => `Faltan ${amount} para igualar`,
    minRaise: (amount: number) => `La subida mínima es hasta ${amount}`,
    maxRaise: (amount: number) => `Como mucho puedes llegar a ${amount}`,
    onlyCall: 'Ahora no se puede subir',
    typeAmount: (min: number, max: number) => `O escribe tu apuesta total (de ${min} a ${max})`,
  },
  en: {
    fold: 'Fold',
    check: 'Check',
    call: (amount: number) => `Call ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    yourChips: (amount: number) => `Your chips · ${amount}`,
    yourChipsHint: 'Tap chips to bet or raise.',
    exchange: 'Change chips',
    exchangeDone: 'Done changing',
    want: 'Which chips do you want?',
    wantChip: (value: number) => `I want ${value} chips`,
    howMany: 'How many?',
    fewer: 'One fewer',
    more: 'One more',
    waysTitle: (count: number, value: number) => `To get ${count} × ${value}:`,
    give: (chips: string) => `Give ${chips}`,
    changeBack: (chips: string) => `you get back ${chips}`,
    noWays: 'Your chips cannot make that. Try fewer or another value.',
    chipList: (count: number, value: number) => `${count} × ${value}`,
    and: ' and ',
    yourBet: 'Your bet',
    alreadyIn: (amount: number) => `Already in this round: ${amount}`,
    addChip: (value: number, left: number) => `Add a ${value} chip (${left} left)`,
    returnChip: (value: number, count: number) => `Take back a ${value} chip (${count} in the bet)`,
    putting: (amount: number, total: number) => `Putting in ${amount} · total bet ${total}`,
    clear: 'Take chips back',
    betTo: (amount: number) => `Bet ${amount}`,
    raiseTo: (amount: number) => `Raise to ${amount}`,
    missing: (amount: number) => `${amount} more to call`,
    minRaise: (amount: number) => `The minimum raise is to ${amount}`,
    maxRaise: (amount: number) => `You can go up to ${amount} at most`,
    onlyCall: 'You cannot raise now',
    typeAmount: (min: number, max: number) => `Or type your total bet (${min} to ${max})`,
  },
  it: {
    fold: 'Passa la mano',
    check: 'Check',
    call: (amount: number) => `Vedi ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    yourChips: (amount: number) => `Le tue fiches · ${amount}`,
    yourChipsHint: 'Tocca le fiches per puntare o rilanciare.',
    exchange: 'Cambia fiches',
    exchangeDone: 'Fine del cambio',
    want: 'Che fiches vuoi?',
    wantChip: (value: number) => `Voglio fiches da ${value}`,
    howMany: 'Quante?',
    fewer: 'Una in meno',
    more: 'Una in più',
    waysTitle: (count: number, value: number) => `Per avere ${count} da ${value}:`,
    give: (chips: string) => `Dai ${chips}`,
    changeBack: (chips: string) => `ti restituiscono ${chips}`,
    noWays: 'Con le tue fiches non si può. Prova con meno o con un altro valore.',
    chipList: (count: number, value: number) => `${count} da ${value}`,
    and: ' e ',
    yourBet: 'La tua puntata',
    alreadyIn: (amount: number) => `Già messe in questo giro: ${amount}`,
    addChip: (value: number, left: number) => `Metti una fiche da ${value} (te ne restano ${left})`,
    returnChip: (value: number, count: number) => `Riprendi una fiche da ${value} (ce ne sono ${count} nella puntata)`,
    putting: (amount: number, total: number) => `Metti ${amount} · puntata totale ${total}`,
    clear: 'Riprendi le fiches',
    betTo: (amount: number) => `Punta ${amount}`,
    raiseTo: (amount: number) => `Rilancia a ${amount}`,
    missing: (amount: number) => `Mancano ${amount} per vedere`,
    minRaise: (amount: number) => `Il rilancio minimo è a ${amount}`,
    maxRaise: (amount: number) => `Puoi arrivare al massimo a ${amount}`,
    onlyCall: 'Ora non si può rilanciare',
    typeAmount: (min: number, max: number) => `Oppure scrivi la tua puntata totale (da ${min} a ${max})`,
  },
  eu: {
    fold: 'Erretiratu',
    check: 'Pasa',
    call: (amount: number) => `Berdindu ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    yourChips: (amount: number) => `Zure fitxak · ${amount}`,
    yourChipsHint: 'Ukitu fitxak apustu egiteko edo igotzeko.',
    exchange: 'Aldatu fitxak',
    exchangeDone: 'Amaitu aldaketa',
    want: 'Zer fitxa nahi dituzu?',
    wantChip: (value: number) => `${value}eko fitxak nahi ditut`,
    howMany: 'Zenbat?',
    fewer: 'Bat gutxiago',
    more: 'Bat gehiago',
    waysTitle: (count: number, value: number) => `${value}eko ${count} lortzeko:`,
    give: (chips: string) => `Eman ${chips}`,
    changeBack: (chips: string) => `${chips} itzultzen dizkizute`,
    noWays: 'Zure fitxekin ezin da. Saiatu gutxiagorekin edo beste balio batekin.',
    chipList: (count: number, value: number) => `${value}eko ${count}`,
    and: ' eta ',
    yourBet: 'Zure apustua',
    alreadyIn: (amount: number) => `Txanda honetan jarrita: ${amount}`,
    addChip: (value: number, left: number) => `Jarri ${value}eko fitxa bat (${left} geratzen zaizkizu)`,
    returnChip: (value: number, count: number) => `Hartu ${value}eko fitxa bat (${count} daude apustuan)`,
    putting: (amount: number, total: number) => `${amount} jartzen dituzu · apustua guztira ${total}`,
    clear: 'Hartu fitxak',
    betTo: (amount: number) => `Apustu egin ${amount}`,
    raiseTo: (amount: number) => `Igo ${amount}ra`,
    missing: (amount: number) => `${amount} falta dira berdintzeko`,
    minRaise: (amount: number) => `Gutxieneko igoera ${amount}ra da`,
    maxRaise: (amount: number) => `Gehienez ${amount}ra irits zaitezke`,
    onlyCall: 'Orain ezin da igo',
    typeAmount: (min: number, max: number) => `Edo idatzi zure apustu osoa (${min}etik ${max}ra)`,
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
  | { kind: 'max-raise'; amount: number }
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
    // Con límite de apuesta, ir con todo puede pasarse del máximo.
    if (to > currentBet && !available.canAllIn) return available.raise ? { kind: 'max-raise', amount: available.raise.max } : { kind: 'only-call' }
    return { kind: 'action', action: { type: 'all-in' } }
  }
  if (to < currentBet) return { kind: 'missing', amount: currentBet - to }
  if (to === currentBet) return { kind: 'action', action: { type: 'call' } }
  if (!available.raise) return { kind: 'only-call' }
  if (to < available.raise.min) return { kind: 'min-raise', amount: available.raise.min }
  if (to > available.raise.max) return { kind: 'max-raise', amount: available.raise.max }
  return { kind: 'action', action: { type: available.raise.kind, to } }
}

/**
 * Apuesta con fichas: un botón grande para pasar, igualar o confirmar las fichas puestas; botones para igualar e
 * ir all-in de una vez; y las fichas para apostar o subir. Nunca se puede poner más de lo que se tiene. Se monta de
 * nuevo en cada turno.
 */
export function PokerBetControls({ language, available, chips: playerChips, seatBet, currentBet, onChipsChange, onAction }: Props) {
  const t = copy[language]
  const [chips, setChips] = useState<Chips>(() => ({ inventory: playerChips, tray: emptyChipCounts() }))
  const [exchanging, setExchanging] = useState(false)
  const [exchangeTarget, setExchangeTarget] = useState<ChipDenomination | null>(null)
  const [exchangeCount, setExchangeCount] = useState(1)
  const [typed, setTyped] = useState('')
  const rackRef = useRef<HTMLDivElement>(null)
  const trayRef = useRef<HTMLDivElement>(null)
  const all = addChipCounts(chips.inventory, chips.tray)
  const stack = chipCountsTotal(all)
  const putting = chipCountsTotal(chips.tray)
  const to = seatBet + putting

  /** El bote de la cabecera de la mesa, adonde van las fichas al confirmar la jugada. */
  const potElement = () => document.querySelector('.poker-pot')
  const chipsOf = (counts: ChipCounts) =>
    [...CHIP_DENOMINATIONS].reverse().flatMap((value) => Array<ChipDenomination>(Math.min(counts[value], 3)).fill(value))
  const describe = (counts: ChipCounts) => [...CHIP_DENOMINATIONS].reverse()
    .filter((value) => counts[value] > 0)
    .map((value) => t.chipList(counts[value], value))
    .join(t.and)

  const move = (denomination: ChipDenomination, from: keyof Chips, event?: MouseEvent<HTMLButtonElement>) => {
    const target = from === 'inventory' ? 'tray' : 'inventory'
    flyChips(event?.currentTarget.querySelector('.chip') ?? null, from === 'inventory' ? trayRef.current : rackRef.current, [denomination])
    setChips((current) => current[from][denomination] === 0 ? current : {
      [from]: { ...current[from], [denomination]: current[from][denomination] - 1 },
      [target]: { ...current[target], [denomination]: current[target][denomination] + 1 },
    } as Chips)
  }

  /** Paga una cantidad con todas las fichas del jugador (las de la bandeja vuelven primero al montón). */
  const pay = (action: PokerBettingAction, amount: number) => {
    const paid = splitChips(all, Math.min(amount, stack))
    flyChips(putting > 0 ? trayRef.current : rackRef.current, potElement(), paid ? chipsOf(paid.taken) : [])
    onAction(action, paid?.rest)
  }

  /** El botón grande: con la bandeja vacía pasa o iguala; con fichas, confirma la apuesta que forman. */
  const decision = chipBetDecision(available, stack, seatBet, currentBet, putting)
  const main = (() => {
    if (putting === 0) {
      if (available.canCheck) return { label: t.check, action: { type: 'check' } as PokerBettingAction }
      if (available.callAmount > 0) {
        return { label: available.callAmount >= stack ? t.allIn(seatBet + stack) : t.call(available.callAmount), action: { type: 'call' } as PokerBettingAction }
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
    : decision?.kind === 'max-raise' ? t.maxRaise(decision.amount)
    : decision?.kind === 'only-call' ? t.onlyCall
    : null

  const confirm = () => {
    if (!main) return
    if (main.action.type === 'check') return onAction(main.action)
    if (putting === 0) return pay(main.action, available.callAmount)
    flyChips(trayRef.current, potElement(), chipsOf(chips.tray))
    onAction(main.action, chips.inventory)
  }

  // Igualar y all-in de una vez; igualar no se repite cuando el botón grande ya lo hace.
  const showCall = available.callAmount > 0 && available.callAmount < stack && putting > 0
  const showAllIn = available.canAllIn && stack > 0 && !(putting === 0 && available.callAmount >= stack)

  const ways = exchangeTarget === null ? [] : exchangeWays(chips.inventory, exchangeTarget, exchangeCount)
  const exchange = (index: number) => {
    const inventory = applyExchange(chips.inventory, ways[index])
    if (!inventory) return
    setChips({ ...chips, inventory })
    onChipsChange(addChipCounts(inventory, chips.tray))
  }

  const denominations = [...CHIP_DENOMINATIONS].reverse()

  // Con muchas fichas, tocar una a una no sirve: la apuesta se puede escribir. Por encima del máximo es all-in.
  const raise = available.raise
  const typedTo = Number(typed)
  const typedValid = raise !== null && typed !== '' && Number.isSafeInteger(typedTo) && typedTo >= raise.min
  // Por encima del máximo se apuesta el máximo: es all-in solo si el máximo es todo lo que tiene.
  const typedCapped = raise ? Math.min(typedTo, raise.max) : typedTo
  const typedAction: PokerBettingAction | null = !typedValid || !raise ? null
    : typedCapped === seatBet + stack ? { type: 'all-in' } : { type: raise.kind, to: typedCapped }
  const typedLabel = !typedAction ? null
    : typedAction.type === 'all-in' ? t.allIn(seatBet + stack)
    : typedAction.type === 'bet' ? t.betTo(typedCapped) : t.raiseTo(typedCapped)
  const submitTyped = () => {
    if (!typedAction) return
    pay(typedAction, typedAction.type === 'all-in' ? stack : typedCapped - seatBet)
  }

  return (
    <div className="poker-bet">
      <div className="poker-chip-area">
        <div ref={rackRef} className={exchanging ? 'poker-chip-rack is-exchanging' : 'poker-chip-rack'}>
          <p>{t.yourChips(stack - putting)} <small>{t.yourChipsHint}</small></p>
          <div className="poker-chip-buttons">
            {denominations.filter((value) => chips.inventory[value] > 0).map((value) => (
              <button
                key={value}
                className="chip-button"
                type="button"
                aria-label={t.addChip(value, chips.inventory[value])}
                onClick={(event) => move(value, 'inventory', event)}
              >
                <span className={`chip chip-${CHIP_COLORS[value]}`} aria-hidden="true">{CHIP_LABELS[value]}</span>
                <small aria-hidden="true">×{chips.inventory[value]}</small>
              </button>
            ))}
          </div>
          {exchanging && (
            <div className="poker-exchange" role="group" aria-label={t.exchange}>
              <p>{t.want}</p>
              <div className="poker-chip-buttons">
                {denominations.map((value) => (
                  <button
                    key={value}
                    className="chip-button"
                    type="button"
                    aria-label={t.wantChip(value)}
                    aria-pressed={exchangeTarget === value}
                    onClick={() => {
                      setExchangeTarget(value)
                      setExchangeCount(1)
                    }}
                  >
                    <span className={`chip chip-${CHIP_COLORS[value]}`} aria-hidden="true">{CHIP_LABELS[value]}</span>
                  </button>
                ))}
              </div>
              {exchangeTarget !== null && (
                <>
                  <div className="poker-exchange-count" role="group" aria-label={t.howMany}>
                    <span>{t.howMany}</span>
                    <button className="score-step" type="button" aria-label={t.fewer} disabled={exchangeCount <= 1} onClick={() => setExchangeCount((count) => count - 1)}>−</button>
                    <output aria-live="polite">{exchangeCount}</output>
                    <button className="score-step" type="button" aria-label={t.more} disabled={exchangeCount >= MAX_EXCHANGE_QUANTITY} onClick={() => setExchangeCount((count) => count + 1)}>+</button>
                  </div>
                  {ways.length === 0 ? <p className="poker-note">{t.noWays}</p> : (
                    <>
                      <p>{t.waysTitle(exchangeCount, exchangeTarget)}</p>
                      <div className="poker-exchange-ways">
                        {ways.map((way, index) => {
                          const change = { ...way.receive, [exchangeTarget]: way.receive[exchangeTarget] - exchangeCount }
                          const hasChange = chipCountsTotal(change) > 0
                          return (
                            <button key={index} className="button secondary" type="button" onClick={() => exchange(index)}>
                              {t.give(describe(way.give))}
                              {hasChange && <small>{t.changeBack(describe(change))}</small>}
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )}
                </>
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

      {/* Con apuestas fijas solo hay un importe posible: un botón en lugar de escribirlo. */}
      {raise && raise.min === raise.max && (
        <div className="poker-bet-amount">
          <button
            className="button secondary"
            type="button"
            onClick={() => pay(raise.max === seatBet + stack ? { type: 'all-in' } : { type: raise.kind, to: raise.max }, raise.max - seatBet)}
          >
            {raise.max === seatBet + stack ? t.allIn(raise.max) : raise.kind === 'bet' ? t.betTo(raise.max) : t.raiseTo(raise.max)}
          </button>
        </div>
      )}
      {raise && raise.min < raise.max && (
        <form className="poker-bet-amount" onSubmit={(event) => { event.preventDefault(); submitTyped() }}>
          <label htmlFor="poker-bet-amount">{t.typeAmount(raise.min, raise.max)}</label>
          <div>
            <input
              id="poker-bet-amount"
              type="number"
              inputMode="numeric"
              min={raise.min}
              max={raise.max}
              step={1}
              value={typed}
              placeholder={String(raise.min)}
              onChange={(event) => setTyped(event.target.value.replace(/[^0-9]/g, ''))}
            />
            <button className="button secondary" type="submit" disabled={!typedAction}>{typedLabel ?? (raise.kind === 'bet' ? t.betTo(raise.min) : t.raiseTo(raise.min))}</button>
          </div>
        </form>
      )}

      <div className="poker-bet-quick">
        {showCall && <button className="button secondary" type="button" onClick={() => pay({ type: 'call' }, available.callAmount)}>{t.call(available.callAmount)}</button>}
        {showAllIn && <button className="button secondary is-allin" type="button" onClick={() => pay({ type: 'all-in' }, stack)}>{t.allIn(seatBet + stack)}</button>}
        <button className="button secondary is-fold" type="button" onClick={() => onAction({ type: 'fold' })}>{t.fold}</button>
      </div>

      <div className="poker-bet-secondary">
        {putting > 0 && <button className="text-button" type="button" onClick={() => setChips({ inventory: all, tray: emptyChipCounts() })}>{t.clear}</button>}
        <button
          className="text-button"
          type="button"
          aria-pressed={exchanging}
          onClick={() => {
            setExchanging((current) => !current)
            setExchangeTarget(null)
            setExchangeCount(1)
          }}
        >{exchanging ? t.exchangeDone : t.exchange}</button>
      </div>
    </div>
  )
}
