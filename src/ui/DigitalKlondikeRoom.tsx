import type { KlondikePublicView } from '../domain/klondike'
import type { DigitalRoom } from '../domain/room'
import { DigitalGameRoom } from './DigitalGameRoom'
import { KlondikeBoard, klondikeCopy } from './KlondikeBoard'
import type { Language } from './language'
import { klondikeTitle } from './LocalKlondike'

type Props = { room: DigitalRoom; memberId: string | null; language: Language; onLeave: () => void; onRoomChange?: (room: DigitalRoom) => void; signedIn?: boolean }

export function DigitalKlondikeRoom({ language, ...rest }: Props) {
  const t = klondikeCopy[language]
  return <DigitalGameRoom<KlondikePublicView, never> optionsGame="klondike" {...rest} language={language} functionName="klondike-game" rules="klondike" title={klondikeTitle} minPlayers={1} maxPlayers={1} solo
    turnOf={() => null} finished={(view) => view.phase === 'finished'} stamp={(view) => `${view.moves}-${view.phase}`}
    result={(view) => ({ subtitle: view.won ? t.won : t.lost, rows: [{ name: klondikeTitle[language], value: `${view.onFoundations}/52`, winner: view.won }] })}
    renderTable={({ view, label, send, pending, actions }) => <KlondikeBoard view={view} language={language} label={label} pending={pending} onDraw={() => send({ type: 'draw' })} onMove={(from, to, count) => send({ type: 'move', from, to, count })} onUndo={() => send({ type: 'undo' })} onGiveUp={() => send({ type: 'give-up' })} actions={actions} />} />
}
