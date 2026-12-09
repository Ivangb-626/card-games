import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { DigitalRoom } from '../domain/room'
import { subscribeToGame } from '../infrastructure/supabase/gameRepository'
import { loadRoomGameSnapshot, sendRoomGameAction, type RoomGameAction, type RoomGameSnapshot } from '../infrastructure/supabase/roomGameRepository'
import { addBotInSupabase, expelMemberInSupabase, removeBotInSupabase } from '../infrastructure/supabase/roomRepository'
import { useKeepAwake, useSoundOnChange, useTurnAlert, turnNotice } from './gameEffects'
import { defaultGameOptions, type GameOptionValues, type OptionsGame } from '../domain/gameOptions'
import { GameOptionsPicker } from './GameOptionsPicker'
import { HowToPlay, type RulesGame } from './HowToPlay'
import type { Language } from './language'
import { PlayerAvatar } from './PlayerAvatar'
import { ConfirmButton, presenceCopy, ShareRoomLink } from './RoomPresence'
import { RoomReactions } from './RoomReactions'
import { ShareResultButton } from './ShareResultButton'

const REFRESH_MS = 3000

const roomCopy = {
  es: { room: (c: string) => `Sala ${c}`, share: (min: number, max: number) => `Comparte el código para unirse. La sala admite de ${min} a ${max} jugadores.`, players: 'Jugadores', host: 'Anfitrión', you: 'Tú', bot: 'Bot', addBot: 'Añadir bot', removeBot: (n: string) => `Quitar a ${n}`, start: 'Empezar partida', waiting: 'Esperando al anfitrión…', loading: 'Cargando la mesa…', leave: 'Salir de la sala', rematch: 'Revancha', waitRematch: 'El anfitrión puede lanzar una revancha.', error: 'No se pudo completar la jugada.', needPlayers: (n: number) => `Hacen falta al menos ${n} jugadores.`, solo: 'Partida individual: tu progreso se guarda en la sala si cierras o recargas.' },
  en: { room: (c: string) => `Room ${c}`, share: (min: number, max: number) => `Share the code to join. The room takes ${min} to ${max} players.`, players: 'Players', host: 'Host', you: 'You', bot: 'Bot', addBot: 'Add bot', removeBot: (n: string) => `Remove ${n}`, start: 'Start game', waiting: 'Waiting for the host…', loading: 'Loading table…', leave: 'Leave room', rematch: 'Rematch', waitRematch: 'The host can start a rematch.', error: 'The move could not be completed.', needPlayers: (n: number) => `At least ${n} players are needed.`, solo: 'Solo game: your progress is kept in the room if you close or reload.' },
  it: { room: (c: string) => `Stanza ${c}`, share: (min: number, max: number) => `Condividi il codice per entrare. La stanza ammette da ${min} a ${max} giocatori.`, players: 'Giocatori', host: 'Host', you: 'Tu', bot: 'Bot', addBot: 'Aggiungi bot', removeBot: (n: string) => `Togli a ${n}`, start: 'Inizia', waiting: 'In attesa dell’host…', loading: 'Caricamento…', leave: 'Esci', rematch: 'Rivincita', waitRematch: 'L’host può iniziare una rivincita.', error: 'Non è stato possibile fare la giocata.', needPlayers: (n: number) => `Servono almeno ${n} giocatori.`, solo: 'Partita individuale: i progressi restano nella stanza se chiudi o ricarichi.' },
  eu: { room: (c: string) => `${c} gela`, share: (min: number, max: number) => `Partekatu kodea sartzeko. Gelak ${min}etik ${max}ra jokalari onartzen ditu.`, players: 'Jokalariak', host: 'Antolatzailea', you: 'Zu', bot: 'Bota', addBot: 'Gehitu bota', removeBot: (n: string) => `Kendu ${n}`, start: 'Hasi', waiting: 'Antolatzailearen zain…', loading: 'Kargatzen…', leave: 'Irten', rematch: 'Mendekua', waitRematch: 'Antolatzaileak mendekua has dezake.', error: 'Ezin izan da jokaldia egin.', needPlayers: (n: number) => `Gutxienez ${n} jokalari behar dira.`, solo: 'Partida bakarra: zure aurrerapena gelan gordetzen da itxi edo birkargatzen baduzu.' },
} as const

export type RoomTable<V, H> = { view: V; hand: H | undefined; meId: string; label: string; send: (action: RoomGameAction) => void; pending: boolean; actions: ReactNode }

type Props<V, H> = {
  room: DigitalRoom
  memberId: string | null
  language: Language
  onLeave: () => void
  onRoomChange?: (room: DigitalRoom) => void
  signedIn?: boolean
  /** Juego de una sola persona: sin código que compartir ni bots. */
  solo?: boolean
  /** Opciones que el anfitrión elige antes de empezar. */
  optionsGame?: OptionsGame
  /** Nombre de la Edge Function de la partida (`ocho-game`). */
  functionName: string
  rules: RulesGame
  title: Record<Language, string>
  minPlayers: number
  maxPlayers: number
  /** A quién le toca (id del asiento) o `null` si la partida no espera a nadie. */
  turnOf: (view: V) => string | null
  finished: (view: V) => boolean
  /** Cambia con cada jugada: avisa del turno y suena. */
  stamp: (view: V) => string
  result: (view: V) => { subtitle: string; rows: { name: string; value: string; winner: boolean }[] }
  renderTable: (table: RoomTable<V, H>) => ReactNode
}

