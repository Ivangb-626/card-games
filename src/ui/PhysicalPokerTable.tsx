import { useEffect, useState } from 'react'
import {
  applyPokerAction,
  canUndo,
  DEFAULT_POKER_CONFIG,
  isValidPokerConfig,
  pokerAvailableActions,
  pokerPots,
  pokerStandings,
  POKER_MAX_NAME_LENGTH,
  POKER_MAX_PLAYERS,
  POKER_MIN_PLAYERS,
  POKER_UNDO_WINDOW_MS,
  playersWithChips,
  startPokerGame,
  type PokerAction,
  type PokerError,
  type PokerLogEntry,
  type PokerPlayer,
  type PokerState,
  type PokerStreet,
} from '../domain/poker'
import { CHIP_COLORS, chipBreakdown, type ChipDenomination } from '../domain/pokerChips'
import { clearPhysicalPoker, loadPhysicalPoker, savePhysicalPoker } from '../infrastructure/storage/physicalPokerStorage'
import type { Language } from './language'

type StorageStatus = 'loading' | 'ready' | 'unavailable' | 'invalid-data' | 'save-failed'
type SetupError = 'names-empty' | 'names-duplicate' | 'config'
type Dialog =
  | { kind: 'void' }
  | { kind: 'finish' }
  | { kind: 'new-game' }
  | { kind: 'join' }
  | { kind: 'expel'; playerId: string }
  | { kind: 'rebuy'; playerId: string }
  | { kind: 'adjust'; playerId: string }
type Step = [actorId: string, action: PokerAction]

