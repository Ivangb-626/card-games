import type { PokerCard } from '../domain/pokerCards'
import type { DigitalRoom } from '../domain/room'
import { SPADES_PLAYERS, type SpadesPublicView } from '../domain/spades'
import { DigitalGameRoom } from './DigitalGameRoom'
import type { Language } from './language'
import { spadesTitle } from './LocalSpades'
import { SpadesTable, spadesCopy } from './SpadesTable'

type Props = { room: DigitalRoom; memberId: string | null; language: Language; onLeave: () => void; onRoomChange?: (room: DigitalRoom) => void; signedIn?: boolean }

export function DigitalSpadesRoom({ language, ...rest }: Props) {
  const t = spadesCopy[language]
  return <DigitalGameRoom<SpadesPublicView, PokerCard[]> optionsGame="spades" {...rest} language={language} functionName="spades-game" rules="spades" title={spadesTitle} minPlayers={SPADES_PLAYERS} maxPlayers={SPADES_PLAYERS}
    turnOf={(view) => view.phase === 'playing' || view.phase === 'bidding' ? view.activePlayerId : null} finished={(view) => view.phase === 'finished'} stamp={(view) => `${view.hand}-${view.phase}-${view.tricksPlayed}-${view.trick.length}-${Object.values(view.bids).filter((bid) => bid !== null).length}-${view.activePlayerId}`}
    result={(view) => ({ subtitle: t.winner(view.winners.map((id) => view.seats.find((seat) => seat.id === id)?.name ?? '').join(t.and)), rows: view.seats.map((seat, index) => ({ name: seat.name, value: String(view.scores[index % 2]), winner: view.winners.includes(seat.id) })) })}
    renderTable={({ view, hand, meId, label, send, pending, actions }) => <SpadesTable view={view} hand={hand} meId={meId} language={language} label={label} pending={pending} onBid={(bid) => send({ type: 'bid', bid })} onPlay={(cardId) => send({ type: 'play', cardId })} onNextHand={() => send({ type: 'next-hand' })} actions={actions} />} />
}
