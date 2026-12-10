import { useCallback, useEffect, useState } from 'react'
import { CINQUILLO_MAX_PLAYERS, CINQUILLO_MIN_PLAYERS } from '../domain/cinquillo'
import type { DigitalRoom } from '../domain/room'
import type { VariantPresets } from '../domain/variants'
import { loadCinquilloSnapshot, sendCinquilloAction, type CinquilloGameAction, type CinquilloSnapshot } from '../infrastructure/supabase/cinquilloGameRepository'
import { subscribeToGame } from '../infrastructure/supabase/gameRepository'
import {
  addBotInSupabase,
  expelMemberInSupabase,
  removeBotInSupabase,
  setMemberAutoPlayInSupabase,
} from '../infrastructure/supabase/roomRepository'
import { cinquilloCopy, CinquilloTable } from './CinquilloTable'
import { turnNotice, useKeepAwake, useSoundOnChange, useTurnAlert } from './gameEffects'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { PlayerAvatar } from './PlayerAvatar'
import { AbsencePanel, absentPlayers, ConfirmButton, presenceCopy, ShareRoomLink } from './RoomPresence'
import { RoomReactions } from './RoomReactions'
import { ShareResultButton } from './ShareResultButton'
import { useTurnCountdown } from './TurnCountdown'
import { useRoomVariants } from './useRoomVariants'
import { HostChoosesRules, VariantsPanel, VariantsSummary } from './VariantsPanel'

const GAME_REFRESH_MS = 3000
/** Pausa antes de que juegue la máquina, para que se vea cada carta. */
const BOT_PLAY_MS = 900

