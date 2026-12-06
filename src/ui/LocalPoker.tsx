import { useEffect, useMemo, useRef, useState } from 'react'
import {
  applyDigitalPokerAction,
  digitalPokerPrivateHands,
  digitalPokerPublicView,
  nextPokerBotAction,
  startDigitalPoker,
  type DigitalPokerState,
} from '../domain/digitalPoker'
import { DEFAULT_POKER_CONFIG, isValidPokerConfig, POKER_MAX_PLAYERS, POKER_MIN_PLAYERS, pokerConfigFor } from '../domain/poker'
import type { Profile } from '../domain/profile'
import type { GameSource } from '../infrastructure/supabase/gameRepository'
import type { PokerGameAction, PokerGameSnapshot } from '../infrastructure/supabase/pokerGameRepository'
import { DigitalPokerRoom } from './DigitalPokerRoom'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { createLocalStore, localRoom, PassDevice, useLocalStore, type LocalSeat, type LocalStore } from './LocalTable'

const copy = {
  es: {
    eyebrow: 'Mesa de bolsillo · Póker',
    title: 'Póker en este dispositivo',
    intro: "Texas Hold'em de 2 a 9 jugadores en un solo móvil: la app reparte, pasáoslo en cada turno (nadie ve las cartas de otro) o jugad contra bots.",
    people: 'Personas',
    name: (number: number) => `Nombre de la persona ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Añadir persona',
    remove: 'Quitar',
    bots: 'Bots',
    total: (count: number) => `${count} jugadores en total (de ${POKER_MIN_PLAYERS} a ${POKER_MAX_PLAYERS}).`,
    stack: 'Fichas iniciales',
    smallBlind: 'Ciega pequeña (la grande es el doble)',
    invalidConfig: 'Revisa las fichas y la ciega: tienen que ser números enteros y la ciega grande caber varias veces en el stack.',
    start: 'Empezar partida',
    label: 'Mesa de bolsillo · Póker',
  },
  en: {
    eyebrow: 'Pocket table · Poker',
    title: 'Poker on this device',
    intro: "Texas Hold'em for 2 to 9 players on one phone: the app deals, pass it around each turn (nobody sees anyone else’s cards) or play against bots.",
    people: 'People',
    name: (number: number) => `Name of person ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Add person',
    remove: 'Remove',
    bots: 'Bots',
    total: (count: number) => `${count} players in total (${POKER_MIN_PLAYERS} to ${POKER_MAX_PLAYERS}).`,
    stack: 'Starting chips',
    smallBlind: 'Small blind (the big one is double)',
    invalidConfig: 'Check the chips and the blind: they must be whole numbers and the big blind must fit several times in the stack.',
    start: 'Start game',
    label: 'Pocket table · Poker',
  },
} as const

type Game = { store: LocalStore<DigitalPokerState>; seats: LocalSeat[]; humans: string[] }

/** Quién tiene el móvil: la persona a la que le toca apostar; entre manos, quien empezó la partida. */
function pokerViewer(state: DigitalPokerState, humans: string[], previous: string): string {
  const active = state.poker.hand?.activePlayerId
  if (state.poker.phase === 'betting') return active && humans.includes(active) ? active : previous
  if (state.poker.phase === 'between-hands' || state.poker.phase === 'finished') return humans[0]
  return previous
}

type Props = {
  language: Language
  /** Con la sesión iniciada, la persona 1 es el perfil (nombre, avatar y foto). */
  profile: Profile | null
}

