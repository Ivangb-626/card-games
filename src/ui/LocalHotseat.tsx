import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { EngineContext, GameEngine, MatchSeat } from '../domain/gameEngine'
import type { Profile } from '../domain/profile'
import { defaultGameOptions, type GameOptionValues, type OptionsGame } from '../domain/gameOptions'
import { roomErrors } from './DigitalGameRoom'
import { GameOptionsPicker } from './GameOptionsPicker'
import { HowToPlay, type RulesGame } from './HowToPlay'
import type { Language } from './language'
import { PassDevice } from './LocalTable'
import { PracticeHint } from './PracticeHint'
import { ConfirmButton, presenceCopy } from './RoomPresence'
import { ShareResultButton } from './ShareResultButton'

const context = (): EngineContext => ({ now: Date.now(), random: Math.random })

export const hotseatCopy = {
  es: { people: 'Personas', name: (n: number) => `Nombre de la persona ${n}`, defaultName: (n: number) => `Jugador ${n}`, bot: (n: number) => `Bot ${n}`, add: 'Añadir persona', remove: 'Quitar', bots: 'Bots', start: 'Empezar partida', label: 'Todo en uno', leave: 'Salir de la partida', again: 'Jugar otra vez', mode: 'Todo en uno', winner: 'Gana', and: ' y ' },
  en: { people: 'People', name: (n: number) => `Name of person ${n}`, defaultName: (n: number) => `Player ${n}`, bot: (n: number) => `Bot ${n}`, add: 'Add person', remove: 'Remove', bots: 'Bots', start: 'Start game', label: 'All in one', leave: 'Leave game', again: 'Play again', mode: 'All in one', winner: 'Winner', and: ' and ' },
  it: { people: 'Persone', name: (n: number) => `Nome della persona ${n}`, defaultName: (n: number) => `Giocatore ${n}`, bot: (n: number) => `Bot ${n}`, add: 'Aggiungi persona', remove: 'Togli', bots: 'Bot', start: 'Inizia', label: 'Tutto in uno', leave: 'Esci', again: 'Gioca di nuovo', mode: 'Tutto in uno', winner: 'Vince', and: ' e ' },
  eu: { people: 'Pertsonak', name: (n: number) => `${n}. pertsonaren izena`, defaultName: (n: number) => `${n}. jokalaria`, bot: (n: number) => `${n}. bota`, add: 'Gehitu pertsona', remove: 'Kendu', bots: 'Botak', start: 'Hasi partida', label: 'Dena batean', leave: 'Irten', again: 'Jokatu berriro', mode: 'Dena batean', winner: 'Irabazle', and: ' eta ' },
} as const

export type HotseatTable<V, H, A, S> = { view: V; hand: H | undefined; meId: string; label: string; state: S; act: (action: A) => void; actions: ReactNode; top?: ReactNode }

type Props<S, A, V, H, E extends string, Setup> = {
  engine: GameEngine<S, A, V, H, E, Setup>
  /** Configuración de la partida, si el juego la tiene. */
  setup?: Setup
  /** Juego con opciones sencillas (puntos para ganar…) que se eligen antes de empezar. */
  optionsGame?: OptionsGame
  rules: RulesGame
  title: Record<Language, string>
  intro: Record<Language, string>
  language: Language
  profile: Profile | null
  practice?: { onExit: () => void }
  /** Con un número fijo de jugadores (2 o 4), los bots completan los asientos que faltan. */
  fixedPlayers?: number
  winnersOf: (state: S) => string[]
  hint?: (state: S, playerId: string, language: Language) => string
  renderTable: (table: HotseatTable<V, H, A, S>) => ReactNode
}

