import { describe, expect, it } from 'vitest'
import type { ChinchonCard } from './chinchon'
import {
  addLateSeats,
  applyDigitalAction,
  privateHands,
  publicEventData,
  publicView,
  requiredNextRoundReady,
  startDigitalGame,
  type DigitalAction,
  type DigitalChinchonState,
  type DigitalResult,
  type DigitalSeat,
} from './digitalChinchon'

const card = (suit: ChinchonCard['suit'], rank: number): ChinchonCard => ({ id: `${suit}-${rank}`, suit, rank })

const seats: DigitalSeat[] = [
  { id: 'host', name: 'Ana' },
  { id: 'beto', name: 'Beto' },
  { id: 'carla', name: 'Carla' },
]

function seededRandom(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function unwrap(result: DigitalResult): DigitalChinchonState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

function start(players = seats): DigitalChinchonState {
  return unwrap(startDigitalGame(players, 'host', seededRandom()))
}

function act(state: DigitalChinchonState, playerId: string, action: DigitalAction): DigitalChinchonState {
  return unwrap(applyDigitalAction(state, playerId, action, seededRandom(3)))
}

const closerHand = [
  card('oros', 1), card('oros', 2), card('oros', 3),
  card('copas', 7), card('bastos', 7), card('espadas', 7),
  card('copas', 4), card('copas', 12),
]

/** Partida a punto de cerrar: le toca a Ana con 8 cartas en la mano, ya completada la primera vuelta. */
function readyToClose(): DigitalChinchonState {
  const state = start()
  return {
    ...state,
    hasDrawn: true,
    turnsCompleted: state.turnOrder.length,
    hands: {
      host: closerHand,
      beto: [card('oros', 4), card('oros', 5), card('espadas', 1), card('espadas', 2), card('bastos', 10), card('bastos', 11), card('copas', 1)],
      carla: [card('oros', 7), card('bastos', 1), card('bastos', 2), card('bastos', 3), card('copas', 5), card('copas', 6), card('espadas', 12)],
    },
  }
}

describe('Digital Chinchón setup', () => {
  it('deals seven cards to every player and starts with the host', () => {
    const state = start()
    expect(Object.values(state.hands).map((hand) => hand.length)).toEqual([7, 7, 7])
    expect(state.discard).toHaveLength(1)
    expect(state.deck).toHaveLength(42 - 21 - 1)
    expect(state.activePlayerId).toBe('host')
    expect(state.scoreboard.round).toBe(1)
  })

  it('requires two to four players', () => {
    expect(startDigitalGame([seats[0]], 'host')).toEqual({ ok: false, error: 'player-count' })
  })
})

describe('Digital Chinchón turns', () => {
  it('enforces turn order and drawing before discarding', () => {
    const state = start()
    expect(applyDigitalAction(state, 'beto', { type: 'draw-deck' })).toEqual({ ok: false, error: 'not-your-turn' })
    expect(applyDigitalAction(state, 'host', { type: 'discard', cardId: state.hands.host[0].id })).toEqual({ ok: false, error: 'must-draw-first' })

    const drawn = act(state, 'host', { type: 'draw-deck' })
    expect(drawn.hands.host).toHaveLength(8)
    expect(applyDigitalAction(drawn, 'host', { type: 'draw-discard' })).toEqual({ ok: false, error: 'already-drawn' })

    const discarded = act(drawn, 'host', { type: 'discard', cardId: drawn.hands.host[0].id })
    expect(discarded.hands.host).toHaveLength(7)
    expect(discarded.discard[discarded.discard.length - 1]).toEqual(drawn.hands.host[0])
    expect(discarded.activePlayerId).toBe('beto')
  })

  it('takes the top discard when drawing from the discard pile', () => {
    const state = start()
    const top = state.discard[0]
    const drawn = act(state, 'host', { type: 'draw-discard' })
    expect(drawn.hands.host).toContainEqual(top)
    expect(drawn.discard).toHaveLength(0)
  })

  it('reshuffles the discard pile when the deck runs out', () => {
    const state = { ...start(), deck: [], discard: [card('oros', 1), card('oros', 2), card('oros', 3)] }
    const drawn = act(state, 'host', { type: 'draw-deck' })
    expect(drawn.discard).toEqual([card('oros', 3)])
    expect(drawn.deck).toHaveLength(1)
  })
})

describe('Digital Chinchón closing and laying off', () => {
  it('rejects closes that leave more than one loose card or one above 5', () => {
    const state = readyToClose()
    expect(applyDigitalAction(state, 'host', { type: 'close', cardId: 'copas-4' })).toEqual({ ok: false, error: 'cannot-close' })
  })

  it('closes setting a card aside and opens the lay-off phase', () => {
    const closed = act(readyToClose(), 'host', { type: 'close', cardId: 'copas-12' })
    expect(closed.phase).toBe('laying-off')
    expect(closed.closing?.points).toBe(4)
    expect(closed.closing?.arrangement.loose).toEqual([card('copas', 4)])

    const view = publicView(closed)
    expect(view.closing?.melds).toHaveLength(2)
    expect(JSON.stringify(view)).not.toContain('copas-12')
    expect(JSON.stringify(view)).not.toContain('copas-4')
  })

  it('lets other players lay off valid cards, take them back and get ready', () => {
    let state = act(readyToClose(), 'host', { type: 'close', cardId: 'copas-12' })
    const runIndex = state.closing!.arrangement.melds.findIndex((meld) => meld.some((item) => item.id === 'oros-1'))
    const groupIndex = 1 - runIndex

    expect(applyDigitalAction(state, 'beto', { type: 'lay-off', cardId: 'copas-1', meldIndex: runIndex })).toEqual({ ok: false, error: 'cannot-lay-off' })
    expect(applyDigitalAction(state, 'host', { type: 'lay-off', cardId: 'copas-4', meldIndex: runIndex })).toEqual({ ok: false, error: 'is-closer' })

    state = act(state, 'beto', { type: 'lay-off', cardId: 'oros-4', meldIndex: runIndex })
    state = act(state, 'beto', { type: 'lay-off', cardId: 'oros-5', meldIndex: runIndex })
    state = act(state, 'carla', { type: 'lay-off', cardId: 'oros-7', meldIndex: groupIndex })
    // Beto no puede devolver el 4 mientras el 5 depende de él.
    expect(applyDigitalAction(state, 'beto', { type: 'take-back', cardId: 'oros-4' })).toEqual({ ok: false, error: 'invalid-meld' })
    state = act(state, 'beto', { type: 'take-back', cardId: 'oros-5' })
    state = act(state, 'beto', { type: 'lay-off', cardId: 'oros-5', meldIndex: runIndex })

    state = act(state, 'beto', { type: 'lay-off-ready' })
    expect(state.phase).toBe('laying-off')
    expect(applyDigitalAction(state, 'beto', { type: 'lay-off', cardId: 'copas-1', meldIndex: groupIndex })).toEqual({ ok: false, error: 'already-ready' })

    state = act(state, 'carla', { type: 'lay-off-ready' })
    expect(state.phase).toBe('round-ended')
    // Ana: 4 suelto. Beto: 1+2+10+10+1 = 24. Carla: escalera 1-2-3 de bastos, sueltas 5+6+10 = 21.
    expect(state.scoreboard.scores).toEqual({ host: 4, beto: 24, carla: 21 })
    expect(state.revealed?.find((hand) => hand.playerId === 'beto')?.laidOff.map((item) => item.id)).toEqual(['oros-4', 'oros-5'])
    expect(publicView(state).revealed).toHaveLength(3)
  })

  it('skips laying off after a -10 close and scores the round directly', () => {
    const state = readyToClose()
    const fullClose = {
      ...state,
      hands: { ...state.hands, host: [...closerHand.slice(0, 6), card('oros', 7), card('copas', 12)] },
    }
    const closed = act(fullClose, 'host', { type: 'close', cardId: 'copas-12' })
    expect(closed.phase).toBe('round-ended')
    expect(closed.scoreboard.scores.host).toBe(-10)
    expect(applyDigitalAction(closed, 'beto', { type: 'lay-off', cardId: 'oros-4', meldIndex: 0 })).toEqual({ ok: false, error: 'invalid-phase' })
  })

  it('keeps the joker position chosen by the closer when others lay off', () => {
    const state = readyToClose()
    const withJoker: DigitalChinchonState = {
      ...state,
      hands: {
        ...state.hands,
        host: [{ id: 'comodin-1', suit: 'comodin', rank: 0 }, card('oros', 7), card('oros', 10), card('copas', 1), card('bastos', 1), card('espadas', 1), card('copas', 2), card('copas', 12)],
        beto: [card('oros', 12), card('oros', 11), card('espadas', 2), card('espadas', 3), card('bastos', 10), card('bastos', 11), card('copas', 3)],
      },
    }
    let closed = act(withJoker, 'host', { type: 'close', cardId: 'copas-12', jokerEnd: 'low' })
    expect(closed.phase).toBe('laying-off')
    const runIndex = closed.closing!.melds.findIndex((meld) => meld.kind === 'run')
    expect(applyDigitalAction(closed, 'beto', { type: 'lay-off', cardId: 'oros-12', meldIndex: runIndex })).toEqual({ ok: false, error: 'cannot-lay-off' })
    closed = act(closed, 'beto', { type: 'lay-off', cardId: 'oros-11', meldIndex: runIndex })
    closed = act(closed, 'beto', { type: 'lay-off', cardId: 'oros-12', meldIndex: runIndex })
    expect(closed.closing!.layOffs).toHaveLength(2)
  })

  it('places the joker in the meld the closer chose', () => {
    const state = readyToClose()
    const withJoker: DigitalChinchonState = {
      ...state,
      hands: {
        ...state.hands,
        host: [card('espadas', 4), card('espadas', 5), card('espadas', 6), { id: 'comodin-1', suit: 'comodin', rank: 0 }, card('oros', 7), card('copas', 7), card('bastos', 7), card('copas', 12)],
      },
    }
    const jokerMeldKind = (anchor: string) => {
      const closed = act(withJoker, 'host', { type: 'close', cardId: 'copas-12', jokerPins: { 'comodin-1': anchor } })
      return closed.closing!.melds.find((meld) => meld.cards.some((item) => item.id === 'comodin-1'))?.kind
    }
    expect(jokerMeldKind('oros-7')).toBe('group')
    expect(jokerMeldKind('espadas-4')).toBe('run')
    expect(publicEventData({ type: 'close', cardId: 'copas-12', jokerPins: { 'comodin-1': 'oros-7' } })).toEqual({ type: 'close' })
  })

  it('keeps the suit the closer gave the joker in a group when others lay off', () => {
    const state = readyToClose()
    const withJoker: DigitalChinchonState = {
      ...state,
      hands: {
        ...state.hands,
        host: [card('oros', 4), card('copas', 4), { id: 'comodin-1', suit: 'comodin', rank: 0 }, card('bastos', 1), card('bastos', 2), card('bastos', 3), card('espadas', 2), card('copas', 12)],
        beto: [card('espadas', 4), card('bastos', 4), card('oros', 12), card('oros', 11), card('espadas', 10), card('espadas', 11), card('copas', 3)],
      },
    }
    const closed = act(withJoker, 'host', { type: 'close', cardId: 'copas-12', jokerSuit: 'espadas' })
    const groupIndex = closed.closing!.melds.findIndex((meld) => meld.kind === 'group')
    expect(closed.closing!.melds[groupIndex]).toMatchObject({ jokerSuit: 'espadas' })
    expect(applyDigitalAction(closed, 'beto', { type: 'lay-off', cardId: 'espadas-4', meldIndex: groupIndex })).toEqual({ ok: false, error: 'cannot-lay-off' })
    expect(act(closed, 'beto', { type: 'lay-off', cardId: 'bastos-4', meldIndex: groupIndex }).closing!.layOffs).toHaveLength(1)
  })

  it('does not reveal the closing card in the event log', () => {
    expect(publicEventData({ type: 'close', cardId: 'copas-12' })).toEqual({ type: 'close' })
  })
})

describe('Digital Chinchón between rounds', () => {
  function roundEnded(): DigitalChinchonState {
    let state = act(readyToClose(), 'host', { type: 'close', cardId: 'copas-12' })
    state = act(state, 'beto', { type: 'lay-off-ready' })
    return act(state, 'carla', { type: 'lay-off-ready' })
  }

  it('starts the next round when the host asks, rotating the starting player', () => {
    const state = roundEnded()
    expect(applyDigitalAction(state, 'beto', { type: 'start-next-round' })).toEqual({ ok: false, error: 'not-host' })
    const next = act(state, 'host', { type: 'start-next-round' })
    expect(next.phase).toBe('playing')
    expect(next.scoreboard.round).toBe(2)
    expect(next.activePlayerId).toBe('beto')
    expect(Object.values(next.hands).map((hand) => hand.length)).toEqual([7, 7, 7])
  })

  it('also starts once two non-host players are ready', () => {
    let state = roundEnded()
    expect(requiredNextRoundReady(state)).toBe(2)
    expect(applyDigitalAction(state, 'host', { type: 'ready-next-round' })).toEqual({ ok: false, error: 'host-cannot-ready' })
    state = act(state, 'beto', { type: 'ready-next-round' })
    expect(state.phase).toBe('round-ended')
    state = act(state, 'carla', { type: 'ready-next-round' })
    expect(state.phase).toBe('playing')
  })

  it('needs only the other player to be ready in a two-player game', () => {
    expect(requiredNextRoundReady({ seats: seats.slice(0, 2), hostId: 'host' })).toBe(1)
  })

  it('lets eliminated players rejoin between rounds and deals them in', () => {
    let state = roundEnded()
    state = {
      ...state,
      scoreboard: { ...state.scoreboard, scores: { host: 40, beto: 105, carla: 30 } },
    }
    state = act(state, 'beto', { type: 'rejoin' })
    expect(state.scoreboard.scores.beto).toBe(40)
    expect(state.scoreboard.rejoins.beto).toBe(1)

    const next = act(state, 'host', { type: 'start-next-round' })
    expect(next.turnOrder).toEqual(['host', 'beto', 'carla'])
  })

  it('skips eliminated players when dealing the next round', () => {
    let state = roundEnded()
    state = { ...state, scoreboard: { ...state.scoreboard, scores: { host: 40, beto: 105, carla: 30 } } }
    const next = act(state, 'host', { type: 'start-next-round' })
    expect(next.turnOrder).toEqual(['host', 'carla'])
    expect(privateHands(next).beto).toEqual([])
    expect(next.activePlayerId).toBe('carla')
  })

  it('finishes the game when a natural chinchón takes a player to -50', () => {
    const chinchon = [1, 2, 3, 4, 5, 6, 7].map((rank) => card('espadas', rank))
    const state: DigitalChinchonState = {
      ...readyToClose(),
      hands: { ...readyToClose().hands, host: [...chinchon, card('copas', 12)] },
    }
    // Con chinchón no se liga: la ronda se puntúa al cerrar.
    const closed = act(state, 'host', { type: 'close', cardId: 'copas-12' })
    expect(closed.scoreboard.scores.host).toBe(-50)
    expect(closed.phase).toBe('finished')
  })
})

describe('Digital Chinchón late joiners', () => {
  function roundEnded(): DigitalChinchonState {
    let state = unwrap(startDigitalGame(seats.slice(0, 2), 'host', seededRandom()))
    state = {
      ...state,
      hasDrawn: true,
      turnsCompleted: state.turnOrder.length,
      hands: {
        host: closerHand,
        beto: [card('oros', 4), card('oros', 5), card('espadas', 1), card('espadas', 2), card('bastos', 10), card('bastos', 11), card('copas', 1)],
      },
    }
    state = act(state, 'host', { type: 'close', cardId: 'copas-12' })
    return act(state, 'beto', { type: 'lay-off-ready' })
  }

  it('seats a new player between rounds with the highest score still in play', () => {
    const state = roundEnded()
    const joined = addLateSeats(state, [{ id: 'host', name: 'Ana' }, { id: 'beto', name: 'Beto' }, { id: 'dani', name: 'Dani' }])
    expect(joined.seats.map((seat) => seat.id)).toEqual(['host', 'beto', 'dani'])
    expect(joined.scoreboard.scores.dani).toBe(Math.max(joined.scoreboard.scores.host, joined.scoreboard.scores.beto))
    expect(joined.scoreboard.rejoins.dani).toBe(0)

    const next = act(joined, 'host', { type: 'start-next-round' })
    expect(next.turnOrder).toContain('dani')
    expect(next.hands.dani).toHaveLength(7)
  })

  it('does not seat anyone in the middle of a round or above four players', () => {
    const playing = start()
    expect(addLateSeats(playing, [{ id: 'dani', name: 'Dani' }])).toBe(playing)

    const full = addLateSeats(roundEnded(), [{ id: 'carla', name: 'Carla' }, { id: 'dani', name: 'Dani' }, { id: 'eva', name: 'Eva' }])
    expect(full.seats).toHaveLength(4)
  })
})

describe('Digital Chinchón first lap', () => {
  it('does not let anyone close until everyone has played a turn in the round', () => {
    // Ana empieza con una mano que ya permite cerrar, pero es la primera vuelta.
    let state: DigitalChinchonState = { ...start(), hasDrawn: true, hands: { ...start().hands, host: closerHand } }
    expect(publicView(state).firstLap).toBe(true)
    expect(applyDigitalAction(state, 'host', { type: 'close', cardId: 'copas-12' })).toEqual({ ok: false, error: 'first-lap' })
    state = act(state, 'host', { type: 'discard', cardId: 'copas-12' })
    for (const player of ['beto', 'carla']) {
      state = act(state, player, { type: 'draw-deck' })
      const hand = state.hands[player]
      state = act(state, player, { type: 'discard', cardId: hand[hand.length - 1].id })
    }
    expect(state.turnsCompleted).toBe(3)
    expect(publicView(state).firstLap).toBe(false)
  })

  it('starts the count again in every round', () => {
    let state = act(readyToClose(), 'host', { type: 'close', cardId: 'copas-12' })
    state = act(state, 'beto', { type: 'lay-off-ready' })
    state = act(state, 'carla', { type: 'lay-off-ready' })
    state = act(state, 'host', { type: 'start-next-round' })
    expect(state.turnsCompleted).toBe(0)
    expect(publicView(state).firstLap).toBe(true)
  })

  it('keeps games saved before the rule able to close', () => {
    const { turnsCompleted: _removed, ...saved } = readyToClose()
    expect(publicView(saved).firstLap).toBe(false)
    expect(applyDigitalAction(saved, 'host', { type: 'close', cardId: 'copas-12' }).ok).toBe(true)
  })
})

describe('Digital Chinchón public view', () => {
  it('never exposes the deck or other hands', () => {
    const state = start()
    const view = publicView(state)
    expect(view).not.toHaveProperty('deck')
    expect(view).not.toHaveProperty('hands')
    expect(view.handCounts).toEqual({ host: 7, beto: 7, carla: 7 })
    expect(view.deckCount).toBe(20)
    const serialized = JSON.stringify(view)
    for (const hidden of [...state.hands.beto, ...state.deck]) expect(serialized).not.toContain(`"${hidden.id}"`)
  })
})

describe('Digital Chinchón host tools', () => {
  it('lets only the host expel a player, returning their cards to the deck', () => {
    const game = start()
    expect(applyDigitalAction(game, 'beto', { type: 'expel', playerId: 'carla' })).toEqual({ ok: false, error: 'not-host' })
    expect(applyDigitalAction(game, 'host', { type: 'expel', playerId: 'host' })).toEqual({ ok: false, error: 'cannot-expel-host' })
    const expelled = act(game, 'host', { type: 'expel', playerId: 'carla' })
    expect(expelled.seats.map((seat) => seat.id)).toEqual(['host', 'beto'])
    expect(expelled.turnOrder).toEqual(['host', 'beto'])
    expect(expelled.hands.carla).toBeUndefined()
    expect(expelled.deck).toHaveLength(game.deck.length + 7)
    expect(expelled.scoreboard.players.map((player) => player.id)).toEqual(['host', 'beto'])
  })

  it('passes the turn on when the active player is expelled', () => {
    let game = start()
    game = act(game, 'host', { type: 'draw-deck' })
    game = act(game, 'host', { type: 'discard', cardId: game.hands.host[0].id })
    expect(game.activePlayerId).toBe('beto')
    const next = act(game, 'host', { type: 'expel', playerId: 'beto' })
    expect(next.activePlayerId).toBe('carla')
    expect(next.hasDrawn).toBe(false)
  })

  it('finishes the game when fewer than two players are left', () => {
    const game = start(seats.slice(0, 2))
    const finished = act(game, 'host', { type: 'expel', playerId: 'beto' })
    expect(finished.phase).toBe('finished')
    expect(finished.scoreboard.players.map((player) => player.id)).toEqual(['host'])
  })

  it('lets the host end the game at any moment', () => {
    const game = start()
    expect(applyDigitalAction(game, 'beto', { type: 'end-game' })).toEqual({ ok: false, error: 'not-host' })
    const ended = act(game, 'host', { type: 'end-game' })
    expect(ended.phase).toBe('finished')
    expect(ended.scoreboard.ended).toBe(true)
    expect(applyDigitalAction(ended, 'host', { type: 'end-game' })).toEqual({ ok: false, error: 'invalid-phase' })
  })
})

describe('Digital Chinchón undo', () => {
  it('lets a player undo their own moves in the round, newest first', () => {
    const game = start()
    const drawn = act(game, 'host', { type: 'draw-discard' })
    const discarded = act(drawn, 'host', { type: 'discard', cardId: drawn.hands.host[0].id })
    expect(publicView(discarded).undo).toEqual({ playerId: 'host', action: 'discard' })
    expect(applyDigitalAction(discarded, 'beto', { type: 'undo' })).toEqual({ ok: false, error: 'nothing-to-undo' })
    const back = act(discarded, 'host', { type: 'undo' })
    expect(back.hands.host).toEqual(drawn.hands.host)
    expect(back.activePlayerId).toBe('host')
    const start2 = act(back, 'host', { type: 'undo' })
    expect(start2.hands.host).toEqual(game.hands.host)
    expect(start2.discard).toEqual(game.discard)
    expect(applyDigitalAction(start2, 'host', { type: 'undo' })).toEqual({ ok: false, error: 'nothing-to-undo' })
  })

  it('stops a player undoing once someone else has played', () => {
    let game = start()
    game = act(game, 'host', { type: 'draw-deck' })
    game = act(game, 'host', { type: 'discard', cardId: game.hands.host[0].id })
    game = act(game, 'beto', { type: 'draw-deck' })
    expect(publicView(game).undo).toEqual({ playerId: 'beto', action: 'draw-deck' })
    expect(applyDigitalAction(game, 'host', { type: 'undo' })).toEqual({ ok: false, error: 'nothing-to-undo' })
  })

  it('reshuffles the deck after undoing a draw from it, keeping the same cards', () => {
    const game = start()
    const drawn = act(game, 'host', { type: 'draw-deck' })
    const undone = act(drawn, 'host', { type: 'undo' })
    expect(undone.hands.host).toEqual(game.hands.host)
    expect([...undone.deck].map((card) => card.id).sort()).toEqual([...game.deck].map((card) => card.id).sort())
  })

  it('lets only the host undo the end of the round', () => {
    const state = readyToClose()
    const fullClose = { ...state, hands: { ...state.hands, host: [...closerHand.slice(0, 6), card('oros', 7), card('copas', 12)] } }
    const closed = act(fullClose, 'host', { type: 'close', cardId: 'copas-12' })
    expect(closed.phase).toBe('round-ended')
    expect(publicView(closed).undo).toEqual({ playerId: 'host', action: 'close' })
    expect(applyDigitalAction(closed, 'beto', { type: 'undo' })).toEqual({ ok: false, error: 'not-host' })
    const reopened = act(closed, 'host', { type: 'undo' })
    expect(reopened.phase).toBe('playing')
    expect(reopened.scoreboard.scores.host).toBe(0)
    expect(reopened.hands.host).toHaveLength(8)
  })

  it('keeps checkpoints out of the public view', () => {
    const game = act(start(), 'host', { type: 'draw-deck' })
    expect(JSON.stringify(publicView(game))).not.toContain('"state"')
  })
})
