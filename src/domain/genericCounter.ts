// Contador genérico de puntos (Fase 11): para cualquier juego con cartas reales. Lleva rondas, totales e historial; la
// meta es opcional (al llegar a ella, la partida acaba) y se elige si gana quien tenga más o menos puntos.

export const COUNTER_MIN_PLAYERS = 2
export const COUNTER_MAX_PLAYERS = 12
export const COUNTER_MAX_TITLE = 40
export const COUNTER_MAX_NAME = 24
/** Puntos como mucho en una ronda (en valor absoluto). */
export const COUNTER_MAX_ROUND_POINTS = 100_000

export type CounterPlayer = { id: string; name: string }

export type CounterSetup = {
  /** A qué se juega, para el resumen («Parchís», «Uno»…); vacío si no se dice. */
  title: string
  names: string[]
  /** Gana quien más puntos tenga o quien menos. */
  winner: 'highest' | 'lowest'
  /** Al llegar alguien a esta puntuación, la partida acaba; `null`, sin meta. */
  target: number | null
  allowNegative: boolean
}

export type CounterRound = { round: number; points: Record<string, number> }

export type CounterGame = {
  title: string
  players: CounterPlayer[]
  winner: 'highest' | 'lowest'
  target: number | null
  allowNegative: boolean
  scores: Record<string, number>
  round: number
  /** Puntos de la ronda en curso; `null` si aún no se han apuntado (cuentan como 0 al cerrar). */
  roundScores: Record<string, number | null>
  rounds: CounterRound[]
  ended: boolean
}

export type CounterError = 'player-count' | 'empty-name' | 'duplicate-name' | 'invalid-target' | 'invalid-points' | 'game-finished' | 'unknown-player' | 'no-points'

export type CounterResult = { ok: true; game: CounterGame } | { ok: false; error: CounterError }

