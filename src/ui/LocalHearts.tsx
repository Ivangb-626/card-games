import { heartsEngine } from '../domain/engines'
import { heartsLegalCards, HEARTS_PASS_COUNT, type HeartsState } from '../domain/hearts'
import { nextHeartsBotMove } from '../domain/hearts'
import type { Profile } from '../domain/profile'
import { americanCardName } from './AmericanCard'
import { HeartsTable } from './HeartsTable'
import type { Language } from './language'
import { LocalHotseat } from './LocalHotseat'

export const heartsTitle = { es: 'Corazones', en: 'Hearts', it: 'Cuori', eu: 'Bihotzak' } as const
const intro = { es: 'Cuatro jugadores: evita los corazones y la dama de picas. En un solo móvil o con bots.', en: 'Four players: avoid hearts and the queen of spades. On one phone or with bots.', it: 'Quattro giocatori: evita i cuori e la donna di picche. Su un telefono o con bot.', eu: 'Lau jokalari: saihestu bihotzak eta pikako erreginak. Mugikor batean edo botekin.' } as const
const hints = {
  es: { pass: (cards: string) => `Pasa tus cartas más peligrosas: ${cards}.`, play: (card: string) => `Una buena jugada es ${card}: no te lleva puntos.`, only: (card: string) => `Solo puedes jugar ${card}.` },
  en: { pass: (cards: string) => `Pass your most dangerous cards: ${cards}.`, play: (card: string) => `A good play is ${card}: it keeps you from taking points.`, only: (card: string) => `You can only play ${card}.` },
  it: { pass: (cards: string) => `Passa le carte più pericolose: ${cards}.`, play: (card: string) => `Una buona giocata è ${card}: non ti fa prendere punti.`, only: (card: string) => `Puoi giocare solo ${card}.` },
  eu: { pass: (cards: string) => `Pasatu zure karta arriskutsuenak: ${cards}.`, play: (card: string) => `Jokaldi on bat ${card} da: ez dizu punturik ekartzen.`, only: (card: string) => `${card} bakarrik jokatu dezakezu.` },
} as const

type Props = { language: Language; profile: Profile | null; practice?: { onExit: () => void } }

export function LocalHearts({ language, profile, practice }: Props) {
  const hint = (state: HeartsState, playerId: string, lang: Language) => {
    const h = hints[lang]
    const move = nextHeartsBotMove(state, [playerId])
    if (!move || 'wait' in move) return ''
    if (move.action.type === 'pass') return h.pass(move.action.cardIds.map((id) => americanCardName(state.hands[playerId].find((card) => card.id === id)!, lang)).slice(0, HEARTS_PASS_COUNT).join(', '))
    if (move.action.type !== 'play') return ''
    const cardId = move.action.cardId
    const card = state.hands[playerId].find((item) => item.id === cardId)
    if (!card) return ''
    return heartsLegalCards(state, playerId).length === 1 ? h.only(americanCardName(card, lang)) : h.play(americanCardName(card, lang))
  }
  return <LocalHotseat optionsGame="hearts" engine={heartsEngine} rules="hearts" title={heartsTitle} intro={intro} language={language} profile={profile} practice={practice} fixedPlayers={4} hint={hint}
    winnersOf={(state) => state.winners}
    renderTable={({ view, hand, meId, label, act, actions, top }) => <HeartsTable view={view} hand={hand} meId={meId} language={language} label={label} top={top} onPass={(cardIds) => act({ type: 'pass', cardIds })} onPlay={(cardId) => act({ type: 'play', cardId })} onNextHand={() => act({ type: 'next-hand' })} actions={actions} />} />
}
