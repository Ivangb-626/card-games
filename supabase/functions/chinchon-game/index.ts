// Árbitro de la partida de Chinchón digital: valida cada jugada con el motor compartido,
// guarda el estado completo y publica la vista común y la mano privada de cada jugador.
import { chinchonEngine } from '../_shared/engines.ts'
import { addLateSeats, applyDigitalAction, DIGITAL_MAX_PLAYERS, publicEventData, type DigitalAction } from '../_shared/digitalChinchon.ts'
import { json, secureRandom, serveRoomGame } from '../_shared/roomGameServer.ts'
import { readChinchonVariants, type ChinchonVariants } from '../_shared/variants.ts'

/** bot-step: cualquiera de la sala pide que juegue el bot al que le toque; el servidor decide la jugada. */
type GameAction = DigitalAction | { type: 'start-game'; variants: ChinchonVariants } | { type: 'join-game' } | { type: 'bot-step' } | { type: 'rematch' }

/** Combinaciones fijadas por el jugador: como mucho 3 de hasta 7 ids de carta cortos. */
function readFixedMelds(value: unknown): string[][] | null {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > 3) return null
  const valid = value.every((meld) => Array.isArray(meld) && meld.length >= 3 && meld.length <= 7
    && meld.every((id) => typeof id === 'string' && id.length > 0 && id.length < 40))
  return valid ? value as string[][] : null
}

/** Anclajes de comodín: como mucho uno por comodín, con ids de carta cortos. */
function readJokerPins(value: unknown): Record<string, string> | null {
  if (value === undefined) return {}
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const entries = Object.entries(value as Record<string, unknown>)
  if (entries.length > 2) return null
  const valid = entries.every(([jokerId, anchorId]) =>
    jokerId.length > 0 && jokerId.length < 40 && typeof anchorId === 'string' && anchorId.length > 0 && anchorId.length < 40)
  return valid ? Object.fromEntries(entries) as Record<string, string> : null
}

function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  const withCard = typeof candidate.cardId === 'string' && candidate.cardId.length > 0 && candidate.cardId.length < 40
  switch (candidate.type) {
    case 'start-game':
      // Las variantes que elige el anfitrión; lo que no sea válido se queda en las clásicas.
      return { type: 'start-game', variants: readChinchonVariants(candidate.variants) }
    case 'join-game':
    case 'rematch':
    case 'bot-step':
    case 'draw-deck':
    case 'draw-discard':
    case 'lay-off-ready':
    case 'rejoin':
    case 'start-next-round':
    case 'ready-next-round':
      return { type: candidate.type }
    case 'discard':
    case 'take-back':
      return withCard ? { type: candidate.type, cardId: candidate.cardId as string } : null
    case 'end-game':
    case 'undo':
      return { type: candidate.type }
    case 'expel':
      return typeof candidate.playerId === 'string' && candidate.playerId.length > 0 && candidate.playerId.length < 40
        ? { type: 'expel', playerId: candidate.playerId }
        : null
    case 'close': {
      if (!withCard) return null
      if (candidate.jokerEnd !== undefined && candidate.jokerEnd !== 'low' && candidate.jokerEnd !== 'high') return null
      const jokerPins = readJokerPins(candidate.jokerPins)
      if (!jokerPins) return null
      const melds = readFixedMelds(candidate.melds)
      if (!melds) return null
      const suits = ['oros', 'copas', 'espadas', 'bastos']
      if (candidate.jokerSuit !== undefined && !suits.includes(candidate.jokerSuit as string)) return null
      return {
        type: 'close',
        cardId: candidate.cardId as string,
        jokerEnd: candidate.jokerEnd as 'low' | 'high' | undefined,
        jokerPins,
        jokerSuit: candidate.jokerSuit as 'oros' | 'copas' | 'espadas' | 'bastos' | undefined,
        melds,
      }
    }
    case 'lay-off':
      if (candidate.jokerEnd !== undefined && candidate.jokerEnd !== 'low' && candidate.jokerEnd !== 'high') return null
      return withCard && Number.isSafeInteger(candidate.meldIndex)
        ? {
            type: 'lay-off',
            cardId: candidate.cardId as string,
            meldIndex: candidate.meldIndex as number,
            jokerEnd: candidate.jokerEnd as 'low' | 'high' | undefined,
          }
        : null
    default:
      return null
  }
}

serveRoomGame({
  engine: chinchonEngine,
  eventPrefix: 'chinchon',
  readAction,
  autoPlay: true,
  setup: ({ members, me }, action) => {
    const variants = action.type === 'start-game' ? action.variants : undefined
    return {
      seats: members.map((member) => member.is_bot
        ? { id: member.id, name: member.display_name, bot: true as const }
        : { id: member.id, name: member.display_name }),
      setup: { hostId: me.id, variants },
      eventData: variants ? { variants } : {},
    }
  },
  // Revancha con las mismas reglas; como mucho caben los jugadores de siempre.
  rematch: (state, { me }, seats) => ({ seats: seats.slice(0, DIGITAL_MAX_PLAYERS), setup: { hostId: me.id, variants: state.variants } }),
  // Quien haya entrado en la sala con la partida empezada se sienta entre rondas.
  prepare: (state, { members }) =>
    addLateSeats(state, members.filter((member) => !member.is_bot && !member.expelled).map((member) => ({ id: member.id, name: member.display_name }))),
  handle: async (action, { admin, roomId, me, stored, state, version, save }) => {
    if (action.type === 'join-game') {
      // Sin asientos nuevos, addLateSeats devuelve el mismo estado y no hay nada que guardar.
      if (state === stored) return json({ ok: true, version })
      return save(state, me.id, 'chinchon_player_joined', {})
    }
    if (action.type === 'expel') {
      // Se admite también con la partida en pausa: es una de las herramientas del anfitrión.
      const result = applyDigitalAction(state, me.id, action, secureRandom)
      if (!result.ok) return json({ error: result.error }, 400)
      const response = await save(result.state, me.id, 'chinchon_expel', { ...action })
      if (response.ok) await admin.from('room_members').update({ expelled: true, auto_play: false }).eq('id', action.playerId).eq('room_id', roomId)
      return response
    }
    return null
  },
  // En pausa solo se admiten las herramientas del anfitrión: jugar por el ausente (en la sala), expulsarlo o acabar.
  allowedWhilePaused: (action) => action.type === 'end-game',
  toEngineAction: (action) => action as DigitalAction,
  eventData: publicEventData,
})
