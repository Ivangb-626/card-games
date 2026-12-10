import { useEffect, useState } from 'react'
import { ratscrewEngine } from '../domain/engines'
import type { EngineContext, MatchSeat } from '../domain/gameEngine'
import { CLASSIC_RATSCREW, defaultVariants, type RatscrewVariants, type VariantPresets } from '../domain/variants'
import {
  CLAIM_DELAY_MS,
  isMachinePlayer,
  RATSCREW_MAX_PLAYERS,
  ratscrewPublicView,
  type RatscrewAction,
  type RatscrewState,
} from '../domain/ratscrew'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { pileSlappable, ratscrewCopy, RatscrewTable, useRatscrewKeys } from './RatscrewTable'
import { useKeepAwake, useSoundOnChange } from './gameEffects'
import { ConfirmButton, presenceCopy } from './RoomPresence'
import { ShareResultButton } from './ShareResultButton'
import { VariantsPanel, VariantsSummary } from './VariantsPanel'
import { PracticeHint, ratscrewHintText } from './PracticeHint'

/** Pausa antes de que un bot ponga carta, para que se vea cada jugada. */
const BOT_PLAY_MS = 750
const NOTICE_MS = 1800

const context = (): EngineContext => ({ now: Date.now(), random: Math.random })

const copy = {
  es: {
    eyebrow: 'Todo en uno',
    intro: 'Una o dos personas en la misma pantalla, con bots si queréis. Con dos personas, cada una usa su mitad de la pantalla o sus teclas.',
    humans: 'Personas',
    one: '1 persona',
    two: '2 personas (pantalla compartida)',
    bots: 'Bots',
    name: (number: number) => `Nombre de la persona ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    botName: (number: number) => `Bot ${number}`,
    start: 'Empezar partida',
    total: (count: number) => `${count} jugadores en total (de 2 a ${RATSCREW_MAX_PLAYERS}).`,
    again: 'Jugar otra vez',
    change: 'Cambiar jugadores',
    leave: 'Salir de la partida',
  },
  en: {
    eyebrow: 'All in one',
    intro: 'One or two people on the same screen, with bots if you like. With two people, each uses their half of the screen or their keys.',
    humans: 'People',
    one: '1 person',
    two: '2 people (shared screen)',
    bots: 'Bots',
    name: (number: number) => `Name of person ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    botName: (number: number) => `Bot ${number}`,
    start: 'Start game',
    total: (count: number) => `${count} players in total (2 to ${RATSCREW_MAX_PLAYERS}).`,
    again: 'Play again',
    change: 'Change players',
    leave: 'Leave the game',
  },
  it: {
    eyebrow: 'Tutto in uno',
    intro: 'Una o due persone sullo stesso schermo, con i bot se volete. In due, ognuno usa la sua metà dello schermo o i suoi tasti.',
    humans: 'Persone',
    one: '1 persona',
    two: '2 persone (schermo condiviso)',
    bots: 'Bot',
    name: (number: number) => `Nome della persona ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    botName: (number: number) => `Bot ${number}`,
    start: 'Inizia la partita',
    total: (count: number) => `${count} giocatori in totale (da 2 a ${RATSCREW_MAX_PLAYERS}).`,
    again: 'Gioca di nuovo',
    change: 'Cambia giocatori',
    leave: 'Esci dalla partita',
  },
  eu: {
    eyebrow: 'Dena batean',
    intro: 'Pertsona bat edo bi pantaila berean, botekin nahi baduzue. Bi pertsonarekin, bakoitzak pantailaren bere erdia edo bere teklak erabiltzen ditu.',
    humans: 'Pertsonak',
    one: 'Pertsona 1',
    two: '2 pertsona (pantaila partekatua)',
    bots: 'Botak',
    name: (number: number) => `${number}. pertsonaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    botName: (number: number) => `${number}. bota`,
    start: 'Hasi partida',
    total: (count: number) => `${count} jokalari guztira (2tik ${RATSCREW_MAX_PLAYERS}ra).`,
    again: 'Jokatu berriro',
    change: 'Aldatu jokalariak',
    leave: 'Irten partidatik',
  },
} as const

/** Teclas de cada persona: la primera usa A/S (o espacio para golpear si juega sola) y la segunda K/L. */
const KEYS = [{ play: 'a', slap: 's' }, { play: 'k', slap: 'l' }]

type Setup = { humans: 1 | 2; names: string[]; bots: number }

type Props = {
  language: Language
  /** Con la sesión iniciada, la persona 1 es el nombre del perfil (se puede cambiar). */
  defaultName?: string
  /** Combinaciones de reglas guardadas; `null` sin la sesión iniciada. */
  variantPresets: VariantPresets | null
  onVariantPresetsChange: (presets: VariantPresets) => void
  /** Partida de prueba del modo «Aprender»: empieza sola contra bots fáciles, con botón de pista, y al salir vuelve. */
  practice?: { onExit: () => void }
}

