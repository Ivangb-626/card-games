import { useEffect, useMemo, useRef, useState } from 'react'
import { DIGITAL_MAX_PLAYERS, DIGITAL_MIN_PLAYERS, type DigitalAction, type DigitalChinchonState } from '../domain/digitalChinchon'
import { chinchonEngine } from '../domain/engines'
import type { MatchSeat } from '../domain/gameEngine'
import type { Profile } from '../domain/profile'
import { CLASSIC_CHINCHON, defaultVariants, type ChinchonVariants, type VariantPresets } from '../domain/variants'
import type { GameAction, GameSnapshot, GameSource } from '../infrastructure/supabase/gameRepository'
import { cardName, DigitalChinchonRoom } from './DigitalChinchonRoom'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { VariantsPanel } from './VariantsPanel'
import { chinchonHintText, PracticeHint } from './PracticeHint'
import { createLocalStore, localGameSource, localRoom, PassDevice, useLocalStore, useMoveRecap, type LocalSeat, type LocalStore } from './LocalTable'

const copy = {
  es: {
    eyebrow: 'Todo en uno · Chinchón',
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
    label: 'Todo en uno',
    leave: 'Salir de la partida',
    drewDeck: (name: string) => `${name} robó del mazo.`,
    drewDiscard: (name: string, card: string) => `${name} cogió ${card} del descarte.`,
    discarded: (name: string, card: string) => `${name} descartó ${card}.`,
    closed: (name: string) => `${name} cerró.`,
    laidOff: (name: string, card: string) => `${name} ligó ${card}.`,
    undid: (name: string) => `${name} deshizo su última jugada.`,
  },
  en: {
    eyebrow: 'All in one · Chinchón',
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
    label: 'All in one',
    leave: 'Leave the game',
    drewDeck: (name: string) => `${name} drew from the deck.`,
    drewDiscard: (name: string, card: string) => `${name} took ${card} from the discard pile.`,
    discarded: (name: string, card: string) => `${name} discarded ${card}.`,
    closed: (name: string) => `${name} closed.`,
    laidOff: (name: string, card: string) => `${name} laid off ${card}.`,
    undid: (name: string) => `${name} undid their last move.`,
  },
  it: {
    eyebrow: 'Tutto in uno · Chinchón',
    title: 'Chinchón su questo dispositivo',
    intro: 'Da 2 a 4 giocatori su un solo telefono: ve lo passate a ogni turno (nessuno vede le carte degli altri) o giocate contro i bot.',
    people: 'Persone',
    name: (number: number) => `Nome della persona ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    botName: (number: number) => `Bot ${number}`,
    addPerson: 'Aggiungi persona',
    remove: 'Togli',
    bots: 'Bot',
    total: (count: number) => `${count} giocatori in totale (da ${DIGITAL_MIN_PLAYERS} a ${DIGITAL_MAX_PLAYERS}).`,
    start: 'Inizia la partita',
    label: 'Tutto in uno',
    leave: 'Esci dalla partita',
    drewDeck: (name: string) => `${name} ha pescato dal mazzo.`,
    drewDiscard: (name: string, card: string) => `${name} ha preso ${card} dagli scarti.`,
    discarded: (name: string, card: string) => `${name} ha scartato ${card}.`,
    closed: (name: string) => `${name} ha chiuso.`,
    laidOff: (name: string, card: string) => `${name} ha attaccato ${card}.`,
    undid: (name: string) => `${name} ha annullato la sua ultima giocata.`,
  },
  eu: {
    eyebrow: 'Dena batean · Chinchón',
    title: 'Chinchón gailu honetan',
    intro: '2tik 4ra jokalari mugikor bakarrean: txanda bakoitzean pasatu (inork ez ditu besteen kartak ikusten) edo jokatu boten aurka.',
    people: 'Pertsonak',
    name: (number: number) => `${number}. pertsonaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    botName: (number: number) => `${number}. bota`,
    addPerson: 'Gehitu pertsona',
    remove: 'Kendu',
    bots: 'Botak',
    total: (count: number) => `${count} jokalari guztira (${DIGITAL_MIN_PLAYERS}tik ${DIGITAL_MAX_PLAYERS}ra).`,
    start: 'Hasi partida',
    label: 'Dena batean',
    leave: 'Irten partidatik',
    drewDeck: (name: string) => `${name}(e)k sortatik hartu du.`,
    drewDiscard: (name: string, card: string) => `${name}(e)k ${card} hartu du baztertutakoetatik.`,
    discarded: (name: string, card: string) => `${name}(e)k ${card} baztertu du.`,
    closed: (name: string) => `${name}(e)k itxi du.`,
    laidOff: (name: string, card: string) => `${name}(e)k ${card} lotu du.`,
    undid: (name: string) => `${name}(e)k bere azken jokaldia desegin du.`,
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
  /** Combinaciones de reglas guardadas; `null` sin la sesión iniciada. */
  variantPresets: VariantPresets | null
  onVariantPresetsChange: (presets: VariantPresets) => void
  /** Partida de prueba del modo «Aprender»: empieza sola contra bots fáciles, con botón de pista, y al salir vuelve. */
  practice?: { onExit: () => void }
}

export function LocalChinchon({ language, profile, variantPresets, onVariantPresetsChange, practice }: Props) {
  const t = copy[language]
  const [names, setNames] = useState<string[]>([profile?.displayName ?? ''])
  const [bots, setBots] = useState(1)
  // Reglas de la partida: las predeterminadas de la cuenta o las clásicas.
  // En la partida de prueba, las clásicas con bots fáciles.
  const presetDefault: ChinchonVariants = practice ? { ...CLASSIC_CHINCHON, botLevel: 'easy' } : defaultVariants('chinchon', variantPresets ?? {})
  const [variants, setVariants] = useState<ChinchonVariants>(presetDefault)
  const presetKey = JSON.stringify(presetDefault)
  useEffect(() => setVariants(presetDefault), [presetKey])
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
  const revealedRef = useRef('')
  revealedRef.current = revealed

  const state = useLocalStore(game?.store ?? null)
  // Con cada jugada, el móvil pasa a quien tiene que actuar.
  useEffect(() => {
    if (!game || !state) return
    setViewer((current) => chinchonViewer(state, game.humans, current || game.humans[0]))
  }, [state, game])

  // Lo que pasa mientras alguien no mira se le cuenta al pasarle el móvil (solo información que ve toda la mesa).
  const recap = useMoveRecap()
  const source = useMemo<GameSource<GameAction, GameSnapshot> | undefined>(() => {
    if (!game) return undefined
    const nameOf = (id: string) => game.seats.find((seat) => seat.id === id)?.name ?? '?'
    const describe = (actorId: string, action: DigitalAction, before: DigitalChinchonState): string | null => {
      const name = nameOf(actorId)
      const inHand = (cardId: string) => before.hands[actorId]?.find((card) => card.id === cardId)
      const top = before.discard[before.discard.length - 1]
      switch (action.type) {
        case 'draw-deck': return t.drewDeck(name)
        case 'draw-discard': return top ? t.drewDiscard(name, cardName(top, language)) : null
        case 'discard': {
          const card = inHand(action.cardId)
          return card ? t.discarded(name, cardName(card, language)) : null
        }
        case 'close': return t.closed(name)
        case 'lay-off': {
          const card = inHand(action.cardId)
          return card ? t.laidOff(name, cardName(card, language)) : null
        }
        case 'undo': return t.undid(name)
        default: return null
      }
    }
    return localGameSource(
      chinchonEngine, game.store, () => viewerRef.current,
      (view, hand, version) => ({ view, hand: hand ?? [], version }),
      (actorId, action, before) => {
        recap.record(actorId, describe(actorId, action, before))
        // Quien tiene el móvil con sus cartas a la vista ya lo está viendo.
        if (revealedRef.current === viewerRef.current) recap.markSeen(viewerRef.current)
      },
    )
  }, [game, recap, t, language])

  const start = () => {
    const humans: LocalSeat[] = names.map((name, index) => ({
      id: `person-${index + 1}`,
      name: name.trim() || t.defaultName(index + 1),
      ...(index === 0 && profile ? { avatar: profile.avatar, color: profile.color, avatarUrl: profile.photoUrl ?? null } : {}),
    }))
    const machines: LocalSeat[] = Array.from({ length: bots }, (_, index) => ({ id: `bot-${index + 1}`, name: t.botName(index + 1), bot: true }))
    const seats = [...humans, ...machines]
    const matchSeats: MatchSeat[] = seats.map((seat) => seat.bot ? { id: seat.id, name: seat.name, bot: true } : { id: seat.id, name: seat.name })
    const started = chinchonEngine.start(matchSeats, { hostId: humans[0].id, variants }, { now: Date.now(), random: Math.random })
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
        <VariantsPanel game="chinchon" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
        <button className="button primary rs-start" type="button" disabled={total < DIGITAL_MIN_PLAYERS || total > DIGITAL_MAX_PLAYERS} onClick={start}>{t.start}</button>
      </div>
    )
  }

  const room = localRoom('chinchon', game.seats, game.humans[0])
  const needsPass = game.humans.length > 1 && viewer !== revealed
  const exit = practice ? practice.onExit : () => setGame(null)
  return (
    <>
      {practice && <PracticeHint language={language} resetKey={game.store.version()} compute={() => chinchonHintText(game.store.get(), game.humans[0], language)} />}
      <DigitalChinchonRoom
        room={room}
        memberId={viewer}
        language={language}
        source={source}
        tableLabel={t.label}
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
