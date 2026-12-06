import { useEffect, useMemo, useRef, useState } from 'react'
import { nextChinchonBotAction } from '../domain/chinchonBot'
import {
  applyDigitalAction,
  DIGITAL_MAX_PLAYERS,
  DIGITAL_MIN_PLAYERS,
  publicView,
  startDigitalGame,
  type DigitalChinchonState,
  type DigitalSeat,
} from '../domain/digitalChinchon'
import type { Profile } from '../domain/profile'
import type { GameAction, GameSnapshot, GameSource } from '../infrastructure/supabase/gameRepository'
import { DigitalChinchonRoom } from './DigitalChinchonRoom'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { createLocalStore, localRoom, PassDevice, useLocalStore, type LocalSeat, type LocalStore } from './LocalTable'

const copy = {
  es: {
    eyebrow: 'Mesa de bolsillo · Chinchón',
    title: 'Chinchón en este dispositivo',
    intro: 'De 2 a 4 jugadores en un solo móvil: pasáoslo en cada turno (nadie ve las cartas de otro) o jugad contra bots.',
    people: 'Personas',
    name: (number: number) => `Nombre de la persona ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Añadir persona',
    remove: 'Quitar',
    bots: 'Bots',
    total: (count: number) => `${count} jugadores en total (de ${DIGITAL_MIN_PLAYERS} a ${DIGITAL_MAX_PLAYERS}).`,
    start: 'Empezar partida',
    label: 'Mesa de bolsillo',
    leave: 'Salir de la partida',
  },
  en: {
    eyebrow: 'Pocket table · Chinchón',
    title: 'Chinchón on this device',
    intro: '2 to 4 players on one phone: pass it around each turn (nobody sees anyone else’s cards) or play against bots.',
    people: 'People',
    name: (number: number) => `Name of person ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Add person',
    remove: 'Remove',
    bots: 'Bots',
    total: (count: number) => `${count} players in total (${DIGITAL_MIN_PLAYERS} to ${DIGITAL_MAX_PLAYERS}).`,
    start: 'Start game',
    label: 'Pocket table',
    leave: 'Leave the game',
  },
} as const

type Game = { store: LocalStore<DigitalChinchonState>; seats: LocalSeat[]; humans: string[] }

/** Quién tiene el móvil: la persona a la que le toca o la primera que tiene que ligar; entre rondas, quien empezó. */
function chinchonViewer(state: DigitalChinchonState, humans: string[], previous: string): string {
  if (state.phase === 'playing') return humans.includes(state.activePlayerId) ? state.activePlayerId : previous
  if (state.phase === 'laying-off' && state.closing) {
    const closing = state.closing
    return state.turnOrder.find((id) => humans.includes(id) && id !== closing.closerId && !closing.ready.includes(id)) ?? previous
  }
  return humans[0]
}

type Props = {
  language: Language
  /** Con la sesión iniciada, la persona 1 es el perfil (nombre, avatar y foto). */
  profile: Profile | null
}

