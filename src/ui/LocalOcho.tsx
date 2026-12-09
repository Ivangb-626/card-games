import { ochoEngine } from '../domain/engines'
import { ochoPlayable, type OchoState } from '../domain/ocho'
import type { Profile } from '../domain/profile'
import { americanCardName } from './AmericanCard'
import type { Language } from './language'
import { LocalHotseat } from './LocalHotseat'
import { OchoTable } from './OchoTable'

export const ochoTitle = { es: 'Ocho loco', en: 'Crazy Eights', it: 'Otto matto', eu: 'Zortzi eroa' } as const
const intro = { es: 'De 2 a 6 jugadores: sé el primero en quedarte sin cartas. En un solo móvil o con bots.', en: '2 to 6 players: be the first to run out of cards. On one phone or with bots.', it: 'Da 2 a 6 giocatori: sii il primo a finire le carte. Su un telefono o con bot.', eu: '2tik 6ra jokalari: izan kartarik gabe geratzen lehena. Mugikor batean edo botekin.' } as const
const hints = { es: { play: (card: string) => `Puedes jugar ${card}.`, wild: (card: string) => `Guarda el 8 para cuando te quedes sin otra carta; ahora juega ${card}.`, draw: 'No tienes ninguna carta que jugar: roba del mazo.' }, en: { play: (card: string) => `You can play ${card}.`, wild: (card: string) => `Keep the 8 for when you have nothing else; play ${card} now.`, draw: 'You have nothing to play: draw from the stock.' }, it: { play: (card: string) => `Puoi giocare ${card}.`, wild: (card: string) => `Tieni l’8 per quando non hai altro; ora gioca ${card}.`, draw: 'Non hai carte da giocare: pesca dal mazzo.' }, eu: { play: (card: string) => `${card} jokatu dezakezu.`, wild: (card: string) => `Gorde 8a beste kartarik ez duzunerako; orain jokatu ${card}.`, draw: 'Ez daukazu jokatzeko kartarik: hartu mazotik.' } } as const

type Props = { language: Language; profile: Profile | null; practice?: { onExit: () => void } }

export function LocalOcho({ language, profile, practice }: Props) {
  const hint = (state: OchoState, playerId: string, lang: Language) => {
    const h = hints[lang]; const options = ochoPlayable(state, playerId)
    if (options.length === 0) return h.draw
    const plain = options.filter((card) => card.rank !== 8).sort((x, y) => y.rank - x.rank)[0]
    return plain ? h.play(americanCardName(plain, lang)) : h.wild(americanCardName(options[0], lang))
  }
  return <LocalHotseat optionsGame="ocho" engine={ochoEngine} rules="ocho" title={ochoTitle} intro={intro} language={language} profile={profile} practice={practice} hint={hint}
    winnersOf={(state) => state.winners}
    renderTable={({ view, hand, meId, label, act, actions, top }) => <OchoTable view={view} hand={hand} meId={meId} language={language} label={label} top={top} onPlay={(cardId, suit) => act({ type: 'play', cardId, suit })} onDraw={() => act({ type: 'draw' })} onNextHand={() => act({ type: 'next-hand' })} actions={actions} />} />
}
