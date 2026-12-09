import type { OchoPublicView } from '../domain/ocho'
import { OCHO_MAX_PLAYERS, OCHO_MIN_PLAYERS } from '../domain/ocho'
import type { DigitalRoom } from '../domain/room'
import type { PokerCard } from '../domain/pokerCards'
import { DigitalGameRoom } from './DigitalGameRoom'
import type { Language } from './language'
import { ochoTitle } from './LocalOcho'
import { ochoCopy, OchoTable } from './OchoTable'

type Props = { room: DigitalRoom; memberId: string | null; language: Language; onLeave: () => void; onRoomChange?: (room: DigitalRoom) => void; signedIn?: boolean }

export function DigitalOchoRoom({ language, ...rest }: Props) {
  const t = ochoCopy[language]
  return <DigitalGameRoom<OchoPublicView, PokerCard[]> optionsGame="ocho" {...rest} language={language} functionName="ocho-game" rules="ocho" title={ochoTitle} minPlayers={OCHO_MIN_PLAYERS} maxPlayers={OCHO_MAX_PLAYERS}
    turnOf={(view) => view.phase === 'playing' ? view.activePlayerId : null} finished={(view) => view.phase === 'finished'} stamp={(view) => `${view.hand}-${view.stockCount}-${view.top.id}-${view.activePlayerId}`}
    result={(view) => { const names = view.winners.map((id) => view.seats.find((seat) => seat.id === id)?.name ?? '').join(t.and); return { subtitle: view.winners.length === 1 ? t.winner(names) : t.winners(names), rows: view.seats.map((seat) => ({ name: seat.name, value: String(view.scores[seat.id]), winner: view.winners.includes(seat.id) })) } }}
    renderTable={({ view, hand, meId, label, send, pending, actions }) => <OchoTable view={view} hand={hand} meId={meId} language={language} label={label} pending={pending} onPlay={(cardId, suit) => send({ type: 'play', cardId, suit })} onDraw={() => send({ type: 'draw' })} onNextHand={() => send({ type: 'next-hand' })} actions={actions} />} />
}