export function createCounter(setup: CounterSetup): CounterResult {
  const names = setup.names.map((name) => name.trim().slice(0, COUNTER_MAX_NAME))
  if (names.length < COUNTER_MIN_PLAYERS || names.length > COUNTER_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  if (names.some((name) => !name)) return { ok: false, error: 'empty-name' }
  if (new Set(names.map((name) => name.toLocaleLowerCase())).size !== names.length) return { ok: false, error: 'duplicate-name' }
  if (setup.target !== null && (!Number.isSafeInteger(setup.target) || setup.target === 0 || Math.abs(setup.target) > COUNTER_MAX_ROUND_POINTS * 100)) {
    return { ok: false, error: 'invalid-target' }
  }
  const players = names.map((name, index) => ({ id: `player-${index + 1}`, name }))
  return {
    ok: true,
    game: {
      title: setup.title.trim().slice(0, COUNTER_MAX_TITLE),
      players,
      winner: setup.winner,
      target: setup.target,
      allowNegative: setup.allowNegative,
      scores: Object.fromEntries(players.map((player) => [player.id, 0])),
      round: 1,
      roundScores: Object.fromEntries(players.map((player) => [player.id, null])),
      rounds: [],
      ended: false,
    },
  }
}

function validPoints(game: CounterGame, points: number): boolean {
  return Number.isSafeInteger(points) && Math.abs(points) <= COUNTER_MAX_ROUND_POINTS && (game.allowNegative || points >= 0)
}

/** Apunta (o borra, con `null`) los puntos de un jugador en la ronda en curso. */
export function setCounterPoints(game: CounterGame, playerId: string, points: number | null): CounterResult {
  if (isCounterFinished(game)) return { ok: false, error: 'game-finished' }
  if (!(playerId in game.scores)) return { ok: false, error: 'unknown-player' }
  if (points !== null && !validPoints(game, points)) return { ok: false, error: 'invalid-points' }
  return { ok: true, game: { ...game, roundScores: { ...game.roundScores, [playerId]: points } } }
}

/** Suma o resta a los puntos de la ronda de un jugador (sin bajar de 0 si no se admiten negativos). */
export function adjustCounterPoints(game: CounterGame, playerId: string, amount: number): CounterResult {
  const current = game.roundScores[playerId] ?? 0
  const next = game.allowNegative ? current + amount : Math.max(0, current + amount)
  return setCounterPoints(game, playerId, next)
}

/** Cierra la ronda: suma los puntos (los que falten cuentan como 0) y guarda la ronda en el historial. */
export function closeCounterRound(game: CounterGame): CounterResult {
  if (isCounterFinished(game)) return { ok: false, error: 'game-finished' }
  if (Object.values(game.roundScores).every((points) => points === null)) return { ok: false, error: 'no-points' }
  const points = Object.fromEntries(game.players.map((player) => [player.id, game.roundScores[player.id] ?? 0]))
  return {
    ok: true,
    game: {
      ...game,
      scores: Object.fromEntries(game.players.map((player) => [player.id, game.scores[player.id] + points[player.id]])),
      rounds: [...game.rounds, { round: game.round, points }],
      round: game.round + 1,
      roundScores: Object.fromEntries(game.players.map((player) => [player.id, null])),
    },
  }
}

/** Deshace la última ronda cerrada: vuelve a abrirla con sus puntos. */
export function reopenLastCounterRound(game: CounterGame): CounterResult {
  const last = game.rounds[game.rounds.length - 1]
  if (!last) return { ok: false, error: 'no-points' }
  return {
    ok: true,
    game: {
      ...game,
      ended: false,
      scores: Object.fromEntries(game.players.map((player) => [player.id, game.scores[player.id] - last.points[player.id]])),
      rounds: game.rounds.slice(0, -1),
      round: last.round,
      roundScores: { ...last.points },
    },
  }
}

export function endCounter(game: CounterGame): CounterGame {
  return { ...game, ended: true }
}

/** Alguien ha llegado a la meta (por arriba si es positiva, por abajo si es negativa). */
export function reachedTarget(game: CounterGame): boolean {
  const target = game.target
  if (target === null) return false
  return game.players.some((player) => target > 0 ? game.scores[player.id] >= target : game.scores[player.id] <= target)
}

export function isCounterFinished(game: CounterGame): boolean {
  return game.ended || reachedTarget(game)
}

/** Clasificación: primero quien va ganando según la regla de la partida. */
export function counterStandings(game: CounterGame): CounterPlayer[] {
  const sign = game.winner === 'highest' ? -1 : 1
  return [...game.players].sort((first, second) => sign * (game.scores[first.id] - game.scores[second.id]))
}

/** Quién gana (varios si empatan): con la partida acabada, los mejores según la regla. */
export function counterWinners(game: CounterGame): CounterPlayer[] {
  if (!isCounterFinished(game)) return []
  const standings = counterStandings(game)
  const best = game.scores[standings[0].id]
  return standings.filter((player) => game.scores[player.id] === best)
}

/** Lee una partida guardada; `null` si no es válida. */
export function readCounter(value: unknown): CounterGame | null {
  if (!value || typeof value !== 'object') return null
  const game = value as Partial<CounterGame>
  if (!Array.isArray(game.players) || game.players.length < COUNTER_MIN_PLAYERS || game.players.length > COUNTER_MAX_PLAYERS) return null
  if (!game.players.every((player) => player && typeof player.id === 'string' && typeof player.name === 'string')) return null
  const ids = game.players.map((player) => player.id)
  const numbers = (record: unknown, nullable: boolean) => !!record && typeof record === 'object'
    && ids.every((id) => {
      const value = (record as Record<string, unknown>)[id]
      return (nullable && value === null) || Number.isSafeInteger(value)
    })
  if (!numbers(game.scores, false) || !numbers(game.roundScores, true)) return null
  if (!Number.isSafeInteger(game.round) || (game.round as number) < 1) return null
  if (!Array.isArray(game.rounds) || !game.rounds.every((round) => round && Number.isSafeInteger(round.round) && numbers(round.points, false))) return null
  if (game.winner !== 'highest' && game.winner !== 'lowest') return null
  if (game.target !== null && !Number.isSafeInteger(game.target)) return null
  return {
    title: typeof game.title === 'string' ? game.title.slice(0, COUNTER_MAX_TITLE) : '',
    players: game.players,
    winner: game.winner,
    target: game.target ?? null,
    allowNegative: game.allowNegative === true,
    scores: game.scores as Record<string, number>,
    round: game.round as number,
    roundScores: game.roundScores as Record<string, number | null>,
    rounds: game.rounds,
    ended: game.ended === true,
  }
}
