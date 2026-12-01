import { useEffect, useRef, useState } from 'react'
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
  type PokerHandResult,
  type PokerLogEntry,
  type PokerPlayer,
  type PokerState,
  type PokerStreet,
} from '../domain/poker'
import { adjustChips, CHIP_COLORS, CHIP_DENOMINATIONS, chipBreakdown, toChipCounts, type ChipCounts } from '../domain/pokerChips'
import {
  clearPhysicalPoker,
  loadPhysicalPoker,
  loadPokerChips,
  savePhysicalPoker,
  savePokerChips,
} from '../infrastructure/storage/physicalPokerStorage'
import type { Language } from './language'
import { PokerBetControls } from './PokerBetControls'
import { CHIP_LABELS, chipsForFlight, flyChips } from './pokerChipVisuals'

type StorageStatus = 'loading' | 'ready' | 'unavailable' | 'invalid-data' | 'save-failed'
type SetupError = 'names-empty' | 'names-duplicate' | 'config'
type Dialog =
  | { kind: 'void' }
  | { kind: 'finish' }
  | { kind: 'new-game' }
  | { kind: 'join' }
  | { kind: 'rejoin'; playerId: string }
  | { kind: 'expel'; playerId: string }
  | { kind: 'rebuy'; playerId: string }
  | { kind: 'adjust'; playerId: string }
  | { kind: 'blinds' }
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
    tabsLabel: 'Entre manos',
    blindsNow: (small: number, big: number) => `Ciegas ${small}/${big}`,
    changeBlinds: 'Cambiar ciegas',
    blindsHint: 'La ciega grande es la apuesta mínima. El cambio se aplica desde la siguiente mano.',
    saveBlinds: 'Guardar ciegas',
    summaryTab: (number: number) => `Resumen de la mano ${number}`,
    tableTab: 'Mesa',
    summaryTitle: (number: number) => `Mano ${number} terminada`,
    uncontestedText: (name: string) => `Todos los demás se retiraron: ${name} se lleva el bote sin enseñar las cartas.`,
    showdownText: 'La mano se resolvió en el showdown.',
    totalPot: 'Bote total',
    potsTitle: 'Botes',
    potTo: (label: string, amount: number, names: string) => `${label} · ${amount} → ${names}`,
    and: ' y ',
    chipsTitle: 'Fichas de cada jugador',
    colPlayer: 'Jugador',
    colBefore: 'Antes',
    colAfter: 'Después',
    colDiff: 'Diferencia',
    winner: 'Gana',
    nextHand: (number: number) => `Empezar mano ${number}`,
    notEnough: 'Hacen falta al menos dos jugadores con fichas. Aprueba una recompra o termina la partida.',
    addLatePlayer: 'Añadir jugador',
    joinName: 'Nombre del nuevo jugador',
    joinConfirm: (amount: number) => `Sentarlo con ${amount} fichas`,
    joinHint: 'Si escribes el nombre de un jugador expulsado, vuelve a su asiento.',
    outOfTable: 'Fuera de la mesa',
    rejoin: (name: string) => `Volver a sentar a ${name}`,
    rejoinConfirm: (name: string, amount: number) => `${name} vuelve a su asiento con ${amount} fichas y juega desde la siguiente mano.`,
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
    finishedTitle: 'Partida terminada',
    winnerText: (name: string, amount: number) => `Gana ${name} con ${amount} fichas.`,
    tieText: (names: string, amount: number) => `Empate con ${amount} fichas entre ${names}.`,
    noWinnerText: 'Nadie terminó con fichas.',
    statsHands: (count: number) => count === 1 ? '1 mano jugada' : `${count} manos jugadas`,
    statsBlinds: (small: number, big: number) => `Ciegas ${small}/${big}`,
    statsStack: (amount: number) => `${amount} fichas iniciales`,
    standingsTitle: 'Clasificación',
    colChips: 'Fichas',
    colNet: 'Balance',
    colRebuys: 'Recompras',
    netHint: 'Balance: fichas finales menos todo lo que ha recibido (stack inicial y recompras).',
    rematch: 'Revancha con los mismos jugadores',
    setupAgain: 'Preparar otra mesa',
    newGameRunning: 'Se borra la partida en curso y vuelves a preparar la mesa con los mismos jugadores.',
    gameTools: 'Partida',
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
      'invalid-config': 'Revisa las ciegas: la grande no puede ser menor que la pequeña ni mayor que las fichas iniciales.',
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
        case 'change-blinds': return `Ciegas: ${entry.previousBlinds?.smallBlind}/${entry.previousBlinds?.bigBlind} → ${entry.blinds?.smallBlind}/${entry.blinds?.bigBlind}`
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
    tabsLabel: 'Between hands',
    blindsNow: (small: number, big: number) => `Blinds ${small}/${big}`,
    changeBlinds: 'Change blinds',
    blindsHint: 'The big blind is the minimum bet. The change applies from the next hand.',
    saveBlinds: 'Save blinds',
    summaryTab: (number: number) => `Hand ${number} summary`,
    tableTab: 'Table',
    summaryTitle: (number: number) => `Hand ${number} finished`,
    uncontestedText: (name: string) => `Everyone else folded: ${name} takes the pot without showing.`,
    showdownText: 'The hand was settled at showdown.',
    totalPot: 'Total pot',
    potsTitle: 'Pots',
    potTo: (label: string, amount: number, names: string) => `${label} · ${amount} → ${names}`,
    and: ' and ',
    chipsTitle: 'Chips of each player',
    colPlayer: 'Player',
    colBefore: 'Before',
    colAfter: 'After',
    colDiff: 'Change',
    winner: 'Wins',
    nextHand: (number: number) => `Start hand ${number}`,
    notEnough: 'At least two players need chips. Approve a rebuy or finish the game.',
    addLatePlayer: 'Add player',
    joinName: 'New player name',
    joinConfirm: (amount: number) => `Seat them with ${amount} chips`,
    joinHint: 'If you type the name of a removed player, they go back to their seat.',
    outOfTable: 'Off the table',
    rejoin: (name: string) => `Seat ${name} again`,
    rejoinConfirm: (name: string, amount: number) => `${name} goes back to their seat with ${amount} chips and plays from the next hand.`,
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
    finishedTitle: 'Game over',
    winnerText: (name: string, amount: number) => `${name} wins with ${amount} chips.`,
    tieText: (names: string, amount: number) => `Tie at ${amount} chips between ${names}.`,
    noWinnerText: 'Nobody finished with chips.',
    statsHands: (count: number) => count === 1 ? '1 hand played' : `${count} hands played`,
    statsBlinds: (small: number, big: number) => `Blinds ${small}/${big}`,
    statsStack: (amount: number) => `${amount} starting chips`,
    standingsTitle: 'Standings',
    colChips: 'Chips',
    colNet: 'Net',
    colRebuys: 'Rebuys',
    netHint: 'Net: final chips minus everything received (starting stack and rebuys).',
    rematch: 'Rematch with the same players',
    setupAgain: 'Set up another table',
    newGameRunning: 'The current game is deleted and you set up the table again with the same players.',
    gameTools: 'Game',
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
      'invalid-config': 'Check the blinds: the big blind cannot be lower than the small one or higher than the starting chips.',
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
        case 'change-blinds': return `Blinds: ${entry.previousBlinds?.smallBlind}/${entry.previousBlinds?.bigBlind} → ${entry.blinds?.smallBlind}/${entry.blinds?.bigBlind}`
        case 'finish-game': return 'Game finished'
      }
    },
  },
}

