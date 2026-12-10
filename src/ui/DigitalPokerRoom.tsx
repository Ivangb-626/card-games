import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  DEFAULT_POKER_CONFIG,
  isValidPokerConfig,
  playersWithChips,
  pokerAvailableActions,
  pokerConfigFor,
  applyPokerAction,
  pokerPots,
  pokerStandings,
  POKER_MAX_PLAYERS,
  POKER_MAX_REASON_LENGTH,
  POKER_MIN_PLAYERS,
  POKER_UNDO_WINDOW_MS,
  pokerVariantsOf,
  rebuysAllowed,
  type PokerPlayer,
  type PokerState,
} from '../domain/poker'
import type { PokerCard } from '../domain/pokerCards'
import { playerHandValue } from '../domain/pokerHands'
import { buttonDrawWinner, holeCardCount, pokerHandRulesOf } from '../domain/digitalPoker'
import type { ChipCounts } from '../domain/pokerChips'
import type { DigitalRoom } from '../domain/room'
import type { VariantPresets } from '../domain/variants'
import type { GameSource } from '../infrastructure/supabase/gameRepository'
import { addBotInSupabase, expelMemberInSupabase, removeBotInSupabase } from '../infrastructure/supabase/roomRepository'
import {
  supabasePokerSource,
  type PokerGameAction,
  type PokerGameSnapshot,
} from '../infrastructure/supabase/pokerGameRepository'
import { AmericanCardFace, americanCardName } from './AmericanCard'
import { digitalPokerCopy, handValueName } from './digitalPokerCopy'
import type { Language } from './language'
import { pokerCopy } from './physicalPokerCopy'
import { HowToPlay } from './HowToPlay'
import { PlayerAvatar } from './PlayerAvatar'
import { AbsencePanel, absentPlayers, ConfirmButton, presenceCopy, ShareRoomLink } from './RoomPresence'
import { PokerAdminLog } from './PokerAdminLog'
import { blindsLine, PokerLastAction, streetActionBadge } from './PokerLastAction'
import { RoomReactions } from './RoomReactions'
import { turnNotice, useKeepAwake, useSoundOnChange, useTurnAlert } from './gameEffects'
import { StartDrawReveal } from './StartDrawReveal'
import { TurnCountdown, useTurnCountdown } from './TurnCountdown'
import { ShareResultButton } from './ShareResultButton'
import { useRoomVariants } from './useRoomVariants'
import { HostChoosesRules, scoreboardPart, VariantsPanel, VariantsSummary } from './VariantsPanel'
import { PokerBetControls } from './PokerBetControls'
import { ChipPile, chipsFor } from './PokerChipPile'
import { PokerHandSummary } from './PokerHandSummary'
import { PokerAwardPots } from './PokerAwardPots'
import { PokerModal } from './PokerModal'
import { CardBack } from './SpanishCard'

const GAME_REFRESH_MS = 5000
const BOARD_SLOTS = 5

type Dialog =
  | { kind: 'void' }
  | { kind: 'finish' }
  | { kind: 'blinds' }
  | { kind: 'expel'; playerId: string }
  | { kind: 'adjust'; playerId: string }
  | { kind: 'correct-bet'; playerId: string }

type Props = {
  room: DigitalRoom
  memberId: string | null
  language: Language
  onLeave: () => void
  onGoHome: () => void
  /** La sala actualizada tras añadir o quitar un bot, sin esperar al aviso de Realtime. */
  onRoomChange?: (room: DigitalRoom) => void
  /** Partida en un solo dispositivo: el motor local en lugar de la sala de Supabase. */
  source?: GameSource<PokerGameAction, PokerGameSnapshot>
  /** Título en lugar de «Sala CÓDIGO» (modo de un solo dispositivo). */
  tableLabel?: string
  /** Personas que juegan en este dispositivo: al terminar la mano, cada una puede enseñar sus cartas. */
  localPeople?: string[]
  /** Combinaciones de reglas guardadas del anfitrión; `null` sin la sesión iniciada. */
  variantPresets?: VariantPresets | null
  onVariantPresetsChange?: (presets: VariantPresets) => void
  /** En un solo dispositivo: otra partida igual (mismas personas, bots y reglas). En las salas la lanza el anfitrión. */
  onRematch?: () => void
  /** Con la sesión iniciada hay más reacciones rápidas. */
  signedIn?: boolean
}

/** Pausa antes de cada jugada de un bot, para que la mesa muestre cada paso. */
const BOT_DELAY_MS = 1100

function Card({ card, language, className }: { card: PokerCard | null; language: Language; className?: string }) {
  const t = digitalPokerCopy[language]
  return (
    <span className={`dc-card pk-card${className ? ` ${className}` : ''}`} role="img" aria-label={card ? americanCardName(card, language) : t.cardBack}>
      {card ? <AmericanCardFace card={card} /> : <CardBack />}
    </span>
  )
}

