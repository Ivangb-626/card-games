import { HEARTS_PLAYERS, type HeartsPublicView } from '../domain/hearts'
import type { PokerCard } from '../domain/pokerCards'
import type { DigitalRoom } from '../domain/room'
import { DigitalGameRoom } from './DigitalGameRoom'
import { HeartsTable, heartsCopy } from './HeartsTable'
import type { Language } from './language'
import { heartsTitle } from './LocalHearts'

type Props = { room: DigitalRoom; memberId: string | null; language: Language; onLeave: () => void; onRoomChange?: (room: DigitalRoom) => void; signedIn?: boolean }

export function DigitalHeartsRoom({ language, ...rest }: Props) {
  const t = heartsCopy[language]
  return <DigitalGameRoom<HeartsPublicView, PokerCard[]> optionsGame="hearts" {...rest} language={language} functionName="hearts-game" rules="hearts" title={heartsTitle} minPlayers={HEARTS_PLAYERS} maxPlayers={HEARTS_PLAYERS}
    turnOf={(view) => view.phase === 'playing' || view.phase === 'passing' ? view.activePlayerId : null} finished={(view) => view.phase === 'finished'} stamp={(view) => `${view.hand}-${view.phase}-${view.tricksPlayed}-${view.trick.length}-${view.passed.length}-${view.activePlayerId}`}
    result={(view) => { const names = view.winners.map((id) => view.seats.find((seat) => seat.id === id)?.name ?? '').join(t.and); return { subtitle: view.winners.length === 1 ? t.winner(names) : t.winners(names), rows: view.seats.map((seat) => ({ name: seat.name, value: String(view.scores[seat.id]), winner: view.winners.includes(seat.id) })) } }}
    renderTable={({ view, hand, meId, label, send, pending, actions }) => <HeartsTable view={view} hand={hand} meId={meId} language={language} label={label} pending={pending} onPass={(cardIds) => send({ type: 'pass', cardIds })} onPlay={(cardId) => send({ type: 'play', cardId })} onNextHand={() => send({ type: 'next-hand' })} actions={actions} />} />
}
