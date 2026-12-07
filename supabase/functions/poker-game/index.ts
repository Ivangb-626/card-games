// Árbitro del póker digital: valida cada jugada con el motor compartido, reparte con aleatoriedad segura,
// mide el plazo para deshacer y publica la vista común y las cartas privadas de cada jugador.
import type { DigitalPokerAction } from '../_shared/digitalPoker.ts'
import { pokerEngine } from '../_shared/engines.ts'
import { POKER_MAX_PLAYERS, pokerConfigFor } from '../_shared/poker.ts'
import { serveRoomGame } from '../_shared/roomGameServer.ts'
import { readPokerVariants, type PokerVariants } from '../_shared/variants.ts'

/** bot-step: cualquiera de la sala pide que juegue el bot al que le toque; el servidor decide la jugada. */
type GameAction = DigitalPokerAction | { type: 'start-game'; startingStack: number; smallBlind: number; variants: PokerVariants } | { type: 'bot-step' } | { type: 'rematch' }

/** Jugadas normales: con un jugador ausente se paran y solo quedan las herramientas del anfitrión. */
const PLAY_ACTIONS = new Set(['fold', 'check', 'call', 'bet', 'raise', 'all-in', 'undo', 'start-hand', 'bot-step'])

const isId = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length < 80
const isInteger = (value: unknown): value is number => Number.isSafeInteger(value)
const isText = (value: unknown): value is string => typeof value === 'string' && value.length <= 400

function readPayouts(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const entries = Object.entries(value as Record<string, unknown>)
  if (entries.length > 64 || !entries.every(([id, amount]) => isId(id) && isInteger(amount))) return null
  return Object.fromEntries(entries) as Record<string, number>
}

function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  switch (candidate.type) {
    case 'start-game':
      return isInteger(candidate.startingStack) && isInteger(candidate.smallBlind)
        ? { type: 'start-game', startingStack: candidate.startingStack, smallBlind: candidate.smallBlind, variants: readPokerVariants(candidate.variants) }
        : null
    case 'fold':
    case 'check':
    case 'call':
    case 'all-in':
    case 'undo':
    case 'start-hand':
    case 'void-hand':
    case 'pause':
    case 'resume':
    case 'finish-game':
    case 'show-hand':
    case 'rematch':
    case 'bot-step':
    case 'request-rebuy':
      return { type: candidate.type }
    case 'approve-rebuy':
    case 'reject-rebuy':
      return isId(candidate.playerId) ? { type: candidate.type, playerId: candidate.playerId } : null
    case 'award-pots': {
      // Ganadores de cada bote en la sala física: como mucho 10 botes de hasta 9 jugadores.
      const winners = candidate.winners
      const valid = Array.isArray(winners) && winners.length > 0 && winners.length <= 10
        && winners.every((ids) => Array.isArray(ids) && ids.length > 0 && ids.length <= 9 && ids.every(isId))
      return valid ? { type: 'award-pots', winners: winners as string[][] } : null
    }
    case 'bet':
    case 'raise':
      return isInteger(candidate.to) ? { type: candidate.type, to: candidate.to } : null
    case 'request-join':
      // El nombre es el de la sala: el servidor lo pone, no el cliente.
      return { type: 'request-join', name: '' }
    case 'act-for-absent':
      return isId(candidate.playerId) && (candidate.move === 'check' || candidate.move === 'fold')
        ? { type: 'act-for-absent', playerId: candidate.playerId, move: candidate.move }
        : null
    case 'adjust-stack':
      return isId(candidate.playerId) && isInteger(candidate.stack) && isText(candidate.reason)
        ? { type: 'adjust-stack', playerId: candidate.playerId, stack: candidate.stack, reason: candidate.reason }
        : null
    case 'expel':
    case 'approve-join':
    case 'reject-join':
      return isId(candidate.playerId) ? { type: candidate.type, playerId: candidate.playerId } : null
    case 'change-blinds':
      return isInteger(candidate.smallBlind) ? { type: 'change-blinds', smallBlind: candidate.smallBlind } : null
    case 'correct-bet':
      return isId(candidate.playerId) && isInteger(candidate.bet) ? { type: 'correct-bet', playerId: candidate.playerId, bet: candidate.bet } : null
    case 'set-hand-hints':
      return typeof candidate.live === 'boolean' && typeof candidate.end === 'boolean'
        ? { type: 'set-hand-hints', live: candidate.live, end: candidate.end }
        : null
    case 'settle-manually': {
      const payouts = readPayouts(candidate.payouts)
      return isInteger(candidate.pot) && payouts && isText(candidate.reason)
        ? { type: 'settle-manually', pot: candidate.pot, payouts, reason: candidate.reason }
        : null
    }
    default:
      return null
  }
}

/** Datos públicos del evento: importes y decisiones, nunca cartas. */
function publicEventData(action: DigitalPokerAction): Record<string, unknown> {
  const { type: _type, ...data } = action as Record<string, unknown>
  return data
}

serveRoomGame({
  engine: pokerEngine,
  eventPrefix: 'poker',
  readAction,
  // En el póker la máquina no juega por los ausentes.
  autoPlay: false,
  expelledMayCall: true,
  setup: ({ room, members, me }, action) => {
    // La sala física (cartas reales) se crea desde Contadores; ahí no juegan bots: se quedan sin asiento.
    const physical = room.physical === true
    const seated = physical ? members.filter((member) => !member.is_bot) : members
    const config = action.type === 'start-game' ? pokerConfigFor(action.startingStack, action.smallBlind) : pokerConfigFor(0, 0)
    const variants = action.type === 'start-game' ? action.variants : undefined
    return {
      seats: seated.slice(0, POKER_MAX_PLAYERS).map((member) => member.is_bot
        ? { id: member.id, name: member.display_name, bot: true as const }
        : { id: member.id, name: member.display_name }),
      setup: { hostId: me.id, config, physical, variants },
      eventData: { ...config, physical, ...(variants ? { variants } : {}) },
    }
  },
  // Revancha con la configuración y las reglas del principio; con cartas reales, sin bots.
  rematch: (state, { me }, seats) => {
    const physical = state.poker.mode === 'physical'
    return {
      seats: (physical ? seats.filter((seat) => !seat.bot) : seats).slice(0, POKER_MAX_PLAYERS),
      setup: { hostId: me.id, config: state.startConfig ?? state.poker.config, physical, variants: state.poker.variants },
    }
  },
  // En pausa por ausencia el anfitrión puede actuar por el ausente (pasar o retirarse), expulsarlo o anular la mano.
  allowedWhilePaused: (action) => !PLAY_ACTIONS.has(action.type),
  // El nombre de quien pide entrar es el de la sala: el servidor lo pone, no el cliente.
  toEngineAction: (action, me): DigitalPokerAction => action.type === 'request-join' ? { type: 'request-join', name: me.display_name } : action as DigitalPokerAction,
  eventData: (action) => action.type === 'request-join' ? {} : publicEventData(action),
})
