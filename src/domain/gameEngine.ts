// Entidades comunes de partida, ronda y turno, y las dos interfaces que cumplen los juegos (decisión del 2026-12-07):
// `GameEngine` para los motores con cartas (salas con código y Todo en uno) y `ScoreboardEngine`, su hermana más
// simple, para los marcadores de Contadores, que no reparten cartas. Los adaptadores están en `engines.ts`.

export type Random = () => number

/** Resultado de empezar o aplicar una jugada: el estado nuevo o el motivo del rechazo. */
export type EngineResult<S, E extends string = string> =
  | { ok: true; state: S }
  | { ok: false; error: E }

/** Lo que el motor necesita del exterior: la hora (ms) y el azar. El servidor usa azar seguro. */
export type EngineContext = {
  now: number
  random: Random
}

export type MatchGame = 'mus' | 'klondike' | 'gin' | 'spades' | 'hearts' | 'ocho' | 'chinchon' | 'poker' | 'ratscrew' | 'brisca' | 'escoba' | 'tute' | 'cinquillo' | 'sieteymedio' | 'blackjack'

/** Asiento de una partida. `bot`: lo juega la máquina. */
export type MatchSeat = {
  id: string
  name: string
  bot?: true
}

/** Partida en juego, entre rondas (o manos) o terminada. */
export type MatchStatus = 'playing' | 'between-rounds' | 'finished'

/** Un jugador en el resumen. `score` son puntos, fichas o cartas según el juego; `out`, que ya no juega. */
export type MatchPlayer = {
  id: string
  name: string
  bot: boolean
  score: number
  out: boolean
}

/** Partida, ronda y turno de cualquier juego. `round` es la ronda o la mano; `turn`, a quién le toca, si a alguien. */
export type MatchSummary = {
  status: MatchStatus
  round: number
  turn: string | null
  players: MatchPlayer[]
}

/** Siguiente jugada de la máquina, o cuánto esperar (ms) antes de volver a preguntar. */
export type BotMove<A> =
  | { actorId: string; action: A }
  | { wait: number }

/**
 * Motor de un juego con cartas. `S` es el estado completo (solo en el servidor o en el dispositivo), `A` las
 * jugadas, `V` la vista común, `H` las cartas privadas de cada jugador, `E` los errores y `Setup` la configuración
 * con la que se empieza.
 */
export type GameEngine<S, A, V, H, E extends string, Setup> = {
  game: MatchGame
  minPlayers: number
  maxPlayers: number
  start: (seats: MatchSeat[], setup: Setup, context: EngineContext) => EngineResult<S, E>
  apply: (state: S, actorId: string, action: A, context: EngineContext) => EngineResult<S, E>
  publicView: (state: S) => V
  privateHands: (state: S) => Record<string, H>
  summary: (state: S) => MatchSummary
  /** Jugadores cuya ausencia detiene ahora la partida. */
  waitsFor: (state: S) => string[]
  /** `autoPlay`: ausentes por los que juega la máquina a petición del anfitrión. */
  nextBotMove: (state: S, context: EngineContext, autoPlay: string[]) => BotMove<A> | null
}

/**
 * Marcador de Contadores: se juega con cartas reales y solo lleva rondas y puntuaciones o fichas. `StartError` son
 * los errores al empezar, si difieren de los de las jugadas.
 */
export type ScoreboardEngine<S, A, E extends string, Setup, StartError extends string = E> = {
  game: MatchGame
  minPlayers: number
  maxPlayers: number
  start: (setup: Setup) => EngineResult<S, StartError>
  /** `actorId`: quién actúa, o `null` si el marcador no lo distingue (lo lleva una sola persona). */
  apply: (state: S, actorId: string | null, action: A, context: EngineContext) => EngineResult<S, E>
  summary: (state: S) => MatchSummary
}
