// Adaptadores de cada juego a las interfaces comunes de `gameEngine.ts`. Los usan las Edge Functions, Todo en uno y
// Contadores. Se comparte tal cual con las Edge Functions: solo importa módulos del dominio con extensión explícita.
import { nextChinchonBotAction } from './chinchonBot.ts'
import {
  applyBriscaAction,
  BRISCA_MAX_PLAYERS,
  BRISCA_MIN_PLAYERS,
  briscaPublicView,
  briscaVariantsOf,
  sideOf,
  startBrisca,
  type BriscaAction,
  type BriscaCard,
  type BriscaError,
  type BriscaPublicView,
  type BriscaState,
} from './brisca.ts'
import { nextBriscaBotAction } from './briscaBot.ts'
import {
  applyEscobaAction,
  ESCOBA_MAX_PLAYERS,
  ESCOBA_MIN_PLAYERS,
  escobaPublicView,
  escobaVariantsOf,
  sideOf as escobaSideOf,
  startEscoba,
  type EscobaAction,
  type EscobaCard,
  type EscobaError,
  type EscobaPublicView,
  type EscobaState,
} from './escoba.ts'
import { nextEscobaBotAction } from './escobaBot.ts'
import {
  applyTuteAction,
  sideOf as tuteSideOf,
  startTute,
  TUTE_MAX_PLAYERS,
  TUTE_MIN_PLAYERS,
  tutePublicView,
  tuteVariantsOf,
  type TuteAction,
  type TuteCard,
  type TuteError,
  type TutePublicView,
  type TuteState,
} from './tute.ts'
import { nextTuteBotAction } from './tuteBot.ts'
import {
  applyCinquilloAction,
  CINQUILLO_MAX_PLAYERS,
  CINQUILLO_MIN_PLAYERS,
  cinquilloPublicView,
  cinquilloVariantsOf,
  startCinquillo,
  type CinquilloAction,
  type CinquilloCard,
  type CinquilloError,
  type CinquilloPublicView,
  type CinquilloState,
} from './cinquillo.ts'
import { nextCinquilloBotAction } from './cinquilloBot.ts'
import {
  applySieteAction,
  SIETE_MAX_PLAYERS,
  SIETE_MIN_PLAYERS,
  sietePublicView,
  sieteVariantsOf,
  startSiete,
  type SieteAction,
  type SieteCard,
  type SieteError,
  type SietePublicView,
  type SieteState,
} from './sieteYMedio.ts'
import { nextSieteBotAction } from './sieteYMedioBot.ts'
import { applyOchoAction, nextOchoBotMove, ochoPublicView, OCHO_MAX_PLAYERS, OCHO_MIN_PLAYERS, startOcho, type OchoAction, type OchoError, type OchoPublicView, type OchoState } from './ocho.ts'
import { applyHeartsAction, heartsPublicView, HEARTS_PLAYERS, nextHeartsBotMove, startHearts, type HeartsAction, type HeartsError, type HeartsPublicView, type HeartsState } from './hearts.ts'
import { applySpadesAction, nextSpadesBotMove, spadesPublicView, SPADES_PLAYERS, startSpades, type SpadesAction, type SpadesError, type SpadesPublicView, type SpadesState } from './spades.ts'
import { applyGinAction, ginPublicView, GIN_PLAYERS, nextGinBotMove, startGin, type GinAction, type GinError, type GinPublicView, type GinState } from './gin.ts'
import { applyKlondikeAction, klondikeOnFoundations, klondikePublicView, startKlondike, type KlondikeAction, type KlondikeError, type KlondikePublicView, type KlondikeSetup, type KlondikeState } from './klondike.ts'
import { applyMusAction, musPublicView, MUS_PLAYERS, nextMusBotMove, startMus, type MusAction, type MusError, type MusPublicView, type MusSetup, type MusState } from './mus.ts'
import { pickOption, type GameOptionValues } from './gameOptions.ts'
import {
  applyBlackjackAction,
  blackjackPublicView,
  BLACKJACK_MAX_PLAYERS,
  BLACKJACK_MIN_PLAYERS,
  nextBlackjackBotMove,
  startBlackjack,
  type BlackjackAction,
  type BlackjackError,
  type BlackjackPublicView,
  type BlackjackState,
} from './blackjack.ts'
import {
  applyDigitalAction,
  DIGITAL_MAX_PLAYERS,
  DIGITAL_MIN_PLAYERS,
  privateHands,
  publicView,
  startDigitalGame,
  variantsOf,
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
import { CLASSIC_BRISCA, CLASSIC_CHINCHON, CLASSIC_ESCOBA, CLASSIC_POKER, CLASSIC_RATSCREW, CLASSIC_TUTE, CLASSIC_CINQUILLO, CLASSIC_SIETE_Y_MEDIO, type BriscaVariants, type SieteYMedioVariants, type TuteVariants, type CinquilloVariants, type EscobaVariants, type ChinchonVariants, type PokerVariants, type RatscrewVariants } from './variants.ts'
import {
  addPlayerBetweenRounds,
  adjustRoundScore,
  closeRound,
  createPhysicalGame,
  drawDealer,
  endGame,
  isGameFinished,
  isPlayerEliminated,
  MAX_PLAYERS,
  MIN_PLAYERS,
  rejoinPlayer,
  reopenRound,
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
  pokerVariantsOf,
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

// Temporizador de turno (Fase 10): el estado guarda cuándo empezó el turno en curso y, si se agota, la máquina juega por
// quien no ha jugado. La clave del turno cambia con cada turno nuevo; mientras no cambia, el tiempo sigue corriendo.

/** Marca el inicio del turno si la jugada ha pasado a otro turno (o al empezar). */
function stampTurn<S extends { turnStartedAt?: number }>(before: S | null, after: S, turnKey: (state: S) => string | null, now: number): S {
  const key = turnKey(after)
  if (key === null) return after.turnStartedAt === undefined ? after : { ...after, turnStartedAt: undefined }
  return before && turnKey(before) === key && after.turnStartedAt !== undefined ? after : { ...after, turnStartedAt: now }
}

/** Jugador cuyo turno se ha agotado, o `null` (sin temporizador, sin turno o con tiempo). */
function expiredTurn(turn: string | null, startedAt: number | undefined, seconds: number, now: number): string | null {
  if (!turn || !seconds || startedAt === undefined) return null
  return now - startedAt >= seconds * 1000 ? turn : null
}

const chinchonTurnKey = (state: DigitalChinchonState) => state.phase === 'playing' ? `${state.scoreboard.round}-${state.activePlayerId}` : null

const pokerTurnKey = (state: DigitalPokerState) => {
  const hand = state.poker.hand
  return state.poker.phase === 'betting' && hand?.activePlayerId ? `${hand.number}-${hand.street}-${hand.activePlayerId}-${hand.actions?.length ?? 0}` : null
}

// Chinchón

export type ChinchonSetup = { hostId: string; variants?: ChinchonVariants }

export const chinchonEngine: GameEngine<DigitalChinchonState, DigitalAction, DigitalPublicView, ChinchonCard[], DigitalError, ChinchonSetup> = {
  game: 'chinchon',
  minPlayers: DIGITAL_MIN_PLAYERS,
  maxPlayers: DIGITAL_MAX_PLAYERS,
  start: (seats, setup, context) => {
    const started = startDigitalGame(seats, setup.hostId, context.random, setup.variants ?? CLASSIC_CHINCHON, true)
    return started.ok ? { ok: true, state: stampTurn(null, started.state, chinchonTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyDigitalAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, chinchonTurnKey, context.now) } : result
  },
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
  nextBotMove: (state, context, autoPlay) => {
    const expired = expiredTurn(chinchonTurnKey(state) && state.activePlayerId, state.turnStartedAt, variantsOf(state).turnTimer, context.now)
    const move = nextChinchonBotAction(state, expired ? [...autoPlay, expired] : autoPlay, context.random)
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
  start: (seats, setup, context) => {
    const started = startDigitalPoker(
      seats.map((seat) => ({ id: seat.id, name: seat.name })),
      setup.hostId,
      setup.config,
      context.random,
      seats.filter((seat) => seat.bot).map((seat) => seat.id),
      setup.physical === true,
      setup.variants ?? CLASSIC_POKER,
      true,
    )
    return started.ok ? { ok: true, state: stampTurn(null, started.state, pokerTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyDigitalPokerAction(state, actorId, action, context.now, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, pokerTurnKey, context.now) } : result
  },
  publicView: digitalPokerPublicView,
  privateHands: digitalPokerPrivateHands,
  summary: (state) => pokerSummary(state.poker, state.bots ?? []),
  waitsFor: (state) => state.poker.phase === 'between-hands' || state.poker.phase === 'finished'
    ? []
    : state.poker.players.filter((player) => player.status === 'playing').map((player) => player.id),
  // En el póker la máquina solo juega por sus bots, nunca por un ausente.
  nextBotMove: (state, context) => {
    // Con cartas reales no hay temporizador: la máquina no puede jugar por nadie.
    const timer = state.poker.mode === 'digital' ? pokerVariantsOf(state.poker).turnTimer : 0
    const expired = expiredTurn(pokerTurnKey(state) && state.poker.hand?.activePlayerId || null, state.turnStartedAt, timer, context.now)
    const move = nextPokerBotAction(state, context.random, expired ? [expired] : [])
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

// Brisca

export type BriscaSetup = { variants?: BriscaVariants }

const briscaTurnKey = (state: BriscaState) => state.phase === 'playing' ? `${state.hand}-${state.trick.length}-${state.lastTrick?.plays.map((play) => play.card.id).join() ?? ''}-${state.activePlayerId}` : null

export const briscaEngine: GameEngine<BriscaState, BriscaAction, BriscaPublicView, BriscaCard[], BriscaError, BriscaSetup> = {
  game: 'brisca',
  minPlayers: BRISCA_MIN_PLAYERS,
  maxPlayers: BRISCA_MAX_PLAYERS,
  start: (seats, setup, context) => {
    const started = startBrisca(seats, context.random, setup.variants ?? CLASSIC_BRISCA)
    return started.ok ? { ok: true, state: stampTurn(null, started.state, briscaTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyBriscaAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, briscaTurnKey, context.now) } : result
  },
  publicView: briscaPublicView,
  privateHands: (state) => state.hands,
  // El marcador es de manos ganadas por bando; los puntos de la mano en curso no se ven hasta el final.
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({
      id: seat.id,
      name: seat.name,
      bot: seat.bot === true,
      score: state.handsWon[sideOf(state, seat.id)] ?? 0,
      out: false,
    })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, context, autoPlay) => {
    const expired = expiredTurn(briscaTurnKey(state) && state.activePlayerId, state.turnStartedAt, briscaVariantsOf(state).turnTimer, context.now)
    const move = nextBriscaBotAction(state, expired ? [...autoPlay, expired] : autoPlay, context.random)
    return move && { actorId: move.botId, action: move.action }
  },
}

// Escoba del 15

export type EscobaSetup = { variants?: EscobaVariants }

const escobaTurnKey = (state: EscobaState) => state.phase === 'playing'
  ? `${state.hand}-${state.deck.length}-${Object.values(state.hands).reduce((sum, cards) => sum + cards.length, 0)}-${state.activePlayerId}`
  : null

export const escobaEngine: GameEngine<EscobaState, EscobaAction, EscobaPublicView, EscobaCard[], EscobaError, EscobaSetup> = {
  game: 'escoba',
  minPlayers: ESCOBA_MIN_PLAYERS,
  maxPlayers: ESCOBA_MAX_PLAYERS,
  start: (seats, setup, context) => {
    const started = startEscoba(seats, context.random, setup.variants ?? CLASSIC_ESCOBA)
    return started.ok ? { ok: true, state: stampTurn(null, started.state, escobaTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyEscobaAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, escobaTurnKey, context.now) } : result
  },
  publicView: escobaPublicView,
  privateHands: (state) => state.hands,
  // El marcador es de puntos de la partida por bando; los de la mano en curso se cuentan al acabarla.
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({
      id: seat.id,
      name: seat.name,
      bot: seat.bot === true,
      score: state.scores[escobaSideOf(state, seat.id)] ?? 0,
      out: false,
    })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, context, autoPlay) => {
    const expired = expiredTurn(escobaTurnKey(state) && state.activePlayerId, state.turnStartedAt, escobaVariantsOf(state).turnTimer, context.now)
    const move = nextEscobaBotAction(state, expired ? [...autoPlay, expired] : autoPlay, context.random)
    return move && { actorId: move.botId, action: move.action }
  },
}

// Tute

export type TuteSetup = { variants?: TuteVariants }

const tuteTurnKey = (state: TuteState) => state.phase === 'playing'
  ? `${state.hand}-${state.trick.length}-${state.lastTrick?.plays.map((play) => play.card.id).join() ?? ''}-${state.activePlayerId}`
  : null

export const tuteEngine: GameEngine<TuteState, TuteAction, TutePublicView, TuteCard[], TuteError, TuteSetup> = {
  game: 'tute',
  minPlayers: TUTE_MIN_PLAYERS,
  maxPlayers: TUTE_MAX_PLAYERS,
  start: (seats, setup, context) => {
    const started = startTute(seats, context.random, setup.variants ?? CLASSIC_TUTE)
    return started.ok ? { ok: true, state: stampTurn(null, started.state, tuteTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyTuteAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, tuteTurnKey, context.now) } : result
  },
  publicView: tutePublicView,
  privateHands: (state) => state.hands,
  // El marcador es de manos ganadas por bando; los puntos de la mano en curso no se ven hasta el final.
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({
      id: seat.id,
      name: seat.name,
      bot: seat.bot === true,
      score: state.handsWon[tuteSideOf(state, seat.id)] ?? 0,
      out: false,
    })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, context, autoPlay) => {
    const expired = expiredTurn(tuteTurnKey(state) && state.activePlayerId, state.turnStartedAt, tuteVariantsOf(state).turnTimer, context.now)
    const move = nextTuteBotAction(state, expired ? [...autoPlay, expired] : autoPlay, context.random)
    return move && { actorId: move.botId, action: move.action }
  },
}

// Cinquillo

export type CinquilloSetup = { variants?: CinquilloVariants }

const cinquilloTurnKey = (state: CinquilloState) => state.phase === 'playing'
  ? `${state.hand}-${Object.values(state.hands).reduce((sum, cards) => sum + cards.length, 0)}-${state.activePlayerId}`
  : null

export const cinquilloEngine: GameEngine<CinquilloState, CinquilloAction, CinquilloPublicView, CinquilloCard[], CinquilloError, CinquilloSetup> = {
  game: 'cinquillo',
  minPlayers: CINQUILLO_MIN_PLAYERS,
  maxPlayers: CINQUILLO_MAX_PLAYERS,
  start: (seats, setup, context) => {
    const started = startCinquillo(seats, context.random, setup.variants ?? CLASSIC_CINQUILLO)
    return started.ok ? { ok: true, state: stampTurn(null, started.state, cinquilloTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyCinquilloAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, cinquilloTurnKey, context.now) } : result
  },
  publicView: cinquilloPublicView,
  privateHands: (state) => state.hands,
  // El marcador es de puntos acumulados (menos es mejor).
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({ id: seat.id, name: seat.name, bot: seat.bot === true, score: state.scores[seat.id] ?? 0, out: false })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, context, autoPlay) => {
    const expired = expiredTurn(cinquilloTurnKey(state) && state.activePlayerId, state.turnStartedAt, cinquilloVariantsOf(state).turnTimer, context.now)
    const move = nextCinquilloBotAction(state, expired ? [...autoPlay, expired] : autoPlay, context.random)
    return move && { actorId: move.botId, action: move.action }
  },
}

// Siete y medio

export type SieteSetup = { variants?: SieteYMedioVariants }

const sieteTurnKey = (state: SieteState) => state.phase === 'playing'
  ? `${state.hand}-${state.activePlayerId}-${state.hands[state.activePlayerId]?.length ?? 0}`
  : null

export const sieteEngine: GameEngine<SieteState, SieteAction, SietePublicView, SieteCard[], SieteError, SieteSetup> = {
  game: 'sieteymedio',
  minPlayers: SIETE_MIN_PLAYERS,
  maxPlayers: SIETE_MAX_PLAYERS,
  start: (seats, setup, context) => {
    const started = startSiete(seats, context.random, setup.variants ?? CLASSIC_SIETE_Y_MEDIO)
    return started.ok ? { ok: true, state: stampTurn(null, started.state, sieteTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applySieteAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, sieteTurnKey, context.now) } : result
  },
  publicView: sietePublicView,
  privateHands: (state) => state.hands,
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({ id: seat.id, name: seat.name, bot: seat.bot === true, score: state.scores[seat.id] ?? 0, out: false })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, context, autoPlay) => {
    const expired = expiredTurn(sieteTurnKey(state) && state.activePlayerId, state.turnStartedAt, sieteVariantsOf(state).turnTimer, context.now)
    const move = nextSieteBotAction(state, expired ? [...autoPlay, expired] : autoPlay, context.random)
    return move && { actorId: move.botId, action: move.action }
  },
}

// Blackjack

const blackjackTurnKey = (state: BlackjackState) => state.phase === 'playing'
  ? `${state.hand}-${state.activePlayerId}-${state.hands[state.activePlayerId]?.length ?? 0}`
  : null

export const blackjackEngine: GameEngine<BlackjackState, BlackjackAction, BlackjackPublicView, import('./pokerCards.ts').PokerCard[], BlackjackError, Record<string, never>> = {
  game: 'blackjack',
  minPlayers: BLACKJACK_MIN_PLAYERS,
  maxPlayers: BLACKJACK_MAX_PLAYERS,
  start: (seats, _setup, context) => {
    const started = startBlackjack(seats, context.random)
    return started.ok ? { ok: true, state: stampTurn(null, started.state, blackjackTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyBlackjackAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, blackjackTurnKey, context.now) } : result
  },
  publicView: blackjackPublicView,
  privateHands: (state) => state.hands,
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({ id: seat.id, name: seat.name, bot: seat.bot === true, score: state.scores[seat.id] ?? 0, out: false })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, _context, autoPlay) => nextBlackjackBotMove(state, autoPlay),
}

