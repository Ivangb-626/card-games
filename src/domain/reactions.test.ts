import { describe, expect, it } from 'vitest'
import {
  ACCOUNT_REACTIONS,
  addReaction,
  availableReactions,
  BASIC_REACTIONS,
  readReaction,
  REACTION_COOLDOWN_MS,
  REACTION_VISIBLE_MS,
  visibleReactions,
} from './reactions'

describe('quick reactions', () => {
  it('offers six reactions to guests and six more with an account', () => {
    expect(availableReactions(false)).toEqual(BASIC_REACTIONS)
    expect(availableReactions(true)).toEqual([...BASIC_REACTIONS, ...ACCOUNT_REACTIONS])
  })

  it('only accepts known emojis from the room', () => {
    expect(readReaction({ memberId: 'ana', emoji: '👍', at: 1 })).toEqual({ memberId: 'ana', emoji: '👍', at: 1 })
    expect(readReaction({ memberId: 'ana', emoji: 'hola', at: 1 })).toBeNull()
    expect(readReaction({ memberId: '', emoji: '👍', at: 1 })).toBeNull()
    expect(readReaction('👍')).toBeNull()
  })

  it('shows one reaction per person, ignores bursts and lets them expire', () => {
    let shown = addReaction([], { memberId: 'ana', emoji: '👍', at: 0 })
    shown = addReaction(shown, { memberId: 'ana', emoji: '🔥', at: REACTION_COOLDOWN_MS - 1 })
    expect(shown.map((item) => item.emoji)).toEqual(['👍'])
    shown = addReaction(shown, { memberId: 'ana', emoji: '🔥', at: REACTION_COOLDOWN_MS })
    shown = addReaction(shown, { memberId: 'beto', emoji: '😂', at: REACTION_COOLDOWN_MS })
    expect(shown.map((item) => item.emoji)).toEqual(['🔥', '😂'])
    expect(visibleReactions(shown, REACTION_COOLDOWN_MS + REACTION_VISIBLE_MS)).toEqual([])
  })
})
