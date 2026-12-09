// Marcador por manos para los juegos de Contadores que suman puntos cada mano hasta un objetivo (Ocho loco, Corazones y Gin Rummy).

export type RoundScoreConfig = { minPlayers: number; maxPlayers: number; target: number; lowestWins: boolean; /** Los puntos de una mano pueden ser negativos (Picas). */ allowNegative?: boolean }
export type RoundScoreGame = { players: string[]; rounds: number[][] }
export type RoundScoreError = 'player-count' | 'empty-name' | 'invalid-points' | 'game-finished' | 'nothing-to-undo'
export type RoundScoreResult = { ok: true; game: RoundScoreGame } | { ok: false; error: RoundScoreError }

export function createRoundScore(names: string[], config: RoundScoreConfig): RoundScoreResult {
  const players = names.map((name) => name.trim().slice(0, 24))
  if (players.length < config.minPlayers || players.length > config.maxPlayers) return { ok: false, error: 'player-count' }
  if (players.some((name) => !name)) return { ok: false, error: 'empty-name' }
  return { ok: true, game: { players, rounds: [] } }
}

export const roundScoreTotals = (game: RoundScoreGame) => game.players.map((_, index) => game.rounds.reduce((sum, round) => sum + round[index], 0))

/** Quién gana: nadie hasta que alguien llega al objetivo; después, quien menos (o más) puntos tiene. */
export function roundScoreWinners(game: RoundScoreGame, config: RoundScoreConfig): number[] {
  const totals = roundScoreTotals(game)
  if (!totals.some((total) => total >= config.target || (config.allowNegative === true && total <= -config.target))) return []
  const best = config.lowestWins ? Math.min(...totals) : Math.max(...totals)
  return totals.flatMap((total, index) => total === best ? [index] : [])
}

const validPoints = (value: number, config: RoundScoreConfig) => Number.isInteger(value) && value <= 1000 && value >= (config.allowNegative ? -1000 : 0)

export function recordRound(game: RoundScoreGame, points: number[], config: RoundScoreConfig): RoundScoreResult {
  if (roundScoreWinners(game, config).length > 0) return { ok: false, error: 'game-finished' }
  if (points.length !== game.players.length || points.some((value) => !validPoints(value, config))) return { ok: false, error: 'invalid-points' }
  return { ok: true, game: { ...game, rounds: [...game.rounds, points] } }
}

export function undoRound(game: RoundScoreGame): RoundScoreResult {
  if (game.rounds.length === 0) return { ok: false, error: 'nothing-to-undo' }
  return { ok: true, game: { ...game, rounds: game.rounds.slice(0, -1) } }
}

export function readRoundScore(value: unknown, config: RoundScoreConfig): RoundScoreGame | null {
  if (!value || typeof value !== 'object') return null
  const saved = value as Partial<RoundScoreGame>
  if (!Array.isArray(saved.players) || saved.players.length < config.minPlayers || saved.players.length > config.maxPlayers || !saved.players.every((name) => typeof name === 'string') || !Array.isArray(saved.rounds)) return null
  const size = saved.players.length
  const rounds = saved.rounds.filter((round): round is number[] => Array.isArray(round) && round.length === size && round.every((points) => validPoints(points, config)))
  return { players: saved.players as string[], rounds }
}