// Ocho loco

const ochoTurnKey = (state: OchoState) => state.phase === 'playing'
  ? `${state.hand}-${state.activePlayerId}-${state.hands[state.activePlayerId]?.length ?? 0}-${state.discard.length}`
  : null

export const ochoEngine: GameEngine<OchoState, OchoAction, OchoPublicView, import('./pokerCards.ts').PokerCard[], OchoError, GameOptionValues> = {
  game: 'ocho',
  minPlayers: OCHO_MIN_PLAYERS,
  maxPlayers: OCHO_MAX_PLAYERS,
  start: (seats, setup, context) => {
    const started = startOcho(seats, context.random, pickOption('ocho', 'target', setup.target))
    return started.ok ? { ok: true, state: stampTurn(null, started.state, ochoTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyOchoAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, ochoTurnKey, context.now) } : result
  },
  publicView: ochoPublicView,
  privateHands: (state) => state.hands,
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({ id: seat.id, name: seat.name, bot: seat.bot === true, score: state.scores[seat.id] ?? 0, out: false })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, _context, autoPlay) => nextOchoBotMove(state, autoPlay),
}

// Corazones

const heartsTurnKey = (state: HeartsState) => state.phase === 'playing' || state.phase === 'passing'
  ? `${state.hand}-${state.phase}-${state.activePlayerId}-${state.tricksPlayed}-${state.trick.length}-${Object.keys(state.passes).length}`
  : null

