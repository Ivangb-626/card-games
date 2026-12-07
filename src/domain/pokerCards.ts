// Baraja americana de 52 cartas para el póker digital. Sin dependencias para que la Edge Function la use tal cual.

export type PokerSuit = 'spades' | 'hearts' | 'diamonds' | 'clubs'

/** 2–10, J = 11, Q = 12, K = 13, A = 14. */
export type PokerRank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14

export type PokerCard = {
  /** Rango y palo en notación corta: `As`, `Td`, `7c`. */
  id: string
  rank: PokerRank
  suit: PokerSuit
}

export const POKER_SUITS: PokerSuit[] = ['spades', 'hearts', 'diamonds', 'clubs']
export const POKER_RANKS: PokerRank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]

const RANK_LABELS: Record<PokerRank, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: 'T', 11: 'J', 12: 'Q', 13: 'K', 14: 'A',
}

export function pokerRankLabel(rank: PokerRank): string {
  return RANK_LABELS[rank]
}

export function pokerCard(rank: PokerRank, suit: PokerSuit): PokerCard {
  return { id: `${RANK_LABELS[rank]}${suit[0]}`, rank, suit }
}

/** Carta a partir de su id corto (`As`, `Td`); `null` si no existe. */
export function pokerCardFromId(id: string): PokerCard | null {
  const rank = POKER_RANKS.find((candidate) => RANK_LABELS[candidate] === id[0])
  const suit = POKER_SUITS.find((candidate) => candidate[0] === id[1])
  return id.length === 2 && rank && suit ? pokerCard(rank, suit) : null
}

/** Baraja de 52 cartas; con `shortDeck`, la de 36 del short deck (del 6 al as). */
export function createAmericanDeck(shortDeck = false): PokerCard[] {
  const ranks = shortDeck ? POKER_RANKS.filter((rank) => rank >= 6) : POKER_RANKS
  return POKER_SUITS.flatMap((suit) => ranks.map((rank) => pokerCard(rank, suit)))
}

/** Fisher-Yates; en la Edge Function `random` sale de `crypto.getRandomValues`. */
export function shufflePokerCards(cards: PokerCard[], random: () => number = Math.random): PokerCard[] {
  const shuffled = [...cards]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled
}