/** Partida contra bots o pasando el móvil, para cualquier motor con cartas. */
export function LocalHotseat<S, A, V, H, E extends string, Setup = Record<string, never>>({ engine, setup, optionsGame, rules, title, intro, language, profile, practice, fixedPlayers, winnersOf, hint, renderTable }: Props<S, A, V, H, E, Setup>) {
  const t = hotseatCopy[language]
  const p = presenceCopy[language]
  const [names, setNames] = useState<string[]>([profile?.displayName ?? ''])
  const [botCount, setBotCount] = useState(1)
  const [options, setOptions] = useState<GameOptionValues>(() => optionsGame ? defaultGameOptions(optionsGame) : {})
  const [game, setGame] = useState<{ state: S; humans: string[] } | null>(null)
  const [viewer, setViewer] = useState('')
  const [revealed, setRevealed] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const stateRef = useRef<S | null>(null)
  const bots = fixedPlayers ? Math.max(0, fixedPlayers - names.length) : botCount
  const total = names.length + bots
  const max = fixedPlayers ?? engine.maxPlayers
  useEffect(() => { if (profile?.displayName) setNames((current) => current[0] === '' ? [profile.displayName, ...current.slice(1)] : current) }, [profile?.displayName])
  const start = () => {
    const humans: MatchSeat[] = names.map((name, i) => ({ id: `person-${i + 1}`, name: name.trim() || t.defaultName(i + 1) }))
    const machines: MatchSeat[] = Array.from({ length: bots }, (_, i) => ({ id: `bot-${i + 1}`, name: t.bot(i + 1), bot: true }))
    const result = engine.start([...humans, ...machines], setup ?? (options as Setup), context())
    if (!result.ok) return
    const humanIds = humans.map((seat) => seat.id)
    const first = engine.summary(result.state).turn ?? humanIds[0]
    setGame({ state: result.state, humans: humanIds }); setViewer(humanIds.includes(first) ? first : humanIds[0]); setRevealed(humanIds.length > 1 ? '' : humanIds[0])
  }
  // La partida de prueba empieza sola.
  useEffect(() => { if (practice) start() }, [])
  const act = (playerId: string, action: A) => setGame((current) => { if (!current) return current; const result = engine.apply(current.state, playerId, action, context()); if (!result.ok) { setNotice(roomErrors[language][String(result.error)] ?? String(result.error)); return current } setNotice(null); return { ...current, state: result.state } })
  const state = game?.state ?? null
  stateRef.current = state
  const summary = state ? engine.summary(state) : null
  // Al cambiar el turno a otra persona se pide pasarle el móvil; si sigue jugando la misma, no.
  const lastTurn = useRef('')
  useEffect(() => {
    if (!state || !game || !summary?.turn || summary.status !== 'playing') return
    const turn = summary.turn
    if (game.humans.includes(turn)) { setViewer(turn); if (turn !== lastTurn.current && game.humans.length > 1) setRevealed('') }
    lastTurn.current = turn
  }, [state])
  useEffect(() => {
    if (!state || engine.summary(state).status === 'finished') return
    const move = engine.nextBotMove(state, context(), [])
    if (!move) return
    const timer = window.setTimeout(() => { if ('wait' in move) setGame((current) => current && { ...current }); else act(move.actorId, move.action) }, 'wait' in move ? Math.max(move.wait, 300) : 650)
    return () => window.clearTimeout(timer)
  }, [state])
  if (!game || !state || !summary) {
    if (practice) return null
    return <div className="digital-room-panel rs-panel"><p className="eyebrow">{t.mode} · {title[language]}</p><h1>{title[language]}</h1><p>{intro[language]}</p><HowToPlay game={rules} language={language} /><fieldset className="local-people"><legend>{t.people}</legend>{names.map((name, i) => <div className="player-field" key={i}><label htmlFor={`${rules}-name-${i}`}>{t.name(i + 1)}</label><div><input id={`${rules}-name-${i}`} value={name} placeholder={t.defaultName(i + 1)} onChange={(e) => setNames((current) => current.map((item, p) => p === i ? e.target.value : item))} />{i > 0 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, p) => p !== i))}>{t.remove}</button>}</div></div>)}{names.length < max && <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}>+ {t.add}</button>}</fieldset>{!fixedPlayers && <div className="account-field"><label>{t.bots}</label><div className="rs-stepper"><button className="score-step" type="button" disabled={botCount === 0 || total <= engine.minPlayers} onClick={() => setBotCount(botCount - 1)}>−</button><output>{botCount}</output><button className="score-step" type="button" disabled={total >= max} onClick={() => setBotCount(botCount + 1)}>+</button></div></div>}{optionsGame && <GameOptionsPicker game={optionsGame} language={language} value={options} onChange={setOptions} />}<button className="button primary rs-start" type="button" disabled={total < engine.minPlayers} onClick={start}>{t.start}</button></div>
  }
  const needsPass = game.humans.length > 1 && viewer !== revealed
  const exit = practice ? practice.onExit : () => setGame(null)
  const finished = summary.status === 'finished'
  const winners = finished ? winnersOf(state) : []
  const seatName = (id: string) => summary.players.find((player) => player.id === id)?.name ?? ''
  const actions = <>{notice && <p className="form-error" role="alert">{notice}</p>}{finished && <button className="button primary" type="button" onClick={start}>{t.again}</button>}{finished && <ShareResultButton language={language} title={`${title[language]} · ${t.label}`} subtitle={`${t.winner}: ${winners.map(seatName).join(t.and)}`} rows={summary.players.map((player) => ({ name: player.name, value: String(player.score), winner: winners.includes(player.id) }))} />}{finished ? <button className="button secondary" type="button" onClick={exit}>{t.leave}</button> : <ConfirmButton label={t.leave} question={p.leaveConfirm} confirmLabel={p.confirmLeave} cancelLabel={p.cancel} onConfirm={exit} className="button secondary" />}</>
  const top = practice && hint ? <PracticeHint language={language} resetKey={`${summary.round}-${summary.turn}-${JSON.stringify(engine.publicView(state)).length}`} compute={() => stateRef.current ? hint(stateRef.current, game.humans[0], language) : ''} /> : undefined
  return <>{renderTable({ view: engine.publicView(state), hand: needsPass ? undefined : engine.privateHands(state)[viewer], meId: viewer, label: t.label, state, act: (action) => act(viewer, action), actions, top })}{needsPass && <PassDevice language={language} name={seatName(viewer)} onReveal={() => setRevealed(viewer)} />}</>
}
