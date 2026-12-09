import { musEngine } from '../domain/engines'
import { botMusDiscard, nextMusBotMove, type MusSetup, type MusState } from '../domain/mus'
import type { Profile } from '../domain/profile'
import type { Language } from './language'
import { LocalHotseat } from './LocalHotseat'
import { MusTable } from './MusTable'

export const musTitle = { es: 'Mus', en: 'Mus', it: 'Mus', eu: 'Mus' } as const
const intro = { es: 'Cuatro jugadores por parejas (1 y 3 contra 2 y 4): grande, chica, pares y juego con envites y órdagos. En un solo móvil o con bots.', en: 'Four players in pairs (1 and 3 against 2 and 4): high, low, pairs and game with bets and órdagos. On one phone or with bots.', it: 'Quattro giocatori a coppie (1 e 3 contro 2 e 4): grande, piccola, coppie e gioco con inviti e órdago. Su un telefono o con bot.', eu: 'Lau jokalari bikoteka (1 eta 3 2 eta 4ren aurka): handia, txikia, pareak eta jokoa envido eta hordagoekin. Mugikor batean edo botekin.' } as const
const hints = {
  es: { mus: 'Con cartas bajas y sin pares conviene decir mus para mejorarlas; con reyes, pares o juego, corta.', cut: 'Esta mano ya es buena: corta el mus.', discard: (n: number) => n === 0 ? 'Quédate con todas: ya son buenas cartas.' : `Cambia las ${n} cartas bajas y guarda los reyes, caballos y pares.`, pass: 'Tus cartas no son fuertes en este lance: pasa.', bet: 'Tienes buenas cartas para este lance: envida.', accept: 'Vale la pena aceptar este envite: tus cartas son buenas.', reject: 'Este envite es demasiado para tus cartas: no quieras.' },
  en: { mus: 'With low cards and no pairs, say mus to improve them; with kings, pairs or game, cut.', cut: 'This hand is already good: cut the mus.', discard: (n: number) => n === 0 ? 'Keep them all: they are good cards.' : `Swap the ${n} low cards and keep kings, knights and pairs.`, pass: 'Your cards are not strong in this round: pass.', bet: 'You hold good cards for this round: bet.', accept: 'This bet is worth accepting: your cards are good.', reject: 'This bet is too much for your cards: fold.' },
  it: { mus: 'Con carte basse e senza coppie conviene dire mus per migliorarle; con re, coppie o gioco, taglia.', cut: 'Questa mano è già buona: taglia il mus.', discard: (n: number) => n === 0 ? 'Tienile tutte: sono buone carte.' : `Cambia le ${n} carte basse e tieni re, cavalli e coppie.`, pass: 'Le tue carte non sono forti in questo lance: passa.', bet: 'Hai buone carte per questo lance: invita.', accept: 'Vale la pena accettare questo invito: le tue carte sono buone.', reject: 'Questo invito è troppo per le tue carte: non volere.' },
  eu: { mus: 'Karta baxuekin eta parerik gabe, esan mus hobetzeko; erregeekin, pareekin edo jokoarekin, moztu.', cut: 'Esku hau ona da jada: moztu mus.', discard: (n: number) => n === 0 ? 'Gorde guztiak: karta onak dira.' : `Aldatu ${n} karta baxuak eta gorde erregeak, zaldiak eta pareak.`, pass: 'Zure kartak ez dira indartsuak lance honetan: pasa.', bet: 'Karta onak dituzu lance honetarako: envidatu.', accept: 'Merezi du envido hau onartzea: zure kartak onak dira.', reject: 'Envido hau gehiegi da zure kartentzat: ez nahi.' },
} as const

type Props = { language: Language; profile: Profile | null; practice?: { onExit: () => void } }

export function LocalMus({ language, profile, practice }: Props) {
  const hint = (state: MusState, playerId: string, lang: Language) => {
    const h = hints[lang]; const move = nextMusBotMove(state, [playerId])
    if (!move || 'wait' in move) return ''
    const action = move.action
    if (action.type === 'mus') return h.mus
    if (action.type === 'no-mus') return h.cut
    if (action.type === 'discard') return h.discard(botMusDiscard(state.hands[playerId]).length)
    if (action.type === 'pass') return h.pass
    if (action.type === 'bet' || action.type === 'ordago') return h.bet
    return action.type === 'accept' ? h.accept : h.reject
  }
  const setup: MusSetup | undefined = practice ? { target: 30, bestOf: 1 } : undefined
  return <LocalHotseat optionsGame="mus" engine={musEngine} setup={setup} rules="mus" title={musTitle} intro={intro} language={language} profile={profile} practice={practice} fixedPlayers={4} hint={hint}
    winnersOf={(state) => state.winners}
    renderTable={({ view, hand, meId, label, act, actions, top }) => <MusTable view={view} hand={hand} meId={meId} language={language} label={label} top={top} onAction={act} actions={actions} />} />
}
