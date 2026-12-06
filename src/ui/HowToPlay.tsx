import type { Language } from './language'
import { ratscrewCopy } from './RatscrewTable'

export type RulesGame = 'chinchon' | 'poker' | 'ratscrew'

const rules: Record<Language, { title: string } & Record<RulesGame, string[]>> = {
  es: {
    title: 'Cómo se juega',
    chinchon: [
      'Baraja española de 40 cartas con 2 comodines. Cada jugador tiene 7 cartas.',
      'En tu turno robas una carta (del mazo o del descarte) y descartas otra.',
      'Combinaciones: grupos de 3 o 4 cartas del mismo número o escaleras de 3 o más del mismo palo (el 7 y la sota van seguidos). Los comodines sustituyen cualquier carta.',
      'Cierras cuando te queda como mucho una carta suelta de 5 o menos (nunca en la primera vuelta). Los demás ligan sus cartas a tus combinaciones.',
      'Cada uno suma sus cartas sueltas (figuras 10, comodín 25). Cerrar sin sueltas resta 10 y con chinchón (7 seguidas del mismo palo) resta 50.',
      'A 101 puntos quedas fuera, aunque puedes reengancharte entre rondas. Gana el último que queda.',
    ],
    poker: [
      "Texas Hold'em sin límite: cada jugador recibe 2 cartas y en la mesa salen 5 (flop de 3, turn y river).",
      'Antes de repartir, los dos jugadores a la izquierda del botón ponen la ciega pequeña y la grande.',
      'En cada ronda de apuestas puedes retirarte, pasar, igualar, apostar o subir, y apostarlo todo (all-in).',
      'Gana el bote la mejor jugada de 5 cartas entre tus 2 y las 5 de la mesa, o quien queda cuando todos los demás se retiran.',
      'Orden de las jugadas, de mayor a menor: escalera de color, póker, full, color, escalera, trío, doble pareja, pareja y carta alta.',
      'Quien se queda sin fichas queda fuera (jugando con cartas reales puede pedir recompra). Gana quien se queda con todas.',
    ],
    ratscrew: [...ratscrewCopy.es.rules],
  },
  en: {
    title: 'How to play',
    chinchon: [
      'Spanish 40-card deck with 2 jokers. Each player has 7 cards.',
      'On your turn you draw a card (from the deck or the discard pile) and discard another.',
      'Melds: groups of 3 or 4 cards of the same rank, or runs of 3 or more of the same suit (7 and jack are consecutive). Jokers stand for any card.',
      'You close when you have at most one loose card worth 5 or less (never in the first lap). Others lay off their cards on your melds.',
      'Everyone adds up their loose cards (face cards 10, joker 25). Closing with no loose cards takes off 10, and a chinchón (7 in a row of one suit) takes off 50.',
      'At 101 points you are out, though you can rejoin between rounds. The last player left wins.',
    ],
    poker: [
      "No-limit Texas Hold'em: each player gets 2 cards and 5 come out on the table (a 3-card flop, the turn and the river).",
      'Before the deal, the two players left of the button post the small and big blinds.',
      'In each betting round you can fold, check, call, bet or raise, and go all in.',
      'The best 5-card hand from your 2 cards and the 5 on the table wins the pot, or whoever is left when everyone else folds.',
      'Hand ranking, highest first: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair and high card.',
      'Whoever runs out of chips is out (playing with real cards they can ask for a rebuy). Whoever ends with all the chips wins.',
    ],
    ratscrew: [...ratscrewCopy.en.rules],
  },
}

/** Reglas resumidas de un juego, plegables. */
export function HowToPlay({ game, language, open = false }: { game: RulesGame; language: Language; open?: boolean }) {
  const t = rules[language]
  return (
    <details className="rs-rules how-to-play" open={open}>
      <summary>{t.title}</summary>
      <ul>{t[game].map((rule) => <li key={rule}>{rule}</li>)}</ul>
    </details>
  )
}
