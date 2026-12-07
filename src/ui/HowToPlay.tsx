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
  it: {
    title: 'Come si gioca',
    chinchon: [
      'Mazzo spagnolo da 40 carte con 2 jolly. Ogni giocatore ha 7 carte.',
      'Nel tuo turno peschi una carta (dal mazzo o dagli scarti) e ne scarti un’altra.',
      'Combinazioni: gruppi di 3 o 4 carte dello stesso valore, o scale di 3 o più dello stesso seme (il 7 e il fante sono consecutivi). I jolly valgono qualsiasi carta.',
      'Chiudi quando hai al massimo una carta sciolta che valga 5 o meno (mai nel primo giro). Gli altri attaccano le loro carte alle tue combinazioni.',
      'Ognuno somma le carte sciolte (figure 10, jolly 25). Chiudere senza carte sciolte toglie 10, e un chinchón (7 di fila dello stesso seme) toglie 50.',
      'A 101 punti sei fuori, ma puoi rientrare tra una mano e l’altra. Vince l’ultimo che resta.',
    ],
    poker: [
      "Texas Hold'em no limit: ogni giocatore riceve 2 carte e ne escono 5 sul tavolo (il flop di 3, il turn e il river).",
      'Prima della distribuzione, i due giocatori a sinistra del bottone mettono il piccolo e il grande buio.',
      'In ogni giro di puntate puoi passare la mano, fare check, vedere, puntare o rilanciare, e andare all-in.',
      'Vince il piatto la migliore mano di 5 carte tra le tue 2 e le 5 del tavolo, o chi resta quando tutti gli altri passano.',
      'Ordine delle mani, dalla più alta: scala colore, poker, full, colore, scala, tris, doppia coppia, coppia e carta alta.',
      'Chi resta senza fiches è fuori (con carte vere può chiedere una ricarica). Vince chi finisce con tutte le fiches.',
    ],
    ratscrew: [...ratscrewCopy.it.rules],
  },
  eu: {
    title: 'Nola jokatu',
    chinchon: [
      '40 kartako sorta espainiarra 2 jokerrekin. Jokalari bakoitzak 7 karta ditu.',
      'Zure txandan karta bat hartzen duzu (sortatik edo baztertutakoetatik) eta beste bat baztertzen duzu.',
      'Konbinazioak: balio bereko 3 edo 4 kartako taldeak, edo palo bereko 3 edo gehiagoko eskailerak (7a eta sota jarraian doaz). Jokerrek edozein karta ordezkatzen dute.',
      'Ixten duzu gehienez 5 edo gutxiago balio duen karta solte bat duzunean (inoiz ez lehen itzulian). Besteek zure konbinazioetan lotzen dituzte beren kartak.',
      'Bakoitzak bere karta solteak batzen ditu (irudiak 10, jokerra 25). Karta solterik gabe ixteak 10 kentzen ditu, eta chinchón batek (palo bereko 7 jarraian) 50.',
      '101 puntura iristean kanpoan geratzen zara, baina txanden artean berriro sar zaitezke. Azkena geratzen denak irabazten du.',
    ],
    poker: [
      "Mugarik gabeko Texas Hold'em: jokalari bakoitzak 2 karta jasotzen ditu eta 5 ateratzen dira mahaira (3ko flopa, turna eta riverra).",
      'Banatu aurretik, botoiaren ezkerreko bi jokalariek itsu txikia eta handia jartzen dituzte.',
      'Apustu-txanda bakoitzean erretira zaitezke, pasa, berdindu, apustu egin edo igo, eta all-in joan.',
      '5 kartako eskurik onenak irabazten du potea, zure 2ekin eta mahaiko 5ekin, edo besteak erretiratzean geratzen denak.',
      'Eskuen hurrenkera, altuenetik: koloreko eskailera, poker, full, kolorea, eskailera, hirukoa, bi bikote, bikotea eta karta altua.',
      'Fitxarik gabe geratzen dena kanpoan dago (benetako kartekin berriz erostea eska dezake). Fitxa guztiekin amaitzen duenak irabazten du.',
    ],
    ratscrew: [...ratscrewCopy.eu.rules],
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
