import { useEffect, useRef, useState, type ReactNode } from 'react'
import { physicalPokerScoreboard } from '../domain/engines'
import type { EngineContext } from '../domain/gameEngine'
import { defaultVariants, type PokerVariants, type VariantPresets } from '../domain/variants'
import {
  canUndo,
  DEFAULT_POKER_CONFIG,
  isValidPokerConfig,
  playersWithChips,
  pokerAvailableActions,
  pokerConfigFor,
  pokerPots,
  pokerStandings,
  POKER_MAX_NAME_LENGTH,
  POKER_MAX_PLAYERS,
  POKER_MAX_REASON_LENGTH,
  POKER_MIN_PLAYERS,
  POKER_UNDO_WINDOW_MS,
  type PokerAction,
  type PokerError,
  type PokerPlayer,
  type PokerState,
} from '../domain/poker'
import type { ChipCounts } from '../domain/pokerChips'
import {
  clearPhysicalPoker,
  loadPhysicalPoker,
  loadPokerChips,
  savePhysicalPoker,
  savePokerChips,
} from '../infrastructure/storage/physicalPokerStorage'
import type { Language } from './language'
import { pokerCopy, type SetupError } from './physicalPokerCopy'
import { PokerAdminLog } from './PokerAdminLog'
import { PokerBetControls } from './PokerBetControls'
import { ChipPile, chipsFor } from './PokerChipPile'
import { chipsForFlight, flyChips } from './pokerChipVisuals'
import { PokerHandSummary } from './PokerHandSummary'
import { blindsLine, PokerLastAction, streetActionBadge } from './PokerLastAction'
import { PokerManualSettlement } from './PokerManualSettlement'
import { PokerModal } from './PokerModal'
import { useKeepAwake } from './gameEffects'
import { ShareResultButton } from './ShareResultButton'
import { scoreboardPart, VariantsPanel } from './VariantsPanel'

type StorageStatus = 'loading' | 'ready' | 'unavailable' | 'invalid-data' | 'save-failed'
type Dialog =
  | { kind: 'void' }
  | { kind: 'finish' }
  | { kind: 'new-game' }
  | { kind: 'join' }
  | { kind: 'blinds' }
  | { kind: 'settle' }
  | { kind: 'rejoin'; playerId: string }
  | { kind: 'expel'; playerId: string }
  | { kind: 'rebuy'; playerId: string }
  | { kind: 'adjust'; playerId: string }
  | { kind: 'correct-bet'; playerId: string }
type Step = [actorId: string, action: PokerAction]

/** En la mesa física no se reparte: el motor solo necesita la hora, para el plazo de deshacer. */
const engineContext = (): EngineContext => ({ now: Date.now(), random: Math.random })

