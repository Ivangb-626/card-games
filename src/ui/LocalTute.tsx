import { useEffect, useRef, useState } from 'react'
import { TUTE_MAX_PLAYERS, TUTE_MIN_PLAYERS, tutePublicView, tuteVariantsOf, type TuteAction, type TuteState } from '../domain/tute'
import { tuteEngine } from '../domain/engines'
import type { EngineContext, MatchSeat } from '../domain/gameEngine'
import type { Profile } from '../domain/profile'
import { CLASSIC_TUTE, defaultVariants, type TuteVariants, type VariantPresets } from '../domain/variants'
import { tuteCopy, tuteSideName, TuteTable } from './TuteTable'
import { useKeepAwake, useSoundOnChange } from './gameEffects'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { PassDevice } from './LocalTable'
import { tuteHintText, PracticeHint } from './PracticeHint'
import { ConfirmButton, presenceCopy } from './RoomPresence'
import { ShareResultButton } from './ShareResultButton'
import { useTurnCountdown } from './TurnCountdown'
import { VariantsPanel } from './VariantsPanel'

/** Pausa antes de que juegue un bot, para que se vea cada carta. */
const BOT_PLAY_MS = 900
/** Tras cerrarse una baza, más pausa: así se ve quién se la lleva antes de la siguiente. */
const TRICK_DONE_MS = 2200

const context = (): EngineContext => ({ now: Date.now(), random: Math.random })

const copy = {
  es: {
    eyebrow: 'Todo en uno · Tute',
    title: 'Tute en este dispositivo',
    intro: 'De 2 a 4 jugadores en un solo móvil: pasáoslo en cada turno (nadie ve las cartas de otro) o jugad contra bots. Con 4, por parejas: el 1 con el 3 y el 2 con el 4.',
    people: 'Personas',
    name: (number: number) => `Nombre de la persona ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Añadir persona',
    remove: 'Quitar',
    bots: 'Bots',
    total: (count: number) => `${count} jugadores en total (de ${TUTE_MIN_PLAYERS} a ${TUTE_MAX_PLAYERS}).`,
    start: 'Empezar partida',
    label: 'Todo en uno',
    leave: 'Salir de la partida',
    again: 'Jugar otra vez',
  },
  en: {
    eyebrow: 'All in one · Tute',
    title: 'Tute on this device',
    intro: '2 to 4 players on one phone: pass it around each turn (nobody sees anyone else’s cards) or play against bots. With 4, in pairs: 1 with 3 and 2 with 4.',
    people: 'People',
    name: (number: number) => `Name of person ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Add person',
    remove: 'Remove',
    bots: 'Bots',
    total: (count: number) => `${count} players in total (${TUTE_MIN_PLAYERS} to ${TUTE_MAX_PLAYERS}).`,
    start: 'Start game',
    label: 'All in one',
    leave: 'Leave the game',
    again: 'Play again',
  },
  it: {
    eyebrow: 'Tutto in uno · Tute',
    title: 'Tute su questo dispositivo',
    intro: 'Da 2 a 4 giocatori su un solo telefono: ve lo passate a ogni turno (nessuno vede le carte degli altri) o giocate contro i bot. In 4, a coppie: l’1 con il 3 e il 2 con il 4.',
    people: 'Persone',
    name: (number: number) => `Nome della persona ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Aggiungi persona',
    remove: 'Togli',
    bots: 'Bot',
    total: (count: number) => `${count} giocatori in totale (da ${TUTE_MIN_PLAYERS} a ${TUTE_MAX_PLAYERS}).`,
    start: 'Inizia la partita',
    label: 'Tutto in uno',
    leave: 'Esci dalla partita',
    again: 'Gioca di nuovo',
  },
  eu: {
    eyebrow: 'Dena batean · Tute',
    title: 'Tute gailu honetan',
    intro: '2tik 4ra jokalari mugikor bakarrean: txanda bakoitzean pasatu (inork ez ditu besteen kartak ikusten) edo jokatu boten aurka. 4rekin, bikoteka: 1a 3arekin eta 2a 4arekin.',
    people: 'Pertsonak',
    name: (number: number) => `${number}. pertsonaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    botName: (number: number) => `${number}. bota`,
    addPerson: 'Gehitu pertsona',
    remove: 'Kendu',
    bots: 'Botak',
    total: (count: number) => `${count} jokalari guztira (${TUTE_MIN_PLAYERS}tik ${TUTE_MAX_PLAYERS}ra).`,
    start: 'Hasi partida',
    label: 'Dena batean',
    leave: 'Irten partidatik',
    again: 'Jokatu berriro',
  },
} as const

