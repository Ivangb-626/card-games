import { ginEngine } from '../domain/engines'
import { ginDeadwoodAfter, nextGinBotMove, type GinState } from '../domain/gin'
import type { Profile } from '../domain/profile'
import { americanCardName } from './AmericanCard'
import { GinTable } from './GinTable'
import type { Language } from './language'
import { LocalHotseat } from './LocalHotseat'

export const ginTitle = { es: 'Gin Rummy', en: 'Gin Rummy', it: 'Ginnala', eu: 'Gin Rummy' } as const
const intro = { es: 'Dos jugadores: combina tus cartas y cierra con pocos puntos sueltos. En un solo móvil o contra un bot.', en: 'Two players: meld your cards and knock with little deadwood. On one phone or against a bot.', it: 'Due giocatori: combina le carte e chiudi con pochi punti isolati. Su un telefono o contro un bot.', eu: 'Bi jokalari: konbinatu zure kartak eta itxi puntu solte gutxirekin. Mugikor batean edo bot baten aurka.' } as const
const hints = {
  es: { drawDiscard: (card: string) => `Coger ${card} del descarte te baja los puntos sueltos.`, drawStock: 'El descarte no te ayuda: roba del mazo.', discard: (card: string, after: number) => `Descarta ${card}: te quedan ${after} puntos sueltos.`, knock: (card: string, after: number) => `Puedes cerrar descartando ${card}: te quedan ${after} puntos sueltos.` },
  en: { drawDiscard: (card: string) => `Taking ${card} from the discard lowers your deadwood.`, drawStock: 'The discard does not help: draw from the stock.', discard: (card: string, after: number) => `Discard ${card}: you keep ${after} deadwood points.`, knock: (card: string, after: number) => `You can knock by discarding ${card}: you keep ${after} deadwood points.` },
  it: { drawDiscard: (card: string) => `Prendere ${card} dallo scarto abbassa i tuoi punti isolati.`, drawStock: 'Lo scarto non ti aiuta: pesca dal mazzo.', discard: (card: string, after: number) => `Scarta ${card}: ti restano ${after} punti isolati.`, knock: (card: string, after: number) => `Puoi chiudere scartando ${card}: ti restano ${after} punti isolati.` },
  eu: { drawDiscard: (card: string) => `${card} baztertutakoetatik hartzeak zure puntu solteak jaisten ditu.`, drawStock: 'Baztertutakoak ez du laguntzen: hartu mazotik.', discard: (card: string, after: number) => `Baztertu ${card}: ${after} puntu solte geratzen zaizkizu.`, knock: (card: string, after: number) => `${card} baztertuz itxi dezakezu: ${after} puntu solte geratzen zaizkizu.` },
} as const

type Props = { language: Language; profile: Profile | null; practice?: { onExit: () => void } }

export function LocalGin({ language, profile, practice }: Props) {
  const hint = (state: GinState, playerId: string, lang: Language) => {
    const h = hints[lang]; const move = nextGinBotMove(state, [playerId])
    if (!move || 'wait' in move) return ''
    const action = move.action
    if (action.type === 'draw') { const top = state.discard[state.discard.length - 1]; return action.from === 'discard' && top ? h.drawDiscard(americanCardName(top, lang)) : h.drawStock }
    if (action.type !== 'discard' && action.type !== 'knock') return ''
    const card = state.hands[playerId].find((item) => item.id === action.cardId)
    if (!card) return ''
    const after = ginDeadwoodAfter(state.hands[playerId], card.id)
    return action.type === 'knock' ? h.knock(americanCardName(card, lang), after) : h.discard(americanCardName(card, lang), after)
  }
  return <LocalHotseat optionsGame="gin" engine={ginEngine} rules="gin" title={ginTitle} intro={intro} language={language} profile={profile} practice={practice} fixedPlayers={2} hint={hint}
    winnersOf={(state) => state.winners}
    renderTable={({ view, hand, meId, label, act, actions, top }) => <GinTable view={view} hand={hand} meId={meId} language={language} label={label} top={top} onDraw={(from) => act({ type: 'draw', from })} onDiscard={(cardId) => act({ type: 'discard', cardId })} onKnock={(cardId) => act({ type: 'knock', cardId })} onNextHand={() => act({ type: 'next-hand' })} actions={actions} />} />
}
