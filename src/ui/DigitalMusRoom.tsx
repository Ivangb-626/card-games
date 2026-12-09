import type { ChinchonCard } from '../domain/chinchon'
import { MUS_PLAYERS, type MusPublicView } from '../domain/mus'
import type { DigitalRoom } from '../domain/room'
import { DigitalGameRoom } from './DigitalGameRoom'
import type { Language } from './language'
import { musTitle } from './LocalMus'
import { MusTable, musCopy } from './MusTable'

type Props = { room: DigitalRoom; memberId: string | null; language: Language; onLeave: () => void; onRoomChange?: (room: DigitalRoom) => void; signedIn?: boolean }

export function DigitalMusRoom({ language, ...rest }: Props) {
  const t = musCopy[language]
  return <DigitalGameRoom<MusPublicView, ChinchonCard[]> optionsGame="mus" {...rest} language={language} functionName="mus-game" rules="mus" title={musTitle} minPlayers={MUS_PLAYERS} maxPlayers={MUS_PLAYERS}
    turnOf={(view) => view.phase === 'hand-ended' || view.phase === 'finished' ? null : view.activePlayerId} finished={(view) => view.phase === 'finished'} stamp={(view) => `${view.game}-${view.hand}-${view.phase}-${view.lance}-${view.activePlayerId}-${view.results.length}-${view.bet?.stake ?? 0}-${view.passed.length}-${view.musRounds}`}
    result={(view) => ({ subtitle: t.matchWon(view.winners.map((id) => view.seats.find((seat) => seat.id === id)?.name ?? '').join(t.and)), rows: view.seats.map((seat, index) => ({ name: seat.name, value: String(view.games[index % 2]), winner: view.winners.includes(seat.id) })) })}
    renderTable={({ view, hand, meId, label, send, pending, actions }) => <MusTable view={view} hand={hand} meId={meId} language={language} label={label} pending={pending} onAction={send} actions={actions} />} />
}