/** Fichas de un jugador; el importe se muestra aparte para los lectores de pantalla. */
function ChipPile({ counts }: { counts: ChipCounts }) {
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
function chipsFor(saved: ChipCounts | undefined, stack: number): ChipCounts {
  return adjustChips(saved ?? toChipCounts(chipBreakdown(stack)), stack)
}

type Copy = (typeof copy)[Language]

/**
 * Resumen de una mano terminada: cómo acabó, quién se llevó cada bote y cuántas fichas ganó o perdió cada
 * jugador. Al mostrarse por primera vez, las fichas vuelan del bote a cada ganador.
 */
function HandSummary({ t, result, nameOf, animatedHand }: {
  t: Copy
  result: PokerHandResult
  nameOf: (id?: string) => string
  /** Última mano animada, para no repetir la animación al volver a la pestaña. */
  animatedHand: { current: number | null }
}) {
  const potRef = useRef<HTMLParagraphElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const total = result.pots.reduce((sum, pot) => sum + pot.amount, 0)
  const winners = new Set(result.awards.map((award) => award.playerId))

  useEffect(() => {
    if (animatedHand.current === result.handNumber) return
    animatedHand.current = result.handNumber
    result.awards.forEach((award, index) => {
      const target = tableRef.current?.querySelector(`[data-player="${CSS.escape(award.playerId)}"] .poker-summary-diff`) ?? null
      flyChips(potRef.current, target, chipsForFlight(award.amount), { delay: 250 + index * 350, stagger: 80 })
    })
  }, [result.handNumber])

  return (
    <section className="poker-summary" aria-labelledby="poker-summary-title">
      <div className="poker-summary-head">
        <div>
          <h2 id="poker-summary-title">{t.summaryTitle(result.handNumber)}</h2>
          <p className="poker-note">
            {result.uncontested ? t.uncontestedText(nameOf(result.awards[0]?.playerId)) : t.showdownText}
          </p>
        </div>
        <p className="poker-pot" ref={potRef}><span>{t.totalPot}</span> <strong>{total}</strong></p>
      </div>
      {!result.uncontested && (
        <>
          <h3>{t.potsTitle}</h3>
          <ul className="poker-summary-pots">
            {result.pots.map((pot, index) => (
              <li key={index}>{t.potTo(index === 0 ? t.mainPot : t.sidePot(index), pot.amount, pot.winners.map(nameOf).join(t.and))}</li>
            ))}
          </ul>
        </>
      )}
      <h3>{t.chipsTitle}</h3>
      <table className="poker-summary-table" ref={tableRef}>
        <thead>
          <tr>
            <th scope="col">{t.colPlayer}</th>
            <th scope="col">{t.colBefore}</th>
            <th scope="col">{t.colAfter}</th>
            <th scope="col">{t.colDiff}</th>
          </tr>
        </thead>
        <tbody>
          {result.players.map((row) => {
            const diff = row.after - row.before
            const award = result.awards.findIndex((candidate) => candidate.playerId === row.playerId)
            return (
              <tr
                key={row.playerId}
                data-player={row.playerId}
                className={award >= 0 ? 'is-winner' : undefined}
                style={award >= 0 ? { animationDelay: `${700 + award * 350}ms` } : undefined}
              >
                <th scope="row">
                  {nameOf(row.playerId)}
                  {winners.has(row.playerId) && <span className="poker-badges"><span>{t.winner}</span></span>}
                  {row.folded && <span className="poker-badges"><span>{t.folded}</span></span>}
                  {row.after === 0 && <span className="poker-badges"><span>{t.busted}</span></span>}
                </th>
                <td>{row.before}</td>
                <td>{row.after}</td>
                <td className={`poker-summary-diff${diff > 0 ? ' is-up' : diff < 0 ? ' is-down' : ''}`}>
                  {diff > 0 ? `+${diff}` : diff}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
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
  const [dialogText, setDialogText] = useState({ amount: '', reason: '', name: '', small: '', big: '' })
  const [awardWinners, setAwardWinners] = useState<string[][]>([])
  const [reviewingAward, setReviewingAward] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [chipSets, setChipSets] = useState<Record<string, ChipCounts>>({})
  const [betweenTab, setBetweenTab] = useState<'summary' | 'table'>('summary')
  const animatedHand = useRef<number | null>(null)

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
    setDialogText({
      amount: player ? String(player.stack) : '',
      reason: '',
      name: '',
      small: String(game?.config.smallBlind ?? ''),
      big: String(game?.config.bigBlind ?? ''),
    })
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

  /** Borra la partida y vuelve a la preparación, con los jugadores y fichas de la anterior ya escritos. */
  const newGame = () => {
    if (game) {
      setNames(game.players.filter((player) => player.status !== 'expelled').map((player) => player.name))
      setConfigDraft({
        startingStack: String(game.config.startingStack),
        smallBlind: String(game.config.smallBlind),
        bigBlind: String(game.config.bigBlind),
      })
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
    const result = startPokerGame(seats, hostId ?? '', game.config, 'physical')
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
        <p className="poker-note">{t.netHint}</p>
        {logList}
        {actionError && <p className="form-error" role="alert">{errorText(actionError)}</p>}
        <div className="poker-action-buttons poker-final-actions">
          <button className="button primary" type="button" onClick={rematch} disabled={standings.filter((player) => player.status !== 'expelled').length < POKER_MIN_PLAYERS}>{t.rematch}</button>
          <button className="button secondary" type="button" onClick={newGame}>{t.setupAgain}</button>
        </div>
      </div>
    )
  }

  const seated = game.players.filter((player) => player.status !== 'expelled')
  const expelledPlayers = game.players.filter((player) => player.status === 'expelled')
  const potTotal = hand ? hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0) : 0
  const activePlayer = hand?.activePlayerId ? game.players.find((player) => player.id === hand.activePlayerId) : undefined
  const pots = game.phase === 'showdown' && hand ? pokerPots(hand) : []
  const undoSeconds = undo && canUndo(game, undo.playerId, now)
    ? Math.max(1, Math.ceil((POKER_UNDO_WINDOW_MS - (now - undo.at)) / 1000))
    : null
  const betweenHands = game.phase === 'between-hands'
  const canStartHand = playersWithChips(game).length >= POKER_MIN_PLAYERS
  const lastResult = betweenHands ? game.lastResult : null
  const showSummary = lastResult !== null && betweenTab === 'summary'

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
          <p className="poker-blinds">{t.blindsNow(game.config.smallBlind, game.config.bigBlind)}</p>
        </div>
        {hand && <p className="poker-pot"><span>{t.pot}</span> <strong>{potTotal}</strong></p>}
      </div>
      <div className="poker-game-tools" role="group" aria-label={t.gameTools}>
        <button className="text-button" type="button" onClick={() => openDialog({ kind: 'new-game' })}>{t.newGame}</button>
        <button className="text-button" type="button" onClick={() => openDialog({ kind: 'finish' })}>{t.finish}</button>
      </div>
      {dialog?.kind === 'new-game' && confirmPanel(t.newGameRunning, newGame, t.newGame)}
      {dialog?.kind === 'finish' && confirmPanel(t.finishConfirm, () => runDialog([game.hostId, { type: 'finish-game' }]), t.finish)}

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

      {showSummary ? (
        <div id="poker-tab-panel" role="tabpanel" aria-labelledby="poker-tab-summary">
          <HandSummary t={t} result={lastResult} nameOf={nameOf} animatedHand={animatedHand} />
          {actionError && <p className="form-error" role="alert">{errorText(actionError)}</p>}
          {!canStartHand && <p className="poker-note">{t.notEnough}</p>}
          <div className="poker-action-buttons poker-summary-actions">
            <button className="button primary" type="button" disabled={!canStartHand || game.paused} onClick={() => run([game.hostId, { type: 'start-hand' }])}>{t.nextHand(game.handNumber + 1)}</button>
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
              className={`poker-seat${isActive ? ' is-active' : ''}${seat?.folded || !seat ? ' is-out' : ''}`}
              aria-current={isActive ? 'true' : undefined}
            >
              <div className="poker-seat-name">
                <strong>{player.name}</strong>
                <span className="poker-badges">{seatBadges(player).map((badge) => <span key={badge}>{badge}</span>)}</span>
              </div>
              <div className="poker-seat-chips">
                <ChipPile counts={chipsFor(chipSets[player.id], player.stack)} />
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
            potTotal={potTotal}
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
            {!game.paused && (
              <button className="button secondary" type="button" onClick={() => openDialog({ kind: 'blinds' })}>{t.changeBlinds}</button>
            )}
          </div>
          {dialog?.kind === 'blinds' && (
            <form
              className="poker-form poker-blinds-form"
              onSubmit={(event) => {
                event.preventDefault()
                runDialog([game.hostId, { type: 'change-blinds', smallBlind: parseChips(dialogText.small), bigBlind: parseChips(dialogText.big) }])
              }}
            >
              <p><strong>{t.changeBlinds}</strong></p>
              <div className="poker-config">
                <div className="player-field">
                  <label htmlFor="poker-new-small">{t.smallBlind}</label>
                  <div>
                    <input id="poker-new-small" type="number" inputMode="numeric" min={1} step={1} value={dialogText.small} onChange={(event) => setDialogText((current) => ({ ...current, small: event.target.value }))} autoFocus />
                  </div>
                </div>
                <div className="player-field">
                  <label htmlFor="poker-new-big">{t.bigBlind}</label>
                  <div>
                    <input id="poker-new-big" type="number" inputMode="numeric" min={1} step={1} value={dialogText.big} onChange={(event) => setDialogText((current) => ({ ...current, big: event.target.value }))} />
                  </div>
                </div>
              </div>
              <p className="poker-note">{t.blindsHint}</p>
              <div>
                <button className="button primary" type="submit">{t.saveBlinds}</button>
                <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
              </div>
            </form>
          )}
          {dialog?.kind === 'join' && (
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
              <div>
                <button className="button primary" type="submit">{t.joinConfirm(game.config.startingStack)}</button>
                <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
              </div>
            </form>
          )}
          {expelledPlayers.length > 0 && !game.paused && (
            <div className="poker-out">
              <p>{t.outOfTable}</p>
              <div className="poker-action-buttons">
                {expelledPlayers.map((player) => (
                  <button
                    key={player.id}
                    className="text-button"
                    type="button"
                    disabled={seated.length >= POKER_MAX_PLAYERS}
                    onClick={() => openDialog({ kind: 'rejoin', playerId: player.id })}
                  >{t.rejoin(player.name)}</button>
                ))}
              </div>
            </div>
          )}
          {dialog?.kind === 'rejoin' && confirmPanel(
            t.rejoinConfirm(nameOf(dialog.playerId), game.config.startingStack),
            () => runDialog(
              [dialog.playerId, { type: 'request-join', name: nameOf(dialog.playerId) }],
              [game.hostId, { type: 'approve-join', playerId: dialog.playerId }],
            ),
          )}
        </section>
      )}

      </div>
      )}

      <details className="poker-admin">
        <summary>{t.adminTitle}</summary>
        <div className="poker-action-buttons">
          {!game.paused && <button className="text-button" type="button" onClick={() => run([game.hostId, { type: 'pause' }])}>{t.pause}</button>}
          {hand && !game.paused && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'void' })}>{t.voidHand}</button>}
        </div>
        {logList}
      </details>
    </div>
  )
}
