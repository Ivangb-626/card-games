import { useEffect, useRef, useState } from 'react'
import { klondikeEngine } from '../domain/engines'
import type { EngineContext } from '../domain/gameEngine'
import { klondikePublicView, suggestKlondikeMove, type KlondikeAction, type KlondikeState } from '../domain/klondike'
import type { Profile } from '../domain/profile'
import { americanCardName } from './AmericanCard'
import { HowToPlay } from './HowToPlay'
import { KlondikeBoard, klondikeCopy } from './KlondikeBoard'
import type { Language } from './language'
import { PracticeHint } from './PracticeHint'
import { ConfirmButton, presenceCopy } from './RoomPresence'
import { ShareResultButton } from './ShareResultButton'

export const klondikeTitle = { es: 'Solitario Klondike', en: 'Klondike Solitaire', it: 'Solitario Klondike', eu: 'Klondike solitarioa' } as const
const context = (): EngineContext => ({ now: Date.now(), random: Math.random })
const copy = {
  es: { intro: 'Una persona, una baraja: ordena todas las cartas en las cuatro fundaciones, de menor a mayor.', draw: 'Cartas que se roban', one: 'De 1 en 1 (más fácil)', three: 'De 3 en 3 (clásico)', start: 'Empezar partida', label: 'Todo en uno', leave: 'Salir de la partida', again: 'Otra partida' },
  en: { intro: 'One person, one deck: sort every card onto the four foundations, from low to high.', draw: 'Cards drawn at a time', one: 'One at a time (easier)', three: 'Three at a time (classic)', start: 'Start game', label: 'All in one', leave: 'Leave game', again: 'Another game' },
  it: { intro: 'Una persona, un mazzo: ordina tutte le carte nelle quattro fondazioni, dalla più bassa alla più alta.', draw: 'Carte pescate alla volta', one: 'Una alla volta (più facile)', three: 'Tre alla volta (classico)', start: 'Inizia', label: 'Tutto in uno', leave: 'Esci', again: 'Un’altra partita' },
  eu: { intro: 'Pertsona bat, sorta bat: ordenatu karta guztiak lau oinarrietan, txikitik handira.', draw: 'Aldi bakoitzean hartzen diren kartak', one: 'Banaka (errazagoa)', three: 'Hiruka (klasikoa)', start: 'Hasi partida', label: 'Dena batean', leave: 'Irten', again: 'Beste partida bat' },
} as const
const hints = {
  es: { foundation: (card: string) => `Sube ${card} a su fundación.`, column: (card: string, to: number) => `Mueve ${card} a la columna ${to}: así descubres una carta o ganas sitio.`, waste: (card: string, to: number) => `Coloca ${card} del descarte en la columna ${to}.`, draw: 'No hay mejor jugada: roba una carta del mazo.', none: 'No quedan jugadas: puedes deshacer o rendirte.' },
  en: { foundation: (card: string) => `Move ${card} to its foundation.`, column: (card: string, to: number) => `Move ${card} to column ${to}: you uncover a card or make room.`, waste: (card: string, to: number) => `Place ${card} from the waste on column ${to}.`, draw: 'No better move: draw a card from the stock.', none: 'No moves left: you can undo or give up.' },
  it: { foundation: (card: string) => `Porta ${card} alla sua fondazione.`, column: (card: string, to: number) => `Sposta ${card} sulla colonna ${to}: scopri una carta o fai spazio.`, waste: (card: string, to: number) => `Metti ${card} degli scarti sulla colonna ${to}.`, draw: 'Nessuna mossa migliore: pesca una carta dal mazzo.', none: 'Non restano mosse: puoi annullare o arrenderti.' },
  eu: { foundation: (card: string) => `Igo ${card} bere oinarrira.`, column: (card: string, to: number) => `Mugitu ${card} ${to}. zutabera: karta bat estaltzen duzu edo lekua egiten duzu.`, waste: (card: string, to: number) => `Jarri baztertuetako ${card} ${to}. zutabean.`, draw: 'Jokaldi hoberik ez dago: hartu karta bat mazotik.', none: 'Ez dago jokaldirik: desegin dezakezu edo amore eman.' },
} as const

