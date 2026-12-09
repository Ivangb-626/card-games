import { readBlackjackScore, type BlackjackScoreGame } from '../../domain/blackjackScore'
const KEY = 'card-games-blackjack-score'
export const loadBlackjackScore = (): BlackjackScoreGame | null => { try { const raw = localStorage.getItem(KEY); return raw ? readBlackjackScore(JSON.parse(raw)) : null } catch { return null } }
export const saveBlackjackScore = (game: BlackjackScoreGame | null) => { try { if (game) localStorage.setItem(KEY, JSON.stringify(game)); else localStorage.removeItem(KEY) } catch { /* storage unavailable */ } }
