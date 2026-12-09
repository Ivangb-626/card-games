import { GIN_PLAYERS, type GinPublicView } from '../domain/gin'
import type { PokerCard } from '../domain/pokerCards'
import type { DigitalRoom } from '../domain/room'
import { DigitalGameRoom } from './DigitalGameRoom'
import { GinTable, ginCopy } from './GinTable'
import type { Language } from './language'
import { ginTitle } from './LocalGin'

type Props = { room: DigitalRoom; memberId: string | null; language: Language; onLeave: () => void; onRoomChange?: (room: DigitalRoom) => void; signedIn?: boolean }

export function DigitalGinRoom({ language, ...rest }: Props) {
  const t = ginCopy[language]
  return <DigitalGameRoom<GinPublicView, PokerCard[]> optionsGame="gin" {...rest} language={language} functionName="gin-game" rules="gin" title={ginTitle} minPlayers={GIN_PLAYERS} maxPlayers={GIN_PLAYERS}
    turnOf={(view) => view.phase === 'playing' ? view.activePlayerId : null} finished={(view) => view.phase === 'finished'} stamp={(view) => `${view.hand}-${view.step}-${view.stockCount}-${view.top?.id}-${view.activePlayerId}`}
    result={(view) => { const names = view.winners.map((id) => view.seats.find((seat) => seat.id === id)?.name ?? '').join(t.and); return { subtitle: view.winners.length === 1 ? t.winner(names) : t.winners(names), rows: view.seats.map((seat) => ({ name: seat.name, value: String(view.scores[seat.id]), winner: view.winners.includes(seat.id) })) } }}
    renderTable={({ view, hand, meId, label, send, pending, actions }) => <GinTable view={view} hand={hand} meId={meId} language={language} label={label} pending={pending} onDraw={(from) => send({ type: 'draw', from })} onDiscard={(cardId) => send({ type: 'discard', cardId })} onKnock={(cardId) => send({ type: 'knock', cardId })} onNextHand={() => send({ type: 'next-hand' })} actions={actions} />} />
}