type Game = { state: TuteState; humans: string[] }

type Props = {
  language: Language
  /** Con la sesión iniciada, la persona 1 es el nombre del perfil. */
  profile: Profile | null
  /** Combinaciones de reglas guardadas; `null` sin la sesión iniciada. */
  variantPresets: VariantPresets | null
  onVariantPresetsChange: (presets: VariantPresets) => void
  /** Partida de prueba del modo «Aprender»: empieza sola contra un bot fácil, con botón de pista, y al salir vuelve. */
  practice?: { onExit: () => void }
}

export function LocalTute({ language, profile, variantPresets, onVariantPresetsChange, practice }: Props) {
  const t = copy[language]
  const p = presenceCopy[language]
  const b = tuteCopy[language]
  const [names, setNames] = useState<string[]>([profile?.displayName ?? ''])
  const [bots, setBots] = useState(1)
  // Reglas de la partida: las predeterminadas de la cuenta o las clásicas; en la partida de prueba, con bots fáciles.
  const presetDefault: TuteVariants = practice ? { ...CLASSIC_TUTE, botLevel: 'easy' } : defaultVariants('tute', variantPresets ?? {})
  const [variants, setVariants] = useState<TuteVariants>(presetDefault)
  const presetKey = JSON.stringify(presetDefault)
  useEffect(() => setVariants(presetDefault), [presetKey])
  const [game, setGame] = useState<Game | null>(null)
  const [viewer, setViewer] = useState('')
  const [revealed, setRevealed] = useState('')
  const total = names.length + bots

  useEffect(() => {
    if (profile?.displayName) setNames((current) => current[0] === '' ? [profile.displayName, ...current.slice(1)] : current)
  }, [profile?.displayName])

  const start = () => {
    const humans: MatchSeat[] = names.map((name, index) => ({ id: `person-${index + 1}`, name: name.trim() || t.defaultName(index + 1) }))
    const machines: MatchSeat[] = Array.from({ length: bots }, (_, index) => ({ id: `bot-${index + 1}`, name: t.botName(index + 1), bot: true }))
    // Con 4, las parejas son los asientos 1 y 3, 2 y 4: personas y bots se alternan para que cada persona tenga pareja.
    const seats = humans.length === 2 && machines.length === 2 ? [humans[0], machines[0], humans[1], machines[1]] : [...humans, ...machines]
    const started = tuteEngine.start(seats, { variants }, context())
    if (!started.ok) return
    const humanIds = humans.map((seat) => seat.id)
    setGame({ state: started.state, humans: humanIds })
    const first = humanIds.includes(started.state.activePlayerId) ? started.state.activePlayerId : humanIds[0]
    setViewer(first)
    // Con dos o más personas, la primera también pide ver sus cartas: así nadie las ve sin querer al empezar.
    setRevealed(humanIds.length > 1 ? '' : first)
  }

  // La partida de prueba empieza sola.
  useEffect(() => {
    if (practice) start()
  }, [])

  const act = (playerId: string, action: TuteAction) => {
    setGame((current) => {
      if (!current) return current
      const result = tuteEngine.apply(current.state, playerId, action, context())
      return result.ok ? { ...current, state: result.state } : current
    })
  }

  const state = game?.state ?? null
  // El móvil pasa a la persona a la que le toca; entre manos y al final, se queda con quien lo tiene.
  useEffect(() => {
    if (!game || !state || state.phase !== 'playing') return
    if (game.humans.includes(state.activePlayerId)) setViewer(state.activePlayerId)
  }, [state, game])

  // Bots y tiempo agotado: cada cambio de la mesa programa la siguiente jugada de la máquina.
  const timerSeconds = state ? tuteVariantsOf(state).turnTimer : 0
  useEffect(() => {
    if (!state || state.phase !== 'playing') return
    const move = tuteEngine.nextBotMove(state, context(), [])
    if (move && !('wait' in move)) {
      const delay = state.trick.length === 0 && state.lastTrick ? TRICK_DONE_MS : BOT_PLAY_MS
      const timer = window.setTimeout(() => act(move.actorId, move.action), delay)
      return () => window.clearTimeout(timer)
    }
    if (timerSeconds > 0 && state.turnStartedAt !== undefined) {
      // Al acabarse el tiempo, la máquina juega por quien no ha jugado.
      const wait = Math.max(0, state.turnStartedAt + timerSeconds * 1000 - Date.now()) + 50
      const timer = window.setTimeout(() => setGame((current) => {
        if (!current) return current
        const late = tuteEngine.nextBotMove(current.state, context(), [])
        if (!late || 'wait' in late) return current
        const result = tuteEngine.apply(current.state, late.actorId, late.action, context())
        return result.ok ? { ...current, state: result.state } : current
      }), wait)
      return () => window.clearTimeout(timer)
    }
  }, [state, timerSeconds])

  const countdown = useTurnCountdown(state?.phase === 'playing' ? state.turnStartedAt ?? null : null, timerSeconds, () => undefined)
  useKeepAwake(state !== null && state.phase !== 'finished')
  useSoundOnChange(state ? `${state.hand}-${state.trick.length}-${state.lastTrick?.winnerId ?? ''}` : null, 'discard')
  useSoundOnChange(state?.phase === 'finished' ? 'finished' : null, 'win')

  // Para la pista: siempre el estado más reciente.
  const stateRef = useRef(state)
  stateRef.current = state

  if (!game || !state) {
    if (practice) return null
    return (
      <div className="digital-room-panel rs-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="tute" language={language} />
        <fieldset className="local-people">
          <legend>{t.people}</legend>
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`local-tute-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`local-tute-${index}`} value={name} maxLength={24} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index > 0 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {total < TUTE_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPerson}</button>
          )}
        </fieldset>
        <div className="account-field">
          <label htmlFor="local-tute-bots">{t.bots}</label>
          <div className="rs-stepper">
            <button className="score-step" type="button" aria-label="−" disabled={bots === 0 || total <= TUTE_MIN_PLAYERS} onClick={() => setBots(bots - 1)}>−</button>
            <output id="local-tute-bots" aria-live="polite">{bots}</output>
            <button className="score-step" type="button" aria-label="+" disabled={total >= TUTE_MAX_PLAYERS} onClick={() => setBots(bots + 1)}>+</button>
          </div>
          <small>{t.total(total)}</small>
        </div>
        <VariantsPanel game="tute" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
        <button className="button primary rs-start" type="button" disabled={total < TUTE_MIN_PLAYERS || total > TUTE_MAX_PLAYERS} onClick={start}>{t.start}</button>
      </div>
    )
  }

  const view = tutePublicView(state)
  const needsPass = game.humans.length > 1 && viewer !== revealed
  const exit = practice ? practice.onExit : () => setGame(null)
  return (
    <>
      <TuteTable
        view={view}
        hand={needsPass ? [] : state.hands[viewer] ?? []}
        meId={viewer}
        language={language}
        countdown={countdown}
        label={t.label}
        onPlay={(cardId) => act(viewer, { type: 'play', cardId })}
        onSing={(suit) => act(viewer, { type: 'sing', suit })}
        onTute={() => act(viewer, { type: 'tute' })}
        onSwap={() => act(viewer, { type: 'swap-seven' })}
        onNextHand={() => act(viewer, { type: 'next-hand' })}
        top={practice && <PracticeHint language={language} resetKey={`${state.hand}-${state.deck.length}-${state.trick.length}-${state.trumpCard.id}-${state.songs.length}-${state.canSing ?? ''}`} compute={() => stateRef.current ? tuteHintText(stateRef.current, game.humans[0], language) : ''} />}
        actions={(
          <>
            {state.phase === 'finished' && <button className="button primary" type="button" onClick={start}>{t.again}</button>}
            {state.phase === 'finished' && state.winner !== null && (
              <ShareResultButton
                language={language}
                title={`${b.title} · ${t.label}`}
                subtitle={b.winner(tuteSideName(view, state.winner, language))}
                rows={state.sides.map((_, index) => ({ name: tuteSideName(view, index, language), value: String(state.handsWon[index]), winner: index === state.winner }))}
              />
            )}
            {state.phase === 'finished' ? <button className="button secondary" type="button" onClick={exit}>{t.leave}</button> : <ConfirmButton label={t.leave} question={p.leaveConfirm} confirmLabel={p.confirmLeave} cancelLabel={p.cancel} onConfirm={exit} className="button secondary" />}
          </>
        )}
      />
      {needsPass && (
        <PassDevice language={language} name={state.seats.find((seat) => seat.id === viewer)?.name ?? ''} onReveal={() => setRevealed(viewer)} />
      )}
    </>
  )
}