const copy = {
  es: {
    eyebrow: 'Modo físico · Póker',
    setupTitle: 'Preparar la mesa',
    setupIntro: 'Las cartas son reales y las fichas viven en este dispositivo: pasáoslo por turnos para apostar. Funciona sin conexión.',
    playerName: (index: number) => `Jugador ${index}`,
    adminNote: 'El jugador 1 administra la mesa: asigna los botes, aprueba recompras y resuelve incidencias.',
    addPlayer: 'Añadir jugador',
    removePlayer: 'Quitar',
    startingStack: 'Fichas iniciales',
    smallBlind: 'Ciega pequeña',
    bigBlind: 'Ciega grande',
    chipsHint: 'Fichas de 1, 5, 10, 25, 100, 500 y 1.000. Las ciegas no cambian durante la partida.',
    startGame: 'Empezar partida',
    setupErrors: {
      'names-empty': 'Escribe el nombre de todos los jugadores.',
      'names-duplicate': 'Cada jugador necesita un nombre distinto.',
      config: 'Revisa las fichas: la ciega grande no puede ser menor que la pequeña y las fichas iniciales deben cubrir la ciega grande.',
    } satisfies Record<SetupError, string>,
    hand: (number: number) => `Mano ${number}`,
    streets: { preflop: 'Preflop', flop: 'Flop', turn: 'Turn', river: 'River' } satisfies Record<PokerStreet, string>,
    dealer: {
      preflop: 'Repartidor: da 2 cartas a cada jugador.',
      flop: 'Repartidor: saca el flop (3 cartas).',
      turn: 'Repartidor: saca el turn (1 carta).',
      river: 'Repartidor: saca el river (1 carta).',
    } satisfies Record<PokerStreet, string>,
    runout: 'Repartidor: saca las cartas que faltan hasta el river.',
    showdown: 'Mostrad las cartas. El administrador elige quién gana cada bote.',
    pot: 'Bote',
    turnOf: (name: string) => `Turno de ${name}`,
    passDevice: 'Pásale el dispositivo.',
    fold: 'Retirarse',
    check: 'Pasar',
    call: (amount: number) => `Igualar ${amount}`,
    bet: (amount: number) => `Apostar ${amount}`,
    raise: (amount: number) => `Subir a ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    amount: 'Cantidad',
    presetMin: 'Mínimo',
    presetHalf: '½ bote',
    presetPot: 'Bote',
    undo: (name: string, seconds: number) => `Deshacer la jugada de ${name} (${seconds} s)`,
    button: 'Botón',
    smallBlindBadge: 'CP',
    bigBlindBadge: 'CG',
    admin: 'Admin',
    folded: 'Retirado',
    allInBadge: 'All-in',
    busted: 'Sin fichas',
    betLabel: 'Apuesta',
    chips: (amount: number) => `${amount} fichas`,
    mainPot: 'Bote principal',
    sidePot: (index: number) => `Bote secundario ${index}`,
    winnersOf: (pot: string, amount: number) => `${pot} · ${amount}. ¿Quién gana? (varios si hay empate)`,
    review: 'Revisar reparto',
    reviewTitle: 'Reparto de los botes',
    receives: (name: string, amount: number) => `${name} recibe ${amount}`,
    confirmAward: 'Confirmar y repartir',
    correct: 'Corregir',
    lastResult: (number: number) => `Mano ${number}`,
    wins: (name: string, amount: number) => `${name} gana ${amount}`,
    nextHand: (number: number) => `Empezar mano ${number}`,
    notEnough: 'Hacen falta al menos dos jugadores con fichas. Aprueba una recompra o termina la partida.',
    addLatePlayer: 'Añadir jugador',
    joinName: 'Nombre del nuevo jugador',
    joinConfirm: (amount: number) => `Sentarlo con ${amount} fichas`,
    adminTitle: 'Administración',
    pause: 'Pausar',
    resume: 'Reanudar',
    paused: 'Partida en pausa: nadie puede actuar hasta reanudarla.',
    voidHand: 'Anular mano',
    voidConfirm: 'Se anula la mano y cada jugador recupera lo que había apostado.',
    finish: 'Terminar partida',
    finishConfirm: 'Se termina la partida y se muestra la clasificación. Si hay una mano en curso, se anula.',
    expel: 'Expulsar',
    expelConfirm: (name: string) => `${name} sale de la partida y sus fichas se retiran de la mesa. Lo que ya ha apostado se queda en el bote.`,
    rebuy: 'Recompra',
    rebuyConfirm: (name: string, amount: number) => `${name} vuelve a jugar con ${amount} fichas.`,
    adjust: 'Corregir fichas',
    adjustAmount: 'Fichas',
    adjustReason: 'Motivo (obligatorio)',
    save: 'Guardar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    log: (count: number) => `Registro del administrador (${count})`,
    logEmpty: 'Todavía no hay intervenciones.',
    finishedTitle: 'Clasificación final',
    rebuys: (count: number) => count === 1 ? '1 recompra' : `${count} recompras`,
    expelled: 'Expulsado',
    newGame: 'Nueva partida',
    newGameConfirm: 'Se borra esta partida del dispositivo.',
    storage: {
      unavailable: 'Este dispositivo no permite guardar la partida: se perderá al cerrar la página.',
      'invalid-data': 'No se pudo recuperar la partida guardada. Empieza una nueva.',
      'save-failed': 'No se pudo guardar el último cambio en el dispositivo.',
    },
    errors: {
      'invalid-amount': 'Esa cantidad no es válida.',
      'cannot-raise': 'Ahora no se puede subir: solo igualar o retirarse.',
      'reason-required': 'Indica el motivo de la corrección.',
      'name-empty': 'Escribe un nombre.',
      'name-duplicate': 'Ya hay un jugador con ese nombre.',
      'table-full': `La mesa ya tiene ${POKER_MAX_PLAYERS} jugadores.`,
      'not-enough-players': 'Hacen falta al menos dos jugadores con fichas.',
      'undo-unavailable': 'Ya no se puede deshacer esa jugada.',
      paused: 'La partida está en pausa.',
    } as Partial<Record<PokerError, string>>,
    genericError: 'No se puede hacer eso ahora.',
    logEntry: (entry: PokerLogEntry, name: (id?: string) => string): string => {
      switch (entry.type) {
        case 'award-pots': return `Mano ${entry.handNumber}: botes para ${(entry.winners ?? []).map((ids) => ids.map(name).join(' y ')).join(' / ')}`
        case 'act-for-absent': return `Mano ${entry.handNumber}: ${entry.move === 'check' ? 'pasa' : 'se retira'} ${name(entry.playerId)} (por ausencia)`
        case 'adjust-stack': return `Fichas de ${name(entry.playerId)}: ${entry.previousStack} → ${entry.stack} (${entry.reason})`
        case 'void-hand': return `Mano ${entry.handNumber} anulada`
        case 'expel': return `${name(entry.playerId)} expulsado (${entry.previousStack} fichas retiradas)`
        case 'pause': return 'Partida en pausa'
        case 'resume': return 'Partida reanudada'
        case 'approve-rebuy': return `Recompra de ${name(entry.playerId)}`
        case 'reject-rebuy': return `Recompra rechazada a ${name(entry.playerId)}`
        case 'approve-join': return `${name(entry.playerId)} entra en la mesa`
        case 'reject-join': return `Entrada rechazada a ${name(entry.playerId)}`
        case 'finish-game': return 'Partida terminada'
      }
    },
  },
  en: {
    eyebrow: 'In-person mode · Poker',
    setupTitle: 'Set up the table',
    setupIntro: 'Cards are real and chips live on this device: pass it around to bet on your turn. Works offline.',
    playerName: (index: number) => `Player ${index}`,
    adminNote: 'Player 1 runs the table: awards pots, approves rebuys and sorts out problems.',
    addPlayer: 'Add player',
    removePlayer: 'Remove',
    startingStack: 'Starting chips',
    smallBlind: 'Small blind',
    bigBlind: 'Big blind',
    chipsHint: 'Chips of 1, 5, 10, 25, 100, 500 and 1,000. Blinds stay the same all game.',
    startGame: 'Start game',
    setupErrors: {
      'names-empty': 'Enter a name for every player.',
      'names-duplicate': 'Each player needs a different name.',
      config: 'Check the chips: the big blind cannot be lower than the small blind and the starting chips must cover the big blind.',
    } satisfies Record<SetupError, string>,
    hand: (number: number) => `Hand ${number}`,
    streets: { preflop: 'Preflop', flop: 'Flop', turn: 'Turn', river: 'River' } satisfies Record<PokerStreet, string>,
    dealer: {
      preflop: 'Dealer: deal 2 cards to each player.',
      flop: 'Dealer: deal the flop (3 cards).',
      turn: 'Dealer: deal the turn (1 card).',
      river: 'Dealer: deal the river (1 card).',
    } satisfies Record<PokerStreet, string>,
    runout: 'Dealer: deal the remaining cards up to the river.',
    showdown: 'Show your cards. The admin picks who wins each pot.',
    pot: 'Pot',
    turnOf: (name: string) => `${name}'s turn`,
    passDevice: 'Hand them the device.',
    fold: 'Fold',
    check: 'Check',
    call: (amount: number) => `Call ${amount}`,
    bet: (amount: number) => `Bet ${amount}`,
    raise: (amount: number) => `Raise to ${amount}`,
    allIn: (amount: number) => `All-in ${amount}`,
    amount: 'Amount',
    presetMin: 'Minimum',
    presetHalf: '½ pot',
    presetPot: 'Pot',
    undo: (name: string, seconds: number) => `Undo ${name}'s move (${seconds} s)`,
    button: 'Button',
    smallBlindBadge: 'SB',
    bigBlindBadge: 'BB',
    admin: 'Admin',
    folded: 'Folded',
    allInBadge: 'All-in',
    busted: 'No chips',
    betLabel: 'Bet',
    chips: (amount: number) => `${amount} chips`,
    mainPot: 'Main pot',
    sidePot: (index: number) => `Side pot ${index}`,
    winnersOf: (pot: string, amount: number) => `${pot} · ${amount}. Who wins? (several for a tie)`,
    review: 'Review payout',
    reviewTitle: 'Pot payout',
    receives: (name: string, amount: number) => `${name} gets ${amount}`,
    confirmAward: 'Confirm and pay out',
    correct: 'Change',
    lastResult: (number: number) => `Hand ${number}`,
    wins: (name: string, amount: number) => `${name} wins ${amount}`,
    nextHand: (number: number) => `Start hand ${number}`,
    notEnough: 'At least two players need chips. Approve a rebuy or finish the game.',
    addLatePlayer: 'Add player',
    joinName: 'New player name',
    joinConfirm: (amount: number) => `Seat them with ${amount} chips`,
    adminTitle: 'Admin',
    pause: 'Pause',
    resume: 'Resume',
    paused: 'Game paused: nobody can act until it resumes.',
    voidHand: 'Void hand',
    voidConfirm: 'The hand is voided and every player gets back what they bet.',
    finish: 'Finish game',
    finishConfirm: 'The game ends and the standings are shown. A hand in progress is voided.',
    expel: 'Remove',
    expelConfirm: (name: string) => `${name} leaves the game and their chips are taken off the table. What they already bet stays in the pot.`,
    rebuy: 'Rebuy',
    rebuyConfirm: (name: string, amount: number) => `${name} plays again with ${amount} chips.`,
    adjust: 'Correct chips',
    adjustAmount: 'Chips',
    adjustReason: 'Reason (required)',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    log: (count: number) => `Admin log (${count})`,
    logEmpty: 'No interventions yet.',
    finishedTitle: 'Final standings',
    rebuys: (count: number) => count === 1 ? '1 rebuy' : `${count} rebuys`,
    expelled: 'Removed',
    newGame: 'New game',
    newGameConfirm: 'This game is deleted from the device.',
    storage: {
      unavailable: 'This device cannot save the game: it will be lost when the page closes.',
      'invalid-data': 'The saved game could not be restored. Start a new one.',
      'save-failed': 'The last change could not be saved on the device.',
    },
    errors: {
      'invalid-amount': 'That amount is not valid.',
      'cannot-raise': 'You cannot raise now: only call or fold.',
      'reason-required': 'Give a reason for the correction.',
      'name-empty': 'Enter a name.',
      'name-duplicate': 'There is already a player with that name.',
      'table-full': `The table already has ${POKER_MAX_PLAYERS} players.`,
      'not-enough-players': 'At least two players need chips.',
      'undo-unavailable': 'That move can no longer be undone.',
      paused: 'The game is paused.',
    } as Partial<Record<PokerError, string>>,
    genericError: 'That cannot be done right now.',
    logEntry: (entry: PokerLogEntry, name: (id?: string) => string): string => {
      switch (entry.type) {
        case 'award-pots': return `Hand ${entry.handNumber}: pots to ${(entry.winners ?? []).map((ids) => ids.map(name).join(' and ')).join(' / ')}`
        case 'act-for-absent': return `Hand ${entry.handNumber}: ${name(entry.playerId)} ${entry.move === 'check' ? 'checks' : 'folds'} (absent)`
        case 'adjust-stack': return `${name(entry.playerId)}'s chips: ${entry.previousStack} → ${entry.stack} (${entry.reason})`
        case 'void-hand': return `Hand ${entry.handNumber} voided`
        case 'expel': return `${name(entry.playerId)} removed (${entry.previousStack} chips taken off)`
        case 'pause': return 'Game paused'
        case 'resume': return 'Game resumed'
        case 'approve-rebuy': return `${name(entry.playerId)} rebuys`
        case 'reject-rebuy': return `Rebuy refused to ${name(entry.playerId)}`
        case 'approve-join': return `${name(entry.playerId)} joins the table`
        case 'reject-join': return `Entry refused to ${name(entry.playerId)}`
        case 'finish-game': return 'Game finished'
      }
    },
  },
}

