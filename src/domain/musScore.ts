// Contador de piedras del Mus (Fase 19, decisiones del 2026-12-09). Solo marcador para jugar con cartas reales: dos
// bandos (dos jugadores o dos parejas: 1 y 3 contra 2 y 4) suman piedras de una en una o por amarracos de cinco; el
// juego lo gana quien llega antes a los tantos (40 o 30) o quien gana un órdago, y la partida quien gana antes la mitad
// más uno de los juegos (vacas). Se guarda la lista de anotaciones, así que deshacer es quitar la última. El juego
// digital del Mus queda para más adelante. Sin dependencias.

export const MUS_TARGETS = [30, 40] as const
export type MusTarget = (typeof MUS_TARGETS)[number]
export const MUS_BEST_OF = [1, 3, 5] as const
export type MusBestOf = (typeof MUS_BEST_OF)[number]
export const MUS_MAX_NAME = 24
/** Piedras de un amarraco. */
export const AMARRACO = 5

/** Una anotación: piedras para un bando o un órdago ganado, que se lleva el juego. */
export type MusEntry = { side: number; stones: number } | { side: number; ordago: true }

export type MusScoreGame = {
  /** Nombres de cada bando: un jugador o la pareja. */
  sides: string[][]
  target: MusTarget
  bestOf: MusBestOf
  entries: MusEntry[]
}

export type MusScoreError = 'player-count' | 'empty-name' | 'invalid-entry' | 'game-finished' | 'nothing-to-undo'

export type MusScoreResult = { ok: true; game: MusScoreGame } | { ok: false; error: MusScoreError }

/** Lo que resulta de las anotaciones: piedras del juego en curso, juegos ganados y quién ganó cada juego. */
export type MusTally = { stones: number[]; gamesWon: number[]; gameWinners: number[]; winner: number | null }

export function createMusScore(names: string[], target: MusTarget = 40, bestOf: MusBestOf = 3): MusScoreResult {
  const clean = names.map((name) => name.trim().slice(0, MUS_MAX_NAME))
  if (clean.length !== 2 && clean.length !== 4) return { ok: false, error: 'player-count' }
  if (clean.some((name) => !name)) return { ok: false, error: 'empty-name' }
  const sides = clean.length === 4 ? [[clean[0], clean[2]], [clean[1], clean[3]]] : clean.map((name) => [name])
  return { ok: true, game: { sides, target, bestOf, entries: [] } }
}

const gamesToWin = (bestOf: MusBestOf) => Math.floor(bestOf / 2) + 1

/** Recorre las anotaciones: al llegar un bando a los tantos (o ganar un órdago) gana el juego y se empieza otro. */
export function musTally(game: MusScoreGame): MusTally {
  let stones = [0, 0]
  const gameWinners: number[] = []
  for (const entry of game.entries) {
    if ('ordago' in entry) {
      gameWinners.push(entry.side)
      stones = [0, 0]
      continue
    }
    stones = stones.map((value, side) => side === entry.side ? value + entry.stones : value)
    if (stones[entry.side] >= game.target) {
      gameWinners.push(entry.side)
      stones = [0, 0]
    }
  }
  const gamesWon = [0, 1].map((side) => gameWinners.filter((winner) => winner === side).length)
  const winner = gamesWon.findIndex((count) => count >= gamesToWin(game.bestOf))
  return { stones, gamesWon, gameWinners, winner: winner >= 0 ? winner : null }
}

/** Suma piedras a un bando (de 1 en 1 o un amarraco de 5). */
export function addMusStones(game: MusScoreGame, side: number, stones: number): MusScoreResult {
  if (musTally(game).winner !== null) return { ok: false, error: 'game-finished' }
  if ((side !== 0 && side !== 1) || !Number.isInteger(stones) || stones < 1 || stones > game.target) return { ok: false, error: 'invalid-entry' }
  return { ok: true, game: { ...game, entries: [...game.entries, { side, stones }] } }
}

/** Un bando gana un órdago: se lleva el juego en curso. */
export function winMusOrdago(game: MusScoreGame, side: number): MusScoreResult {
  if (musTally(game).winner !== null) return { ok: false, error: 'game-finished' }
  if (side !== 0 && side !== 1) return { ok: false, error: 'invalid-entry' }
  return { ok: true, game: { ...game, entries: [...game.entries, { side, ordago: true }] } }
}

export function undoMusEntry(game: MusScoreGame): MusScoreResult {
  if (game.entries.length === 0) return { ok: false, error: 'nothing-to-undo' }
  return { ok: true, game: { ...game, entries: game.entries.slice(0, -1) } }
}

/** Piedras escritas como amarracos y piedras sueltas. */
export const splitStones = (stones: number) => ({ amarracos: Math.floor(stones / AMARRACO), loose: stones % AMARRACO })

export function readMusScore(value: unknown): MusScoreGame | null {
  if (!value || typeof value !== 'object') return null
  const saved = value as Partial<Record<keyof MusScoreGame, unknown>>
  const sides = Array.isArray(saved.sides) && saved.sides.length === 2 && saved.sides.every((side) => Array.isArray(side) && side.every((name) => typeof name === 'string'))
    ? saved.sides as string[][] : null
  const target = MUS_TARGETS.find((points) => points === saved.target)
  const bestOf = MUS_BEST_OF.find((count) => count === saved.bestOf)
  if (!sides || !target || !bestOf || !Array.isArray(saved.entries)) return null
  const entries = saved.entries.filter((entry): entry is MusEntry => {
    const candidate = entry as Partial<{ side: unknown; stones: unknown; ordago: unknown }> | null
    if (!candidate || (candidate.side !== 0 && candidate.side !== 1)) return false
    return candidate.ordago === true || (Number.isInteger(candidate.stones) && (candidate.stones as number) > 0)
  })
  return { sides, target, bestOf, entries }
}

// Valores de las cartas en el Mus, para las lecciones: los treses cuentan como reyes y los doses como ases.

export type MusCard = { rank: number }

/** Valor para el juego: figuras y treses 10, ases y doses 1, el resto su número. */
export const musPoints = (card: MusCard) => card.rank >= 10 || card.rank === 3 ? 10 : card.rank === 2 ? 1 : card.rank

/** Hay juego con 31 o más. */
export const hasJuego = (cards: MusCard[]) => cards.reduce((sum, card) => sum + musPoints(card), 0) >= 31