export const heartsEngine: GameEngine<HeartsState, HeartsAction, HeartsPublicView, import('./pokerCards.ts').PokerCard[], HeartsError, GameOptionValues> = {
  game: 'hearts',
  minPlayers: HEARTS_PLAYERS,
  maxPlayers: HEARTS_PLAYERS,
  start: (seats, setup, context) => {
    const started = startHearts(seats, context.random, pickOption('hearts', 'target', setup.target))
    return started.ok ? { ok: true, state: stampTurn(null, started.state, heartsTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyHeartsAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, heartsTurnKey, context.now) } : result
  },
  publicView: heartsPublicView,
  privateHands: (state) => state.hands,
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' || state.phase === 'passing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({ id: seat.id, name: seat.name, bot: seat.bot === true, score: state.scores[seat.id] ?? 0, out: false })),
  }),
  waitsFor: (state) => state.phase === 'playing' || state.phase === 'passing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, _context, autoPlay) => nextHeartsBotMove(state, autoPlay),
}

// Picas

const spadesTurnKey = (state: SpadesState) => state.phase === 'playing' || state.phase === 'bidding'
  ? `${state.hand}-${state.phase}-${state.activePlayerId}-${state.tricksPlayed}-${state.trick.length}`
  : null

export const spadesEngine: GameEngine<SpadesState, SpadesAction, SpadesPublicView, import('./pokerCards.ts').PokerCard[], SpadesError, GameOptionValues> = {
  game: 'spades',
  minPlayers: SPADES_PLAYERS,
  maxPlayers: SPADES_PLAYERS,
  start: (seats, setup, context) => {
    const started = startSpades(seats, context.random, pickOption('spades', 'target', setup.target))
    return started.ok ? { ok: true, state: stampTurn(null, started.state, spadesTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applySpadesAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, spadesTurnKey, context.now) } : result
  },
  publicView: spadesPublicView,
  privateHands: (state) => state.hands,
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' || state.phase === 'bidding' ? state.activePlayerId : null,
    players: state.seats.map((seat, index) => ({ id: seat.id, name: seat.name, bot: seat.bot === true, score: state.scores[index % 2], out: false })),
  }),
  waitsFor: (state) => state.phase === 'playing' || state.phase === 'bidding' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, _context, autoPlay) => nextSpadesBotMove(state, autoPlay),
}

