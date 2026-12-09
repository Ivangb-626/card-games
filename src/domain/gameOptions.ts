// Opciones sencillas de los juegos que llegaron con las Fases 21 a 26 (decisión del 2026-12-09): un valor numérico de
// una lista cerrada, elegido por quien crea la partida. No usan el sistema de combinaciones guardadas de la Fase 7.

export type OptionKey = 'target' | 'bestOf' | 'draw'
export type OptionSpec = { key: OptionKey; values: readonly number[]; default: number }
export type OptionsGame = 'ocho' | 'hearts' | 'spades' | 'gin' | 'mus' | 'klondike'
export type GameOptionValues = Partial<Record<OptionKey, number>>

export const GAME_OPTIONS: Record<OptionsGame, OptionSpec[]> = {
  ocho: [{ key: 'target', values: [50, 100, 200], default: 100 }],
  hearts: [{ key: 'target', values: [50, 100, 150], default: 100 }],
  spades: [{ key: 'target', values: [150, 250, 500], default: 250 }],
  gin: [{ key: 'target', values: [50, 100, 150], default: 100 }],
  mus: [{ key: 'target', values: [30, 40], default: 40 }, { key: 'bestOf', values: [1, 3, 5], default: 3 }],
  klondike: [{ key: 'draw', values: [1, 3], default: 3 }],
}

/** Valores válidos de la partida: lo que no esté en la lista se queda en el valor por defecto. */
export function readGameOptions(game: OptionsGame, value: unknown): Required<GameOptionValues> {
  const record = typeof value === 'object' && value !== null ? value as Record<string, unknown> : {}
  const result: GameOptionValues = {}
  for (const spec of GAME_OPTIONS[game]) result[spec.key] = spec.values.find((candidate) => candidate === record[spec.key]) ?? spec.default
  return result as Required<GameOptionValues>
}

export const defaultGameOptions = (game: OptionsGame) => readGameOptions(game, undefined)

/** Un valor de la lista, o el de por defecto. */
export const pickOption = (game: OptionsGame, key: OptionKey, value: number | undefined): number => {
  const spec = GAME_OPTIONS[game].find((item) => item.key === key)!
  return spec.values.find((candidate) => candidate === value) ?? spec.default
}
