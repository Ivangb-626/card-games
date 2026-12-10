import { useEffect, useRef, useState } from 'react'
import { SIETE_MAX_PLAYERS, SIETE_MIN_PLAYERS, sietePublicView, sieteVariantsOf, type SieteAction, type SieteState } from '../domain/sieteYMedio'
import { sieteEngine } from '../domain/engines'
import type { EngineContext, MatchSeat } from '../domain/gameEngine'
import type { Profile } from '../domain/profile'
import { CLASSIC_SIETE_Y_MEDIO, defaultVariants, type SieteYMedioVariants, type VariantPresets } from '../domain/variants'
import { sieteCopy, SieteTable } from './SieteTable'
import { useKeepAwake, useSoundOnChange } from './gameEffects'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { PassDevice } from './LocalTable'
import { sieteHintText, PracticeHint } from './PracticeHint'
import { ConfirmButton, presenceCopy } from './RoomPresence'
import { ShareResultButton } from './ShareResultButton'
import { useTurnCountdown } from './TurnCountdown'
import { VariantsPanel } from './VariantsPanel'

/** Pausa antes de que juegue un bot, para que se vea cada carta. */
const BOT_PLAY_MS = 900

const context = (): EngineContext => ({ now: Date.now(), random: Math.random })

const copy = {
  es: {
    eyebrow: 'Todo en uno · Siete y medio',
    title: 'Siete y medio en este dispositivo',
    intro: 'De 1 a 6 jugadores contra la banca, que lleva la máquina, en un solo móvil: pasáoslo en cada turno (nadie ve la carta tapada de otro) o jugad con bots.',
    people: 'Personas',
    name: (number: number) => `Nombre de la persona ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Añadir persona',
    remove: 'Quitar',
    bots: 'Bots',
    total: (count: number) => `${count} jugadores en total (de ${SIETE_MIN_PLAYERS} a ${SIETE_MAX_PLAYERS}).`,
    start: 'Empezar partida',
    label: 'Todo en uno',
    leave: 'Salir de la partida',
    again: 'Jugar otra vez',
  },
  en: {
    eyebrow: 'All in one · Seven and a half',
    title: 'Seven and a half on this device',
    intro: '1 to 6 players against the bank, run by the machine, on one phone: pass it around each turn (nobody sees anyone else’s face-down card) or play with bots.',
    people: 'People',
    name: (number: number) => `Name of person ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Add person',
    remove: 'Remove',
    bots: 'Bots',
    total: (count: number) => `${count} players in total (${SIETE_MIN_PLAYERS} to ${SIETE_MAX_PLAYERS}).`,
    start: 'Start game',
    label: 'All in one',
    leave: 'Leave the game',
    again: 'Play again',
  },
  it: {
    eyebrow: 'Tutto in uno · Sette e mezzo',
    title: 'Sette e mezzo su questo dispositivo',
    intro: 'Da 1 a 6 giocatori contro il banco, che fa la macchina, su un solo telefono: ve lo passate a ogni turno (nessuno vede la carta coperta degli altri) o giocate con i bot.',
    people: 'Persone',
    name: (number: number) => `Nome della persona ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Aggiungi persona',
    remove: 'Togli',
    bots: 'Bot',
    total: (count: number) => `${count} giocatori in totale (da ${SIETE_MIN_PLAYERS} a ${SIETE_MAX_PLAYERS}).`,
    start: 'Inizia la partita',
    label: 'Tutto in uno',
    leave: 'Esci dalla partita',
    again: 'Gioca di nuovo',
  },
  eu: {
    eyebrow: 'Dena batean · Zazpi eta erdi',
    title: 'Zazpi eta erdi gailu honetan',
    intro: '1etik 6ra jokalari bankaren aurka, makinak eramaten duena, mugikor bakarrean: txanda bakoitzean pasatu (inork ez du bestearen karta estalia ikusten) edo jokatu botekin.',
    people: 'Pertsonak',
    name: (number: number) => `${number}. pertsonaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    botName: (number: number) => `${number}. bota`,
    addPerson: 'Gehitu pertsona',
    remove: 'Kendu',
    bots: 'Botak',
    total: (count: number) => `${count} jokalari guztira (${SIETE_MIN_PLAYERS}tik ${SIETE_MAX_PLAYERS}ra).`,
    start: 'Hasi partida',
    label: 'Dena batean',
    leave: 'Irten partidatik',
    again: 'Jokatu berriro',
  },
} as const

type Game = { state: SieteState; humans: string[] }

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