// Gin Rummy

const ginTurnKey = (state: GinState) => state.phase === 'playing'
  ? `${state.hand}-${state.activePlayerId}-${state.step}-${state.discard.length}-${state.stock.length}`
  : null

export const ginEngine: GameEngine<GinState, GinAction, GinPublicView, import('./pokerCards.ts').PokerCard[], GinError, GameOptionValues> = {
  game: 'gin',
  minPlayers: GIN_PLAYERS,
  maxPlayers: GIN_PLAYERS,
  start: (seats, setup, context) => {
    const started = startGin(seats, context.random, pickOption('gin', 'target', setup.target))
    return started.ok ? { ok: true, state: stampTurn(null, started.state, ginTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyGinAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, ginTurnKey, context.now) } : result
  },
  publicView: ginPublicView,
  privateHands: (state) => state.hands,
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'playing' ? state.activePlayerId : null,
    players: state.seats.map((seat) => ({ id: seat.id, name: seat.name, bot: seat.bot === true, score: state.scores[seat.id] ?? 0, out: false })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: (state, _context, autoPlay) => nextGinBotMove(state, autoPlay),
}

// Solitario Klondike (una sola persona, sin bots)

export const klondikeEngine: GameEngine<KlondikeState, KlondikeAction, KlondikePublicView, never, KlondikeError, KlondikeSetup> = {
  game: 'klondike',
  minPlayers: 1,
  maxPlayers: 1,
  start: (seats, setup, context) => startKlondike(seats, setup, context.random),
  apply: (state, actorId, action) => applyKlondikeAction(state, actorId, action),
  publicView: klondikePublicView,
  privateHands: () => ({}),
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : 'playing',
    round: 1,
    turn: state.phase === 'playing' ? state.seats[0].id : null,
    players: state.seats.map((seat) => ({ id: seat.id, name: seat.name, bot: false, score: klondikeOnFoundations(state), out: false })),
  }),
  waitsFor: (state) => state.phase === 'playing' ? state.seats.map((seat) => seat.id) : [],
  nextBotMove: () => null,
}