function parseChips(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

/**
 * Mesa del póker digital: cada jugador ve sus cartas y apuesta desde su dispositivo. El servidor reparte,
 * valida cada jugada y resuelve el showdown; aquí solo se muestra la vista común y se envían las jugadas.
 */
export function DigitalPokerRoom({ room, memberId, language, onLeave, onGoHome, onRoomChange, source: localSource, tableLabel, localPeople, variantPresets = null, onVariantPresetsChange, onRematch, signedIn = false }: Props) {
  const source = useMemo(() => localSource ?? supabasePokerSource(room.id), [localSource, room.id])
  const t = pokerCopy[language]
  const d = digitalPokerCopy[language]
  const [snapshot, setSnapshot] = useState<PokerGameSnapshot | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [configDraft, setConfigDraft] = useState({
    startingStack: String(DEFAULT_POKER_CONFIG.startingStack),
    smallBlind: String(DEFAULT_POKER_CONFIG.smallBlind),
  })
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [dialogText, setDialogText] = useState({ amount: '', reason: '', small: '' })
  const [chipSets, setChipSets] = useState<Record<string, ChipCounts>>({})
  const [now, setNow] = useState(() => Date.now())
  const animatedHand = useRef<number | null>(null)

  const reload = useCallback(async () => {
    if (!memberId) return
    const next = await source.load(memberId)
    if (next) setSnapshot((current) => current && current.version > next.version ? current : next)
  }, [source, memberId])

  useEffect(() => {
    void reload()
    const unsubscribe = source.subscribe(() => { void reload() })
    // Respaldo por si se pierde algún aviso de Realtime.
    const interval = window.setInterval(() => { void reload() }, GAME_REFRESH_MS)
    return () => {
      unsubscribe?.()
      window.clearInterval(interval)
    }
  }, [reload, room.id, room.status])

  const view = snapshot?.view ?? null
  const poker = view?.poker ?? null
  const hand = poker?.hand ?? null
  // Efectos de juego: pantalla encendida, aviso de turno (en las salas) y sonidos de la mesa.
  useKeepAwake(poker !== null && poker.phase !== 'finished')
  const lastBet = hand?.actions?.[hand.actions.length - 1]
  const myPokerTurn = !localSource && poker?.phase === 'betting' && !poker.paused && hand?.activePlayerId === memberId
    ? `${hand.number}-${hand.street}-${hand.actions?.length ?? 0}`
    : null
  useTurnAlert(myPokerTurn, language, turnNotice(language, tableLabel ?? `Póker · ${room.code}`))
  useSoundOnChange(hand?.number ?? null, 'deal')
  useSoundOnChange(hand ? `${hand.number}-${hand.actions?.length ?? 0}` : null, lastBet && lastBet.type !== 'fold' && lastBet.type !== 'check' ? 'chips' : null)
  useSoundOnChange(poker?.phase === 'finished' ? 'finished' : null, 'win')
  // Temporizador de turno (solo con reparto): al agotarse, se pide al servidor que juegue la máquina ese turno.
  const turnLeft = useTurnCountdown(
    poker?.phase === 'betting' && !poker.paused && poker.mode === 'digital' ? view?.turnStartedAt ?? null : null,
    poker ? pokerVariantsOf(poker).turnTimer : 0,
    () => { void source.send({ type: 'bot-step' }).then(() => reload()) },
  )

  // El plazo para deshacer lo mide el servidor; aquí se cuenta desde que llega la jugada, para no depender del reloj del dispositivo.
  const undo = poker?.undo ?? null
  const undoSeenAt = useRef<{ at: number; seen: number } | null>(null)
  if (undo && undoSeenAt.current?.at !== undo.at) undoSeenAt.current = { at: undo.at, seen: Date.now() }
  useEffect(() => {
    if (!undo) return
    setNow(Date.now())
    const interval = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(interval)
  }, [undo?.at])

  // Cuando le toca a un bot, cualquier jugador de la sala pide al servidor que juegue; si dos lo piden a la vez,
  // el servidor solo acepta una jugada.
  // Presencia: con un jugador sentado ausente durante la mano, la mano queda en pausa (el anfitrión puede actuar por él).
  const inHand = poker !== null && poker.phase !== 'between-hands' && poker.phase !== 'finished'
  const seatedIds = poker?.players.filter((player) => player.status === 'playing').map((player) => player.id) ?? []
  const absent = inHand ? absentPlayers(room.members, seatedIds, memberId) : []
  const p = presenceCopy[language]
  const botTurn = poker?.phase === 'betting' && !poker.paused && absent.length === 0 && hand?.activePlayerId
    ? (view?.bots ?? []).includes(hand.activePlayerId)
    : false
  // Si la jugada del bot falla (por ejemplo, sin conexión), la mesa no cambia: se vuelve a pedir al rato.
  const [botRetry, setBotRetry] = useState(0)
  useEffect(() => {
    if (!botTurn || botRetry >= 10) return
    const timer = window.setTimeout(() => {
      void source.send({ type: 'bot-step' }).then((result) => {
        setBotRetry((current) => result.ok ? 0 : current + 1)
        return reload()
      })
    }, BOT_DELAY_MS * (botRetry > 0 ? 2 : 1) + Math.random() * 300)
    return () => window.clearTimeout(timer)
  }, [botTurn, snapshot?.version, botRetry, room.id, reload])

  const changeBots = async (change: () => ReturnType<typeof addBotInSupabase>) => {
    setPending(true)
    const result = await change()
    if (result.ok) {
      setError(null)
      onRoomChange?.(result.room)
    } else {
      setError(errorText(result.error))
    }
    setPending(false)
  }

  const errorText = (code: string) => d.errors[code] ?? t.errors[code as keyof typeof t.errors] ?? t.genericError

  const run = async (action: PokerGameAction): Promise<boolean> => {
    setPending(true)
    const result = await source.send(action)
    setError(result.ok ? null : errorText(result.error))
    await reload()
    setPending(false)
    return result.ok
  }

  const runDialog = async (action: PokerGameAction) => {
    if (await run(action)) setDialog(null)
  }

  const openDialog = (next: Dialog) => {
    setError(null)
    setDialog(next)
    const player = 'playerId' in next ? poker?.players.find((candidate) => candidate.id === next.playerId) : undefined
    const bet = next.kind === 'correct-bet' ? poker?.hand?.seats[next.playerId]?.bet : undefined
    setDialogText({
      amount: bet !== undefined ? String(bet) : player ? String(player.stack) : '',
      reason: '',
      small: String(poker?.config.smallBlind ?? ''),
    })
  }

  const names = useMemo(() => Object.fromEntries(room.members.map((member) => [member.id, member.name])), [room.members])
  const membersById = useMemo(() => Object.fromEntries(room.members.map((member) => [member.id, member])), [room.members])
  const nameOf = (id?: string) => (id && (names[id] ?? poker?.players.find((player) => player.id === id)?.name)) || '—'
  const isHost = memberId !== null && memberId === (poker?.hostId ?? room.hostMemberId)
  // Reglas que elige el anfitrión en la sala de espera; los demás las ven en directo. Con cartas reales solo cuentan
  // las que no dependen del reparto.
  const roomRules = useRoomVariants('poker', room, isHost, Boolean(localSource), variantPresets, onRoomChange)
  const startVariants = room.physical ? scoreboardPart('poker', roomRules.variants) : roomRules.variants

  if (!view || !poker) {
    const smallBlind = parseChips(configDraft.smallBlind)
    const config = pokerConfigFor(parseChips(configDraft.startingStack), smallBlind)
    const configValid = isValidPokerConfig(config)
    return (
      <div className="digital-room-panel pk-room">
        <p className="eyebrow">{tableLabel ?? d.eyebrow}</p>
        {room.status === 'waiting' ? (
          <>
            <h1>{d.room(room.code)}</h1>
            <p>{d.shareCode}</p>
            <ShareRoomLink code={room.code} language={language} />
            <HowToPlay game="poker" language={language} />
            <div className="room-members" aria-label={d.players}>
              {room.members.map((member) => (
                <article className="room-member" key={member.id}>
                  <span className={`connection-dot ${member.connection}`} aria-hidden="true" />
                  <strong className="member-name"><PlayerAvatar name={member.name} avatar={member.avatar} color={member.color} photoUrl={member.avatarUrl} />{member.name}{member.id === memberId ? ` (${d.you})` : ''}</strong>
                  {member.isHost && <span className="host-badge">{d.host}</span>}
                  {member.isBot && <span className="host-badge is-bot">{d.bot}</span>}
                  {member.isBot && isHost && (
                    <button className="text-button" type="button" disabled={pending} onClick={() => void changeBots(() => removeBotInSupabase(room.id, member.id))}>
                      {d.removeBot(member.name)}
                    </button>
                  )}
                  {!member.isBot && !member.isHost && isHost && (
                    <ConfirmButton
                      label={p.expel(member.name)}
                      question={p.expelBeforeStartConfirm(member.name)}
                      confirmLabel={p.confirmExpel}
                      cancelLabel={p.cancel}
                      disabled={pending}
                      onConfirm={() => void changeBots(() => expelMemberInSupabase(room.id, member.id))}
                    />
                  )}
                </article>
              ))}
            </div>
            {isHost && room.members.length < POKER_MAX_PLAYERS && (
              <div className="room-bots">
                <button className="button secondary" type="button" disabled={pending} onClick={() => void changeBots(() => addBotInSupabase(room.id))}>
                  <span aria-hidden="true">+</span> {d.addBot}
                </button>
                <p className="dc-hint">{d.botHint}</p>
              </div>
            )}
            {isHost ? (
              <form
                className="pk-config"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (configValid) void run({ type: 'start-game', startingStack: config.startingStack, smallBlind: config.smallBlind, variants: startVariants })
                }}
              >
                <h2>{d.configTitle}</h2>
                <div className="poker-config">
                  {([['startingStack', t.startingStack], ['smallBlind', t.smallBlind]] as const).map(([key, label]) => (
                    <div className="player-field" key={key}>
                      <label htmlFor={`pk-${key}`}>{label}</label>
                      <div>
                        <input
                          id={`pk-${key}`}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          step={1}
                          value={configDraft[key]}
                          aria-invalid={!configValid}
                          onChange={(event) => setConfigDraft((current) => ({ ...current, [key]: event.target.value }))}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {Number.isSafeInteger(smallBlind) && smallBlind > 0 && <p className="poker-note">{t.bigBlindIs(smallBlind * 2)}</p>}
                {room.physical && <p className="poker-note pk-physical-note">{d.physicalModeHint}</p>}
                <VariantsPanel
                  game="poker"
                  fields={room.physical ? 'scoreboard' : 'all'}
                  language={language}
                  value={roomRules.variants}
                  onChange={roomRules.setVariants}
                  presets={variantPresets}
                  onPresetsChange={onVariantPresetsChange}
                />
                {!configValid && <p className="form-error" role="alert">{t.setupErrors.config}</p>}
                {room.members.length < POKER_MIN_PLAYERS && <p className="dc-hint">{d.needPlayers}</p>}
                <button className="button primary" type="submit" disabled={pending || !configValid || room.members.length < POKER_MIN_PLAYERS}>
                  {d.startGame}
                </button>
              </form>
            ) : (
              <>
                <VariantsSummary game="poker" variants={room.physical ? scoreboardPart('poker', roomRules.roomVariants) : roomRules.roomVariants} language={language} />
                <HostChoosesRules language={language} />
                <p className="room-status" role="status">{d.waitingHost}</p>
              </>
            )}
          </>
        ) : <p role="status">{d.loading}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button secondary dc-leave" type="button" onClick={onLeave}>{localSource ? d.leaveLocal : d.leave}</button>
      </div>
    )
  }

  const state = { ...poker, undo: null } as PokerState
  const me = poker.players.find((player) => player.id === memberId)
  const seated = poker.players.filter((player) => player.status !== 'expelled')
  const potTotal = hand ? hand.order.reduce((sum, id) => sum + hand.seats[id].committed, 0) : 0
  const available = memberId ? pokerAvailableActions(state, memberId) : null
  const betweenHands = poker.phase === 'between-hands'
  const canStartHand = playersWithChips(state).length >= POKER_MIN_PLAYERS
  const lastResult = betweenHands ? poker.lastResult : null
  const showdown = view.showdown && lastResult && view.showdown.handNumber === lastResult.handNumber ? view.showdown : null
  const hints = view.hints
  const undoSeconds = undo && undo.playerId === memberId && undoSeenAt.current && !poker.paused
    ? Math.ceil((POKER_UNDO_WINDOW_MS - (now - undoSeenAt.current.seen)) / 1000)
    : 0
  const myCards = snapshot?.cards ?? []
  // El anfitrión decide si cada uno ve qué jugada lleva durante la mano y al terminarla.
  const showMyValue = hand ? hints.live : hints.end
  // La jugada que lleva cada uno, con las reglas de la partida (short deck, Omaha).
  const myValue = showMyValue && myCards.length >= 2 ? playerHandValue(myCards, view.board, pokerHandRulesOf(poker)) : null
  const canShowMine = memberId !== null && view.lastDeal?.players.includes(memberId) === true && !view.shown[memberId]
  // En un solo dispositivo, cualquiera de las personas que jugaron la mano puede enseñar las suyas, no solo quien tiene el móvil.
  const showers = localPeople && source.sendAs
    ? localPeople.filter((id) => view.lastDeal?.players.includes(id) && !view.shown[id])
    : canShowMine ? [memberId] : []
  const showHand = async (playerId: string) => {
    if (!localPeople || !source.sendAs) return void run({ type: 'show-hand' })
    setPending(true)
    const result = await source.sendAs(playerId, { type: 'show-hand' })
    setError(result.ok ? null : errorText(result.error))
    await reload()
    setPending(false)
  }
  const requested = poker.joinRequests.some((request) => request.id === memberId)
  // Sala física online: cartas reales, sin reparto; el anfitrión asigna los botes y aprueba recompras.
  const physical = poker.mode === 'physical'
  const rebuyRequested = memberId !== null && poker.rebuyRequests.includes(memberId)
  // Recompras: siempre con cartas reales y, con su variante, también con reparto.
  const canRebuy = rebuysAllowed(poker)

  const confirmModal = (title: string, text: string, action: PokerGameAction, label: string, tone: 'default' | 'danger' = 'default') => (
    <PokerModal title={title} closeLabel={t.close} onClose={() => setDialog(null)} tone={tone}>
      <p className="poker-modal-text">{text}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="poker-modal-actions">
        <button className={tone === 'danger' ? 'button primary danger' : 'button primary'} type="button" disabled={pending} onClick={() => void runDialog(action)} autoFocus>{label}</button>
        <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
      </div>
    </PokerModal>
  )

  const renderDialog = (): ReactNode => {
    if (!dialog || !isHost) return null
    switch (dialog.kind) {
      case 'void':
        return confirmModal(t.voidTitle, t.voidConfirm, { type: 'void-hand' }, t.voidHand)
      case 'finish':
        return confirmModal(t.finishTitle, d.finishConfirm, { type: 'finish-game' }, t.finish, 'danger')
      case 'expel':
        return confirmModal(t.expelTitle(nameOf(dialog.playerId)), d.expelConfirm(nameOf(dialog.playerId)), { type: 'expel', playerId: dialog.playerId }, t.expel, 'danger')
      case 'adjust':
        return (
          <PokerModal title={t.adjustTitle(nameOf(dialog.playerId))} closeLabel={t.close} onClose={() => setDialog(null)}>
            <form
              className="poker-form"
              onSubmit={(event) => {
                event.preventDefault()
                void runDialog({ type: 'adjust-stack', playerId: dialog.playerId, stack: parseChips(dialogText.amount), reason: dialogText.reason })
              }}
            >
              <label htmlFor="pk-adjust-amount">{t.adjustAmount}</label>
              <input id="pk-adjust-amount" type="number" inputMode="numeric" min={0} step={1} value={dialogText.amount} onChange={(event) => setDialogText((current) => ({ ...current, amount: event.target.value }))} autoFocus />
              <label htmlFor="pk-adjust-reason">{t.reason}</label>
              <input id="pk-adjust-reason" value={dialogText.reason} maxLength={POKER_MAX_REASON_LENGTH} onChange={(event) => setDialogText((current) => ({ ...current, reason: event.target.value }))} />
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="poker-modal-actions">
                <button className="button primary" type="submit" disabled={pending}>{t.save}</button>
                <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
              </div>
            </form>
          </PokerModal>
        )
      case 'blinds': {
        const small = parseChips(dialogText.small)
        return (
          <PokerModal title={t.changeBlinds} closeLabel={t.close} onClose={() => setDialog(null)}>
            <form
              className="poker-form"
              onSubmit={(event) => {
                event.preventDefault()
                void runDialog({ type: 'change-blinds', smallBlind: small })
              }}
            >
              <label htmlFor="pk-new-small">{t.smallBlind}</label>
              <input id="pk-new-small" type="number" inputMode="numeric" min={1} step={1} value={dialogText.small} onChange={(event) => setDialogText((current) => ({ ...current, small: event.target.value }))} autoFocus />
              {Number.isSafeInteger(small) && small > 0 && <p className="poker-note poker-big-blind">{t.bigBlindIs(small * 2)}</p>}
              <p className="poker-note">{t.blindsHint}</p>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="poker-modal-actions">
                <button className="button primary" type="submit" disabled={pending}>{t.saveBlinds}</button>
                <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
              </div>
            </form>
          </PokerModal>
        )
      }
      case 'correct-bet':
        return (
          <PokerModal title={t.correctBetTitle(nameOf(dialog.playerId))} closeLabel={t.close} onClose={() => setDialog(null)}>
            <form
              className="poker-form"
              onSubmit={(event) => {
                event.preventDefault()
                void runDialog({ type: 'correct-bet', playerId: dialog.playerId, bet: parseChips(dialogText.amount) })
              }}
            >
              <p className="poker-modal-text">{t.correctBetIntro(nameOf(dialog.playerId), hand?.seats[dialog.playerId]?.bet ?? 0)}</p>
              <label htmlFor="pk-correct-bet">{t.correctBetAmount}</label>
              <input id="pk-correct-bet" type="number" inputMode="numeric" min={0} step={1} value={dialogText.amount} onChange={(event) => setDialogText((current) => ({ ...current, amount: event.target.value }))} autoFocus />
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="poker-modal-actions">
                <button className="button primary" type="submit" disabled={pending}>{t.save}</button>
                <button className="button secondary" type="button" onClick={() => setDialog(null)}>{t.cancel}</button>
              </div>
            </form>
          </PokerModal>
        )
    }
  }

  const adminLog = <PokerAdminLog t={t} language={language} log={poker.log} nameOf={nameOf} />

  if (poker.phase === 'finished') {
    const standings = pokerStandings(state)
    const best = standings.find((player) => player.status !== 'expelled' && player.stack > 0)?.stack
    const top = best === undefined ? [] : standings.filter((player) => player.status !== 'expelled' && player.stack === best)
    return (
      <div className="digital-room-panel pk-room poker-final">
        <p className="eyebrow">{tableLabel ?? `${d.eyebrow} · ${d.room(room.code)}`}</p>
        <h1>{t.finishedTitle}</h1>
        <p className="summary-winner" role="status">
          {top.length === 0 ? t.noWinnerText
            : top.length === 1 ? <><span aria-hidden="true">🏆</span> {t.winnerText(top[0].name, top[0].stack)}</>
            : t.tieText(top.map((player) => player.name).join(t.and), top[0].stack)}
        </p>
        <ul className="poker-final-stats">
          <li>{t.statsHands(poker.handNumber)}</li>
          <li>{t.statsBlinds(poker.config.smallBlind, poker.config.bigBlind)}</li>
          <li>{t.statsStack(poker.config.startingStack)}</li>
        </ul>
        <h2>{t.standingsTitle}</h2>
        <div className="poker-table-scroll">
          <table className="poker-summary-table poker-final-table">
            <thead>
              <tr>
                <th scope="col">{t.colPlayer}</th>
                <th scope="col">{t.colChips}</th>
                <th scope="col">{t.colNet}</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((player, index) => {
                const net = player.stack - poker.config.startingStack
                return (
                  <tr key={player.id} className={top.includes(player) ? 'is-winner' : undefined}>
                    <th scope="row">
                      <span className="poker-final-position">{index + 1}</span> {player.name}
                      {player.status === 'expelled' && <span className="poker-badges"><span>{t.expelled}</span></span>}
                    </th>
                    <td>{player.stack}</td>
                    <td className={`poker-summary-diff${net > 0 ? ' is-up' : net < 0 ? ' is-down' : ''}`}>{net > 0 ? `+${net}` : net}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="poker-action-buttons poker-final-actions">
          {onRematch
            ? <button className="button primary" type="button" onClick={onRematch}>{d.rematch}</button>
            : isHost && <button className="button primary" type="button" disabled={pending} onClick={() => void run({ type: 'rematch' })}>{d.rematch}</button>}
          {!onRematch && !isHost && <p className="dc-hint">{d.rematchWait}</p>}
          <ShareResultButton
            language={language}
            title={tableLabel ? `Póker · ${tableLabel}` : `${d.eyebrow} · ${d.room(room.code)}`}
            subtitle={top.length === 0 ? t.noWinnerText : top.length === 1 ? t.winnerText(top[0].name, top[0].stack) : t.tieText(top.map((player) => player.name).join(t.and), top[0].stack)}
            rows={standings.map((player) => ({ name: player.name, value: t.chips(player.stack), winner: top.some((winner) => winner.id === player.id) }))}
          />
          <button className="button secondary" type="button" onClick={onLeave}>{localSource ? d.newGameLocal : d.newRoom}</button>
          <button className="button secondary" type="button" onClick={onGoHome}>{d.backToHome}</button>
        </div>
        {adminLog}
      </div>
    )
  }

  const seatBadges = (player: PokerPlayer) => {
    const badges: { label: string; tone?: string }[] = []
    if (player.id === poker.hostId) badges.push({ label: d.host, tone: 'is-admin' })
    if (view.bots.includes(player.id)) badges.push({ label: d.bot, tone: 'is-bot' })
    if (hand?.buttonId === player.id) badges.push({ label: t.button, tone: 'is-dealer' })
    if (hand?.smallBlindId === player.id) badges.push({ label: t.smallBlindBadge })
    if (hand?.bigBlindId === player.id) badges.push({ label: t.bigBlindBadge })
    const seat = hand?.seats[player.id]
    if (seat?.folded) badges.push({ label: t.folded })
    else if (seat?.allIn) badges.push({ label: t.allInBadge, tone: 'is-allin' })
    const acted = streetActionBadge(t, hand, player.id)
    if (acted) badges.push({ label: acted, tone: 'is-acted' })
    if (player.status === 'busted') badges.push({ label: d.eliminatedBadge, tone: 'is-busted' })
    return badges
  }

  const seatCards = (player: PokerPlayer) => {
    const shown = view.shown[player.id]
    if (shown) {
      return (
        <div className="pk-seat-cards is-shown">
          {shown.cards.map((card) => <Card key={card.id} card={card} language={language} />)}
          {shown.value && <small>{handValueName(shown.value, language)}</small>}
        </div>
      )
    }
    if (showdown?.contenders.includes(player.id)) return <p className="pk-seat-hidden">{d.hidden}</p>
    const seat = hand?.seats[player.id]
    if (!seat || seat.folded || player.id === memberId) return null
    // Boca abajo, tantas como cartas propias tiene cada uno: 4 en Omaha.
    return <div className="pk-seat-cards">{Array.from({ length: holeCardCount(poker) }, (_, index) => <Card key={index} card={null} language={language} />)}</div>
  }

  const activeId = poker.phase === 'betting' ? hand?.activePlayerId ?? null : null

  return (
    <div className="physical-panel poker-panel pk-room">
      {view.startDraw && poker.handNumber === 1 && (
        <StartDrawReveal
          showKey={`${room.id}-${view.startDraw.map((item) => item.card.id).join('')}`}
          kind="button"
          draw={view.startDraw}
          winnerId={buttonDrawWinner(view.startDraw)}
          nameOf={(id) => nameOf(id)}
          renderCard={(card) => <AmericanCardFace card={card} />}
          language={language}
        />
      )}
      <header className="poker-header">
        <div className="poker-title">
          <p className="eyebrow">{tableLabel ?? `${d.eyebrow} · ${d.room(room.code)}`}</p>
          <h1>{hand ? `${t.hand(hand.number)} · ${t.streets[hand.street]}` : t.hand(poker.handNumber)}</h1>
          <p className="poker-blinds">{blindsLine(t, poker)}</p>
          {poker.variants && <VariantsSummary game="poker" variants={poker.variants} language={language} />}
        </div>
        <div className="poker-header-side">
          {hand && <p className="poker-pot"><span>{t.pot}</span> <strong key={potTotal}>{potTotal}</strong></p>}
          <ConfirmButton label={localSource ? d.leaveLocal : d.leave} question={p.leaveConfirm} confirmLabel={p.confirmLeave} cancelLabel={p.cancel} onConfirm={onLeave} className="poker-tool" />
        </div>
      </header>

      {poker.paused && <div className="poker-banner is-paused" role="status"><p>{t.paused}</p></div>}
      {!localSource && <RoomReactions roomId={room.id} memberId={memberId} language={language} signedIn={signedIn} nameOf={nameOf} />}
      <AbsencePanel
        language={language}
        absent={absent}
        autoPlayed={[]}
        isHost={isHost}
        pending={pending}
        onExpel={(playerId) => void run({ type: 'expel', playerId })}
      />

      {physical && hand && !poker.paused && (
        <div className="poker-banner" role="status">
          <p>{poker.phase === 'showdown' ? d.awaitingAward : t.dealer[hand.street]}</p>
        </div>
      )}

      {!physical && (hand || view.board.length > 0) && (
        <section className="pk-board" aria-label={d.board}>
          {Array.from({ length: BOARD_SLOTS }, (_, index) => {
            const card = view.board[index]
            return card
              ? <Card key={card.id} card={card} language={language} className="pk-board-card" />
              : <span key={`empty-${index}`} className="pk-board-slot" aria-hidden="true" />
          })}
        </section>
      )}

      {hand && hand.street === 'preflop' && poker.phase === 'betting' && (
        // Las ciegas iniciales, no la apuesta actual: tras igualar o subir, hand.seats[...].bet ya no coincide con ellas.
        <p className="poker-note">{d.blindsPosted(nameOf(hand.smallBlindId), poker.config.smallBlind, nameOf(hand.bigBlindId), poker.config.bigBlind)}</p>
      )}

      {error && !dialog && <p className="form-error" role="alert">{error}</p>}

      {myCards.length > 0 && (
        <section className="pk-my-cards" aria-labelledby="pk-my-cards-title">
          <h2 id="pk-my-cards-title">{d.yourCards}</h2>
          <div className="pk-my-cards-row">
            {myCards.map((card) => <Card key={card.id} card={card} language={language} className={hand?.seats[memberId ?? '']?.folded ? 'is-muted' : undefined} />)}
          </div>
          {myValue && <p className="pk-hand-value">{d.yourHand(handValueName(myValue, language))}</p>}
        </section>
      )}

      <PokerLastAction t={t} hand={hand} nameOf={nameOf} />
      {activeId && !poker.paused && (
        <p className="pk-turn" role="status" aria-live="polite">{activeId === memberId ? d.yourTurn : d.waitingTurn(nameOf(activeId))}<TurnCountdown left={turnLeft} language={language} /></p>
      )}

      {available && me && hand && (
        <section className="poker-actions" aria-label={d.yourTurn}>
          <PokerBetControls
            key={`${hand.number}-${hand.street}-${hand.currentBet}-${me.id}`}
            language={language}
            available={available}
            chips={chipsFor(chipSets[me.id], me.stack)}
            seatBet={hand.seats[me.id].bet}
            currentBet={hand.currentBet}
            onChipsChange={(counts) => setChipSets((current) => ({ ...current, [me.id]: counts }))}
            onAction={(action, chipsLeft) => {
              if (pending) return
              void run(action).then((ok) => {
                if (ok && chipsLeft) setChipSets((current) => ({ ...current, [me.id]: chipsLeft }))
              })
            }}
          />
        </section>
      )}

      {undoSeconds > 0 && (
        <button className="button secondary poker-undo" type="button" disabled={pending} onClick={() => void run({ type: 'undo' })}>
          <span aria-hidden="true">↶</span> {d.undo(undoSeconds)}
        </button>
      )}

      {physical && isHost && poker.phase === 'showdown' && hand && !poker.paused && (
        <PokerAwardPots
          key={hand.number}
          t={t}
          pots={pokerPots(hand)}
          nameOf={nameOf}
          preview={(winners) => applyPokerAction(state, poker.hostId, { type: 'award-pots', winners }, Date.now())}
          pending={pending}
          onConfirm={(winners) => void run({ type: 'award-pots', winners })}
          errorText={errorText}
        />
      )}

      {lastResult && (
        <section className="pk-result">
          <PokerHandSummary t={t} result={lastResult} nameOf={nameOf} animatedHand={animatedHand} />
          {showers.map((playerId) => (
            <button key={playerId} className="button secondary" type="button" disabled={pending} onClick={() => void showHand(playerId)}>
              {localPeople ? d.showHandOf(nameOf(playerId)) : d.showHand}
            </button>
          ))}
        </section>
      )}

      <ul className="poker-seats">
        {seated.map((player) => {
          const seat = hand?.seats[player.id]
          const isActive = activeId === player.id
          const canCheck = seat ? hand!.currentBet === seat.bet : false
          return (
            <li key={player.id} data-seat={player.id} data-reaction-seat={player.id} className={`poker-seat${isActive ? ' is-active' : ''}${seat?.folded || !seat ? ' is-out' : ''}`} aria-current={isActive ? 'true' : undefined}>
              <div className="poker-seat-name">
                <strong className="member-name"><PlayerAvatar name={player.name} avatar={membersById[player.id]?.avatar} color={membersById[player.id]?.color} photoUrl={membersById[player.id]?.avatarUrl} />{player.name}{player.id === memberId ? ` (${d.you})` : ''}</strong>
                <span className="poker-badges">{seatBadges(player).map((badge) => <span key={badge.label} className={badge.tone}>{badge.label}</span>)}</span>
              </div>
              {seatCards(player)}
              <div className="poker-seat-chips">
                <ChipPile counts={chipsFor(chipSets[player.id], player.stack)} />
                <span>{t.chips(player.stack)}</span>
              </div>
              {seat && seat.bet > 0 && <p className="poker-seat-bet">{t.betLabel}: <strong>{seat.bet}</strong></p>}
              {isHost && !poker.paused && !membersById[player.id]?.isBot && (
                <div className="poker-seat-admin">
                  {isActive && player.id !== memberId && (
                    <>
                      {canCheck && <button className="text-button" type="button" disabled={pending} onClick={() => void run({ type: 'act-for-absent', playerId: player.id, move: 'check' })}>{d.checkFor(player.name)}</button>}
                      <button className="text-button" type="button" disabled={pending} onClick={() => void run({ type: 'act-for-absent', playerId: player.id, move: 'fold' })}>{d.foldFor(player.name)}</button>
                    </>
                  )}
                  {poker.phase === 'betting' && seat && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'correct-bet', playerId: player.id })}>{t.correctBet}</button>}
                  {betweenHands && player.status === 'playing' && <button className="text-button" type="button" onClick={() => openDialog({ kind: 'adjust', playerId: player.id })}>{t.adjust}</button>}
                  {player.id !== poker.hostId && <button className="text-button is-danger" type="button" onClick={() => openDialog({ kind: 'expel', playerId: player.id })}>{t.expel}</button>}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {!me && !requested && !poker.paused && (
        <div className="pk-spectator">
          <p>{d.spectating}</p>
          <button className="button primary" type="button" disabled={pending} onClick={() => void run({ type: 'request-join', name: '' })}>{d.requestSeat}</button>
        </div>
      )}
      {!me && requested && <p className="room-status" role="status">{d.seatRequested}</p>}
      {me?.status === 'busted' && !canRebuy && <p className="room-status" role="status">{localSource ? d.eliminatedLocal : d.eliminated}</p>}
      {me?.status === 'busted' && canRebuy && (
        <div className="pk-spectator">
          <p>{rebuyRequested ? d.rebuyRequested : d.bustedPhysical}</p>
          {!rebuyRequested && <button className="button primary" type="button" disabled={pending} onClick={() => void run({ type: 'request-rebuy' })}>{d.requestRebuy}</button>}
        </div>
      )}
      {me?.status === 'expelled' && <p className="room-status" role="status">{d.expelled}</p>}

      {betweenHands && (
        isHost ? (
          <section className="poker-between">
            {canStartHand ? (
              <div className="poker-action-buttons">
                <button className="button primary" type="button" disabled={pending || poker.paused} onClick={() => void run({ type: 'start-hand' })}>{t.nextHand(poker.handNumber + 1)}</button>
              </div>
            ) : (
              <div className="poker-endgame">
                <h2>{t.endgameTitle}</h2>
                <p>{playersWithChips(state).length === 1 ? t.endgameOne(nameOf(playersWithChips(state)[0])) : t.endgameNone}</p>
                <button className="button primary danger" type="button" onClick={() => openDialog({ kind: 'finish' })}>{t.endgameFinish}</button>
              </div>
            )}
          </section>
        ) : me?.status === 'playing' && <p className="room-status" role="status">{d.waitingNextHand}</p>
      )}

      {isHost && canRebuy && poker.rebuyRequests.length > 0 && (
        <section className="pk-requests" aria-labelledby="pk-rebuys-title">
          <h2 id="pk-rebuys-title">{d.rebuyRequestsTitle}</h2>
          <ul>
            {poker.rebuyRequests.map((id) => (
              <li key={id}>
                <strong>{nameOf(id)}</strong>
                <button className="button primary" type="button" disabled={pending || !betweenHands || poker.paused} onClick={() => void run({ type: 'approve-rebuy', playerId: id })}>{d.rebuyApprove}</button>
                <button className="button secondary" type="button" disabled={pending || poker.paused} onClick={() => void run({ type: 'reject-rebuy', playerId: id })}>{d.reject}</button>
              </li>
            ))}
          </ul>
          {!betweenHands && <p className="poker-note">{d.approveHint}</p>}
        </section>
      )}

      {isHost && poker.joinRequests.length > 0 && (
        <section className="pk-requests" aria-labelledby="pk-requests-title">
          <h2 id="pk-requests-title">{d.requestsTitle}</h2>
          <ul>
            {poker.joinRequests.map((request) => (
              <li key={request.id}>
                <strong>{request.name}</strong>
                <button className="button primary" type="button" disabled={pending || !betweenHands || poker.paused} onClick={() => void run({ type: 'approve-join', playerId: request.id })}>{d.approve}</button>
                <button className="button secondary" type="button" disabled={pending || poker.paused} onClick={() => void run({ type: 'reject-join', playerId: request.id })}>{d.reject}</button>
              </li>
            ))}
          </ul>
          {!betweenHands && <p className="poker-note">{d.approveHint}</p>}
        </section>
      )}

      {isHost && (
        <section className="poker-admin" aria-labelledby="pk-admin-title">
          <h2 id="pk-admin-title">{t.adminTitle}</h2>
          <div className="poker-admin-tools">
            {poker.paused
              ? <button className="poker-tool" type="button" disabled={pending} onClick={() => void run({ type: 'resume' })}><span aria-hidden="true">▶</span> {t.resume}</button>
              : <button className="poker-tool" type="button" disabled={pending} onClick={() => void run({ type: 'pause' })}><span aria-hidden="true">❚❚</span> {t.pause}</button>}
            {hand && !poker.paused && (
              <button className="poker-tool" type="button" onClick={() => openDialog({ kind: 'void' })}><span aria-hidden="true">⊘</span> {t.voidHand}</button>
            )}
            {betweenHands && !poker.paused && (
              <button className="poker-tool" type="button" onClick={() => openDialog({ kind: 'blinds' })}><span aria-hidden="true">◎</span> {t.changeBlinds}</button>
            )}
            <button className="poker-tool is-danger" type="button" onClick={() => openDialog({ kind: 'finish' })}><span aria-hidden="true">■</span> {t.finish}</button>
          </div>
          {!physical && <fieldset className="pk-hints">
            <legend>{d.hintsTitle}</legend>
            {(['live', 'end'] as const).map((key) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={hints[key]}
                  disabled={pending}
                  onChange={(event) => void run({ type: 'set-hand-hints', ...hints, [key]: event.target.checked })}
                />
                {key === 'live' ? d.hintLive : d.hintEnd}
              </label>
            ))}
          </fieldset>}
          <p className="poker-note">{d.absentHint}</p>
          {adminLog}
        </section>
      )}

      {renderDialog()}
    </div>
  )
}