const copy = {
  es: {
    room: (code: string) => `Sala ${code}`,
    shareCode: 'Comparte este código para que se unan. La partida admite de 3 a 6 jugadores; solo se entra antes de empezar.',
    players: 'Jugadores en la sala',
    host: 'Anfitrión',
    you: 'Tú',
    bot: 'Bot',
    addBot: 'Añadir bot',
    removeBot: (name: string) => `Quitar a ${name}`,
    botHint: 'Los bots juegan con las mismas reglas y sin ver las cartas de nadie.',
    needPlayers: 'Hacen falta al menos 3 jugadores (pueden ser bots).',
    start: 'Empezar partida',
    waitingHost: 'Esperando a que el anfitrión empiece la partida…',
    loading: 'Cargando la mesa…',
    leave: 'Salir de la sala',
    rematch: 'Revancha',
    rematchWait: 'Si el anfitrión quiere, lanzará aquí la revancha con los mismos jugadores.',
    errors: {
      'not-your-turn': 'No es tu turno.',
      'cannot-play-card': 'Esa carta no se puede poner todavía.',
      'must-play': 'Tienes una carta que poner: no puedes pasar.',
      'version-conflict': 'La mesa ha cambiado mientras jugabas. Vuelve a intentarlo.',
      paused: 'La partida está en pausa hasta que vuelva quien falta.',
      'not-host': 'Solo el anfitrión puede hacer eso.',
      'room-full': 'La sala está llena.',
      'game-started': 'La partida ya ha empezado.',
      network: 'Sin conexión a internet: la jugada no se ha enviado. Se volverá a ver la mesa al recuperar la conexión.',
      default: 'No se pudo completar la jugada.',
    } as Record<string, string>,
  },
  en: {
    room: (code: string) => `Room ${code}`,
    shareCode: 'Share this code so others can join. The game takes 3 to 6 players; you can only join before it starts.',
    players: 'Players in the room',
    host: 'Host',
    you: 'You',
    bot: 'Bot',
    addBot: 'Add bot',
    removeBot: (name: string) => `Remove ${name}`,
    botHint: 'Bots play by the same rules without seeing anyone’s cards.',
    needPlayers: 'At least 3 players are needed (bots count).',
    start: 'Start game',
    waitingHost: 'Waiting for the host to start the game…',
    loading: 'Loading the table…',
    leave: 'Leave room',
    rematch: 'Rematch',
    rematchWait: 'If the host wants, they will start a rematch here with the same players.',
    errors: {
      'not-your-turn': "It's not your turn.",
      'cannot-play-card': 'That card cannot be placed yet.',
      'must-play': 'You have a card to place: you cannot pass.',
      'version-conflict': 'The table changed while you were playing. Try again.',
      paused: 'The game is paused until whoever is missing comes back.',
      'not-host': 'Only the host can do that.',
      'room-full': 'The room is full.',
      'game-started': 'The game has already started.',
      network: 'No internet connection: the move was not sent. The table comes back when the connection returns.',
      default: 'The move could not be completed.',
    } as Record<string, string>,
  },
  it: {
    room: (code: string) => `Stanza ${code}`,
    shareCode: 'Condividi questo codice perché entrino. La partita ammette da 3 a 6 giocatori; si entra solo prima di iniziare.',
    players: 'Giocatori della stanza',
    host: 'Host',
    you: 'Tu',
    bot: 'Bot',
    addBot: 'Aggiungi bot',
    removeBot: (name: string) => `Togli ${name}`,
    botHint: 'I bot giocano con le stesse regole e senza vedere le carte di nessuno.',
    needPlayers: 'Servono almeno 3 giocatori (i bot contano).',
    start: 'Inizia la partita',
    waitingHost: 'In attesa che l’host inizi la partita…',
    loading: 'Carico il tavolo…',
    leave: 'Esci dalla stanza',
    rematch: 'Rivincita',
    rematchWait: 'Se l’host vuole, lancerà qui la rivincita con gli stessi giocatori.',
    errors: {
      'not-your-turn': 'Non è il tuo turno.',
      'cannot-play-card': 'Quella carta non si può ancora mettere.',
      'must-play': 'Hai una carta da mettere: non puoi passare.',
      'version-conflict': 'Il tavolo è cambiato mentre giocavi. Riprova.',
      paused: 'La partita è in pausa finché non torna chi manca.',
      'not-host': 'Solo l’host può farlo.',
      'room-full': 'La stanza è piena.',
      'game-started': 'La partita è già iniziata.',
      network: 'Nessuna connessione a internet: la giocata non è stata inviata. Il tavolo torna quando torna la connessione.',
      default: 'Non è stato possibile fare la giocata.',
    } as Record<string, string>,
  },
  eu: {
    room: (code: string) => `${code} gela`,
    shareCode: 'Partekatu kode hau besteak sar daitezen. Partidak 3tik 6ra jokalari onartzen ditu; hasi aurretik bakarrik sar daiteke.',
    players: 'Gelako jokalariak',
    host: 'Antolatzailea',
    you: 'Zu',
    bot: 'Bota',
    addBot: 'Gehitu bota',
    removeBot: (name: string) => `Kendu ${name}`,
    botHint: 'Botek arau berberekin jokatzen dute, inoren kartak ikusi gabe.',
    needPlayers: 'Gutxienez 3 jokalari behar dira (botak ere kontatzen dira).',
    start: 'Hasi partida',
    waitingHost: 'Antolatzaileak partida hastearen zain…',
    loading: 'Mahaia kargatzen…',
    leave: 'Irten gelatik',
    rematch: 'Mendekua',
    rematchWait: 'Antolatzaileak nahi badu, mendekua hemen bertan abiaraziko du jokalari berberekin.',
    errors: {
      'not-your-turn': 'Ez da zure txanda.',
      'cannot-play-card': 'Karta hori ezin da oraindik jarri.',
      'must-play': 'Jartzeko karta bat duzu: ezin duzu pasatu.',
      'version-conflict': 'Mahaia aldatu da jokatzen ari zinen bitartean. Saiatu berriro.',
      paused: 'Partida etenda dago falta dena itzuli arte.',
      'not-host': 'Antolatzaileak bakarrik egin dezake hori.',
      'room-full': 'Gela beteta dago.',
      'game-started': 'Partida hasita dago jada.',
      network: 'Ez dago Interneteko konexiorik: jokaldia ez da bidali. Mahaia konexioa itzultzean itzuliko da.',
      default: 'Ezin izan da jokaldia egin.',
    } as Record<string, string>,
  },
} as const

type Props = {
  room: DigitalRoom
  memberId: string | null
  language: Language
  onLeave: () => void
  /** La sala actualizada tras añadir o quitar un bot, sin esperar al aviso de Realtime. */
  onRoomChange?: (room: DigitalRoom) => void
  /** Combinaciones de reglas guardadas del anfitrión; `null` sin la sesión iniciada. */
  variantPresets?: VariantPresets | null
  onVariantPresetsChange?: (presets: VariantPresets) => void
  /** Con la sesión iniciada hay más reacciones rápidas. */
  signedIn?: boolean
}