/** Sala con código de cualquier juego servido por una Edge Function: sala de espera, bots, mesa y revancha. */
export function DigitalGameRoom<V, H>({ room, memberId, language, onLeave, onRoomChange, signedIn = false, solo = false, optionsGame, functionName, rules, title, minPlayers, maxPlayers, turnOf, finished, stamp, result, renderTable }: Props<V, H>) {
  const t = roomCopy[language]; const p = presenceCopy[language]
  const [snapshot, setSnapshot] = useState<RoomGameSnapshot<V, H> | null>(null); const [pending, setPending] = useState(false); const [notice, setNotice] = useState<string | null>(null)
  const [options, setOptions] = useState<GameOptionValues>(() => optionsGame ? defaultGameOptions(optionsGame) : {})
  const isHost = memberId !== null && memberId === room.hostMemberId
  const reload = useCallback(async () => { const next = await loadRoomGameSnapshot<V, H>(room.id, memberId); if (next) setSnapshot((current) => current && current.version > next.version ? current : next) }, [room.id, memberId])
  useEffect(() => { void reload(); const unsubscribe = subscribeToGame(room.id, () => { void reload() }); const timer = window.setInterval(() => { void reload() }, REFRESH_MS); return () => { unsubscribe?.(); window.clearInterval(timer) } }, [reload, room.id])
  const send = async (action: RoomGameAction, quiet = false) => { setPending(!quiet); const response = await sendRoomGameAction(functionName, room.id, action); if (!response.ok && !quiet) setNotice(t.error); if (response.ok) setNotice(null); await reload(); setPending(false) }
  const changeRoom = async (change: () => ReturnType<typeof addBotInSupabase>) => { setPending(true); const response = await change(); if (response.ok) onRoomChange?.(response.room); else setNotice(t.error); setPending(false) }
  const view = snapshot?.view ?? null; const me = memberId ?? ''
  const turn = view ? turnOf(view) : null
  const machineTurn = view !== null && turn !== null && room.members.find((member) => member.id === turn)?.isBot === true && !finished(view)
  const key = view ? stamp(view) : null
  useKeepAwake(view !== null && !finished(view)); useTurnAlert(view && turn === me ? key : null, language, turnNotice(language, `${title[language]} · ${room.code}`)); useSoundOnChange(key, 'discard'); useSoundOnChange(view && finished(view) ? 'finished' : null, 'win')
  useEffect(() => { if (!machineTurn) return; const timer = window.setTimeout(() => { void send({ type: 'bot-step' }, true) }, 700); return () => window.clearTimeout(timer) }, [snapshot?.version, machineTurn])
  if (!view) return <div className="digital-room-panel rs-panel"><p className="eyebrow">02 · {title[language]}</p>{room.status === 'waiting' ? <><h1>{t.room(room.code)}</h1><p>{solo ? t.solo : t.share(minPlayers, maxPlayers)}</p>{!solo && <ShareRoomLink code={room.code} language={language} />}<div className="room-members" aria-label={t.players}>{room.members.map((member) => <article className="room-member" key={member.id}><span className={`connection-dot ${member.connection}`} aria-hidden="true" /><strong className="member-name"><PlayerAvatar name={member.name} avatar={member.avatar} color={member.color} photoUrl={member.avatarUrl} />{member.name}{member.id === memberId ? ` (${t.you})` : ''}</strong>{member.isHost && <span className="host-badge">{t.host}</span>}{member.isBot && <span className="host-badge is-bot">{t.bot}</span>}{member.isBot && isHost && <button className="text-button" type="button" disabled={pending} onClick={() => void changeRoom(() => removeBotInSupabase(room.id, member.id))}>{t.removeBot(member.name)}</button>}{!member.isBot && !member.isHost && isHost && <ConfirmButton label={p.expel(member.name)} question={p.expelBeforeStartConfirm(member.name)} confirmLabel={p.confirmExpel} cancelLabel={p.cancel} disabled={pending} onConfirm={() => void changeRoom(() => expelMemberInSupabase(room.id, member.id))} />}</article>)}</div>{isHost && !solo && room.members.length < maxPlayers && <button className="button secondary" type="button" disabled={pending} onClick={() => void changeRoom(() => addBotInSupabase(room.id))}>+ {t.addBot}</button>}<HowToPlay game={rules} language={language} />{isHost && optionsGame && <GameOptionsPicker game={optionsGame} language={language} value={options} onChange={setOptions} />}{isHost ? <><button className="button primary" type="button" disabled={pending || room.members.length < minPlayers} onClick={() => void send(optionsGame ? { type: 'start-game', options } : { type: 'start-game' })}>{t.start}</button>{room.members.length < minPlayers && <p className="dc-hint">{t.needPlayers(minPlayers)}</p>}</> : <p className="room-status" role="status">{t.waiting}</p>}</> : <p role="status">{t.loading}</p>} {notice && <p className="form-error" role="alert">{notice}</p>}<button className="button secondary dc-leave" type="button" onClick={onLeave}>{t.leave}</button></div>
  const outcome = finished(view) ? result(view) : null
  const actions = <>{notice && <p className="form-error" role="alert">{notice}</p>}{outcome && (isHost ? <button className="button primary" type="button" disabled={pending} onClick={() => void send({ type: 'rematch' })}>{t.rematch}</button> : <p className="dc-hint">{t.waitRematch}</p>)}{outcome && <ShareResultButton language={language} title={`${title[language]} · ${t.room(room.code)}`} subtitle={outcome.subtitle} rows={outcome.rows} />}<button className="button secondary" type="button" onClick={onLeave}>{t.leave}</button></>
  return <><RoomReactions roomId={room.id} memberId={memberId} language={language} signedIn={signedIn} nameOf={(id: string) => room.members.find((member) => member.id === id)?.name ?? '?'} />{renderTable({ view, hand: snapshot?.hand, meId: me, label: t.room(room.code), send: (action) => void send(action), pending, actions })}</>
}