export function RatscrewLocal({ language, defaultName, variantPresets, onVariantPresetsChange, practice }: Props) {
  const t = copy[language]
  const r = ratscrewCopy[language]
  const p = presenceCopy[language]
  const [setup, setSetup] = useState<Setup>({ humans: 1, names: [defaultName ?? '', ''], bots: 1 })
  useEffect(() => {
    if (defaultName) setSetup((current) => current.names[0] === '' ? { ...current, names: [defaultName, current.names[1]] } : current)
  }, [defaultName])
  const [state, setState] = useState<RatscrewState | null>(null)
  // Reglas de la partida: las predeterminadas de la cuenta o las clásicas.
  // En la partida de prueba, las clásicas con bots fáciles.
  const presetDefault: RatscrewVariants = practice ? { ...CLASSIC_RATSCREW, botLevel: 'easy' } : defaultVariants('ratscrew', variantPresets ?? {})
  const [variants, setVariants] = useState<RatscrewVariants>(presetDefault)
  const presetKey = JSON.stringify(presetDefault)
  useEffect(() => setVariants(presetDefault), [presetKey])
  const [notice, setNotice] = useState<string | null>(null)
  const total = setup.humans + setup.bots

  const players = (): MatchSeat[] => [
    ...Array.from({ length: setup.humans }, (_, index) => ({ id: `human-${index + 1}`, name: setup.names[index].trim() || t.defaultName(index + 1) })),
    ...Array.from({ length: setup.bots }, (_, index) => ({ id: `bot-${index + 1}`, name: t.botName(index + 1), bot: true as const })),
  ]

  const begin = () => {
    const started = ratscrewEngine.start(players(), { variants }, context())
    if (started.ok) setState(started.state)
  }

  const act = (playerId: string, action: RatscrewAction) => {
    setState((current) => {
      if (!current) return current
      const result = ratscrewEngine.apply(current, playerId, action, context())
      if (!result.ok) {
        if (result.error === 'too-late') setNotice(r.tooLate)
        return current
      }
      return result.state
    })
  }

  // Bots y recogida del montón: cada cambio de la mesa programa lo siguiente que le toca hacer a la máquina.
  useEffect(() => {
    if (!state || state.phase === 'finished') return
    const now = Date.now()
    const move = ratscrewEngine.nextBotMove(state, { now, random: Math.random }, [])
    let delay: number | null = null
    let run: (() => void) | null = null
    if (move && 'wait' in move) {
      delay = move.wait
      run = () => setState((current) => current ? { ...current } : current)
    } else if (move) {
      delay = move.action.type === 'play' ? BOT_PLAY_MS : 0
      run = () => act(move.actorId, move.action)
    } else if (state.phase === 'claim' && state.claimAt !== null && !isMachinePlayer(state, state.claimantId)) {
      // Una persona gana el desafío: el montón se recoge solo tras la espera en la que aún se puede golpear.
      delay = Math.max(0, state.claimAt + CLAIM_DELAY_MS - now)
      run = () => act(state.claimantId as string, { type: 'collect' })
    }
    if (delay === null || !run) return
    const timer = window.setTimeout(run, delay)
    return () => window.clearTimeout(timer)
  }, [state])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Efectos de juego: pantalla encendida y sonidos de la mesa.
  useKeepAwake(state !== null && state.phase !== 'finished')
  const lastEvent = state?.lastEvent ?? null
  useSoundOnChange(state?.moves ?? null, !lastEvent ? null : lastEvent.type === 'play' ? 'discard' : lastEvent.type === 'slap' ? (lastEvent.valid ? 'slap' : null) : 'chips')
  useSoundOnChange(state?.phase === 'finished' ? 'finished' : null, 'win')

  const humans = state?.players.filter((player) => !player.bot) ?? []
  const slapFor = (id: string) => () => state && act(id, { type: 'slap', moves: state.moves })
  const playFor = (id: string) => () => act(id, { type: 'play' })
  useRatscrewKeys(
    humans.flatMap((player, index) => {
      const keys = [{ ...KEYS[index], onPlay: playFor(player.id), onSlap: slapFor(player.id) }]
      // Quien juega sola también puede usar el espacio para golpear y Enter para poner carta.
      return humans.length === 1 ? [...keys, { play: 'enter', slap: ' ', onPlay: playFor(player.id), onSlap: slapFor(player.id) }] : keys
    }),
    state !== null && state.phase !== 'finished',
  )

  // La partida de prueba empieza sola.
  useEffect(() => {
    if (practice) begin()
  }, [])

  if (!state) {
    if (practice) return null
    return (
      <div className="digital-room-panel rs-panel">
        <p className="eyebrow">{r.title} · {t.eyebrow}</p>
        <h1>{r.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="ratscrew" language={language} />
        <fieldset className="account-choices rs-choice">
          <legend>{t.humans}</legend>
          {([1, 2] as const).map((count) => (
            <label key={count} className="rs-option">
              <input type="radio" name="humans" checked={setup.humans === count} onChange={() => setSetup({ ...setup, humans: count, bots: Math.min(setup.bots, RATSCREW_MAX_PLAYERS - count) })} />
              <span>{count === 1 ? t.one : t.two}</span>
            </label>
          ))}
        </fieldset>
        {Array.from({ length: setup.humans }, (_, index) => (
          <div className="account-field" key={index}>
            <label htmlFor={`rs-name-${index}`}>{t.name(index + 1)}</label>
            <input
              id={`rs-name-${index}`}
              value={setup.names[index]}
              maxLength={24}
              placeholder={t.defaultName(index + 1)}
              onChange={(event) => setSetup({ ...setup, names: setup.names.map((name, position) => position === index ? event.target.value : name) })}
            />
          </div>
        ))}
        <div className="account-field">
          <label htmlFor="rs-bots">{t.bots}</label>
          <div className="rs-stepper">
            <button className="score-step" type="button" aria-label="−" disabled={total <= 2 || setup.bots === 0} onClick={() => setSetup({ ...setup, bots: setup.bots - 1 })}>−</button>
            <output id="rs-bots" aria-live="polite">{setup.bots}</output>
            <button className="score-step" type="button" aria-label="+" disabled={total >= RATSCREW_MAX_PLAYERS} onClick={() => setSetup({ ...setup, bots: setup.bots + 1 })}>+</button>
          </div>
          <small>{t.total(total)}</small>
        </div>
        <VariantsPanel game="ratscrew" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
        <button className="button primary rs-start" type="button" disabled={total < 2 || total > RATSCREW_MAX_PLAYERS} onClick={begin}>{t.start}</button>
      </div>
    )
  }

  const view = ratscrewPublicView(state)
  const seats = state.players.map((player) => ({ id: player.id, name: player.name }))
  const twoHumans = humans.length === 2

  const slappable = pileSlappable(view)
  const controlsFor = (playerId: string, index: number) => {
    const out = state.eliminated.includes(playerId)
    const myTurn = state.phase === 'playing' && state.activePlayerId === playerId
    const name = state.players.find((player) => player.id === playerId)?.name ?? ''
    return (
      <div className={`rs-player-controls${twoHumans && index === 1 ? ' is-flipped' : ''}`} key={playerId}>
        {twoHumans && <p className="rs-controls-name">{name}</p>}
        <button className={`button ${slappable ? 'secondary' : 'primary'} rs-play`} type="button" disabled={!myTurn || out} onClick={playFor(playerId)}>{r.play}</button>
        <button className={`button ${slappable ? 'primary' : 'secondary'} rs-slap`} type="button" disabled={out || view.pile.length === 0} onPointerDown={(event) => { event.preventDefault(); slapFor(playerId)() }} onClick={(event) => { if (event.detail === 0) slapFor(playerId)() }}>{r.slap}</button>
        <small className="rs-keys">{r.keys(KEYS[index].play.toUpperCase(), KEYS[index].slap.toUpperCase())}</small>
      </div>
    )
  }

  const exit = practice ? practice.onExit : () => setState(null)
  return (
    <div className={`digital-room-panel rs-panel${twoHumans ? ' is-shared' : ''}`}>
      <div className="dc-heading">
        <p className="eyebrow">{r.title} · {t.eyebrow}</p>
        {state.phase !== 'finished' && (
          <ConfirmButton label={t.leave} question={p.leaveConfirm} confirmLabel={p.confirmLeave} cancelLabel={p.cancel} onConfirm={exit} className="button secondary" />
        )}
      </div>
      {practice && <PracticeHint language={language} resetKey={state.moves} compute={() => ratscrewHintText(state, humans[0].id, language)} />}
      {state.variants && <VariantsSummary game="ratscrew" variants={state.variants} language={language} />}
      {/* La segunda persona juega desde el otro lado de la pantalla: sus controles van arriba. */}
      {twoHumans && state.phase !== 'finished' && <div className="rs-controls">{controlsFor(humans[1].id, 1)}</div>}
      <RatscrewTable
        view={view}
        seats={seats}
        language={language}
        meIds={humans.map((player) => player.id)}
        notice={notice}
        controls={controlsFor(humans[0].id, 0)}
        // Con una sola persona, tocar el montón es golpear; con dos no se sabría quién ha sido.
        onSlapPile={humans.length === 1 && !state.eliminated.includes(humans[0].id) ? slapFor(humans[0].id) : undefined}
      />
      {state.phase === 'finished' && (
        <div className="dc-actions">
          <button className="button primary" type="button" onClick={begin}>{t.again}</button>
          <ShareResultButton
            language={language}
            title={`${r.title} · ${t.eyebrow}`}
            subtitle={view.winnerId ? r.winner(view.players.find((player) => player.id === view.winnerId)?.name ?? '?') : r.title}
            rows={view.players.map((player) => ({ name: player.name, value: r.cards(view.counts[player.id] ?? 0), winner: player.id === view.winnerId })).sort((first, second) => Number(second.winner) - Number(first.winner))}
          />
          <button className="button secondary" type="button" onClick={exit}>{t.change}</button>
        </div>
      )}
    </div>
  )
}
