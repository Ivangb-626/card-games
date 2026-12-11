import type { DigitalRoom } from '../domain/room'
import type { VariantPresets } from '../domain/variants'
import { DigitalBlackjackRoom } from './DigitalBlackjackRoom'
import { DigitalBriscaRoom } from './DigitalBriscaRoom'
import { DigitalChinchonRoom } from './DigitalChinchonRoom'
import { DigitalCinquilloRoom } from './DigitalCinquilloRoom'
import { DigitalEscobaRoom } from './DigitalEscobaRoom'
import { DigitalGinRoom } from './DigitalGinRoom'
import { DigitalHeartsRoom } from './DigitalHeartsRoom'
import { DigitalKlondikeRoom } from './DigitalKlondikeRoom'
import { DigitalMusRoom } from './DigitalMusRoom'
import { DigitalOchoRoom } from './DigitalOchoRoom'
import { DigitalPokerRoom } from './DigitalPokerRoom'
import { DigitalRatscrewRoom } from './DigitalRatscrewRoom'
import { DigitalSieteRoom } from './DigitalSieteRoom'
import { DigitalSpadesRoom } from './DigitalSpadesRoom'
import { DigitalTuteRoom } from './DigitalTuteRoom'
import type { Language } from './language'
import type { Route } from './routes'

type View = Exclude<Route['name'], 'room'>

type Props = {
  room: DigitalRoom
  digitalIdentityId: string | null
  language: Language
  signedIn: boolean
  variantPresets: VariantPresets | null
  onVariantPresetsChange: (presets: VariantPresets) => void
  onRoomChange: (room: DigitalRoom) => void
  /** Vuelve al modo de este juego (o, sin argumento, a la sala/menú por defecto de Chinchón/Póker). */
  onLeave: (target?: View) => void
  onGoHome: () => void
}

/**
 * ARQ-02: qué componente de sala renderizar según `room.gameType`. Antes era una cadena de 14 condicionales en
 * `App.tsx`; aquí solo se reordena ese mismo código a una tabla, sin cambiar ninguna prop ni comportamiento.
 */
export function DigitalRoomSwitch({ room, digitalIdentityId, language, signedIn, variantPresets, onVariantPresetsChange, onRoomChange, onLeave, onGoHome }: Props) {
  const memberId = room.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null
  const common = { room, memberId, language, onRoomChange, signedIn }
  const withVariants = { ...common, variantPresets, onVariantPresetsChange }

  switch (room.gameType) {
    case 'ratscrew':
      return <DigitalRatscrewRoom {...withVariants} onLeave={() => onLeave('digital-ratscrew')} />
    case 'brisca':
      return <DigitalBriscaRoom {...withVariants} onLeave={() => onLeave('digital-brisca')} />
    case 'sieteymedio':
      return <DigitalSieteRoom {...withVariants} onLeave={() => onLeave('digital-sieteymedio')} />
    case 'blackjack':
      return <DigitalBlackjackRoom {...common} onLeave={() => onLeave('digital-blackjack')} />
    case 'ocho':
      return <DigitalOchoRoom {...common} onLeave={() => onLeave('digital-ocho')} />
    case 'hearts':
      return <DigitalHeartsRoom {...common} onLeave={() => onLeave('digital-hearts')} />
    case 'spades':
      return <DigitalSpadesRoom {...common} onLeave={() => onLeave('digital-spades')} />
    case 'gin':
      return <DigitalGinRoom {...common} onLeave={() => onLeave('digital-gin')} />
    case 'klondike':
      return <DigitalKlondikeRoom {...common} onLeave={() => onLeave('digital-klondike')} />
    case 'mus':
      return <DigitalMusRoom {...common} onLeave={() => onLeave('digital-mus')} />
    case 'cinquillo':
      return <DigitalCinquilloRoom {...withVariants} onLeave={() => onLeave('digital-cinquillo')} />
    case 'tute':
      return <DigitalTuteRoom {...withVariants} onLeave={() => onLeave('digital-tute')} />
    case 'escoba':
      return <DigitalEscobaRoom {...withVariants} onLeave={() => onLeave('digital-escoba')} />
    case 'poker':
      return (
        <DigitalPokerRoom
          {...withVariants}
          onLeave={() => onLeave(room.physical ? 'physical-poker-room' : 'digital-poker')}
          onGoHome={onGoHome}
        />
      )
    default:
      return (
        <DigitalChinchonRoom
          {...withVariants}
          onLeave={() => onLeave()}
          onGoHome={onGoHome}
        />
      )
  }
}
