import { spadesEngine } from '../domain/engines'
import type { Profile } from '../domain/profile'
import { botSpadesBid, nextSpadesBotMove, spadesLegalCards, type SpadesState } from '../domain/spades'
import { americanCardName } from './AmericanCard'
import type { Language } from './language'
import { LocalHotseat } from './LocalHotseat'
import { SpadesTable } from './SpadesTable'

export const spadesTitle = { es: 'Picas', en: 'Spades', it: 'Picche', eu: 'Pikak' } as const
const intro = { es: 'Cuatro jugadores por parejas (1 y 3 contra 2 y 4): pujad bazas y cumplidlas, con las picas de triunfo. En un solo móvil o con bots.', en: 'Four players in pairs (1 and 3 against 2 and 4): bid tricks and make them, with spades as trump. On one phone or with bots.', it: 'Quattro giocatori a coppie (1 e 3 contro 2 e 4): dichiarate le prese e fatele, con le picche di briscola. Su un telefono o con bot.', eu: 'Lau jokalari bikoteka (1 eta 3 2 eta 4ren aurka): apustu egin bazak eta bete itzazue, pikak triunfo. Mugikor batean edo botekin.' } as const
const hints = {
  es: { bid: (n: number) => `Una puja razonable con estas cartas es ${n}: cuenta tus ases, tus reyes acompañados y tus picas altas.`, play: (card: string) => `Una buena jugada es ${card}.`, only: (card: string) => `Solo puedes jugar ${card}.` },
  en: { bid: (n: number) => `A reasonable bid with these cards is ${n}: count your aces, supported kings and high spades.`, play: (card: string) => `A good play is ${card}.`, only: (card: string) => `You can only play ${card}.` },
  it: { bid: (n: number) => `Una dichiarazione ragionevole con queste carte è ${n}: conta assi, re accompagnati e picche alte.`, play: (card: string) => `Una buona giocata è ${card}.`, only: (card: string) => `Puoi giocare solo ${card}.` },
  eu: { bid: (n: number) => `Karta hauekin apustu zentzuzko bat ${n} da: zenbatu zure bateko, errege lagunduak eta pika altuak.`, play: (card: string) => `Jokaldi on bat ${card} da.`, only: (card: string) => `${card} bakarrik jokatu dezakezu.` },
} as const

type Props = { language: Language; profile: Profile | null; practice?: { onExit: () => void } }

export function LocalSpades({ language, profile, practice }: Props) {
  const hint = (state: SpadesState, playerId: string, lang: Language) => {
    const h = hints[lang]
    if (state.phase === 'bidding') return h.bid(botSpadesBid(state.hands[playerId]))
    const move = nextSpadesBotMove(state, [playerId])
    if (!move || 'wait' in move || move.action.type !== 'play') return ''
    const cardId = move.action.cardId
    const card = state.hands[playerId].find((item) => item.id === cardId)
    if (!card) return ''
    return spadesLegalCards(state, playerId).length === 1 ? h.only(americanCardName(card, lang)) : h.play(americanCardName(card, lang))
  }
  return <LocalHotseat optionsGame="spades" engine={spadesEngine} rules="spades" title={spadesTitle} intro={intro} language={language} profile={profile} practice={practice} fixedPlayers={4} hint={hint}
    winnersOf={(state) => state.winners}
    renderTable={({ view, hand, meId, label, act, actions, top }) => <SpadesTable view={view} hand={hand} meId={meId} language={language} label={label} top={top} onBid={(bid) => act({ type: 'bid', bid })} onPlay={(cardId) => act({ type: 'play', cardId })} onNextHand={() => act({ type: 'next-hand' })} actions={actions} />} />
}