export function LocalPoker({ language, profile }: Props) {
  const t = copy[language]
  const [names, setNames] = useState<string[]>([profile?.displayName ?? ''])
  const [bots, setBots] = useState(2)
  const [stack, setStack] = useState(String(DEFAULT_POKER_CONFIG.startingStack))
  const [smallBlind, setSmallBlind] = useState(String(DEFAULT_POKER_CONFIG.smallBlind))
  const [game, setGame] = useState<Game | null>(null)
  const [viewer, setViewer] = useState('')
  const [revealed, setRevealed] = useState('')
  const viewerRef = useRef('')
  viewerRef.current = viewer
  const total = names.length + bots
  const config = pokerConfigFor(Number(stack), Number(smallBlind))
  const configValid = stack.trim() !== '' && smallBlind.trim() !== '' && isValidPokerConfig(config)

  useEffect(() => {
    if (profile?.displayName) setNames((current) => current[0] === '' ? [profile.displayName, ...current.slice(1)] : current)
  }, [profile?.displayName])

  const state = useLocalStore(game?.store ?? null)
  // Con cada jugada, el móvil pasa a quien tiene que actuar.
  useEffect(() => {
    if (!game || !state) return
    setViewer((current) => pokerViewer(state, game.humans, current || game.humans[0]))
  }, [state, game])

  const source = useMemo<GameSource<PokerGameAction, PokerGameSnapshot> | undefined>(() => {
    if (!game) return undefined
    const { store } = game
    return {
      load: async (memberId) => {
        const current = store.get()
        return { view: digitalPokerPublicView(current), cards: digitalPokerPrivateHands(current)[memberId] ?? [], version: store.version() }
      },
      send: async (action) => {
        const current = store.get()
        if (action.type === 'start-game') return { ok: true }
        if (action.type === 'bot-step') {
          const move = nextPokerBotAction(current)
          if (!move) return { ok: true }
          const played = applyDigitalPokerAction(current, move.botId, move.action, Date.now())
          if (played.ok) store.set(played.state)
          return played.ok ? { ok: true } : { ok: false, error: played.error }
        }
        const result = applyDigitalPokerAction(current, viewerRef.current, action, Date.now())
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
    const started = startDigitalPoker(seats.map((seat) => ({ id: seat.id, name: seat.name })), humans[0].id, config, Math.random, machines.map((seat) => seat.id))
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
        <HowToPlay game="poker" language={language} />
        <fieldset className="local-people">
          <legend>{t.people}</legend>
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`local-poker-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`local-poker-${index}`} value={name} maxLength={24} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index > 0 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {total < POKER_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPerson}</button>
          )}
        </fieldset>
        <div className="account-field">
          <label htmlFor="local-poker-bots">{t.bots}</label>
          <div className="rs-stepper">
            <button className="score-step" type="button" aria-label="−" disabled={bots === 0 || total <= POKER_MIN_PLAYERS} onClick={() => setBots(bots - 1)}>−</button>
            <output id="local-poker-bots" aria-live="polite">{bots}</output>
            <button className="score-step" type="button" aria-label="+" disabled={total >= POKER_MAX_PLAYERS} onClick={() => setBots(bots + 1)}>+</button>
          </div>
          <small>{t.total(total)}</small>
        </div>
        <div className="poker-config">
          <div className="player-field">
            <label htmlFor="local-poker-stack">{t.stack}</label>
            <div><input id="local-poker-stack" type="number" inputMode="numeric" min={1} step={1} value={stack} aria-invalid={!configValid} onChange={(event) => setStack(event.target.value)} /></div>
          </div>
          <div className="player-field">
            <label htmlFor="local-poker-blind">{t.smallBlind}</label>
            <div><input id="local-poker-blind" type="number" inputMode="numeric" min={1} step={1} value={smallBlind} aria-invalid={!configValid} onChange={(event) => setSmallBlind(event.target.value)} /></div>
          </div>
        </div>
        {!configValid && <p className="form-error" role="alert">{t.invalidConfig}</p>}
        <button className="button primary rs-start" type="button" disabled={!configValid || total < POKER_MIN_PLAYERS || total > POKER_MAX_PLAYERS} onClick={start}>{t.start}</button>
      </div>
    )
  }

  const room = localRoom('poker', game.seats, game.humans[0])
  const needsPass = game.humans.length > 1 && viewer !== revealed
  return (
    <>
      <DigitalPokerRoom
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
