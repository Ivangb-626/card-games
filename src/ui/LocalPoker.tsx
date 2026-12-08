import { useEffect, useMemo, useRef, useState } from 'react'
import type { DigitalPokerAction, DigitalPokerState } from '../domain/digitalPoker'
import { pokerEngine } from '../domain/engines'
import { DEFAULT_POKER_CONFIG, isValidPokerConfig, POKER_MIN_PLAYERS, pokerConfigFor, pokerMaxPlayers } from '../domain/poker'
import type { Profile } from '../domain/profile'
import { CLASSIC_POKER, defaultVariants, type PokerVariants, type VariantPresets } from '../domain/variants'
import type { GameSource } from '../infrastructure/supabase/gameRepository'
import type { PokerGameAction, PokerGameSnapshot } from '../infrastructure/supabase/pokerGameRepository'
import { DigitalPokerRoom } from './DigitalPokerRoom'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { createLocalStore, localGameSource, localRoom, PassDevice, useLocalStore, useMoveRecap, type LocalSeat, type LocalStore } from './LocalTable'
import { pokerCopy } from './physicalPokerCopy'
import { VariantsPanel } from './VariantsPanel'
import { PracticeHint, pokerHintText } from './PracticeHint'

const copy = {
  es: {
    eyebrow: 'Todo en uno · Póker',
    title: 'Póker en este dispositivo',
    intro: "Texas Hold'em de 2 a 9 jugadores en un solo móvil: la app reparte, pasáoslo en cada turno (nadie ve las cartas de otro) o jugad contra bots.",
    people: 'Personas',
    name: (number: number) => `Nombre de la persona ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Añadir persona',
    remove: 'Quitar',
    bots: 'Bots',
    total: (count: number, max: number) => `${count} jugadores en total (de ${POKER_MIN_PLAYERS} a ${max}).`,
    stack: 'Fichas iniciales',
    smallBlind: 'Ciega pequeña (la grande es el doble)',
    invalidConfig: 'Revisa las fichas y la ciega: tienen que ser números enteros y la ciega grande caber varias veces en el stack.',
    start: 'Empezar partida',
    label: 'Todo en uno · Póker',
  },
  en: {
    eyebrow: 'All in one · Poker',
    title: 'Poker on this device',
    intro: "Texas Hold'em for 2 to 9 players on one phone: the app deals, pass it around each turn (nobody sees anyone else’s cards) or play against bots.",
    people: 'People',
    name: (number: number) => `Name of person ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Add person',
    remove: 'Remove',
    bots: 'Bots',
    total: (count: number, max: number) => `${count} players in total (${POKER_MIN_PLAYERS} to ${max}).`,
    stack: 'Starting chips',
    smallBlind: 'Small blind (the big one is double)',
    invalidConfig: 'Check the chips and the blind: they must be whole numbers and the big blind must fit several times in the stack.',
    start: 'Start game',
    label: 'All in one · Poker',
  },
  it: {
    eyebrow: 'Tutto in uno · Poker',
    title: 'Poker su questo dispositivo',
    intro: "Texas Hold'em da 2 a 9 giocatori su un solo telefono: l’app distribuisce, ve lo passate a ogni turno (nessuno vede le carte degli altri) o giocate contro i bot.",
    people: 'Persone',
    name: (number: number) => `Nome della persona ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Aggiungi persona',
    remove: 'Togli',
    bots: 'Bot',
    total: (count: number, max: number) => `${count} giocatori in totale (da ${POKER_MIN_PLAYERS} a ${max}).`,
    stack: 'Fiches iniziali',
    smallBlind: 'Piccolo buio (il grande è il doppio)',
    invalidConfig: 'Controlla le fiches e il buio: devono essere numeri interi e il grande buio deve stare più volte nello stack.',
    start: 'Inizia la partita',
    label: 'Tutto in uno · Poker',
  },
  eu: {
    eyebrow: 'Dena batean · Pokerra',
    title: 'Pokerra gailu honetan',
    intro: "Texas Hold'em 2tik 9ra jokalari mugikor bakarrean: aplikazioak banatzen du, txanda bakoitzean pasatu (inork ez ditu besteen kartak ikusten) edo jokatu boten aurka.",
    people: 'Pertsonak',
    name: (number: number) => `${number}. pertsonaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    botName: (number: number) => `${number}. bota`,
    addPerson: 'Gehitu pertsona',
    remove: 'Kendu',
    bots: 'Botak',
    total: (count: number, max: number) => `${count} jokalari guztira (${POKER_MIN_PLAYERS}tik ${max}ra).`,
    stack: 'Hasierako fitxak',
    smallBlind: 'Itsu txikia (handia bikoitza da)',
    invalidConfig: 'Begiratu fitxak eta itsua: zenbaki osoak izan behar dute eta itsu handiak hainbat aldiz sartu behar du stackean.',
    start: 'Hasi partida',
    label: 'Dena batean · Pokerra',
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
  /** Combinaciones de reglas guardadas; `null` sin la sesión iniciada. */
  variantPresets: VariantPresets | null
  onVariantPresetsChange: (presets: VariantPresets) => void
  /** Partida de prueba del modo «Aprender»: empieza sola contra bots fáciles, con botón de pista, y al salir vuelve. */
  practice?: { onExit: () => void }
}

export function LocalPoker({ language, profile, variantPresets, onVariantPresetsChange, practice }: Props) {
  const t = copy[language]
  const [names, setNames] = useState<string[]>([profile?.displayName ?? ''])
  const [bots, setBots] = useState(2)
  const [stack, setStack] = useState(String(DEFAULT_POKER_CONFIG.startingStack))
  const [smallBlind, setSmallBlind] = useState(String(DEFAULT_POKER_CONFIG.smallBlind))
  const [game, setGame] = useState<Game | null>(null)
  // Reglas de la partida: las predeterminadas de la cuenta o las clásicas.
  // En la partida de prueba, las clásicas con bots fáciles.
  const presetDefault: PokerVariants = practice ? { ...CLASSIC_POKER, botLevel: 'easy' } : defaultVariants('poker', variantPresets ?? {})
  const [variants, setVariants] = useState<PokerVariants>(presetDefault)
  const presetKey = JSON.stringify(presetDefault)
  useEffect(() => setVariants(presetDefault), [presetKey])
  // Con short deck y Omaha no hay cartas para 9: el tope baja.
  const maxPlayers = pokerMaxPlayers({ mode: 'digital', variants })
  const [viewer, setViewer] = useState('')
  const [revealed, setRevealed] = useState('')
  const viewerRef = useRef('')
  viewerRef.current = viewer
  const revealedRef = useRef('')
  revealedRef.current = revealed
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

  // Lo que apuestan los demás mientras alguien no mira se le cuenta al pasarle el móvil.
  const recap = useMoveRecap()
  const source = useMemo<GameSource<PokerGameAction, PokerGameSnapshot> | undefined>(() => {
    if (!game) return undefined
    const p = pokerCopy[language]
    const nameOf = (id: string) => game.seats.find((seat) => seat.id === id)?.name ?? '?'
    const describe = (actorId: string, action: DigitalPokerAction, before: DigitalPokerState): string | null => {
      const hand = before.poker.hand
      const seat = hand?.seats[actorId]
      const stack = before.poker.players.find((player) => player.id === actorId)?.stack ?? 0
      if (!hand || !seat) return null
      switch (action.type) {
        case 'fold':
        case 'check':
          return p.lastHandAction(nameOf(actorId), action.type, seat.bet)
        case 'call': return p.lastHandAction(nameOf(actorId), 'call', Math.min(hand.currentBet, seat.bet + stack))
        case 'bet':
        case 'raise':
          return p.lastHandAction(nameOf(actorId), action.type, action.to)
        case 'all-in': return p.lastHandAction(nameOf(actorId), 'all-in', seat.bet + stack)
        default: return null
      }
    }
    return localGameSource(
      pokerEngine, game.store, () => viewerRef.current,
      (view, cards, version) => ({ view, cards: cards ?? [], version }),
      (actorId, action, before) => {
        recap.record(actorId, describe(actorId, action, before))
        // Quien tiene el móvil con sus cartas a la vista ya lo está viendo.
        if (revealedRef.current === viewerRef.current) recap.markSeen(viewerRef.current)
      },
    )
  }, [game, recap, language])

  const start = () => {
    const humans: LocalSeat[] = names.map((name, index) => ({
      id: `person-${index + 1}`,
      name: name.trim() || t.defaultName(index + 1),
      ...(index === 0 && profile ? { avatar: profile.avatar, color: profile.color, avatarUrl: profile.photoUrl ?? null } : {}),
    }))
    const machines: LocalSeat[] = Array.from({ length: bots }, (_, index) => ({ id: `bot-${index + 1}`, name: t.botName(index + 1), bot: true }))
    const seats = [...humans, ...machines]
    const matchSeats = seats.map((seat) => seat.bot ? { id: seat.id, name: seat.name, bot: true as const } : { id: seat.id, name: seat.name })
    const started = pokerEngine.start(matchSeats, { hostId: humans[0].id, config, variants }, { now: Date.now(), random: Math.random })
    if (!started.ok) return
    recap.reset()
    setGame({ store: createLocalStore(started.state), seats, humans: humans.map((seat) => seat.id) })
    setViewer(humans[0].id)
    // Con dos o más personas, la primera también pide ver sus cartas: así nadie las ve sin querer al empezar.
    setRevealed(humans.length > 1 ? '' : humans[0].id)
  }

  // La partida de prueba empieza sola.
  useEffect(() => {
    if (practice) start()
  }, [])

  if (!game || !source) {
    if (practice) return null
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
          {total < maxPlayers && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPerson}</button>
          )}
        </fieldset>
        <div className="account-field">
          <label htmlFor="local-poker-bots">{t.bots}</label>
          <div className="rs-stepper">
            <button className="score-step" type="button" aria-label="−" disabled={bots === 0 || total <= POKER_MIN_PLAYERS} onClick={() => setBots(bots - 1)}>−</button>
            <output id="local-poker-bots" aria-live="polite">{bots}</output>
            <button className="score-step" type="button" aria-label="+" disabled={total >= maxPlayers} onClick={() => setBots(bots + 1)}>+</button>
          </div>
          <small>{t.total(total, maxPlayers)}</small>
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
        <VariantsPanel game="poker" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
        <button className="button primary rs-start" type="button" disabled={!configValid || total < POKER_MIN_PLAYERS || total > maxPlayers} onClick={start}>{t.start}</button>
      </div>
    )
  }

  const room = localRoom('poker', game.seats, game.humans[0])
  const needsPass = game.humans.length > 1 && viewer !== revealed
  const exit = practice ? practice.onExit : () => setGame(null)
  return (
    <>
      {practice && <PracticeHint language={language} resetKey={game.store.version()} compute={() => pokerHintText(game.store.get(), game.humans[0], language)} />}
      <DigitalPokerRoom
        room={room}
        memberId={viewer}
        language={language}
        source={source}
        tableLabel={t.label}
        localPeople={game.humans}
        onLeave={exit}
        onGoHome={exit}
        onRematch={start}
      />
      {needsPass && (
        <PassDevice
          language={language}
          name={game.seats.find((seat) => seat.id === viewer)?.name ?? ''}
          recap={recap.since(viewer)}
          onReveal={() => {
            recap.markSeen(viewer)
            setRevealed(viewer)
          }}
        />
      )}
    </>
  )
}