type Props = { language: Language; profile: Profile | null; practice?: { onExit: () => void } }

export function LocalKlondike({ language, practice }: Props) {
  const t = copy[language]; const k = klondikeCopy[language]; const p = presenceCopy[language]
  const [draw, setDraw] = useState<1 | 3>(3)
  const [state, setState] = useState<KlondikeState | null>(null)
  const stateRef = useRef<KlondikeState | null>(null)
  stateRef.current = state
  const start = (cards: 1 | 3 = draw) => { const result = klondikeEngine.start([{ id: 'person-1', name: 'Jugador' }], { draw: cards }, context()); if (result.ok) setState(result.state) }
  // La partida de prueba empieza sola, robando de una en una.
  useEffect(() => { if (practice) start(1) }, [])
  const act = (action: KlondikeAction) => setState((current) => { if (!current) return current; const result = klondikeEngine.apply(current, 'person-1', action, context()); return result.ok ? result.state : current })
  if (!state) {
    if (practice) return null
    return <div className="digital-room-panel rs-panel"><p className="eyebrow">{t.label} · {klondikeTitle[language]}</p><h1>{klondikeTitle[language]}</h1><p>{t.intro}</p><HowToPlay game="klondike" language={language} /><fieldset className="variants-choice"><legend>{t.draw}</legend>{([1, 3] as const).map((cards) => <label className="variants-chip" key={cards}><input type="radio" name="klondike-draw" checked={draw === cards} onChange={() => setDraw(cards)} /><span>{cards === 1 ? t.one : t.three}</span></label>)}</fieldset><button className="button primary rs-start" type="button" onClick={() => start()}>{t.start}</button></div>
  }
  const view = klondikePublicView(state)
  const hint = () => {
    const current = stateRef.current; if (!current) return ''
    const h = hints[language]; const action = suggestKlondikeMove(current)
    if (!action) return h.none
    if (action.type === 'draw') return h.draw
    if (action.type !== 'move') return h.none
    const fromColumn = action.from.startsWith('t') ? current.tableau[Number(action.from.slice(1))] : null
    const card = action.from === 'waste' ? current.waste[current.waste.length - 1] : fromColumn ? fromColumn[fromColumn.length - (action.count ?? 1)].card : null
    if (!card) return h.none
    const name = americanCardName(card, language)
    if (action.to.startsWith('f')) return h.foundation(name)
    return action.from === 'waste' ? h.waste(name, Number(action.to.slice(1)) + 1) : h.column(name, Number(action.to.slice(1)) + 1)
  }
  const exit = practice ? practice.onExit : () => setState(null)
  const finished = state.phase === 'finished'
  const actions = <>{finished && <button className="button primary" type="button" onClick={() => start(state.draw)}>{t.again}</button>}{finished && <ShareResultButton language={language} title={`${klondikeTitle[language]} · ${t.label}`} subtitle={state.won ? k.won : k.lost} rows={[{ name: klondikeTitle[language], value: `${view.onFoundations}/52`, winner: state.won }]} />}{finished ? <button className="button secondary" type="button" onClick={exit}>{t.leave}</button> : <ConfirmButton label={t.leave} question={p.leaveConfirm} confirmLabel={p.confirmLeave} cancelLabel={p.cancel} onConfirm={exit} className="button secondary" />}</>
  return <KlondikeBoard view={view} language={language} label={t.label} onDraw={() => act({ type: 'draw' })} onMove={(from, to, count) => act({ type: 'move', from, to, count })} onUndo={() => act({ type: 'undo' })} onGiveUp={() => act({ type: 'give-up' })} actions={actions} top={practice && <PracticeHint language={language} resetKey={`${state.moves}`} compute={hint} />} />
}
