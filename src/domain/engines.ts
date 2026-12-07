// Adaptadores de cada juego a las interfaces comunes de `gameEngine.ts`. Los usan las Edge Functions, Todo en uno y
// Contadores. Se comparte tal cual con las Edge Functions: solo importa módulos del dominio con extensión explícita.
import { nextChinchonBotAction } from './chinchonBot.ts'
import {
  applyDigitalAction,
  DIGITAL_MAX_PLAYERS,
  DIGITAL_MIN_PLAYERS,
  privateHands,
  publicView,
  startDigitalGame,
  type DigitalAction,
  type DigitalChinchonState,
  type DigitalError,
  type DigitalPublicView,
} from './digitalChinchon.ts'
import {
  applyDigitalPokerAction,
  digitalPokerPrivateHands,
  digitalPokerPublicView,
  nextPokerBotAction,
  startDigitalPoker,
  type DigitalPokerAction,
  type DigitalPokerError,
  type DigitalPokerPublicView,
  type DigitalPokerState,
} from './digitalPoker.ts'
import type { ChinchonCard } from './chinchon.ts'
import type { EngineResult, GameEngine, MatchSummary, ScoreboardEngine } from './gameEngine.ts'
import { CLASSIC_CHINCHON, CLASSIC_POKER, CLASSIC_RATSCREW, type ChinchonVariants, type PokerVariants, type RatscrewVariants } from './variants.ts'
import {
  addPlayerBetweenRounds,
  adjustRoundScore,
  closeRound,
  createPhysicalGame,
  endGame,
  isGameFinished,
  isPlayerEliminated,
  MAX_PLAYERS,
  MIN_PLAYERS,
  rejoinPlayer,
  setRoundScore,
  startNextRound,
  type PhysicalGame,
  type PhysicalGameError,
  type PhysicalGameResult,
  type PhysicalPlayer,
  type SetupError,
} from './physicalGame.ts'
import {
  applyPokerAction,
  POKER_MAX_PLAYERS,
  POKER_MIN_PLAYERS,
  startPokerGame,
  type PokerAction,
  type PokerConfig,
  type PokerError,
  type PokerSeat,
  type PokerState,
} from './poker.ts'
import type { PokerCard } from './pokerCards.ts'
import {
  applyRatscrewAction,
  cardCount,
  nextRatscrewBotMove,
  ratscrewPublicView,
  RATSCREW_MAX_PLAYERS,
  RATSCREW_MIN_PLAYERS,
  startRatscrew,
  type RatscrewAction,
  type RatscrewError,
  type RatscrewPublicView,
  type RatscrewState,
} from './ratscrew.ts'

// Chinchón

export type ChinchonSetup = { hostId: string; variants?: ChinchonVariants }

export const chinchonEngine: GameEngine<DigitalChinchonState, DigitalAction, DigitalPublicView, ChinchonCard[], DigitalError, ChinchonSetup> = {
  game: 'chinchon',
  minPlayers: DIGITAL_MIN_PLAYERS,
  maxPlayers: DIGITAL_MAX_PLAYERS,
  start: (seats, setup, context) => startDigitalGame(seats, setup.hostId, context.random, setup.variants ?? CLASSIC_CHINCHON),
  apply: (state, actorId, action, context) => applyDigitalAction(state, actorId, action, context.random),
  publicView,
  privateHands,
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'round-ended' ? 'between-rounds' : 'playing',
    round: state.scoreboard.round,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({
      id: seat.id,
      name: seat.name,
      bot: seat.bot === true,
      score: state.scoreboard.scores[seat.id] ?? 0,
      out: isPlayerEliminated(state.scoreboard, seat.id),
    })),
  }),
  waitsFor: (state) => state.phase === 'playing' || state.phase === 'laying-off' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, _context, autoPlay) => {
    const move = nextChinchonBotAction(state, autoPlay)
    return move && { actorId: move.botId, action: move.action }
  },
}

// Póker

/** `physical`: sala con cartas reales creada desde Contadores; ahí no juegan bots. */
export type PokerSetup = { hostId: string; config: PokerConfig; physical?: boolean; variants?: PokerVariants }

function pokerSummary(poker: PokerState, bots: string[]): MatchSummary {
  return {
    status: poker.phase === 'finished' ? 'finished' : poker.phase === 'between-hands' ? 'between-rounds' : 'playing',
    round: poker.hand?.number ?? poker.handNumber,
    turn: poker.phase === 'betting' ? poker.hand?.activePlayerId ?? null : null,
    players: poker.players.map((player) => ({
      id: player.id,
      name: player.name,
      bot: bots.includes(player.id),
      score: player.stack,
      out: player.status !== 'playing',
    })),
  }
}

export const pokerEngine: GameEngine<DigitalPokerState, DigitalPokerAction, DigitalPokerPublicView, PokerCard[], DigitalPokerError, PokerSetup> = {
  game: 'poker',
  minPlayers: POKER_MIN_PLAYERS,
  maxPlayers: POKER_MAX_PLAYERS,
  start: (seats, setup, context) => startDigitalPoker(
    seats.map((seat) => ({ id: seat.id, name: seat.name })),
    setup.hostId,
    setup.config,
    context.random,
    seats.filter((seat) => seat.bot).map((seat) => seat.id),
    setup.physical === true,
    setup.variants ?? CLASSIC_POKER,
  ),
  apply: (state, actorId, action, context) => applyDigitalPokerAction(state, actorId, action, context.now, context.random),
  publicView: digitalPokerPublicView,
  privateHands: digitalPokerPrivateHands,
  summary: (state) => pokerSummary(state.poker, state.bots ?? []),
  waitsFor: (state) => state.poker.phase === 'between-hands' || state.poker.phase === 'finished'
    ? []
    : state.poker.players.filter((player) => player.status === 'playing').map((player) => player.id),
  // En el póker la máquina solo juega por sus bots, nunca por un ausente.
  nextBotMove: (state, context) => {
    const move = nextPokerBotAction(state, context.random)
    return move && { actorId: move.botId, action: move.action }
  },
}