const CHIP_LABELS: Record<ChipDenomination, string> = { 1: '1', 5: '5', 10: '10', 25: '25', 100: '100', 500: '500', 1000: '1K' }

/** Fichas que representan un importe; el número se muestra aparte para los lectores de pantalla. */
function ChipPile({ amount }: { amount: number }) {
  return (
    <span className="chip-pile" aria-hidden="true">
      {chipBreakdown(amount).map((stack) => (
        <span className="chip-column" key={stack.denomination}>
          <span className={`chip chip-${CHIP_COLORS[stack.denomination]}`}>{CHIP_LABELS[stack.denomination]}</span>
          {stack.count > 1 && <small>×{stack.count}</small>}
        </span>
      ))}
    </span>
  )
}

function parseChips(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

export function PhysicalPokerTable({ language }: { language: Language }) {
  const t = copy[language]
  const [game, setGame] = useState<PokerState | null>(null)
  const [storageStatus, setStorageStatus] = useState<StorageStatus>('loading')
  const [names, setNames] = useState(['', ''])
  const [configDraft, setConfigDraft] = useState({
    startingStack: String(DEFAULT_POKER_CONFIG.startingStack),
    smallBlind: String(DEFAULT_POKER_CONFIG.smallBlind),
    bigBlind: String(DEFAULT_POKER_CONFIG.bigBlind),
  })
  const [setupError, setSetupError] = useState<SetupError | null>(null)
  const [actionError, setActionError] = useState<PokerError | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [dialogText, setDialogText] = useState({ amount: '', reason: '', name: '' })
  const [amountDraft, setAmountDraft] = useState('')
  const [awardWinners, setAwardWinners] = useState<string[][]>([])
  const [reviewingAward, setReviewingAward] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const result = loadPhysicalPoker()
    if (result.ok) {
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

  const hand = game?.hand ?? null
  const available = game && hand?.activePlayerId ? pokerAvailableActions(game, hand.activePlayerId) : null

  useEffect(() => {
    setAmountDraft(available?.raise ? String(available.raise.min) : '')
  }, [hand?.number, hand?.street, hand?.activePlayerId, hand?.currentBet])

  useEffect(() => {
    if (game?.phase !== 'showdown' || !game.hand) return
    setAwardWinners(pokerPots(game.hand).map((pot) => pot.eligible.length === 1 ? [...pot.eligible] : []))
    setReviewingAward(false)
  }, [game?.phase, game?.handNumber])

  const nameOf = (id?: string) => game?.players.find((player) => player.id === id)?.name ?? '—'
  const errorText = (error: PokerError) => t.errors[error] ?? t.genericError

  /** Aplica las acciones en orden; si alguna falla, la mesa no cambia. */
  const run = (...steps: Step[]): boolean => {
    if (!game) return false
    let next = game
    for (const [actorId, action] of steps) {
      const result = applyPokerAction(next, actorId, action, Date.now())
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
    setDialogText({ amount: player ? String(player.stack) : '', reason: '', name: '' })
  }

  const runDialog = (...steps: Step[]) => {
    if (run(...steps)) setDialog(null)
  }

  const startGame = () => {
    const cleaned = names.map((name) => name.trim().slice(0, POKER_MAX_NAME_LENGTH))
    if (cleaned.some((name) => !name)) return setSetupError('names-empty')
    if (new Set(cleaned.map((name) => name.toLocaleLowerCase())).size !== cleaned.length) return setSetupError('names-duplicate')
    const config = {
      startingStack: parseChips(configDraft.startingStack),
      smallBlind: parseChips(configDraft.smallBlind),
      bigBlind: parseChips(configDraft.bigBlind),
    }
    if (!isValidPokerConfig(config)) return setSetupError('config')
    const seats = cleaned.map((name) => ({ id: crypto.randomUUID(), name }))
    const result = startPokerGame(seats, seats[0].id, config, 'physical')
    if (!result.ok) return setSetupError('config')
    setSetupError(null)
    setActionError(null)
    setGame(result.state)
  }

  const newGame = () => {
    clearPhysicalPoker()
    setGame(null)
    setDialog(null)
    setActionError(null)
    if (storageStatus !== 'unavailable') setStorageStatus('ready')
  }

  const storageMessage = storageStatus === 'unavailable' || storageStatus === 'invalid-data' || storageStatus === 'save-failed'
    ? <p className="storage-message" role="alert">{t.storage[storageStatus]}</p>
    : null

  if (storageStatus === 'loading') return null

  if (!game) {
    const configFields = [
      ['startingStack', t.startingStack],
      ['smallBlind', t.smallBlind],
      ['bigBlind', t.bigBlind],
    ] as const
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
          {configFields.map(([key, label]) => (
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
                  aria-describedby={setupError ? 'poker-setup-error' : undefined}
                  onChange={(event) => setConfigDraft((current) => ({ ...current, [key]: event.target.value }))}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="poker-note">{t.chipsHint}</p>
        {setupError && <p className="form-error" id="poker-setup-error" role="alert">{t.setupErrors[setupError]}</p>}
        <button className="button primary start-game" type="button" onClick={startGame}>{t.startGame}<span aria-hidden="true">↗</span></button>
      </div>
    )
  }

  const confirmPanel = (text: string, onConfirm: () => void, confirmLabel = t.confirm) => (
    <div className="extra-player-confirm" role="alertdialog" aria-label={text}>
      <p>{text}</p>
      <div>
        <button className="button primary" type="button" onClick={onConfirm} autoFocus>{confirmLabel}</button>
        <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
      </div>
    </div>
  )

  const logList = (
    <details className="poker-log">
      <summary>{t.log(game.log.length)}</summary>
      {game.log.length === 0
        ? <p>{t.logEmpty}</p>
        : <ol>{[...game.log].reverse().map((entry, index) => <li key={index}>{t.logEntry(entry, nameOf)}</li>)}</ol>}
    </details>
  )

  if (game.phase === 'finished') {
    return (
      <div className="physical-panel game-summary-panel poker-panel">
        {storageMessage}
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.finishedTitle}</h1>
        <ol className="summary-standings poker-standings">
          {pokerStandings(game).map((player, index) => (
            <li key={player.id} className={index === 0 && player.status !== 'expelled' ? 'is-winner' : player.status === 'expelled' ? 'is-eliminated' : undefined}>
              <strong>{player.name}</strong>
              <span>{player.status === 'expelled' ? t.expelled : t.chips(player.stack)}</span>
              <span>{player.rebuys > 0 ? t.rebuys(player.rebuys) : ''}</span>
            </li>
          ))}
        </ol>
        {logList}
        {dialog?.kind === 'new-game'
          ? confirmPanel(t.newGameConfirm, newGame, t.newGame)
          : <button className="button primary" type="button" onClick={() => openDialog({ kind: 'new-game' })}>{t.newGame}</button>}
      </div>
    )
  }

  const seated = game.players.filter((player) => player.status !== 'expelled')
  const potTotal = hand ? hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0) : 0
  const activePlayer = hand?.activePlayerId ? game.players.find((player) => player.id === hand.activePlayerId) : undefined
  const pots = game.phase === 'showdown' && hand ? pokerPots(hand) : []
  const undoSeconds = undo && canUndo(game, undo.playerId, now)
    ? Math.max(1, Math.ceil((POKER_UNDO_WINDOW_MS - (now - undo.at)) / 1000))
    : null
  const betweenHands = game.phase === 'between-hands'
  const canStartHand = playersWithChips(game).length >= POKER_MIN_PLAYERS

  const seatBadges = (player: PokerPlayer) => {
    const badges: string[] = []
    if (player.id === game.hostId) badges.push(t.admin)
    if (hand?.buttonId === player.id) badges.push(t.button)
    if (hand?.smallBlindId === player.id) badges.push(t.smallBlindBadge)
    if (hand?.bigBlindId === player.id) badges.push(t.bigBlindBadge)
    const seat = hand?.seats[player.id]
    if (seat?.folded) badges.push(t.folded)
    else if (seat?.allIn) badges.push(t.allInBadge)
    if (player.status === 'busted') badges.push(t.busted)
    return badges
  }

  const raiseTo = (to: number) => {
    if (!hand || !activePlayer || !available?.raise) return
    run([activePlayer.id, { type: available.raise.kind, to }])
  }

  const presets = (() => {
    if (!hand || !activePlayer || !available?.raise) return []
    const { min, max } = available.raise
    const toCall = hand.currentBet - hand.seats[activePlayer.id].bet
    const potRaise = (fraction: number) => Math.round(hand.currentBet + (potTotal + toCall) * fraction)
    const clamp = (value: number) => Math.min(max, Math.max(min, value))
    return [
      { label: t.presetMin, value: min },
      { label: t.presetHalf, value: clamp(potRaise(0.5)) },
      { label: t.presetPot, value: clamp(potRaise(1)) },
    ]
  })()

  const awardPreview = reviewingAward
    ? applyPokerAction(game, game.hostId, { type: 'award-pots', winners: awardWinners }, Date.now())
    : null

  return (
    <div className="physical-panel poker-panel">
      {storageMessage}
      <div className="poker-header">
        <div>
          <p className="eyebrow">{t.eyebrow}</p>
          <h1>{hand ? `${t.hand(hand.number)} · ${t.streets[hand.street]}` : t.hand(game.handNumber)}</h1>
        </div>
        {hand && <p className="poker-pot"><span>{t.pot}</span> <strong>{potTotal}</strong></p>}
      </div>

      {game.paused && (
        <div className="poker-banner is-paused" role="status">
          <p>{t.paused}</p>
          <button className="button primary" type="button" onClick={() => run([game.hostId, { type: 'resume' }])}>{t.resume}</button>
        </div>
      )}

      {hand && !game.paused && (
        <p className="poker-banner" role="status">
          {game.phase === 'showdown'
            ? `${hand.street === 'river' ? '' : `${t.runout} `}${t.showdown}`
            : t.dealer[hand.street]}
        </p>
      )}

      <ul className="poker-seats">
        {seated.map((player) => {
          const seat = hand?.seats[player.id]
          const isActive = hand?.activePlayerId === player.id && game.phase === 'betting'
          return (
            <li
              key={player.id}
              className={`poker-seat${isActive ? ' is-active' : ''}${seat?.folded || !seat ? ' is-out' : ''}`}
              aria-current={isActive ? 'true' : undefined}
            >
              <div className="poker-seat-name">
                <strong>{player.name}</strong>
                <span className="poker-badges">{seatBadges(player).map((badge) => <span key={badge}>{badge}</span>)}</span>
              </div>
              <div className="poker-seat-chips">
                <ChipPile amount={player.stack} />
                <span>{t.chips(player.stack)}</span>
              </div>
              {seat && seat.bet > 0 && <p className="poker-seat-bet">{t.betLabel}: <strong>{seat.bet}</strong></p>}
              <div className="poker-seat-admin">
                {betweenHands && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'adjust', playerId: player.id })}>{t.adjust}</button>}
                {betweenHands && player.status === 'busted' && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'rebuy', playerId: player.id })}>{t.rebuy}</button>}
                {player.id !== game.hostId && !game.paused && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'expel', playerId: player.id })}>{t.expel}</button>}
              </div>
            </li>
          )
        })}
      </ul>

      {actionError && <p className="form-error" role="alert">{errorText(actionError)}</p>}

      {dialog?.kind === 'expel' && confirmPanel(t.expelConfirm(nameOf(dialog.playerId)), () => runDialog([game.hostId, { type: 'expel', playerId: dialog.playerId }]))}
      {dialog?.kind === 'rebuy' && confirmPanel(
        t.rebuyConfirm(nameOf(dialog.playerId), game.config.startingStack),
        () => runDialog([dialog.playerId, { type: 'request-rebuy' }], [game.hostId, { type: 'approve-rebuy', playerId: dialog.playerId }]),
      )}
      {dialog?.kind === 'void' && confirmPanel(t.voidConfirm, () => runDialog([game.hostId, { type: 'void-hand' }]))}
      {dialog?.kind === 'finish' && confirmPanel(t.finishConfirm, () => runDialog([game.hostId, { type: 'finish-game' }]), t.finish)}
      {dialog?.kind === 'adjust' && (
        <form
          className="poker-form"
          onSubmit={(event) => {
            event.preventDefault()
            runDialog([game.hostId, { type: 'adjust-stack', playerId: dialog.playerId, stack: parseChips(dialogText.amount), reason: dialogText.reason }])
          }}
        >
          <p><strong>{t.adjust}: {nameOf(dialog.playerId)}</strong></p>
          <label htmlFor="poker-adjust-amount">{t.adjustAmount}</label>
          <input id="poker-adjust-amount" type="number" inputMode="numeric" min={0} step={1} value={dialogText.amount} onChange={(event) => setDialogText((current) => ({ ...current, amount: event.target.value }))} autoFocus />
          <label htmlFor="poker-adjust-reason">{t.adjustReason}</label>
          <input id="poker-adjust-reason" value={dialogText.reason} maxLength={200} onChange={(event) => setDialogText((current) => ({ ...current, reason: event.target.value }))} />
          <div>
            <button className="button primary" type="submit">{t.save}</button>
            <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
          </div>
        </form>
      )}
      {dialog?.kind === 'join' && (
        <form
          className="poker-form"
          onSubmit={(event) => {
            event.preventDefault()
            const id = crypto.randomUUID()
            runDialog([id, { type: 'request-join', name: dialogText.name }], [game.hostId, { type: 'approve-join', playerId: id }])
          }}
        >
          <label htmlFor="poker-join-name">{t.joinName}</label>
          <input id="poker-join-name" value={dialogText.name} maxLength={POKER_MAX_NAME_LENGTH} autoComplete="off" onChange={(event) => setDialogText((current) => ({ ...current, name: event.target.value }))} autoFocus />
          <div>
            <button className="button primary" type="submit">{t.joinConfirm(game.config.startingStack)}</button>
            <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
          </div>
        </form>
      )}

      {game.phase === 'betting' && activePlayer && available && !game.paused && (
        <section className="poker-actions" aria-labelledby="poker-turn">
          <h2 id="poker-turn" aria-live="polite">{t.turnOf(activePlayer.name)} <small>{t.passDevice}</small></h2>
          <div className="poker-action-buttons">
            <button className="button secondary" type="button" onClick={() => run([activePlayer.id, { type: 'fold' }])}>{t.fold}</button>
            {available.canCheck
              ? <button className="button secondary" type="button" onClick={() => run([activePlayer.id, { type: 'check' }])}>{t.check}</button>
              : <button className="button primary" type="button" onClick={() => run([activePlayer.id, { type: 'call' }])}>{t.call(available.callAmount)}</button>}
            {available.canAllIn && (
              <button className="button secondary" type="button" onClick={() => run([activePlayer.id, { type: 'all-in' }])}>
                {t.allIn(hand!.seats[activePlayer.id].bet + activePlayer.stack)}
              </button>
            )}
          </div>
          {available.raise && (
            <form
              className="poker-raise"
              onSubmit={(event) => {
                event.preventDefault()
                raiseTo(parseChips(amountDraft))
              }}
            >
              <label htmlFor="poker-amount">{t.amount}</label>
              <input
                id="poker-amount"
                type="number"
                inputMode="numeric"
                min={available.raise.min}
                max={available.raise.max}
                step={1}
                value={amountDraft}
                onChange={(event) => setAmountDraft(event.target.value)}
              />
              <input
                type="range"
                aria-label={t.amount}
                min={available.raise.min}
                max={available.raise.max}
                step={1}
                value={Number(amountDraft) || available.raise.min}
                onChange={(event) => setAmountDraft(event.target.value)}
              />
              <div className="poker-presets">
                {presets.map((preset) => (
                  <button key={preset.label} className="text-button" type="button" onClick={() => setAmountDraft(String(preset.value))}>{preset.label}</button>
                ))}
              </div>
              <button className="button primary" type="submit">
                {available.raise.kind === 'bet' ? t.bet(parseChips(amountDraft) || 0) : t.raise(parseChips(amountDraft) || 0)}
              </button>
            </form>
          )}
        </section>
      )}

      {undo && undoSeconds !== null && (
        <button className="button secondary poker-undo" type="button" onClick={() => run([undo.playerId, { type: 'undo' }])}>
          {t.undo(nameOf(undo.playerId), undoSeconds)}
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
              <button
                className="button primary"
                type="button"
                disabled={awardWinners.length !== pots.length || awardWinners.some((ids) => ids.length === 0)}
                onClick={() => setReviewingAward(true)}
              >{t.review}</button>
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

      {betweenHands && (
        <section className="poker-between" aria-label={t.hand(game.handNumber + 1)}>
          {game.lastResult && (
            <p className="poker-result" role="status">
              {t.lastResult(game.lastResult.handNumber)}: {game.lastResult.awards.map((award) => t.wins(nameOf(award.playerId), award.amount)).join(' · ')}
            </p>
          )}
          {!canStartHand && <p className="poker-note">{t.notEnough}</p>}
          <div className="poker-action-buttons">
            <button className="button primary" type="button" disabled={!canStartHand || game.paused} onClick={() => run([game.hostId, { type: 'start-hand' }])}>{t.nextHand(game.handNumber + 1)}</button>
            {seated.length < POKER_MAX_PLAYERS && !game.paused && (
              <button className="button secondary" type="button" onClick={() => openDialog({ kind: 'join' })}>{t.addLatePlayer}</button>
            )}
          </div>
        </section>
      )}

      <details className="poker-admin">
        <summary>{t.adminTitle}</summary>
        <div className="poker-action-buttons">
          {!game.paused && <button className="text-button" type="button" onClick={() => run([game.hostId, { type: 'pause' }])}>{t.pause}</button>}
          {hand && !game.paused && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'void' })}>{t.voidHand}</button>}
          {!game.paused && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'finish' })}>{t.finish}</button>}
        </div>
        {logList}
      </details>
    </div>
  )
}
