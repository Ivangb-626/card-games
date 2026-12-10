import { useCallback, useEffect, useState } from 'react'
import { isMachinePlayer, RATSCREW_MAX_PLAYERS } from '../domain/ratscrew'
import type { DigitalRoom } from '../domain/room'
import type { VariantPresets } from '../domain/variants'
import { subscribeToGame } from '../infrastructure/supabase/gameRepository'
import { loadRatscrewSnapshot, sendRatscrewAction, type RatscrewGameAction, type RatscrewSnapshot } from '../infrastructure/supabase/ratscrewGameRepository'
import {
  addBotInSupabase,
  expelMemberInSupabase,
  removeBotInSupabase,
  setMemberAutoPlayInSupabase,
} from '../infrastructure/supabase/roomRepository'
import type { Language } from './language'
import { HowToPlay } from './HowToPlay'
import { PlayerAvatar } from './PlayerAvatar'
import { claimWaitMs, pileSlappable, ratscrewCopy, RatscrewTable, useRatscrewKeys } from './RatscrewTable'
import { AbsencePanel, absentPlayers, ConfirmButton, presenceCopy, ShareRoomLink } from './RoomPresence'
import { RoomReactions } from './RoomReactions'
import { useKeepAwake, useSoundOnChange } from './gameEffects'
import { ShareResultButton } from './ShareResultButton'
import { useRoomVariants } from './useRoomVariants'
import { HostChoosesRules, VariantsPanel, VariantsSummary } from './VariantsPanel'

const GAME_REFRESH_MS = 3000
/** Pausa antes de que un bot ponga carta, para que se vea cada jugada. */
const BOT_PLAY_MS = 750
const NOTICE_MS = 1800