// Mus

const musTurnKey = (state: MusState) => state.phase === 'hand-ended' || state.phase === 'finished'
  ? null
  : `${state.game}-${state.hand}-${state.phase}-${state.lance}-${state.activePlayerId}-${state.results.length}-${state.bet?.stake ?? 0}-${state.passed.length}-${state.musRounds}`

export const musEngine: GameEngine<MusState, MusAction, MusPublicView, import('./chinchon.ts').ChinchonCard[], MusError, MusSetup> = {
  game: 'mus',
  minPlayers: MUS_PLAYERS,
  maxPlayers: MUS_PLAYERS,
  start: (seats, setup, context) => {
    const started = startMus(seats, setup, context.random)
    return started.ok ? { ok: true, state: stampTurn(null, started.state, musTurnKey, context.now) } : started
  },
  apply: (state, actorId, action, context) => {
    const result = applyMusAction(state, actorId, action, context.random)
    return result.ok ? { ok: true, state: stampTurn(state, result.state, musTurnKey, context.now) } : result
  },
  publicView: musPublicView,
  privateHands: (state) => state.hands,
  summary: (state) => ({
    status: state.phase === 'finished' ? 'finished' : state.phase === 'hand-ended' ? 'between-rounds' : 'playing',
    round: state.hand,
    turn: state.phase === 'hand-ended' || state.phase === 'finished' ? null : state.activePlayerId,
    players: state.seats.map((seat, index) => ({ id: seat.id, name: seat.name, bot: seat.bot === true, score: state.games[index % 2], out: false })),
  }),
  waitsFor: (state) => state.phase === 'hand-ended' || state.phase === 'finished' ? [] : state.seats.map((seat) => seat.id),
  nextBotMove: (state, _context, autoPlay) => nextMusBotMove(state, autoPlay),
}