function parseChips(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

/** `defaultName`: con la sesión iniciada, el jugador 1 es el nombre del perfil (se puede cambiar). */
type Props = {
  language: Language
  defaultName?: string
  /** Combinaciones de reglas guardadas; `null` sin la sesión iniciada. */
  variantPresets: VariantPresets | null
  onVariantPresetsChange: (presets: VariantPresets) => void
}

export function PhysicalPokerTable({ language, defaultName, variantPresets, onVariantPresetsChange }: Props) {
  const t = pokerCopy[language]
  const [game, setGame] = useState<PokerState | null>(null)
  // Con una partida abierta, la pantalla no se apaga.
  useKeepAwake(game !== null && game.phase !== 'finished')
  // Con cartas reales solo cuentan el ante y las ciegas que suben.
  const presetDefault = scoreboardPart('poker', defaultVariants('poker', variantPresets ?? {}))
  const [variants, setVariants] = useState<PokerVariants>(presetDefault)
  const presetKey = JSON.stringify(presetDefault)
  useEffect(() => setVariants(presetDefault), [presetKey])
  const [storageStatus, setStorageStatus] = useState<StorageStatus>('loading')
  const [names, setNames] = useState(() => [defaultName ?? '', ''])
  useEffect(() => {
    if (defaultName) setNames((current) => current[0] === '' ? [defaultName, ...current.slice(1)] : current)
  }, [defaultName])
  const [configDraft, setConfigDraft] = useState({
    startingStack: String(DEFAULT_POKER_CONFIG.startingStack),
    smallBlind: String(DEFAULT_POKER_CONFIG.smallBlind),
  })
  const [setupError, setSetupError] = useState<SetupError | null>(null)
  const [actionError, setActionError] = useState<PokerError | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [dialogText, setDialogText] = useState({ amount: '', reason: '', name: '', small: '' })
  const [awardWinners, setAwardWinners] = useState<string[][]>([])
  const [reviewingAward, setReviewingAward] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [chipSets, setChipSets] = useState<Record<string, ChipCounts>>({})
  const [betweenTab, setBetweenTab] = useState<'summary' | 'table'>('summary')
  const animatedHand = useRef<number | null>(null)
  /** Mano cuyas ciegas ya se han visto; `undefined` hasta cargar la partida, para no animar al recargar. */
  const blindsShown = useRef<number | null | undefined>(undefined)

  useEffect(() => {
    const result = loadPhysicalPoker()
    if (result.ok) {
      setChipSets(loadPokerChips())
      setGame(result.state)
      setStorageStatus('ready')
    } else {
      setStorageStatus(result.error)
    }
  }, [])

  useEffect(() => {
    if (!game || storageStatus === 'loading' || storageStatus === 'unavailable') return
    setStorageStatus(savePhysicalPoker(game) ? 'ready' : 'save-failed')
  }, [game])

  // Las fichas de cada jugador siguen a su stack: al ganar un bote se añaden y al pagar se retiran.
  useEffect(() => {
    if (!game) return
    setChipSets((current) => {
      let changed = false
      const next = { ...current }
      for (const player of game.players) {
        const counts = chipsFor(current[player.id], player.stack)
        if (counts !== current[player.id]) {
          next[player.id] = counts
          changed = true
        }
      }
      return changed ? next : current
    })
  }, [game])

  useEffect(() => {
    if (!game || storageStatus === 'loading' || storageStatus === 'unavailable') return
    savePokerChips(chipSets)
  }, [chipSets])

  // Al terminar cada mano se abre su resumen.
  useEffect(() => {
    if (game?.lastResult) setBetweenTab('summary')
  }, [game?.lastResult?.handNumber])

  // Al empezar una mano, las ciegas vuelan del montón de la ciega pequeña y la grande a su apuesta.
  const hand = game?.hand ?? null
  useEffect(() => {
    if (storageStatus === 'loading') return
    const number = hand?.number ?? null
    const previous = blindsShown.current
    blindsShown.current = number
    if (previous === undefined || number === null || number === previous || hand?.street !== 'preflop') return
    for (const id of [hand.smallBlindId, hand.bigBlindId]) {
      const seat = document.querySelector(`[data-seat="${CSS.escape(id)}"]`)
      flyChips(seat?.querySelector('.chip-pile') ?? null, seat?.querySelector('.poker-seat-bet') ?? null, chipsForFlight(hand.seats[id].bet), { stagger: 90 })
    }
  }, [hand?.number, storageStatus])

  // Mientras se puede deshacer, el contador se actualiza cada medio segundo y el botón desaparece al acabar.
  const undo = game?.undo ?? null
  useEffect(() => {
    if (!undo) return
    setNow(Date.now())
    const interval = window.setInterval(() => {
      setNow(Date.now())
      if (Date.now() - undo.at > POKER_UNDO_WINDOW_MS) window.clearInterval(interval)
    }, 500)
    return () => window.clearInterval(interval)
  }, [undo])

  const available = game && hand?.activePlayerId ? pokerAvailableActions(game, hand.activePlayerId) : null

  // La selección se rehace si cambian los botes, por ejemplo al expulsar a alguien en el showdown.
  const potsKey = game?.phase === 'showdown' && hand
    ? pokerPots(hand).map((pot) => `${pot.amount}:${pot.eligible.join(',')}`).join('|')
    : ''
  useEffect(() => {
    if (!potsKey || !hand) return
    setAwardWinners(pokerPots(hand).map((pot) => pot.eligible.length === 1 ? [...pot.eligible] : []))
    setReviewingAward(false)
  }, [potsKey])

  const nameOf = (id?: string) => game?.players.find((player) => player.id === id)?.name ?? '—'
  const errorText = (error: PokerError) => t.errors[error] ?? t.genericError

  /** Aplica las acciones en orden; si alguna falla, la mesa no cambia. */
  const run = (...steps: Step[]): boolean => {
    if (!game) return false
    let next = game
    for (const [actorId, action] of steps) {
      const result = physicalPokerScoreboard.apply(next, actorId, action, engineContext())
      if (!result.ok) {
        setActionError(result.error)
        return false
      }
      next = result.state
    }
    setActionError(null)
    setGame(next)
    return true
  }

  const openDialog = (next: Dialog) => {
    setDialog(next)
    setActionError(null)
    const player = 'playerId' in next ? game?.players.find((candidate) => candidate.id === next.playerId) : undefined
    const bet = next.kind === 'correct-bet' ? game?.hand?.seats[next.playerId]?.bet : undefined
    setDialogText({
      amount: bet !== undefined ? String(bet) : player ? String(player.stack) : '',
      reason: '',
      name: '',
      small: String(game?.config.smallBlind ?? ''),
    })
  }

  const closeDialog = () => {
    setDialog(null)
    setActionError(null)
  }

  const runDialog = (...steps: Step[]) => {
    if (run(...steps)) setDialog(null)
  }

  const startGame = () => {
    const cleaned = names.map((name) => name.trim().slice(0, POKER_MAX_NAME_LENGTH))
    if (cleaned.some((name) => !name)) return setSetupError('names-empty')
    if (new Set(cleaned.map((name) => name.toLocaleLowerCase())).size !== cleaned.length) return setSetupError('names-duplicate')
    const config = pokerConfigFor(parseChips(configDraft.startingStack), parseChips(configDraft.smallBlind))
    if (!isValidPokerConfig(config)) return setSetupError('config')
    const seats = cleaned.map((name) => ({ id: crypto.randomUUID(), name }))
    const result = physicalPokerScoreboard.start({ seats, hostId: seats[0].id, config, variants: scoreboardPart('poker', variants) })
    if (!result.ok) return setSetupError('config')
    setSetupError(null)
    setActionError(null)
    setGame(result.state)
  }

  /** Borra la partida y vuelve a la preparación, con los jugadores y fichas de la anterior ya escritos. */
  const newGame = () => {
    if (game) {
      setNames(game.players.filter((player) => player.status !== 'expelled').map((player) => player.name))
      setConfigDraft({ startingStack: String(game.config.startingStack), smallBlind: String(game.config.smallBlind) })
    }
    clearPhysicalPoker()
    setChipSets({})
    setGame(null)
    setDialog(null)
    setActionError(null)
    setSetupError(null)
    if (storageStatus !== 'unavailable') setStorageStatus('ready')
  }

  /** Empieza otra partida con los mismos jugadores sentados y la misma configuración. */
  const rematch = () => {
    if (!game) return
    const seats = game.players.filter((player) => player.status !== 'expelled').map((player) => ({ id: player.id, name: player.name }))
    const hostId = seats.some((seat) => seat.id === game.hostId) ? game.hostId : seats[0]?.id
    const config = isValidPokerConfig(game.config) ? game.config : pokerConfigFor(game.config.startingStack, game.config.smallBlind)
    const result = physicalPokerScoreboard.start({ seats, hostId: hostId ?? '', config, variants: game.variants })
    if (!result.ok) {
      setActionError(result.error)
      return
    }
    setChipSets({})
    setDialog(null)
    setActionError(null)
    setBetweenTab('summary')
    setGame(result.state)
  }

  const storageMessage = storageStatus === 'unavailable' || storageStatus === 'invalid-data' || storageStatus === 'save-failed'
    ? <p className="storage-message" role="alert">{t.storage[storageStatus]}</p>
    : null

  if (storageStatus === 'loading') return null

  if (!game) {
    const smallBlind = parseChips(configDraft.smallBlind)
    return (
      <div className="physical-panel poker-setup">
        {storageMessage}
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.setupTitle}</h1>
        <p>{t.setupIntro}</p>
        <div className="player-fields">
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`poker-player-${index}`}>{t.playerName(index + 1)}{index === 0 ? ` · ${t.admin}` : ''}</label>
              <div>
                <input
                  id={`poker-player-${index}`}
                  value={name}
                  maxLength={POKER_MAX_NAME_LENGTH}
                  autoComplete="off"
                  aria-invalid={setupError === 'names-empty' || setupError === 'names-duplicate'}
                  aria-describedby={setupError ? 'poker-setup-error' : undefined}
                  onChange={(event) => setNames((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))}
                />
                {names.length > POKER_MIN_PLAYERS && (
                  <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, itemIndex) => itemIndex !== index))}>{t.removePlayer}</button>
                )}
              </div>
            </div>
          ))}
        </div>
        {names.length < POKER_MAX_PLAYERS && (
          <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPlayer}</button>
        )}
        <p className="poker-note">{t.adminNote}</p>
        <div className="poker-config">
          {([['startingStack', t.startingStack], ['smallBlind', t.smallBlind]] as const).map(([key, label]) => (
            <div className="player-field" key={key}>
              <label htmlFor={`poker-${key}`}>{label}</label>
              <div>
                <input
                  id={`poker-${key}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={configDraft[key]}
                  aria-invalid={setupError === 'config'}
                  aria-describedby={key === 'smallBlind' ? 'poker-big-blind' : setupError ? 'poker-setup-error' : undefined}
                  onChange={(event) => setConfigDraft((current) => ({ ...current, [key]: event.target.value }))}
                />
              </div>
            </div>
          ))}
        </div>
        {Number.isSafeInteger(smallBlind) && smallBlind > 0 && <p className="poker-note poker-big-blind" id="poker-big-blind">{t.bigBlindIs(smallBlind * 2)}</p>}
        <p className="poker-note">{t.chipsHint}</p>
        <VariantsPanel game="poker" fields="scoreboard" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
        {setupError && <p className="form-error" id="poker-setup-error" role="alert">{t.setupErrors[setupError]}</p>}
        <button className="button primary start-game" type="button" onClick={startGame}>{t.startGame}<span aria-hidden="true">↗</span></button>
      </div>
    )
  }

  const seated = game.players.filter((player) => player.status !== 'expelled')
  const expelledPlayers = game.players.filter((player) => player.status === 'expelled')
  const bustedPlayers = seated.filter((player) => player.status === 'busted')

  const modalError = actionError && <p className="form-error" role="alert">{errorText(actionError)}</p>
  const confirmModal = (title: string, text: string, onConfirm: () => void, confirmLabel: string = t.confirm, tone: 'default' | 'danger' = 'default') => (
    <PokerModal title={title} closeLabel={t.close} onClose={closeDialog} tone={tone}>
      <p className="poker-modal-text">{text}</p>
      {modalError}
      <div className="poker-modal-actions">
        <button className={tone === 'danger' ? 'button primary danger' : 'button primary'} type="button" onClick={onConfirm} autoFocus>{confirmLabel}</button>
        <button className="button secondary" type="button" onClick={closeDialog}>{t.cancel}</button>
      </div>
    </PokerModal>
  )

  /** Diálogos de la mesa: todos se abren en una ventana, estén donde estén los botones que los abren. */
  const renderDialog = (): ReactNode => {
    if (!dialog) return null
    switch (dialog.kind) {
      case 'new-game':
        return confirmModal(t.newGameTitle, t.newGameRunning, newGame, t.newGame)
      case 'finish':
        return confirmModal(t.finishTitle, t.finishConfirm, () => runDialog([game.hostId, { type: 'finish-game' }]), t.finish, 'danger')
      case 'void':
        return confirmModal(t.voidTitle, t.voidConfirm, () => runDialog([game.hostId, { type: 'void-hand' }]), t.voidHand)
      case 'expel':
        return confirmModal(t.expelTitle(nameOf(dialog.playerId)), t.expelConfirm(nameOf(dialog.playerId)), () => runDialog([game.hostId, { type: 'expel', playerId: dialog.playerId }]), t.expel, 'danger')
      case 'rebuy':
        return confirmModal(
          t.rebuyTitle(nameOf(dialog.playerId)),
          t.rebuyConfirm(nameOf(dialog.playerId), game.config.startingStack),
          () => runDialog([dialog.playerId, { type: 'request-rebuy' }], [game.hostId, { type: 'approve-rebuy', playerId: dialog.playerId }]),
          t.rebuy,
        )
      case 'rejoin':
        return confirmModal(
          t.rejoinTitle,
          t.rejoinConfirm(nameOf(dialog.playerId), game.config.startingStack),
          () => runDialog(
            [dialog.playerId, { type: 'request-join', name: nameOf(dialog.playerId) }],
            [game.hostId, { type: 'approve-join', playerId: dialog.playerId }],
          ),
          t.rejoin(nameOf(dialog.playerId)),
        )
      case 'adjust':
        return (
          <PokerModal title={t.adjustTitle(nameOf(dialog.playerId))} closeLabel={t.close} onClose={closeDialog}>
            <form
              className="poker-form"
              onSubmit={(event) => {
                event.preventDefault()
                runDialog([game.hostId, { type: 'adjust-stack', playerId: dialog.playerId, stack: parseChips(dialogText.amount), reason: dialogText.reason }])
              }}
            >
              <label htmlFor="poker-adjust-amount">{t.adjustAmount}</label>
              <input id="poker-adjust-amount" type="number" inputMode="numeric" min={0} step={1} value={dialogText.amount} onChange={(event) => setDialogText((current) => ({ ...current, amount: event.target.value }))} autoFocus />
              <label htmlFor="poker-adjust-reason">{t.reason}</label>
              <input id="poker-adjust-reason" value={dialogText.reason} maxLength={POKER_MAX_REASON_LENGTH} onChange={(event) => setDialogText((current) => ({ ...current, reason: event.target.value }))} />
              {modalError}
              <div className="poker-modal-actions">
                <button className="button primary" type="submit">{t.save}</button>
                <button className="button secondary" type="button" onClick={closeDialog}>{t.cancel}</button>
              </div>
            </form>
          </PokerModal>
        )
      case 'correct-bet':
        return (
          <PokerModal title={t.correctBetTitle(nameOf(dialog.playerId))} closeLabel={t.close} onClose={closeDialog}>
            <form
              className="poker-form"
              onSubmit={(event) => {
                event.preventDefault()
                runDialog([game.hostId, { type: 'correct-bet', playerId: dialog.playerId, bet: parseChips(dialogText.amount) }])
              }}
            >
              <p className="poker-modal-text">{t.correctBetIntro(nameOf(dialog.playerId), game.hand?.seats[dialog.playerId]?.bet ?? 0)}</p>
              <label htmlFor="poker-correct-bet">{t.correctBetAmount}</label>
              <input id="poker-correct-bet" type="number" inputMode="numeric" min={0} step={1} value={dialogText.amount} onChange={(event) => setDialogText((current) => ({ ...current, amount: event.target.value }))} autoFocus />
              {modalError}
              <div className="poker-modal-actions">
                <button className="button primary" type="submit">{t.save}</button>
                <button className="button secondary" type="button" onClick={closeDialog}>{t.cancel}</button>
              </div>
            </form>
          </PokerModal>
        )
      case 'blinds': {
        const small = parseChips(dialogText.small)
        return (
          <PokerModal title={t.changeBlinds} closeLabel={t.close} onClose={closeDialog}>
            <form
              className="poker-form"
              onSubmit={(event) => {
                event.preventDefault()
                runDialog([game.hostId, { type: 'change-blinds', smallBlind: small }])
              }}
            >
              <label htmlFor="poker-new-small">{t.smallBlind}</label>
              <input id="poker-new-small" type="number" inputMode="numeric" min={1} step={1} value={dialogText.small} onChange={(event) => setDialogText((current) => ({ ...current, small: event.target.value }))} autoFocus />
              {Number.isSafeInteger(small) && small > 0 && <p className="poker-note poker-big-blind">{t.bigBlindIs(small * 2)}</p>}
              <p className="poker-note">{t.blindsHint}</p>
              {modalError}
              <div className="poker-modal-actions">
                <button className="button primary" type="submit">{t.saveBlinds}</button>
                <button className="button secondary" type="button" onClick={closeDialog}>{t.cancel}</button>
              </div>
            </form>
          </PokerModal>
        )
      }
      case 'join':
        return (
          <PokerModal title={t.joinTitle} closeLabel={t.close} onClose={closeDialog}>
            <form
              className="poker-form"
              onSubmit={(event) => {
                event.preventDefault()
                // Un expulsado que vuelve conserva su asiento y su identidad en la clasificación.
                const returning = expelledPlayers.find((player) =>
                  player.name.toLocaleLowerCase() === dialogText.name.trim().toLocaleLowerCase())
                const id = returning?.id ?? crypto.randomUUID()
                runDialog([id, { type: 'request-join', name: dialogText.name }], [game.hostId, { type: 'approve-join', playerId: id }])
              }}
            >
              <label htmlFor="poker-join-name">{t.joinName}</label>
              <input id="poker-join-name" value={dialogText.name} maxLength={POKER_MAX_NAME_LENGTH} autoComplete="off" onChange={(event) => setDialogText((current) => ({ ...current, name: event.target.value }))} autoFocus />
              {expelledPlayers.length > 0 && <p className="poker-note">{t.joinHint}</p>}
              {modalError}
              <div className="poker-modal-actions">
                <button className="button primary" type="submit">{t.joinConfirm(game.config.startingStack)}</button>
                <button className="button secondary" type="button" onClick={closeDialog}>{t.cancel}</button>
              </div>
            </form>
          </PokerModal>
        )
      case 'settle':
        return game.hand ? (
          <PokerModal title={t.settleTitle} closeLabel={t.close} onClose={closeDialog} wide>
            <PokerManualSettlement
              t={t}
              hand={game.hand}
              players={seated}
              onCancel={closeDialog}
              onSubmit={(pot, payouts, reason) => runDialog([game.hostId, { type: 'settle-manually', pot, payouts, reason }])}
            />
            {modalError}
          </PokerModal>
        ) : null
    }
  }

  const adminLog = <PokerAdminLog t={t} language={language} log={game.log} nameOf={nameOf} />

  if (game.phase === 'finished') {
    const standings = pokerStandings(game)
    const best = standings.find((player) => player.status !== 'expelled' && player.stack > 0)?.stack
    const topPlayers = best === undefined ? [] : standings.filter((player) => player.status !== 'expelled' && player.stack === best)
    return (
      <div className="physical-panel game-summary-panel poker-panel poker-final">
        {storageMessage}
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.finishedTitle}</h1>
        <p className="summary-winner" role="status">
          {topPlayers.length === 0
            ? t.noWinnerText
            : topPlayers.length === 1
              ? <><span aria-hidden="true">🏆</span> {t.winnerText(topPlayers[0].name, topPlayers[0].stack)}</>
              : t.tieText(topPlayers.map((player) => player.name).join(t.and), topPlayers[0].stack)}
        </p>
        <ul className="poker-final-stats">
          <li>{t.statsHands(game.handNumber)}</li>
          <li>{t.statsBlinds(game.config.smallBlind, game.config.bigBlind)}</li>
          <li>{t.statsStack(game.config.startingStack)}</li>
        </ul>
        <h2>{t.standingsTitle}</h2>
        <div className="poker-table-scroll">
          <table className="poker-summary-table poker-final-table">
            <thead>
              <tr>
                <th scope="col">{t.colPlayer}</th>
                <th scope="col">{t.colChips}</th>
                <th scope="col">{t.colNet}</th>
                <th scope="col">{t.colRebuys}</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((player, index) => {
                const net = player.stack - game.config.startingStack * (1 + player.rebuys)
                const isTop = topPlayers.includes(player)
                return (
                  <tr key={player.id} className={isTop ? 'is-winner' : undefined} style={{ animationDelay: `${index * 90}ms` }}>
                    <th scope="row">
                      <span className="poker-final-position">{index + 1}</span> {player.name}
                      {player.status === 'expelled' && <span className="poker-badges"><span>{t.expelled}</span></span>}
                    </th>
                    <td>{player.stack}</td>
                    <td className={`poker-summary-diff${net > 0 ? ' is-up' : net < 0 ? ' is-down' : ''}`}>{net > 0 ? `+${net}` : net}</td>
                    <td>{player.rebuys}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="poker-note">{t.netHint}</p>
        {actionError && <p className="form-error" role="alert">{errorText(actionError)}</p>}
        <div className="poker-action-buttons poker-final-actions">
          <button className="button primary" type="button" onClick={rematch} disabled={seated.length < POKER_MIN_PLAYERS}>{t.rematch}</button>
          <ShareResultButton
            language={language}
            title={t.eyebrow}
            subtitle={topPlayers.length === 0 ? t.noWinnerText : topPlayers.length === 1 ? t.winnerText(topPlayers[0].name, topPlayers[0].stack) : t.tieText(topPlayers.map((player) => player.name).join(t.and), topPlayers[0].stack)}
            rows={standings.map((player) => ({ name: player.name, value: t.chips(player.stack), winner: topPlayers.some((top) => top.id === player.id) }))}
          />
          <button className="button secondary" type="button" onClick={newGame}>{t.setupAgain}</button>
        </div>
        {adminLog}
      </div>
    )
  }

  const potTotal = hand ? hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0) : 0
  const activePlayer = hand?.activePlayerId ? game.players.find((player) => player.id === hand.activePlayerId) : undefined
  const pots = game.phase === 'showdown' && hand ? pokerPots(hand) : []
  const undoSeconds = undo && canUndo(game, undo.playerId, now)
    ? Math.max(1, Math.ceil((POKER_UNDO_WINDOW_MS - (now - undo.at)) / 1000))
    : null
  const betweenHands = game.phase === 'between-hands'
  const withChips = playersWithChips(game)
  const canStartHand = withChips.length >= POKER_MIN_PLAYERS
  const lastResult = betweenHands ? game.lastResult : null
  const showSummary = lastResult !== null && betweenTab === 'summary'
  const canSeatMore = seated.length < POKER_MAX_PLAYERS

  const seatBadges = (player: PokerPlayer) => {
    const badges: { label: string; tone?: string }[] = []
    if (player.id === game.hostId) badges.push({ label: t.admin, tone: 'is-admin' })
    if (hand?.buttonId === player.id) badges.push({ label: t.button, tone: 'is-dealer' })
    if (hand?.smallBlindId === player.id) badges.push({ label: t.smallBlindBadge })
    if (hand?.bigBlindId === player.id) badges.push({ label: t.bigBlindBadge })
    const seat = hand?.seats[player.id]
    if (seat?.folded) badges.push({ label: t.folded })
    else if (seat?.allIn) badges.push({ label: t.allInBadge, tone: 'is-allin' })
    const acted = streetActionBadge(t, game.hand, player.id)
    if (acted) badges.push({ label: acted, tone: 'is-acted' })
    if (player.status === 'busted') badges.push({ label: t.busted, tone: 'is-busted' })
    return badges
  }

  const awardPreview = reviewingAward
    ? physicalPokerScoreboard.apply(game, game.hostId, { type: 'award-pots', winners: awardWinners }, engineContext())
    : null

  const startHandButton = (
    <button className="button primary" type="button" disabled={!canStartHand || game.paused} onClick={() => run([game.hostId, { type: 'start-hand' }])}>
      {t.nextHand(game.handNumber + 1)}
    </button>
  )

  const blindsPosted = hand && hand.street === 'preflop'
    ? t.blindsPosted(nameOf(hand.smallBlindId), hand.seats[hand.smallBlindId].bet, nameOf(hand.bigBlindId), hand.seats[hand.bigBlindId].bet)
    : null

  return (
    <div className="physical-panel poker-panel">
      {storageMessage}
      <header className="poker-header">
        <div className="poker-title">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1>{hand ? `${t.hand(hand.number)} · ${t.streets[hand.street]}` : t.hand(game.handNumber)}</h1>
          <p className="poker-blinds">{blindsLine(t, game)}</p>
        </div>
        <div className="poker-header-side">
          {hand && <p className="poker-pot"><span>{t.pot}</span> <strong>{potTotal}</strong></p>}
          <div className="poker-game-tools" role="group" aria-label={t.gameTools}>
            <button className="poker-tool" type="button" onClick={() => openDialog({ kind: 'new-game' })}>
              <span aria-hidden="true">↺</span> {t.newGame}
            </button>
            <button className="poker-tool is-danger" type="button" onClick={() => openDialog({ kind: 'finish' })}>
              <span aria-hidden="true">■</span> {t.finish}
            </button>
          </div>
        </div>
      </header>

      {game.paused && (
        <div className="poker-banner is-paused" role="status">
          <p>{t.paused}</p>
          <button className="button primary" type="button" onClick={() => run([game.hostId, { type: 'resume' }])}>{t.resume}</button>
        </div>
      )}

      {hand && !game.paused && (
        <div className="poker-banner" role="status">
          <p>
            {game.phase === 'showdown'
              ? `${hand.street === 'river' ? '' : `${t.runout} `}${t.showdown}`
              : t.dealer[hand.street]}
          </p>
          {blindsPosted && game.phase === 'betting' && <p className="poker-banner-sub">{blindsPosted}</p>}
        </div>
      )}

      {betweenHands && !canStartHand && (
        <section className="poker-endgame" aria-labelledby="poker-endgame-title">
          <h2 id="poker-endgame-title">{t.endgameTitle}</h2>
          <p>{withChips.length === 1 ? t.endgameOne(nameOf(withChips[0])) : t.endgameNone}</p>
          <div className="poker-action-buttons">
            <button className="button primary danger" type="button" onClick={() => openDialog({ kind: 'finish' })}>{t.endgameFinish}</button>
            {!game.paused && bustedPlayers.map((player) => (
              <button key={player.id} className="button secondary" type="button" onClick={() => openDialog({ kind: 'rebuy', playerId: player.id })}>{t.endgameRebuy(player.name)}</button>
            ))}
            {!game.paused && canSeatMore && expelledPlayers.map((player) => (
              <button key={player.id} className="button secondary" type="button" onClick={() => openDialog({ kind: 'rejoin', playerId: player.id })}>{t.rejoin(player.name)}</button>
            ))}
            {!game.paused && canSeatMore && (
              <button className="button secondary" type="button" onClick={() => openDialog({ kind: 'join' })}><span aria-hidden="true">+</span> {t.addLatePlayer}</button>
            )}
          </div>
        </section>
      )}

      {lastResult && (
        <div className="poker-tabs" role="tablist" aria-label={t.tabsLabel}>
          {(['summary', 'table'] as const).map((tab) => (
            <button
              key={tab}
              id={`poker-tab-${tab}`}
              className="poker-tab"
              type="button"
              role="tab"
              aria-selected={betweenTab === tab}
              aria-controls="poker-tab-panel"
              onClick={() => setBetweenTab(tab)}
            >{tab === 'summary' ? t.summaryTab(lastResult.handNumber) : t.tableTab}</button>
          ))}
        </div>
      )}

      {!dialog && actionError && <p className="form-error" role="alert">{errorText(actionError)}</p>}

      {showSummary ? (
        <div id="poker-tab-panel" role="tabpanel" aria-labelledby="poker-tab-summary">
          <PokerHandSummary t={t} result={lastResult} nameOf={nameOf} animatedHand={animatedHand} />
          <div className="poker-action-buttons poker-summary-actions">
            {startHandButton}
            <button className="button secondary" type="button" onClick={() => setBetweenTab('table')}>{t.tableTab}</button>
          </div>
        </div>
      ) : (
        <div id={lastResult ? 'poker-tab-panel' : undefined} role={lastResult ? 'tabpanel' : undefined} aria-labelledby={lastResult ? 'poker-tab-table' : undefined}>
          <ul className="poker-seats">
            {seated.map((player) => {
              const seat = hand?.seats[player.id]
              const isActive = hand?.activePlayerId === player.id && game.phase === 'betting'
              return (
                <li
                  key={player.id}
                  data-seat={player.id}
                  className={`poker-seat${isActive ? ' is-active' : ''}${seat?.folded || !seat ? ' is-out' : ''}`}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <div className="poker-seat-name">
                    <strong>{player.name}</strong>
                    <span className="poker-badges">{seatBadges(player).map((badge) => <span key={badge.label} className={badge.tone}>{badge.label}</span>)}</span>
                  </div>
                  <div className="poker-seat-chips">
                    <ChipPile counts={chipsFor(chipSets[player.id], player.stack)} />
                    <span>{t.chips(player.stack)}</span>
                  </div>
                  {seat && seat.bet > 0 && <p className="poker-seat-bet">{t.betLabel}: <strong>{seat.bet}</strong></p>}
                  <div className="poker-seat-admin">
                    {game.phase === 'betting' && seat && !game.paused && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'correct-bet', playerId: player.id })}>{t.correctBet}</button>}
                    {betweenHands && !game.paused && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'adjust', playerId: player.id })}>{t.adjust}</button>}
                    {betweenHands && !game.paused && player.status === 'busted' && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'rebuy', playerId: player.id })}>{t.rebuy}</button>}
                    {player.id !== game.hostId && !game.paused && <button className="text-button is-danger" type="button" onClick={() => openDialog({ kind: 'expel', playerId: player.id })}>{t.expel}</button>}
                  </div>
                </li>
              )
            })}
          </ul>

          <PokerLastAction t={t} hand={game.hand} nameOf={nameOf} />
          {game.phase === 'betting' && activePlayer && available && !game.paused && (
            <section className="poker-actions" aria-labelledby="poker-turn">
              <h2 id="poker-turn" aria-live="polite">{t.turnOf(activePlayer.name)} <small>{t.passDevice}</small></h2>
              <PokerBetControls
                key={`${hand!.number}-${hand!.street}-${activePlayer.id}-${hand!.currentBet}`}
                language={language}
                available={available}
                chips={chipsFor(chipSets[activePlayer.id], activePlayer.stack)}
                seatBet={hand!.seats[activePlayer.id].bet}
                currentBet={hand!.currentBet}
                onChipsChange={(counts) => setChipSets((current) => ({ ...current, [activePlayer.id]: counts }))}
                onAction={(action, chipsLeft) => {
                  if (run([activePlayer.id, action]) && chipsLeft) {
                    setChipSets((current) => ({ ...current, [activePlayer.id]: chipsLeft }))
                  }
                }}
              />
            </section>
          )}

          {undo && undoSeconds !== null && (
            <button className="button secondary poker-undo" type="button" onClick={() => run([undo.playerId, { type: 'undo' }])}>
              <span aria-hidden="true">↶</span> {t.undo(nameOf(undo.playerId), undoSeconds)}
            </button>
          )}

          {game.phase === 'showdown' && hand && !game.paused && (
            <section className="poker-award" aria-labelledby="poker-award-title">
              <h2 id="poker-award-title">{reviewingAward ? t.reviewTitle : t.showdown}</h2>
              {!reviewingAward ? (
                <>
                  {pots.map((pot, potIndex) => {
                    const label = potIndex === 0 ? t.mainPot : t.sidePot(potIndex)
                    return (
                      <fieldset key={potIndex}>
                        <legend>{t.winnersOf(label, pot.amount)}</legend>
                        {pot.eligible.map((id) => {
                          const selected = awardWinners[potIndex]?.includes(id) ?? false
                          return (
                            <button
                              key={id}
                              className={selected ? 'button primary' : 'button secondary'}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setAwardWinners((current) => current.map((ids, index) => index !== potIndex
                                ? ids
                                : ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]))}
                            >{nameOf(id)}</button>
                          )
                        })}
                      </fieldset>
                    )
                  })}
                  <div className="poker-action-buttons">
                    <button
                      className="button primary"
                      type="button"
                      disabled={awardWinners.length !== pots.length || awardWinners.some((ids) => ids.length === 0)}
                      onClick={() => setReviewingAward(true)}
                    >{t.review}</button>
                    <button className="button secondary" type="button" onClick={() => openDialog({ kind: 'settle' })}><span aria-hidden="true">✎</span> {t.settle}</button>
                  </div>
                </>
              ) : (
                <>
                  {awardPreview?.ok && (
                    <ul className="poker-award-review">
                      {awardPreview.state.lastResult!.awards.map((award) => <li key={award.playerId}>{t.receives(nameOf(award.playerId), award.amount)}</li>)}
                    </ul>
                  )}
                  {awardPreview && !awardPreview.ok && <p className="form-error" role="alert">{errorText(awardPreview.error)}</p>}
                  <div className="poker-action-buttons">
                    <button className="button primary" type="button" disabled={!awardPreview?.ok} onClick={() => run([game.hostId, { type: 'award-pots', winners: awardWinners }])}>{t.confirmAward}</button>
                    <button className="button secondary" type="button" onClick={() => setReviewingAward(false)}>{t.correct}</button>
                  </div>
                </>
              )}
            </section>
          )}

          {betweenHands && canStartHand && (
            <section className="poker-between" aria-label={t.hand(game.handNumber + 1)}>
              <div className="poker-action-buttons">
                {startHandButton}
                {canSeatMore && !game.paused && (
                  <button className="button secondary" type="button" onClick={() => openDialog({ kind: 'join' })}><span aria-hidden="true">+</span> {t.addLatePlayer}</button>
                )}
              </div>
              {expelledPlayers.length > 0 && !game.paused && (
                <div className="poker-out">
                  <p>{t.outOfTable}</p>
                  <div className="poker-action-buttons">
                    {expelledPlayers.map((player) => (
                      <button
                        key={player.id}
                        className="text-button"
                        type="button"
                        disabled={!canSeatMore}
                        onClick={() => openDialog({ kind: 'rejoin', playerId: player.id })}
                      >{t.rejoin(player.name)}</button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <section className="poker-admin" aria-labelledby="poker-admin-title">
        <h2 id="poker-admin-title">{t.adminTitle}</h2>
        <div className="poker-admin-tools">
          {game.paused
            ? <button className="poker-tool" type="button" onClick={() => run([game.hostId, { type: 'resume' }])}><span aria-hidden="true">▶</span> {t.resume}</button>
            : <button className="poker-tool" type="button" onClick={() => run([game.hostId, { type: 'pause' }])}><span aria-hidden="true">❚❚</span> {t.pause}</button>}
          {hand && !game.paused && (
            <button className="poker-tool" type="button" onClick={() => openDialog({ kind: 'void' })}><span aria-hidden="true">⊘</span> {t.voidHand}</button>
          )}
          {betweenHands && !game.paused && (
            <button className="poker-tool" type="button" onClick={() => openDialog({ kind: 'blinds' })}><span aria-hidden="true">◎</span> {t.changeBlinds}</button>
          )}
        </div>
        {adminLog}
      </section>

      {renderDialog()}
    </div>
  )
}