const copy = {
  es: {
    room: (code: string) => `Sala ${code}`,
    shareCode: 'Comparte este código para que se unan. La partida admite de 2 a 6 jugadores; solo se entra antes de empezar.',
    players: 'Jugadores en la sala',
    host: 'Anfitrión',
    you: 'Tú',
    bot: 'Bot',
    addBot: 'Añadir bot',
    removeBot: (name: string) => `Quitar a ${name}`,
    botHint: 'Los bots ponen carta en su turno y golpean con algo de retraso: si estás atento, les ganas.',
    needPlayers: 'Hacen falta al menos 2 jugadores (pueden ser bots).',
    start: 'Empezar partida',
    waitingHost: 'Esperando a que el anfitrión empiece la partida…',
    loading: 'Cargando la mesa…',
    leave: 'Salir de la sala',
    rematch: 'Revancha',
    rematchWait: 'Si el anfitrión quiere, lanzará aquí la revancha con los mismos jugadores.',
    keys: 'Teclado: Enter pone carta y espacio golpea.',
    errors: {
      'not-your-turn': 'No es tu turno.',
      'too-late': 'Tarde: el montón ya había cambiado.',
      'version-conflict': 'Tarde: el montón ya había cambiado.',
      'too-early': 'Todavía no se puede recoger el montón.',
      eliminated: 'Estás fuera de la partida.',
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
    shareCode: 'Share this code so others can join. The game takes 2 to 6 players; you can only join before it starts.',
    players: 'Players in the room',
    host: 'Host',
    you: 'You',
    bot: 'Bot',
    addBot: 'Add bot',
    removeBot: (name: string) => `Remove ${name}`,
    botHint: 'Bots play on their turn and slap a little late: if you pay attention, you beat them.',
    needPlayers: 'At least 2 players are needed (bots count).',
    start: 'Start game',
    waitingHost: 'Waiting for the host to start the game…',
    loading: 'Loading the table…',
    leave: 'Leave room',
    rematch: 'Rematch',
    rematchWait: 'If the host wants, they will start a rematch here with the same players.',
    keys: 'Keyboard: Enter plays a card and space slaps.',
    errors: {
      'not-your-turn': "It's not your turn.",
      'too-late': 'Too late: the pile had already changed.',
      'version-conflict': 'Too late: the pile had already changed.',
      'too-early': 'The pile cannot be collected yet.',
      eliminated: 'You are out of the game.',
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
    shareCode: 'Condividi questo codice perché entrino. La partita ammette da 2 a 6 giocatori; si entra solo prima di iniziare.',
    players: 'Giocatori della stanza',
    host: 'Host',
    you: 'Tu',
    bot: 'Bot',
    addBot: 'Aggiungi bot',
    removeBot: (name: string) => `Togli ${name}`,
    botHint: 'I bot mettono carta al loro turno e schiaffeggiano con un po’ di ritardo: se stai attento, li batti.',
    needPlayers: 'Servono almeno 2 giocatori (i bot contano).',
    start: 'Inizia la partita',
    waitingHost: 'In attesa che l’host inizi la partita…',
    loading: 'Carico il tavolo…',
    leave: 'Esci dalla stanza',
    rematch: 'Rivincita',
    rematchWait: 'Se l’host vuole, lancerà qui la rivincita con gli stessi giocatori.',
    keys: 'Tastiera: Invio mette carta e spazio schiaffeggia.',
    errors: {
      'not-your-turn': 'Non è il tuo turno.',
      'too-late': 'Tardi: il mazzo era già cambiato.',
      'version-conflict': 'Tardi: il mazzo era già cambiato.',
      'too-early': 'Il mazzo non si può ancora raccogliere.',
      eliminated: 'Sei fuori dalla partita.',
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
    shareCode: 'Partekatu kode hau besteak sar daitezen. Partidak 2tik 6ra jokalari onartzen ditu; hasi aurretik bakarrik sar daiteke.',
    players: 'Gelako jokalariak',
    host: 'Antolatzailea',
    you: 'Zu',
    bot: 'Bota',
    addBot: 'Gehitu bota',
    removeBot: (name: string) => `Kendu ${name}`,
    botHint: 'Botek beren txandan jartzen dute karta eta kolpea apur bat berandu ematen dute: adi bazaude, irabazten diezu.',
    needPlayers: 'Gutxienez 2 jokalari behar dira (botak ere kontatzen dira).',
    start: 'Hasi partida',
    waitingHost: 'Antolatzaileak partida hastearen zain…',
    loading: 'Mahaia kargatzen…',
    leave: 'Irten gelatik',
    rematch: 'Mendekua',
    rematchWait: 'Antolatzaileak nahi badu, mendekua hemen bertan abiaraziko du jokalari berberekin.',
    keys: 'Teklatua: Enter-ek karta jartzen du eta zuriuneak kolpea ematen du.',
    errors: {
      'not-your-turn': 'Ez da zure txanda.',
      'too-late': 'Berandu: pila aldatuta zegoen jada.',
      'version-conflict': 'Berandu: pila aldatuta zegoen jada.',
      'too-early': 'Oraindik ezin da pila jaso.',
      eliminated: 'Partidatik kanpo zaude.',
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

export function DigitalRatscrewRoom({ room, memberId, language, onLeave, onRoomChange, variantPresets = null, onVariantPresetsChange, signedIn = false }: Props) {
  const t = copy[language]
  const r = ratscrewCopy[language]
  const p = presenceCopy[language]
  const [snapshot, setSnapshot] = useState<RatscrewSnapshot | null>(null)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const isHost = memberId !== null && memberId === room.hostMemberId
  // Reglas que elige el anfitrión en la sala de espera; los demás las ven en directo.
  const { variants, setVariants, roomVariants } = useRoomVariants('ratscrew', room, isHost, false, variantPresets, onRoomChange)

  const reload = useCallback(async () => {
    const next = await loadRatscrewSnapshot(room.id)
    if (next) setSnapshot((current) => current && current.version > next.version ? current : next)
  }, [room.id])

  useEffect(() => {
    void reload()
    const unsubscribe = subscribeToGame(room.id, () => { void reload() })
    const interval = window.setInterval(() => { void reload() }, GAME_REFRESH_MS)
    return () => {
      unsubscribe?.()
      window.clearInterval(interval)
    }
  }, [reload, room.id, room.status])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Golpes y jugadas rápidas: no bloquean los botones mientras esperan respuesta.
  const send = async (action: RatscrewGameAction, quiet = false) => {
    const result = await sendRatscrewAction(room.id, action)
    if (!result.ok && !quiet) setNotice(t.errors[result.error] ?? t.errors.default)
    await reload()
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
  // Efectos de juego: pantalla encendida y sonidos de la mesa (sin aviso de turno: va por reflejos).
  useKeepAwake(view !== null && view.phase !== 'finished')
  const event = view?.lastEvent ?? null
  useSoundOnChange(view?.moves ?? null, !event ? null : event.type === 'play' ? 'discard' : event.type === 'slap' ? (event.valid ? 'slap' : null) : 'chips')
  useSoundOnChange(view?.phase === 'finished' ? 'finished' : null, 'win')
  const inGame = view !== null && view.phase !== 'finished'
  const absent = inGame ? absentPlayers(room.members, view.players.filter((player) => !view.eliminated.includes(player.id)).map((player) => player.id), memberId) : []
  const autoPlayed = room.members.filter((member) => member.autoPlay && !member.expelled && view?.players.some((player) => player.id === member.id))

  // La máquina (bots y ausentes por los que juega) y la recogida del montón: cualquier cliente lo pide al servidor
  // en el momento oportuno; si varios lo piden, solo cuenta uno.
  useEffect(() => {
    if (!view || view.phase === 'finished' || absent.length > 0) return
    const machineView = { players: view.players, autoPlay: autoPlayed.map((member) => member.id) }
    let delay: number | null = null
    let action: RatscrewGameAction | null = null
    if (view.botSlapAt !== null) {
      delay = Math.max(0, view.botSlapAt - (view.updatedAt ?? view.botSlapAt)) + 50
      action = { type: 'bot-step' }
    } else if (view.phase === 'claim') {
      delay = (claimWaitMs(view) ?? 0) + 80
      action = { type: 'collect' }
    } else if (view.phase === 'playing' && isMachinePlayer(machineView, view.activePlayerId)) {
      delay = BOT_PLAY_MS
      action = { type: 'bot-step' }
    }
    if (delay === null || !action) return
    const chosen = action
    const timer = window.setTimeout(() => { void send(chosen, true) }, delay + Math.random() * 120)
    return () => window.clearTimeout(timer)
  }, [snapshot?.version, absent.length, autoPlayed.length])

  const me = memberId ?? ''
  const playing = view?.players.some((player) => player.id === me) ?? false
  const out = view?.eliminated.includes(me) ?? false
  const myTurn = view?.phase === 'playing' && view.activePlayerId === me
  const play = () => { if (myTurn) void send({ type: 'play' }) }
  const slap = () => { if (view && playing && !out) void send({ type: 'slap', moves: view.moves }) }
  useRatscrewKeys([{ play: 'enter', slap: ' ', onPlay: play, onSlap: slap }], inGame && playing)

  if (!view) {
    return (
      <div className="digital-room-panel rs-panel">
        <p className="eyebrow">02 · {r.title}</p>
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
            {isHost && room.members.length < RATSCREW_MAX_PLAYERS && (
              <div className="room-bots">
                <button className="button secondary" type="button" disabled={pending} onClick={() => void changeRoom(() => addBotInSupabase(room.id))}>
                  <span aria-hidden="true">+</span> {t.addBot}
                </button>
                <p className="dc-hint">{t.botHint}</p>
              </div>
            )}
            <HowToPlay game="ratscrew" language={language} />
            {isHost ? (
              <>
                <VariantsPanel game="ratscrew" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
                {room.members.length < 2 && <p className="dc-hint">{t.needPlayers}</p>}
                <button className="button primary" type="button" disabled={pending || room.members.length < 2} onClick={() => { setPending(true); void send({ type: 'start-game', variants }).finally(() => setPending(false)) }}>{t.start}</button>
              </>
            ) : (
              <>
                <VariantsSummary game="ratscrew" variants={roomVariants} language={language} />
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

  const slappable = pileSlappable(view)
  const seats = view.players.map((player) => {
    const member = room.members.find((candidate) => candidate.id === player.id)
    return { id: player.id, name: member?.name ?? player.name, avatar: member?.avatar, color: member?.color, avatarUrl: member?.avatarUrl }
  })

  return (
    <div className="digital-room-panel rs-panel">
      <div className="dc-heading">
        <div>
          <p className="eyebrow">{r.title} · {t.room(room.code)}</p>
          {view.variants && <VariantsSummary game="ratscrew" variants={view.variants} language={language} />}
        </div>
        <button className="button secondary" type="button" onClick={onLeave}>{t.leave}</button>
      </div>
      <RoomReactions roomId={room.id} memberId={memberId} language={language} signedIn={signedIn} nameOf={(id: string) => room.members.find((member) => member.id === id)?.name ?? '?'} />
      <AbsencePanel
        language={language}
        absent={absent}
        autoPlayed={autoPlayed}
        isHost={isHost}
        pending={pending}
        onAutoPlay={(targetId, on) => void changeRoom(() => setMemberAutoPlayInSupabase(room.id, targetId, on))}
        onExpel={(targetId) => void send({ type: 'expel', playerId: targetId })}
      />
      <RatscrewTable
        view={view}
        seats={seats}
        language={language}
        meIds={playing ? [me] : []}
        notice={notice}
        onSlapPile={playing && !out ? slap : undefined}
        controls={playing && (
          <div className="rs-player-controls">
            <button className={`button ${slappable ? 'secondary' : 'primary'} rs-play`} type="button" disabled={!myTurn || out} onClick={play}>{r.play}</button>
            <button className={`button ${slappable ? 'primary' : 'secondary'} rs-slap`} type="button" disabled={out || view.pile.length === 0} onPointerDown={(event) => { event.preventDefault(); slap() }} onClick={(event) => { if (event.detail === 0) slap() }}>{r.slap}</button>
            <small className="rs-keys">{t.keys}</small>
          </div>
        )}
      />
      {view.phase === 'finished' && (
        <div className="dc-actions">
          {isHost
            ? <button className="button primary" type="button" disabled={pending} onClick={() => { setPending(true); void send({ type: 'rematch' }).finally(() => setPending(false)) }}>{t.rematch}</button>
            : <p className="dc-hint">{t.rematchWait}</p>}
          <ShareResultButton
            language={language}
            title={`${r.title} · ${t.room(room.code)}`}
            subtitle={view.winnerId ? r.winner(view.players.find((player) => player.id === view.winnerId)?.name ?? '?') : r.title}
            rows={view.players.map((player) => ({ name: player.name, value: r.cards(view.counts[player.id] ?? 0), winner: player.id === view.winnerId })).sort((first, second) => Number(second.winner) - Number(first.winner))}
          />
        </div>
      )}
    </div>
  )
}