// Marcadores de Contadores

export type PhysicalChinchonAction =
  | { type: 'set-score'; playerId: string; points: number | null }
  | { type: 'adjust-score'; playerId: string; amount: number }
  | { type: 'close-round' }
  | { type: 'reopen-round' }
  | { type: 'start-next-round' }
  | { type: 'add-player'; player: PhysicalPlayer }
  | { type: 'rejoin'; playerId: string }
  | { type: 'end-game' }
  | { type: 'draw-dealer' }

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
  apply: (game, _actorId, action, context) => {
    switch (action.type) {
      case 'set-score': return fromPhysicalResult(setRoundScore(game, action.playerId, action.points))
      case 'adjust-score': return fromPhysicalResult(adjustRoundScore(game, action.playerId, action.amount))
      case 'close-round': return fromPhysicalResult(closeRound(game))
      case 'reopen-round': return fromPhysicalResult(reopenRound(game))
      case 'start-next-round': return fromPhysicalResult(startNextRound(game))
      case 'add-player': return fromPhysicalResult(addPlayerBetweenRounds(game, action.player))
      case 'rejoin': return fromPhysicalResult(rejoinPlayer(game, action.playerId))
      case 'end-game': return fromPhysicalResult(endGame(game))
      case 'draw-dealer': return { ok: true, state: drawDealer(game, context.random) }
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
