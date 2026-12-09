import { BLACKJACK_HANDS, BLACKJACK_MAX_PLAYERS, BLACKJACK_MIN_PLAYERS, type BlackjackOutcome } from './blackjack'

export type BlackjackScoreGame = { players: string[]; results: BlackjackOutcome[][] }
export type BlackjackScoreError = 'player-count' | 'empty-name' | 'invalid-result' | 'game-finished' | 'nothing-to-undo'
export type BlackjackScoreResult = { ok: true; game: BlackjackScoreGame } | { ok: false; error: BlackjackScoreError }
export const BLACKJACK_OUTCOMES: BlackjackOutcome[] = ['lost', 'push', 'won', 'blackjack']

export function createBlackjackScore(names: string[]): BlackjackScoreResult {
  const players = names.map((name) => name.trim().slice(0, 24))
  if (players.length < BLACKJACK_MIN_PLAYERS || players.length > BLACKJACK_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  if (players.some((name) => !name)) return { ok: false, error: 'empty-name' }
  return { ok: true, game: { players, results: [] } }
}
export const blackjackScoreTotals = (game: BlackjackScoreGame) => game.players.map((_, index) => game.results.reduce((sum, hand) => sum + (hand[index] === 'blackjack' ? 2 : hand[index] === 'won' ? 1 : 0), 0))
export function blackjackScoreWinners(game: BlackjackScoreGame): number[] { if (game.results.length < BLACKJACK_HANDS) return []; const totals = blackjackScoreTotals(game); const best = Math.max(...totals); return totals.map((score, i) => score === best ? i : -1).filter((i) => i >= 0) }
export function recordBlackjackHand(game: BlackjackScoreGame, outcomes: BlackjackOutcome[]): BlackjackScoreResult { if (game.results.length >= BLACKJACK_HANDS) return { ok: false, error: 'game-finished' }; if (outcomes.length !== game.players.length || outcomes.some((outcome) => !BLACKJACK_OUTCOMES.includes(outcome))) return { ok: false, error: 'invalid-result' }; return { ok: true, game: { ...game, results: [...game.results, outcomes] } } }
export function undoBlackjackHand(game: BlackjackScoreGame): BlackjackScoreResult { if (game.results.length === 0) return { ok: false, error: 'nothing-to-undo' }; return { ok: true, game: { ...game, results: game.results.slice(0, -1) } } }
export function readBlackjackScore(value: unknown): BlackjackScoreGame | null { if (!value || typeof value !== 'object') return null; const saved = value as Partial<BlackjackScoreGame>; if (!Array.isArray(saved.players) || saved.players.length < BLACKJACK_MIN_PLAYERS || saved.players.length > BLACKJACK_MAX_PLAYERS || !saved.players.every((name) => typeof name === 'string') || !Array.isArray(saved.results)) return null; const results = saved.results.filter((hand): hand is BlackjackOutcome[] => Array.isArray(hand) && hand.length === saved.players!.length && hand.every((outcome) => BLACKJACK_OUTCOMES.includes(outcome))); return { players: saved.players as string[], results: results.slice(0, BLACKJACK_HANDS) } }