// Egyptian Ratscrew

export type RatscrewSetup = { variants?: RatscrewVariants }

export const ratscrewEngine: GameEngine<RatscrewState, RatscrewAction, RatscrewPublicView, never, RatscrewError, RatscrewSetup> = {
  game: 'ratscrew',
  minPlayers: RATSCREW_MIN_PLAYERS,
  maxPlayers: RATSCREW_MAX_PLAYERS,
  start: (seats, setup, context) => {
    const started = startRatscrew(seats, context.random, context.now, setup.variants ?? CLASSIC_RATSCREW)
    return started.ok ? { ok: true, state: { ...started.state, updatedAt: context.now } } : started
  },
  apply: (state, actorId, action, context) => applyRatscrewAction(state, actorId, action, context.now, context.random),
  publicView: ratscrewPublicView,
  // Nadie ve sus propias cartas: los montones van boca abajo.
  privateHands: () => ({}),
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : 'playing',
    round: 1,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.players.map((player) => ({
      id: player.id,
      name: player.name,
      bot: player.bot === true,
      score: cardCount(state, player.id),
      out: state.eliminated.includes(player.id),
    })),
  }),
  waitsFor: (state) => state.phase === 'finished'
    ? []
    : state.players.filter((player) => !state.eliminated.includes(player.id)).map((player) => player.id),
  // Los ausentes por los que juega la máquina van en el propio estado (`autoPlay`).
  nextBotMove: (state, context) => {
    const move = nextRatscrewBotMove(state, context.now)
    if (!move) return null
    return 'wait' in move ? move : { actorId: move.botId, action: move.action }
  },
}

// Marcadores de Contadores

export type PhysicalChinchonAction =
  | { type: 'set-score'; playerId: string; points: number | null }
  | { type: 'adjust-score'; playerId: string; amount: number }
  | { type: 'close-round' }
  | { type: 'start-next-round' }
  | { type: 'add-player'; player: PhysicalPlayer }
  | { type: 'rejoin'; playerId: string }
  | { type: 'end-game' }

function fromPhysicalResult(result: PhysicalGameResult): EngineResult<PhysicalGame, PhysicalGameError> {
  return result.ok ? { ok: true, state: result.game } : result
}

/** Marcador del Chinchón con cartas reales: rondas, puntos, eliminación a 101 y reenganche. */
/** En Contadores solo aplica la variante que afecta al marcador: los puntos de eliminación. */
export type PhysicalChinchonSetup = { names: string[]; variants?: Pick<ChinchonVariants, 'eliminationScore'> }

export const physicalChinchonScoreboard: ScoreboardEngine<PhysicalGame, PhysicalChinchonAction, PhysicalGameError, PhysicalChinchonSetup, SetupError> = {
  game: 'chinchon',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  start: ({ names, variants }) => {
    const created = createPhysicalGame(names, variants?.eliminationScore ?? CLASSIC_CHINCHON.eliminationScore)
    return created.ok ? { ok: true, state: created.game } : created
  },
  apply: (game, _actorId, action) => {
    switch (action.type) {
      case 'set-score': return fromPhysicalResult(setRoundScore(game, action.playerId, action.points))
      case 'adjust-score': return fromPhysicalResult(adjustRoundScore(game, action.playerId, action.amount))
      case 'close-round': return fromPhysicalResult(closeRound(game))
      case 'start-next-round': return fromPhysicalResult(startNextRound(game))
      case 'add-player': return fromPhysicalResult(addPlayerBetweenRounds(game, action.player))
      case 'rejoin': return fromPhysicalResult(rejoinPlayer(game, action.playerId))
      case 'end-game': return fromPhysicalResult(endGame(game))
    }
  },
  summary: (game) => ({
    status: isGameFinished(game) ? 'finished' : game.roundClosed ? 'between-rounds' : 'playing',
    round: game.round,
    turn: null,
    players: game.players.map((player) => ({
      id: player.id,
      name: player.name,
      bot: false,
      score: game.scores[player.id] ?? 0,
      out: isPlayerEliminated(game, player.id),
    })),
  }),
}

export type PhysicalPokerSetup = { seats: PokerSeat[]; hostId: string; config?: PokerConfig; variants?: PokerVariants }

/** Mesa de póker con cartas reales: ciegas, apuestas, turnos y botes; el administrador asigna los botes. */
export const physicalPokerScoreboard: ScoreboardEngine<PokerState, PokerAction, PokerError, PhysicalPokerSetup> = {
  game: 'poker',
  minPlayers: POKER_MIN_PLAYERS,
  maxPlayers: POKER_MAX_PLAYERS,
  start: ({ seats, hostId, config, variants }) => startPokerGame(seats, hostId, config, 'physical', variants ?? CLASSIC_POKER),
  apply: (state, actorId, action, context) => applyPokerAction(state, actorId ?? state.hostId, action, context.now),
  summary: (state) => pokerSummary(state, []),
}
