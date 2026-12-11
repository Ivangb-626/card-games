import { useEffect, useState } from 'react'
import type { JokerEnd, JokerPins, SpanishSuit } from '../domain/chinchon'

/**
 * ARQ-02 (parcial): extrae de `DigitalChinchonRoom.tsx` el estado de colocación manual de comodines — dónde se fijan
 * (`jokerPins`), qué combinaciones quedan atadas a mano (`fixedMelds`), y qué representa cada comodín cuando puede
 * ir por dos extremos de escalera (`jokerEnds`) o dos palos de un grupo (`jokerSuits`). Es solo estado y sus
 * setters; el resto de `DigitalChinchonRoom.tsx` sigue decidiendo cuándo y cómo se usan, sin cambios de lógica.
 */
export function useJokerPlacement(round: number) {
  const [jokerPins, setJokerPins] = useState<JokerPins>({})
  /** Combinaciones que el jugador ha fijado a mano (ids de carta), por ejemplo 5-6-7 en lugar del trío de sietes. */
  const [fixedMelds, setFixedMelds] = useState<string[][]>([])
  /** Extremo de la escalera que ocupa cada comodín cuando puede ir por los dos (3-4 → 2 o 5). */
  const [jokerEnds, setJokerEnds] = useState<Record<string, JokerEnd>>({})
  /** Palo que representa cada comodín en un grupo con dos palos libres (4-4 → 4 de espadas o de bastos). */
  const [jokerSuits, setJokerSuits] = useState<Record<string, SpanishSuit>>({})

  // Los comodines colocados a mano solo valen para la ronda en curso.
  useEffect(() => {
    setJokerPins({})
    setJokerEnds({})
    setJokerSuits({})
    setFixedMelds([])
  }, [round])

  const setJokerEnd = (jokerId: string, end: JokerEnd) => setJokerEnds((current) => ({ ...current, [jokerId]: end }))
  const setJokerSuit = (jokerId: string, suit: SpanishSuit) => setJokerSuits((current) => ({ ...current, [jokerId]: suit }))

  return {
    jokerPins, setJokerPins,
    fixedMelds, setFixedMelds,
    jokerEnds, setJokerEnds, setJokerEnd,
    jokerSuits, setJokerSuits, setJokerSuit,
  }
}
