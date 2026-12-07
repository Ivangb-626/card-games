// Reacciones rápidas en las salas (Fase 9, decisión del 2026-12-07): emojis predefinidos, sin chat libre. No se
// guardan: viajan por un canal de difusión de Realtime y se ven unos segundos sobre el asiento de quien reacciona.

/** Para todos. */
export const BASIC_REACTIONS = ['👍', '😂', '😮', '😬', '👏', '🔥'] as const
/** Además, con la sesión iniciada. */
export const ACCOUNT_REACTIONS = ['😎', '🤔', '😭', '🎉', '🙈', '🍀'] as const
export const ALL_REACTIONS: readonly string[] = [...BASIC_REACTIONS, ...ACCOUNT_REACTIONS]

/** Tiempo que se ve una reacción y tiempo mínimo entre dos de la misma persona. */
export const REACTION_VISIBLE_MS = 3000
export const REACTION_COOLDOWN_MS = 2000

export type Reaction = {
  memberId: string
  emoji: string
  /** Momento en que se envió (ms), para ordenar y caducar. */
  at: number
}

/** Reacciones que puede enviar alguien: las básicas y, con cuenta, también las demás. */
export function availableReactions(signedIn: boolean): readonly string[] {
  return signedIn ? ALL_REACTIONS : BASIC_REACTIONS
}

/** Reacción recibida de la sala, o `null` si no es válida (emoji desconocido o datos raros). */
export function readReaction(value: unknown): Reaction | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  if (typeof candidate.memberId !== 'string' || candidate.memberId.length === 0 || candidate.memberId.length > 80) return null
  if (typeof candidate.emoji !== 'string' || !ALL_REACTIONS.includes(candidate.emoji)) return null
  if (!Number.isFinite(candidate.at)) return null
  return { memberId: candidate.memberId, emoji: candidate.emoji, at: candidate.at as number }
}

/**
 * Añade una reacción a las que se ven: cada persona tiene como mucho una a la vez (la nueva sustituye a la anterior) y
 * se descartan las de alguien que reaccionó hace menos de `REACTION_COOLDOWN_MS`.
 */
export function addReaction(current: Reaction[], reaction: Reaction): Reaction[] {
  const previous = current.find((item) => item.memberId === reaction.memberId)
  if (previous && reaction.at - previous.at < REACTION_COOLDOWN_MS) return current
  return [...current.filter((item) => item.memberId !== reaction.memberId), reaction]
}

/** Quita las que ya llevan más de `REACTION_VISIBLE_MS` a la vista. */
export function visibleReactions(current: Reaction[], now: number): Reaction[] {
  return current.filter((item) => now - item.at < REACTION_VISIBLE_MS)
}