export function DigitalCinquilloRoom({ room, memberId, language, onLeave, onRoomChange, variantPresets = null, onVariantPresetsChange, signedIn = false }: Props) {
  const t = copy[language]
  const b = cinquilloCopy[language]
  const p = presenceCopy[language]
  const [snapshot, setSnapshot] = useState<CinquilloSnapshot | null>(null)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const isHost = memberId !== null && memberId === room.hostMemberId
  // Reglas que elige el anfitrión en la sala de espera; los demás las ven en directo.
  const { variants, setVariants, roomVariants } = useRoomVariants('cinquillo', room, isHost, false, variantPresets, onRoomChange)

  const reload = useCallback(async () => {
    const next = await loadCinquilloSnapshot(room.id, memberId)
    if (next) setSnapshot((current) => current && current.version > next.version ? current : next)
  }, [room.id, memberId])

  useEffect(() => {
    void reload()
    const unsubscribe = subscribeToGame(room.id, () => { void reload() })
    const interval = window.setInterval(() => { void reload() }, GAME_REFRESH_MS)
    return () => {
      unsubscribe?.()
      window.clearInterval(interval)
    }
  }, [reload, room.id, room.status])

  const send = async (action: CinquilloGameAction, quiet = false) => {
    setPending(!quiet)
    const result = await sendCinquilloAction(room.id, action)
    if (!result.ok && !quiet) setNotice(t.errors[result.error] ?? t.errors.default)
    if (result.ok) setNotice(null)
    await reload()
    setPending(false)
    return result.ok
  }

  const changeRoom = async (change: () => ReturnType<typeof addBotInSupabase>) => {
    setPending(true)
    const result = await change()
    if (result.ok) onRoomChange?.(result.room)
    else setNotice(t.errors[result.error] ?? t.errors.default)
    setPending(false)
  }

  const view = snapshot?.view ?? null
  const me = memberId ?? ''
  const inGame = view !== null && view.phase === 'playing'
  const absent = inGame ? absentPlayers(room.members, view.seats.map((seat) => seat.id), memberId) : []
  const autoPlayed = room.members.filter((member) => member.autoPlay && !member.expelled && view?.seats.some((seat) => seat.id === member.id))
  const machineTurn = inGame && (view.seats.find((seat) => seat.id === view.activePlayerId)?.bot === true || autoPlayed.some((member) => member.id === view.activePlayerId))

  // Efectos de juego: pantalla encendida, aviso de turno y sonidos de la mesa.
  useKeepAwake(view !== null && view.phase !== 'finished')
  const myTurnKey = inGame && view.activePlayerId === me ? `${view.hand}-${view.handCounts[me] ?? 0}` : null
  useTurnAlert(myTurnKey, language, turnNotice(language, `${b.title} · ${room.code}`))
  useSoundOnChange(view?.lastMove?.card ? `${view.hand}-${view.lastMove.card.id}` : null, 'discard')
  useSoundOnChange(view?.phase === 'finished' ? 'finished' : null, 'win')
  // Temporizador de turno: al agotarse, se pide al servidor que juegue la máquina ese turno.
  const countdown = useTurnCountdown(inGame ? view.turnStartedAt ?? null : null, view?.variants.turnTimer ?? 0, () => { void send({ type: 'bot-step' }, true) })

  // La máquina (bots y ausentes por los que juega): cualquier cliente lo pide al servidor; si varios lo piden, cuenta uno.
  useEffect(() => {
    if (!view || !machineTurn || absent.length > 0) return
    const timer = window.setTimeout(() => { void send({ type: 'bot-step' }, true) }, BOT_PLAY_MS + Math.random() * 120)
    return () => window.clearTimeout(timer)
  }, [snapshot?.version, machineTurn, absent.length])

  if (!view) {
    return (
      <div className="digital-room-panel rs-panel">
        <p className="eyebrow">02 · {b.title}</p>
        {room.status === 'waiting' ? (
          <>
            <h1>{t.room(room.code)}</h1>
            <p>{t.shareCode}</p>
            <ShareRoomLink code={room.code} language={language} />
            <div className="room-members" aria-label={t.players}>
              {room.members.map((member) => (
                <article className="room-member" key={member.id}>
                  <span className={`connection-dot ${member.connection}`} aria-hidden="true" />
                  <strong className="member-name"><PlayerAvatar name={member.name} avatar={member.avatar} color={member.color} photoUrl={member.avatarUrl} />{member.name}{member.id === memberId ? ` (${t.you})` : ''}</strong>
                  {member.isHost && <span className="host-badge">{t.host}</span>}
                  {member.isBot && <span className="host-badge is-bot">{t.bot}</span>}
                  {member.isBot && isHost && (
                    <button className="text-button" type="button" disabled={pending} onClick={() => void changeRoom(() => removeBotInSupabase(room.id, member.id))}>{t.removeBot(member.name)}</button>
                  )}
                  {!member.isBot && !member.isHost && isHost && (
                    <ConfirmButton
                      label={p.expel(member.name)}
                      question={p.expelBeforeStartConfirm(member.name)}
                      confirmLabel={p.confirmExpel}
                      cancelLabel={p.cancel}
                      disabled={pending}
                      onConfirm={() => void changeRoom(() => expelMemberInSupabase(room.id, member.id))}
                    />
                  )}
                </article>
              ))}
            </div>
            {isHost && room.members.length < CINQUILLO_MAX_PLAYERS && (
              <div className="room-bots">
                <button className="button secondary" type="button" disabled={pending} onClick={() => void changeRoom(() => addBotInSupabase(room.id))}>
                  <span aria-hidden="true">+</span> {t.addBot}
                </button>
                <p className="dc-hint">{t.botHint}</p>
              </div>
            )}
            <HowToPlay game="cinquillo" language={language} />
            {isHost ? (
              <>
                <VariantsPanel game="cinquillo" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
                {room.members.length < CINQUILLO_MIN_PLAYERS && <p className="dc-hint">{t.needPlayers}</p>}
                <button className="button primary" type="button" disabled={pending || room.members.length < CINQUILLO_MIN_PLAYERS} onClick={() => void send({ type: 'start-game', variants })}>{t.start}</button>
              </>
            ) : (
              <>
                <VariantsSummary game="cinquillo" variants={roomVariants} language={language} />
                <HostChoosesRules language={language} />
                <p className="room-status" role="status">{t.waitingHost}</p>
              </>
            )}
          </>
        ) : <p role="status">{t.loading}</p>}
        {notice && <p className="form-error" role="alert">{notice}</p>}
        <button className="button secondary dc-leave" type="button" onClick={onLeave}>{t.leave}</button>
      </div>
    )
  }

  const playing = view.seats.some((seat) => seat.id === me)
  return (
    <>
      <RoomReactions roomId={room.id} memberId={memberId} language={language} signedIn={signedIn} nameOf={(id: string) => room.members.find((member) => member.id === id)?.name ?? '?'} />
      <CinquilloTable
        view={view}
        hand={playing ? snapshot?.hand ?? [] : []}
        meId={me}
        language={language}
        pending={pending}
        countdown={countdown}
        label={t.room(room.code)}
        onPlay={(cardId) => void send({ type: 'play', cardId })}
        onPass={() => void send({ type: 'pass' })}
        onNextHand={() => void send({ type: 'next-hand' })}
        top={(
          <>
            <AbsencePanel
              language={language}
              absent={absent}
              autoPlayed={autoPlayed}
              isHost={isHost}
              pending={pending}
              onAutoPlay={(targetId, on) => void changeRoom(() => setMemberAutoPlayInSupabase(room.id, targetId, on))}
              onExpel={(targetId) => void send({ type: 'expel', playerId: targetId })}
            />
            {notice && <p className="form-error" role="alert">{notice}</p>}
          </>
        )}
        actions={(
          <>
            {view.phase === 'finished' && (isHost
              ? <button className="button primary" type="button" disabled={pending} onClick={() => void send({ type: 'rematch' })}>{t.rematch}</button>
              : <p className="dc-hint">{t.rematchWait}</p>)}
            {view.phase === 'finished' && view.winner !== null && (
              <ShareResultButton
                language={language}
                title={`${b.title} · ${t.room(room.code)}`}
                subtitle={b.winner(view.seats.find((seat) => seat.id === view.winner)?.name ?? '')}
                rows={view.seats.map((seat) => ({ name: seat.name, value: String(view.scores[seat.id]), winner: seat.id === view.winner }))}
              />
            )}
            <ConfirmButton label={t.leave} question={p.leaveConfirm} confirmLabel={p.confirmLeave} cancelLabel={p.cancel} onConfirm={onLeave} className="button secondary" />
          </>
        )}
      />
    </>
  )
}