export function LocalSiete({ language, profile, variantPresets, onVariantPresetsChange, practice }: Props) {
  const t = copy[language]
  const p = presenceCopy[language]
  const b = sieteCopy[language]
  const [names, setNames] = useState<string[]>([profile?.displayName ?? ''])
  const [bots, setBots] = useState(1)
  // Reglas de la partida: las predeterminadas de la cuenta o las clásicas; en la partida de prueba, con bots fáciles.
  const presetDefault: SieteYMedioVariants = practice ? { ...CLASSIC_SIETE_Y_MEDIO, botLevel: 'easy' } : defaultVariants('sieteymedio', variantPresets ?? {})
  const [variants, setVariants] = useState<SieteYMedioVariants>(presetDefault)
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
    const seats = [...humans, ...machines]
    const started = sieteEngine.start(seats, { variants }, context())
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

  const act = (playerId: string, action: SieteAction) => {
    setGame((current) => {
      if (!current) return current
      const result = sieteEngine.apply(current.state, playerId, action, context())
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
  const timerSeconds = state ? sieteVariantsOf(state).turnTimer : 0
  useEffect(() => {
    if (!state || state.phase !== 'playing') return
    const move = sieteEngine.nextBotMove(state, context(), [])
    if (move && !('wait' in move)) {
      const timer = window.setTimeout(() => act(move.actorId, move.action), BOT_PLAY_MS)
      return () => window.clearTimeout(timer)
    }
    if (timerSeconds > 0 && state.turnStartedAt !== undefined) {
      // Al acabarse el tiempo, la máquina juega por quien no ha jugado.
      const wait = Math.max(0, state.turnStartedAt + timerSeconds * 1000 - Date.now()) + 50
      const timer = window.setTimeout(() => setGame((current) => {
        if (!current) return current
        const late = sieteEngine.nextBotMove(current.state, context(), [])
        if (!late || 'wait' in late) return current
        const result = sieteEngine.apply(current.state, late.actorId, late.action, context())
        return result.ok ? { ...current, state: result.state } : current
      }), wait)
      return () => window.clearTimeout(timer)
    }
  }, [state, timerSeconds])

  const countdown = useTurnCountdown(state?.phase === 'playing' ? state.turnStartedAt ?? null : null, timerSeconds, () => undefined)
  useKeepAwake(state !== null && state.phase !== 'finished')
  useSoundOnChange(state ? `${state.hand}-${Object.values(state.hands).reduce((sum, cards) => sum + cards.length, 0)}` : null, 'discard')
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
        <HowToPlay game="sieteymedio" language={language} />
        <fieldset className="local-people">
          <legend>{t.people}</legend>
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`local-siete-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`local-siete-${index}`} value={name} maxLength={24} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index > 0 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {total < SIETE_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPerson}</button>
          )}
        </fieldset>
        <div className="account-field">
          <label htmlFor="local-siete-bots">{t.bots}</label>
          <div className="rs-stepper">
            <button className="score-step" type="button" aria-label="−" disabled={bots === 0 || total <= SIETE_MIN_PLAYERS} onClick={() => setBots(bots - 1)}>−</button>
            <output id="local-siete-bots" aria-live="polite">{bots}</output>
            <button className="score-step" type="button" aria-label="+" disabled={total >= SIETE_MAX_PLAYERS} onClick={() => setBots(bots + 1)}>+</button>
          </div>
          <small>{t.total(total)}</small>
        </div>
        <VariantsPanel game="sieteymedio" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
        <button className="button primary rs-start" type="button" disabled={total < SIETE_MIN_PLAYERS || total > SIETE_MAX_PLAYERS} onClick={start}>{t.start}</button>
      </div>
    )
  }

  const view = sietePublicView(state)
  const needsPass = game.humans.length > 1 && viewer !== revealed
  const exit = practice ? practice.onExit : () => setGame(null)
  return (
    <>
      <SieteTable
        view={view}
        hand={needsPass ? [] : state.hands[viewer] ?? []}
        meId={viewer}
        language={language}
        countdown={countdown}
        label={t.label}
        onHit={() => act(viewer, { type: 'hit' })}
        onStand={() => act(viewer, { type: 'stand' })}
        onNextHand={() => act(viewer, { type: 'next-hand' })}
        top={practice && <PracticeHint language={language} resetKey={`${state.hand}-${state.deck.length}-${state.activePlayerId}`} compute={() => stateRef.current ? sieteHintText(stateRef.current, game.humans[0], language) : ''} />}
        actions={(
          <>
            {state.phase === 'finished' && <button className="button primary" type="button" onClick={start}>{t.again}</button>}
            {state.phase === 'finished' && (
              <ShareResultButton
                language={language}
                title={`${b.title} · ${t.label}`}
                subtitle={(state.winners.length === 1 ? b.winner : b.winners)(state.winners.map((id) => state.seats.find((seat) => seat.id === id)?.name ?? '').join(b.and))}
                rows={state.seats.map((seat) => ({ name: seat.name, value: String(state.scores[seat.id]), winner: state.winners.includes(seat.id) }))}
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