export function LocalChinchon({ language, profile }: Props) {
  const t = copy[language]
  const [names, setNames] = useState<string[]>([profile?.displayName ?? ''])
  const [bots, setBots] = useState(1)
  const [game, setGame] = useState<Game | null>(null)
  const [viewer, setViewer] = useState('')
  const [revealed, setRevealed] = useState('')
  const total = names.length + bots

  useEffect(() => {
    if (profile?.displayName) setNames((current) => current[0] === '' ? [profile.displayName, ...current.slice(1)] : current)
  }, [profile?.displayName])

  // Las jugadas se envían en nombre de quien tiene el móvil en ese momento.
  const viewerRef = useRef('')
  viewerRef.current = viewer

  const state = useLocalStore(game?.store ?? null)
  // Con cada jugada, el móvil pasa a quien tiene que actuar.
  useEffect(() => {
    if (!game || !state) return
    setViewer((current) => chinchonViewer(state, game.humans, current || game.humans[0]))
  }, [state, game])

  const source = useMemo<GameSource<GameAction, GameSnapshot> | undefined>(() => {
    if (!game) return undefined
    const { store } = game
    return {
      load: async (memberId) => {
        const current = store.get()
        return { view: publicView(current), hand: current.hands[memberId] ?? [], version: store.version() }
      },
      send: async (action) => {
        const current = store.get()
        if (action.type === 'start-game' || action.type === 'join-game') return { ok: true }
        if (action.type === 'bot-step') {
          const move = nextChinchonBotAction(current)
          if (!move) return { ok: true }
          const played = applyDigitalAction(current, move.botId, move.action)
          if (played.ok) store.set(played.state)
          return played.ok ? { ok: true } : { ok: false, error: played.error }
        }
        const result = applyDigitalAction(current, viewerRef.current, action)
        if (!result.ok) return { ok: false, error: result.error }
        store.set(result.state)
        return { ok: true }
      },
      subscribe: (onChange) => store.subscribe(onChange),
    }
  }, [game])

  const start = () => {
    const humans: LocalSeat[] = names.map((name, index) => ({
      id: `person-${index + 1}`,
      name: name.trim() || t.defaultName(index + 1),
      ...(index === 0 && profile ? { avatar: profile.avatar, color: profile.color, avatarUrl: profile.photoUrl ?? null } : {}),
    }))
    const machines: LocalSeat[] = Array.from({ length: bots }, (_, index) => ({ id: `bot-${index + 1}`, name: t.botName(index + 1), bot: true }))
    const seats = [...humans, ...machines]
    const digitalSeats: DigitalSeat[] = seats.map((seat) => seat.bot ? { id: seat.id, name: seat.name, bot: true } : { id: seat.id, name: seat.name })
    const started = startDigitalGame(digitalSeats, humans[0].id)
    if (!started.ok) return
    setGame({ store: createLocalStore(started.state), seats, humans: humans.map((seat) => seat.id) })
    setViewer(humans[0].id)
    setRevealed(humans[0].id)
  }

  if (!game || !source) {
    return (
      <div className="digital-room-panel rs-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="chinchon" language={language} />
        <fieldset className="local-people">
          <legend>{t.people}</legend>
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`local-chinchon-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`local-chinchon-${index}`} value={name} maxLength={24} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index > 0 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {total < DIGITAL_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPerson}</button>
          )}
        </fieldset>
        <div className="account-field">
          <label htmlFor="local-chinchon-bots">{t.bots}</label>
          <div className="rs-stepper">
            <button className="score-step" type="button" aria-label="−" disabled={bots === 0 || total <= DIGITAL_MIN_PLAYERS} onClick={() => setBots(bots - 1)}>−</button>
            <output id="local-chinchon-bots" aria-live="polite">{bots}</output>
            <button className="score-step" type="button" aria-label="+" disabled={total >= DIGITAL_MAX_PLAYERS} onClick={() => setBots(bots + 1)}>+</button>
          </div>
          <small>{t.total(total)}</small>
        </div>
        <button className="button primary rs-start" type="button" disabled={total < DIGITAL_MIN_PLAYERS || total > DIGITAL_MAX_PLAYERS} onClick={start}>{t.start}</button>
      </div>
    )
  }

  const room = localRoom('chinchon', game.seats, game.humans[0])
  const needsPass = game.humans.length > 1 && viewer !== revealed
  return (
    <>
      <DigitalChinchonRoom
        room={room}
        memberId={viewer}
        language={language}
        source={source}
        tableLabel={t.label}
        onLeave={() => setGame(null)}
        onGoHome={() => setGame(null)}
      />
      {needsPass && <PassDevice language={language} name={game.seats.find((seat) => seat.id === viewer)?.name ?? ''} onReveal={() => setRevealed(viewer)} />}
    </>
  )
}
