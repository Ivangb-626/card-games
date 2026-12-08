// Textos del modo «Aprender» (Fase 12). Italiano y euskera, traducidos por el agente y pendientes de revisión nativa.
import type { LearnGame } from '../domain/learn'
import type { SlapReason } from '../domain/ratscrew'
import type { Language } from './language'

type StepCopy = { text: string; why?: string }
type LessonCopy = { title: string; summary: string; steps: Record<string, StepCopy> }
type PokerHintAction = 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'all-in'

export type LearnCopy = {
  title: string
  intro: string
  modeText: string
  games: Record<LearnGame, { title: string; text: string }>
  lessons: Record<LearnGame, Record<string, LessonCopy>>
  rows: Record<string, string>
  choices: Record<string, string>
  progress: (done: number, total: number) => string
  lessonsTitle: string
  lessonDone: string
  stepOf: (step: number, total: number) => string
  next: string
  finish: string
  wrong: string
  right: string
  lessonComplete: string
  nextLesson: string
  backToLessons: string
  allDone: string
  practiceTitle: string
  practiceText: string
  practiceStart: string
  galleryTitle: string
  galleryText: string
  spanishDeck: string
  americanDeck: string
  chinchonPoints: (points: number) => string
  cardBack: string
  hints: {
    button: string
    label: string
    intro: string
    drawDeck: (top: string | null) => string
    drawDiscard: (card: string) => string
    discard: (card: string, loose: number, firstLap: boolean) => string
    close: (card: string) => string
    layOff: (card: string) => string
    layOffReady: string
    wait: string
    poker: (action: PokerHintAction, percent: number, toCall: number, pot: number) => string
    slap: (reason: SlapReason) => string
    play: (challenge: number) => string
    ratscrewWait: string
  }
}

const es: LearnCopy = {
  title: 'Aprender',
  intro: 'Lecciones cortas con cartas en la mesa, una partida de prueba con pistas y la galería de cartas.',
  modeText: 'Aprende a jugar paso a paso, practica con pistas y repasa las cartas de cada baraja.',
  games: {
    chinchon: { title: 'Chinchón', text: 'Baraja española: combinaciones, robar, descartar y cerrar.' },
    poker: { title: 'Póker', text: "Texas Hold'em: las jugadas, cuál gana y cuándo apostar." },
    ratscrew: { title: 'Egyptian Ratscrew', text: 'Reflejos: figuras, dobles y sándwich.' },
  },
  lessons: {
    chinchon: {
      cards: {
        title: 'La baraja',
        summary: '40 cartas, 2 comodines y cuánto vale cada una.',
        steps: {
          deck: { text: 'Se juega con la baraja española de 40 cartas: cuatro palos (oros, copas, espadas y bastos), del 1 al 7 y las figuras sota, caballo y rey. Se añaden 2 comodines y cada jugador recibe 7 cartas.' },
          points: { text: 'Al acabar la ronda solo cuentan las cartas que te quedan sueltas: cada una vale su número, las figuras 10 y el comodín 25. ¿Cuál te sumaría más puntos si se te queda suelta?', why: 'El comodín vale 25 si se te queda suelto: úsalo pronto en una combinación.' },
        },
      },
      melds: {
        title: 'Combinaciones',
        summary: 'Grupos, escaleras y comodines.',
        steps: {
          group: { text: 'Un grupo son 3 o 4 cartas del mismo número. Tienes dos sietes: toca la carta que completa el grupo.', why: 'Tres sietes forman un grupo: ya no suman puntos.' },
          run: { text: 'Una escalera son 3 o más cartas seguidas del mismo palo. Toca la carta que sigue a tu 4 y 5 de copas.', why: '4, 5 y 6 de copas: escalera del mismo palo.' },
          'seven-jack': { text: 'En la baraja española no hay 8 ni 9: después del 7 va la sota. ¿Qué carta continúa la escalera del 6 y el 7 de bastos?', why: 'El 7 y la sota van seguidos: 6, 7 y sota de bastos son escalera.' },
          joker: { text: 'El comodín sustituye a cualquier carta. Toca la que forma combinación con tu 3 y 4 de oros.', why: 'El comodín hace de 2 o de 5 de oros y completa la escalera.' },
        },
      },
      turn: {
        title: 'Tu turno',
        summary: 'Robar y descartar.',
        steps: {
          draw: { text: 'En tu turno primero robas: del mazo (boca abajo) o la carta de arriba del descarte. Mira tu mano y el descarte: ¿de dónde robas?', why: 'El 7 de copas forma escalera con tu 5 y 6 de copas: merece la pena cogerlo.' },
          discard: { text: 'Después de robar tienes 8 cartas y descartas una. Ya tienes una escalera y un grupo de ases: ¿qué carta tiras?', why: 'Tirar el rey te deja solo el 6 suelto: 6 puntos en vez de 16.' },
        },
      },
      closing: {
        title: 'Cerrar la ronda',
        summary: 'Cuándo puedes cerrar y qué te apuntas.',
        steps: {
          close: { text: 'Puedes cerrar al descartar si el resto de tus cartas están en combinaciones, salvo como mucho una suelta de 5 o menos (nunca en la primera vuelta). ¿Con qué carta cierras?', why: 'Tirando el rey solo te queda el 2 suelto: puedes cerrar. Los demás ligan sus cartas a tus combinaciones y cuentan lo que les quede.' },
          bonus: { text: 'Si cierras sin ninguna carta suelta tienes premio. ¿Cuántos puntos te apuntas?', why: 'Cerrar sin sueltas resta 10. Lo bueno es tener pocos puntos: a 101 quedas fuera.' },
          chinchon: { text: 'Y el premio gordo: 7 cartas seguidas del mismo palo son chinchón y restan 50. Gana el último jugador que sigue por debajo de 101 puntos.' },
        },
      },
    },
    poker: {
      basics: {
        title: 'Cartas y mesa',
        summary: 'Tus 2 cartas y las 5 de la mesa.',
        steps: {
          deal: { text: 'Cada jugador recibe 2 cartas que solo ve él. En la mesa salen 5 para todos: primero 3 (el flop), luego una (el turn) y otra (el river). Tu jugada es la mejor combinación de 5 cartas entre las 7.' },
          category: { text: 'Tienes dos ochos y en la mesa hay otro ocho y dos reyes. ¿Qué jugada tienes?', why: 'Tres ochos y dos reyes: un full, que gana al trío y a la doble pareja.' },
        },
      },
      ranking: {
        title: 'Qué jugada gana',
        summary: 'El orden de las jugadas.',
        steps: {
          'flush-straight': { text: 'De mayor a menor: escalera de color, póker, full, color, escalera, trío, doble pareja, pareja y carta alta. ¿Qué mano gana?', why: 'El color (5 cartas del mismo palo) gana a la escalera.' },
          'trips-two-pair': { text: '¿Y ahora? ¿Qué mano gana?', why: 'Un trío, aunque sea de treses, gana a una doble pareja.' },
          pairs: { text: 'Las dos manos tienen pareja. ¿Cuál gana?', why: 'Con la misma jugada gana la más alta: la pareja de ases gana a la de reyes.' },
        },
      },
      betting: {
        title: 'Apostar',
        summary: 'Ciegas y decisiones básicas.',
        steps: {
          blinds: { text: 'Antes de repartir, los dos jugadores a la izquierda del botón ponen la ciega pequeña y la grande. En tu turno puedes retirarte, pasar (si nadie ha apostado), igualar, apostar o subir.' },
          strong: { text: 'Te han repartido dos ases, la mejor mano antes del flop. Otro jugador ha subido. ¿Qué haces?', why: 'Con una mano tan fuerte, sube: así hay más fichas en el bote que puedes ganar.' },
          weak: { text: 'Tienes un 7 y un 2 de distinto palo, la peor mano inicial, y alguien ha subido mucho. ¿Qué haces?', why: 'Retirarte no te cuesta nada más: guarda tus fichas para una mano mejor.' },
          free: { text: 'Ya han salido las 5 cartas y no tienes nada. Nadie ha apostado. ¿Qué haces?', why: 'Pasar es gratis: no te retires si puedes pasar sin pagar.' },
        },
      },
    },
    ratscrew: {
      play: {
        title: 'Poner cartas',
        summary: 'Turnos y figuras.',
        steps: {
          turns: { text: 'Cada uno tiene un montón boca abajo. Por turnos, pones la carta de arriba en el centro sin mirarla. Gana quien se queda con todas las cartas.' },
          king: { text: 'El jugador anterior ha puesto un rey. Tienes que poner cartas hasta sacar otra figura o un as. ¿Cuántas cartas como mucho?', why: 'J: 1 carta, Q: 2, K: 3 y A: 4. Si no sacas figura, quien puso el rey se lleva el montón.' },
          ace: { text: '¿Y si ha puesto un as?', why: 'El as obliga a poner hasta 4 cartas.' },
        },
      },
      slap: {
        title: 'Golpear el montón',
        summary: 'Dobles, sándwich y golpes sin motivo.',
        steps: {
          double: { text: 'Mira el montón: ¿golpeas o esperas?', why: 'Dos cartas iguales seguidas (dobles): el primero que golpea se lleva el montón.' },
          sandwich: { text: '¿Y ahora?', why: 'Dos cartas iguales con otra en medio (sándwich): también se golpea.' },
          nothing: { text: '¿Y aquí?', why: 'No hay dobles ni sándwich: golpear sin motivo te cuesta una carta.' },
        },
      },
    },
  },
  rows: { deck: 'Baraja', hand: 'Tus cartas', discard: 'Descarte', hole: 'Tus cartas', board: 'Mesa', pile: 'Montón central' },
  choices: {
    'draw-deck': 'Robar del mazo', 'draw-discard': 'Coger del descarte',
    'three-of-a-kind': 'Trío', 'full-house': 'Full', 'two-pair': 'Doble pareja', a: 'Mano A', b: 'Mano B',
    fold: 'Retirarse', call: 'Igualar', raise: 'Subir', check: 'Pasar', bet: 'Apostar', slap: '¡Golpe!', wait: 'Esperar',
  },
  progress: (done, total) => `${done} de ${total} lecciones`,
  lessonsTitle: 'Lecciones',
  lessonDone: 'Completada',
  stepOf: (step, total) => `Paso ${step} de ${total}`,
  next: 'Siguiente',
  finish: 'Terminar',
  wrong: 'No es esa. Vuelve a probar.',
  right: '¡Correcto!',
  lessonComplete: '¡Lección completada!',
  nextLesson: 'Siguiente lección',
  backToLessons: 'Volver a las lecciones',
  allDone: '¡Has hecho todas las lecciones! Ahora prueba una partida.',
  practiceTitle: 'Partida de prueba',
  practiceText: 'Juega contra bots fáciles. Si dudas, pulsa «Pista» y te sugerimos una jugada.',
  practiceStart: 'Empezar la partida de prueba',
  galleryTitle: 'Galería de cartas',
  galleryText: 'Todas las cartas de las barajas española y americana, con su nombre.',
  spanishDeck: 'Baraja española',
  americanDeck: 'Baraja americana',
  chinchonPoints: (points) => `${points} ${points === 1 ? 'punto' : 'puntos'} en el chinchón`,
  cardBack: 'Reverso',
  hints: {
    button: 'Pista',
    label: 'Pista de la jugada',
    intro: 'Partida de prueba contra bots fáciles. Pulsa «Pista» si no sabes qué hacer.',
    drawDeck: (top) => top ? `Roba del mazo: ${top} no te ayuda a formar combinaciones.` : 'Roba del mazo.',
    drawDiscard: (card) => `Coge ${card} del descarte: te sirve para una combinación.`,
    discard: (card, loose, firstLap) => `Descarta ${card}: te quedan ${loose} puntos sueltos.${firstLap ? ' En la primera vuelta aún no se puede cerrar.' : ''}`,
    close: (card) => `¡Puedes cerrar! Cierra descartando ${card}.`,
    layOff: (card) => `Liga ${card} a una combinación de quien ha cerrado: así no te cuenta.`,
    layOffReady: 'No te queda nada que ligar: date por listo.',
    wait: 'Ahora no te toca: espera a los demás.',
    poker: (action, percent, toCall, pot) => `${{ fold: 'Retírate', check: 'Pasa', call: 'Iguala', bet: 'Apuesta', raise: 'Sube', 'all-in': 'Apuesta todo (all-in)' }[action]}. Con tus cartas y la mesa ganarías más o menos el ${percent} % de las veces${toCall > 0 ? `; igualar cuesta ${toCall} para un bote de ${pot}` : ''}.`,
    slap: (reason) => `¡Golpea! Hay ${{ double: 'dobles', sandwich: 'sándwich', marriage: 'matrimonio', 'top-bottom': 'arriba y abajo', 'sum-ten': 'suma 10' }[reason]}.`,
    play: (challenge) => challenge > 0 ? `Te toca poner carta: tienes ${challenge === 1 ? '1 carta' : `${challenge} cartas`} para sacar figura o as.` : 'Te toca: pon carta.',
    ratscrewWait: 'No golpees: no hay dobles ni sándwich. Espera tu turno.',
  },
}

const en: LearnCopy = {
  title: 'Learn',
  intro: 'Short lessons with cards on the table, a practice game with hints and the card gallery.',
  modeText: 'Learn to play step by step, practise with hints and go over the cards of each deck.',
  games: {
    chinchon: { title: 'Chinchón', text: 'Spanish deck: melds, drawing, discarding and closing.' },
    poker: { title: 'Poker', text: "Texas Hold'em: the hands, which one wins and when to bet." },
    ratscrew: { title: 'Egyptian Ratscrew', text: 'Reflexes: face cards, doubles and sandwiches.' },
  },
  lessons: {
    chinchon: {
      cards: {
        title: 'The deck',
        summary: '40 cards, 2 jokers and what each one is worth.',
        steps: {
          deck: { text: 'It is played with the 40-card Spanish deck: four suits (coins, cups, swords and clubs), 1 to 7 and the jack, knight and king. 2 jokers are added and each player gets 7 cards.' },
          points: { text: 'At the end of the round only your loose cards count: each is worth its number, face cards 10 and the joker 25. Which one would cost you the most if left loose?', why: 'The joker is worth 25 if it is left loose: use it in a meld early.' },
        },
      },
      melds: {
        title: 'Melds',
        summary: 'Groups, runs and jokers.',
        steps: {
          group: { text: 'A group is 3 or 4 cards of the same number. You have two sevens: tap the card that completes the group.', why: 'Three sevens make a group: they no longer count as points.' },
          run: { text: 'A run is 3 or more consecutive cards of the same suit. Tap the card that follows your 4 and 5 of cups.', why: '4, 5 and 6 of cups: a run in one suit.' },
          'seven-jack': { text: 'The Spanish deck has no 8 or 9: the jack comes after the 7. Which card continues the run of the 6 and 7 of clubs?', why: 'The 7 and the jack are consecutive: 6, 7 and jack of clubs are a run.' },
          joker: { text: 'The joker stands for any card. Tap the one that makes a meld with your 3 and 4 of coins.', why: 'The joker acts as the 2 or 5 of coins and completes the run.' },
        },
      },
      turn: {
        title: 'Your turn',
        summary: 'Drawing and discarding.',
        steps: {
          draw: { text: 'On your turn you first draw: from the deck (face down) or the top card of the discard pile. Look at your hand and the discard: where do you draw from?', why: 'The 7 of cups makes a run with your 5 and 6 of cups: it is worth taking.' },
          discard: { text: 'After drawing you have 8 cards and discard one. You already have a run and a group of aces: which card do you throw?', why: 'Throwing the king leaves only the 6 loose: 6 points instead of 16.' },
        },
      },
      closing: {
        title: 'Closing the round',
        summary: 'When you can close and what you score.',
        steps: {
          close: { text: 'You can close when discarding if the rest of your cards are in melds, except at most one loose card of 5 or less (never in the first lap). Which card do you close with?', why: 'Throwing the king leaves only the 2 loose: you can close. The others lay off their cards on your melds and count what is left.' },
          bonus: { text: 'Closing with no loose cards earns a bonus. How many points do you score?', why: 'Closing with no loose cards takes off 10. Low is good: at 101 you are out.' },
          chinchon: { text: 'And the jackpot: 7 consecutive cards of one suit are a chinchón and take off 50. The last player still under 101 points wins.' },
        },
      },
    },
    poker: {
      basics: {
        title: 'Cards and table',
        summary: 'Your 2 cards and the 5 on the table.',
        steps: {
          deal: { text: 'Each player gets 2 cards only they can see. 5 cards come out on the table for everyone: first 3 (the flop), then one (the turn) and another (the river). Your hand is the best 5-card combination out of the 7.' },
          category: { text: 'You have two eights and the table has another eight and two kings. What hand do you have?', why: 'Three eights and two kings: a full house, which beats three of a kind and two pair.' },
        },
      },
      ranking: {
        title: 'Which hand wins',
        summary: 'The order of the hands.',
        steps: {
          'flush-straight': { text: 'Highest first: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair and high card. Which hand wins?', why: 'A flush (5 cards of one suit) beats a straight.' },
          'trips-two-pair': { text: 'And now? Which hand wins?', why: 'Three of a kind, even threes, beats two pair.' },
          pairs: { text: 'Both hands have a pair. Which one wins?', why: 'With the same hand the higher one wins: a pair of aces beats a pair of kings.' },
        },
      },
      betting: {
        title: 'Betting',
        summary: 'Blinds and basic decisions.',
        steps: {
          blinds: { text: 'Before the deal, the two players left of the button post the small and big blinds. On your turn you can fold, check (if nobody has bet), call, bet or raise.' },
          strong: { text: 'You were dealt two aces, the best hand before the flop. Another player has raised. What do you do?', why: 'With such a strong hand, raise: that puts more chips in the pot you can win.' },
          weak: { text: 'You have an offsuit 7 and 2, the worst starting hand, and someone has raised a lot. What do you do?', why: 'Folding costs you nothing more: save your chips for a better hand.' },
          free: { text: 'All 5 cards are out and you have nothing. Nobody has bet. What do you do?', why: 'Checking is free: do not fold when you can check without paying.' },
        },
      },
    },
    ratscrew: {
      play: {
        title: 'Playing cards',
        summary: 'Turns and face cards.',
        steps: {
          turns: { text: 'Everyone has a face-down stack. Taking turns, you put the top card in the middle without looking. Whoever ends up with all the cards wins.' },
          king: { text: 'The previous player put down a king. You must play cards until you get another face card or an ace. How many cards at most?', why: 'J: 1 card, Q: 2, K: 3 and A: 4. If no face card comes, whoever played the king takes the pile.' },
          ace: { text: 'And if they put down an ace?', why: 'An ace makes you play up to 4 cards.' },
        },
      },
      slap: {
        title: 'Slapping the pile',
        summary: 'Doubles, sandwiches and wrong slaps.',
        steps: {
          double: { text: 'Look at the pile: do you slap or wait?', why: 'Two equal cards in a row (a double): the first to slap takes the pile.' },
          sandwich: { text: 'And now?', why: 'Two equal cards with another in between (a sandwich): slap that too.' },
          nothing: { text: 'And here?', why: 'No double and no sandwich: a wrong slap costs you a card.' },
        },
      },
    },
  },
  rows: { deck: 'Deck', hand: 'Your cards', discard: 'Discard pile', hole: 'Your cards', board: 'Table', pile: 'Centre pile' },
  choices: {
    'draw-deck': 'Draw from the deck', 'draw-discard': 'Take the discard',
    'three-of-a-kind': 'Three of a kind', 'full-house': 'Full house', 'two-pair': 'Two pair', a: 'Hand A', b: 'Hand B',
    fold: 'Fold', call: 'Call', raise: 'Raise', check: 'Check', bet: 'Bet', slap: 'Slap!', wait: 'Wait',
  },
  progress: (done, total) => `${done} of ${total} lessons`,
  lessonsTitle: 'Lessons',
  lessonDone: 'Done',
  stepOf: (step, total) => `Step ${step} of ${total}`,
  next: 'Next',
  finish: 'Finish',
  wrong: 'Not that one. Try again.',
  right: 'Correct!',
  lessonComplete: 'Lesson complete!',
  nextLesson: 'Next lesson',
  backToLessons: 'Back to the lessons',
  allDone: 'You have done every lesson! Now try a game.',
  practiceTitle: 'Practice game',
  practiceText: 'Play against easy bots. If in doubt, press «Hint» and we suggest a move.',
  practiceStart: 'Start the practice game',
  galleryTitle: 'Card gallery',
  galleryText: 'Every card of the Spanish and American decks, with its name.',
  spanishDeck: 'Spanish deck',
  americanDeck: 'American deck',
  chinchonPoints: (points) => `${points} ${points === 1 ? 'point' : 'points'} in chinchón`,
  cardBack: 'Back',
  hints: {
    button: 'Hint',
    label: 'Move hint',
    intro: 'Practice game against easy bots. Press «Hint» if you do not know what to do.',
    drawDeck: (top) => top ? `Draw from the deck: the ${top} does not help you make melds.` : 'Draw from the deck.',
    drawDiscard: (card) => `Take the ${card} from the discard pile: it fits a meld.`,
    discard: (card, loose, firstLap) => `Discard the ${card}: you are left with ${loose} loose points.${firstLap ? ' You cannot close in the first lap yet.' : ''}`,
    close: (card) => `You can close! Close by discarding the ${card}.`,
    layOff: (card) => `Lay off the ${card} on a meld of whoever closed: then it does not count.`,
    layOffReady: 'You have nothing left to lay off: say you are ready.',
    wait: 'It is not your turn: wait for the others.',
    poker: (action, percent, toCall, pot) => `${{ fold: 'Fold', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise', 'all-in': 'Go all in' }[action]}. With your cards and the table you would win about ${percent}% of the time${toCall > 0 ? `; calling costs ${toCall} for a pot of ${pot}` : ''}.`,
    slap: (reason) => `Slap! There is a ${{ double: 'double', sandwich: 'sandwich', marriage: 'marriage', 'top-bottom': 'top and bottom', 'sum-ten': 'sum of 10' }[reason]}.`,
    play: (challenge) => challenge > 0 ? `Your turn to play: you have ${challenge === 1 ? '1 card' : `${challenge} cards`} to find a face card or an ace.` : 'Your turn: play a card.',
    ratscrewWait: 'Do not slap: there is no double or sandwich. Wait for your turn.',
  },
}

const it: LearnCopy = {
  title: 'Impara',
  intro: 'Lezioni brevi con le carte sul tavolo, una partita di prova con suggerimenti e la galleria delle carte.',
  modeText: 'Impara a giocare passo dopo passo, esercitati con i suggerimenti e ripassa le carte di ogni mazzo.',
  games: {
    chinchon: { title: 'Chinchón', text: 'Mazzo spagnolo: combinazioni, pescare, scartare e chiudere.' },
    poker: { title: 'Poker', text: "Texas Hold'em: le mani, quale vince e quando puntare." },
    ratscrew: { title: 'Egyptian Ratscrew', text: 'Riflessi: figure, doppie e sandwich.' },
  },
  lessons: {
    chinchon: {
      cards: {
        title: 'Il mazzo',
        summary: '40 carte, 2 jolly e quanto vale ognuna.',
        steps: {
          deck: { text: 'Si gioca con il mazzo spagnolo da 40 carte: quattro semi (denari, coppe, spade e bastoni), dall’1 al 7 e le figure fante, cavallo e re. Si aggiungono 2 jolly e ogni giocatore riceve 7 carte.' },
          points: { text: 'A fine mano contano solo le carte sciolte: ognuna vale il suo numero, le figure 10 e il jolly 25. Quale ti costerebbe di più se restasse sciolta?', why: 'Il jolly vale 25 se resta sciolto: usalo presto in una combinazione.' },
        },
      },
      melds: {
        title: 'Combinazioni',
        summary: 'Gruppi, scale e jolly.',
        steps: {
          group: { text: 'Un gruppo sono 3 o 4 carte dello stesso numero. Hai due sette: tocca la carta che completa il gruppo.', why: 'Tre sette formano un gruppo: non contano più punti.' },
          run: { text: 'Una scala sono 3 o più carte di fila dello stesso seme. Tocca la carta che segue il tuo 4 e 5 di coppe.', why: '4, 5 e 6 di coppe: scala dello stesso seme.' },
          'seven-jack': { text: 'Nel mazzo spagnolo non ci sono 8 e 9: dopo il 7 viene il fante. Quale carta continua la scala del 6 e 7 di bastoni?', why: 'Il 7 e il fante sono consecutivi: 6, 7 e fante di bastoni sono una scala.' },
          joker: { text: 'Il jolly sostituisce qualsiasi carta. Tocca quella che forma una combinazione con il tuo 3 e 4 di denari.', why: 'Il jolly fa da 2 o da 5 di denari e completa la scala.' },
        },
      },
      turn: {
        title: 'Il tuo turno',
        summary: 'Pescare e scartare.',
        steps: {
          draw: { text: 'Nel tuo turno prima peschi: dal mazzo (coperta) o la carta in cima agli scarti. Guarda la tua mano e gli scarti: da dove peschi?', why: 'Il 7 di coppe fa scala con il tuo 5 e 6 di coppe: conviene prenderlo.' },
          discard: { text: 'Dopo aver pescato hai 8 carte e ne scarti una. Hai già una scala e un gruppo di assi: quale carta butti?', why: 'Buttando il re ti resta sciolto solo il 6: 6 punti invece di 16.' },
        },
      },
      closing: {
        title: 'Chiudere la mano',
        summary: 'Quando puoi chiudere e cosa segni.',
        steps: {
          close: { text: 'Puoi chiudere scartando se le altre carte sono in combinazioni, salvo al massimo una sciolta da 5 o meno (mai nel primo giro). Con quale carta chiudi?', why: 'Buttando il re ti resta sciolto solo il 2: puoi chiudere. Gli altri attaccano le loro carte alle tue combinazioni e contano quel che resta.' },
          bonus: { text: 'Se chiudi senza carte sciolte hai un premio. Quanti punti segni?', why: 'Chiudere senza carte sciolte toglie 10. Pochi punti è meglio: a 101 sei fuori.' },
          chinchon: { text: 'E il premio grosso: 7 carte di fila dello stesso seme sono un chinchón e tolgono 50. Vince l’ultimo giocatore che resta sotto i 101 punti.' },
        },
      },
    },
    poker: {
      basics: {
        title: 'Carte e tavolo',
        summary: 'Le tue 2 carte e le 5 del tavolo.',
        steps: {
          deal: { text: 'Ogni giocatore riceve 2 carte che vede solo lui. Sul tavolo escono 5 carte per tutti: prima 3 (il flop), poi una (il turn) e un’altra (il river). La tua mano è la migliore combinazione di 5 carte tra le 7.' },
          category: { text: 'Hai due otto e sul tavolo ci sono un altro otto e due re. Che mano hai?', why: 'Tre otto e due re: un full, che batte il tris e la doppia coppia.' },
        },
      },
      ranking: {
        title: 'Quale mano vince',
        summary: 'L’ordine delle mani.',
        steps: {
          'flush-straight': { text: 'Dalla più alta: scala colore, poker, full, colore, scala, tris, doppia coppia, coppia e carta alta. Quale mano vince?', why: 'Il colore (5 carte dello stesso seme) batte la scala.' },
          'trips-two-pair': { text: 'E adesso? Quale mano vince?', why: 'Un tris, anche di tre, batte una doppia coppia.' },
          pairs: { text: 'Entrambe le mani hanno una coppia. Quale vince?', why: 'A parità di mano vince la più alta: la coppia d’assi batte quella di re.' },
        },
      },
      betting: {
        title: 'Puntare',
        summary: 'Bui e decisioni di base.',
        steps: {
          blinds: { text: 'Prima della distribuzione, i due giocatori a sinistra del bottone mettono il piccolo e il grande buio. Nel tuo turno puoi passare la mano, fare check (se nessuno ha puntato), vedere, puntare o rilanciare.' },
          strong: { text: 'Ti hanno dato due assi, la mano migliore prima del flop. Un altro giocatore ha rilanciato. Cosa fai?', why: 'Con una mano così forte, rilancia: ci saranno più fiches nel piatto che puoi vincere.' },
          weak: { text: 'Hai un 7 e un 2 di semi diversi, la mano iniziale peggiore, e qualcuno ha rilanciato molto. Cosa fai?', why: 'Lasciare non ti costa altro: tieni le fiches per una mano migliore.' },
          free: { text: 'Sono uscite tutte e 5 le carte e non hai niente. Nessuno ha puntato. Cosa fai?', why: 'Il check è gratis: non lasciare se puoi fare check senza pagare.' },
        },
      },
    },
    ratscrew: {
      play: {
        title: 'Mettere le carte',
        summary: 'Turni e figure.',
        steps: {
          turns: { text: 'Ognuno ha un mazzetto coperto. A turno metti la carta in cima al centro senza guardarla. Vince chi resta con tutte le carte.' },
          king: { text: 'Il giocatore precedente ha messo un re. Devi mettere carte finché non esce un’altra figura o un asso. Quante carte al massimo?', why: 'J: 1 carta, Q: 2, K: 3 e A: 4. Se non esce una figura, chi ha messo il re prende il mazzo.' },
          ace: { text: 'E se ha messo un asso?', why: 'L’asso obbliga a mettere fino a 4 carte.' },
        },
      },
      slap: {
        title: 'Schiaffeggiare il mazzo',
        summary: 'Doppie, sandwich e schiaffi sbagliati.',
        steps: {
          double: { text: 'Guarda il mazzo: schiaffeggi o aspetti?', why: 'Due carte uguali di fila (doppia): il primo che schiaffeggia prende il mazzo.' },
          sandwich: { text: 'E adesso?', why: 'Due carte uguali con un’altra in mezzo (sandwich): si schiaffeggia anche qui.' },
          nothing: { text: 'E qui?', why: 'Né doppia né sandwich: uno schiaffo sbagliato ti costa una carta.' },
        },
      },
    },
  },
  rows: { deck: 'Mazzo', hand: 'Le tue carte', discard: 'Scarti', hole: 'Le tue carte', board: 'Tavolo', pile: 'Mazzo centrale' },
  choices: {
    'draw-deck': 'Pesca dal mazzo', 'draw-discard': 'Prendi dagli scarti',
    'three-of-a-kind': 'Tris', 'full-house': 'Full', 'two-pair': 'Doppia coppia', a: 'Mano A', b: 'Mano B',
    fold: 'Lascia', call: 'Vedi', raise: 'Rilancia', check: 'Check', bet: 'Punta', slap: 'Schiaffo!', wait: 'Aspetta',
  },
  progress: (done, total) => `${done} di ${total} lezioni`,
  lessonsTitle: 'Lezioni',
  lessonDone: 'Completata',
  stepOf: (step, total) => `Passo ${step} di ${total}`,
  next: 'Avanti',
  finish: 'Fine',
  wrong: 'Non è quella. Riprova.',
  right: 'Giusto!',
  lessonComplete: 'Lezione completata!',
  nextLesson: 'Lezione successiva',
  backToLessons: 'Torna alle lezioni',
  allDone: 'Hai fatto tutte le lezioni! Ora prova una partita.',
  practiceTitle: 'Partita di prova',
  practiceText: 'Gioca contro bot facili. Se hai dubbi, premi «Suggerimento» e ti proponiamo una mossa.',
  practiceStart: 'Inizia la partita di prova',
  galleryTitle: 'Galleria delle carte',
  galleryText: 'Tutte le carte dei mazzi spagnolo e americano, con il loro nome.',
  spanishDeck: 'Mazzo spagnolo',
  americanDeck: 'Mazzo americano',
  chinchonPoints: (points) => `${points} ${points === 1 ? 'punto' : 'punti'} nel chinchón`,
  cardBack: 'Dorso',
  hints: {
    button: 'Suggerimento',
    label: 'Suggerimento della mossa',
    intro: 'Partita di prova contro bot facili. Premi «Suggerimento» se non sai cosa fare.',
    drawDeck: (top) => top ? `Pesca dal mazzo: la carta scartata (${top}) non ti aiuta a fare combinazioni.` : 'Pesca dal mazzo.',
    drawDiscard: (card) => `Prendi dagli scarti la carta scartata (${card}): ti serve per una combinazione.`,
    discard: (card, loose, firstLap) => `Scarta questa carta: ${card}. Ti restano ${loose} punti sciolti.${firstLap ? ' Nel primo giro non si può ancora chiudere.' : ''}`,
    close: (card) => `Puoi chiudere! Chiudi scartando questa carta: ${card}.`,
    layOff: (card) => `Attacca questa carta a una combinazione di chi ha chiuso, così non conta: ${card}.`,
    layOffReady: 'Non hai più niente da attaccare: dichiarati pronto.',
    wait: 'Non è il tuo turno: aspetta gli altri.',
    poker: (action, percent, toCall, pot) => `${{ fold: 'Lascia', check: 'Fai check', call: 'Vedi', bet: 'Punta', raise: 'Rilancia', 'all-in': 'Vai all-in' }[action]}. Con le tue carte e il tavolo vinceresti circa il ${percent}% delle volte${toCall > 0 ? `; vedere costa ${toCall} per un piatto di ${pot}` : ''}.`,
    slap: (reason) => `Schiaffo! C’è ${{ double: 'una doppia', sandwich: 'un sandwich', marriage: 'un matrimonio', 'top-bottom': 'sopra e sotto', 'sum-ten': 'somma 10' }[reason]}.`,
    play: (challenge) => challenge > 0 ? `Tocca a te mettere carta: hai ${challenge === 1 ? '1 carta' : `${challenge} carte`} per trovare una figura o un asso.` : 'Tocca a te: metti una carta.',
    ratscrewWait: 'Non schiaffeggiare: non c’è né doppia né sandwich. Aspetta il tuo turno.',
  },
}

const eu: LearnCopy = {
  title: 'Ikasi',
  intro: 'Ikasgai laburrak kartak mahaian dituzula, proba-partida bat laguntzekin eta karten galeria.',
  modeText: 'Ikasi jokatzen urratsez urrats, egin praktika laguntzekin eta errepasatu sorta bakoitzeko kartak.',
  games: {
    chinchon: { title: 'Chinchón', text: 'Karta espainiarrak: konbinazioak, hartu, baztertu eta itxi.' },
    poker: { title: 'Pokerra', text: "Texas Hold'em: eskuak, zeinek irabazten duen eta noiz apustu egin." },
    ratscrew: { title: 'Egyptian Ratscrew', text: 'Erreflexuak: irudiak, bikoitzak eta ogitartekoak.' },
  },
  lessons: {
    chinchon: {
      cards: {
        title: 'Sorta',
        summary: '40 karta, 2 joker eta bakoitzak zenbat balio duen.',
        steps: {
          deck: { text: '40 kartako sorta espainiarrarekin jokatzen da: lau palo (urreak, kopak, ezpatak eta bastoiak), 1etik 7ra eta irudiak: sota, zaldia eta erregea. 2 joker gehitzen dira eta jokalari bakoitzak 7 karta jasotzen ditu.' },
          points: { text: 'Txanda amaitzean karta solteak bakarrik zenbatzen dira: bakoitzak bere zenbakia balio du, irudiek 10 eta jokerrak 25. Zeinek emango lizkizuke puntu gehien solte geratuz gero?', why: 'Jokerrak 25 balio du solte geratzen bada: erabili laster konbinazio batean.' },
        },
      },
      melds: {
        title: 'Konbinazioak',
        summary: 'Taldeak, eskailerak eta jokerrak.',
        steps: {
          group: { text: 'Talde bat zenbaki bereko 3 edo 4 karta dira. Bi zazpiko dituzu: ukitu taldea osatzen duen karta.', why: 'Hiru zazpikok talde bat osatzen dute: ez dute punturik ematen.' },
          run: { text: 'Eskailera bat palo bereko 3 karta edo gehiago dira, jarraian. Ukitu zure kopetako 4aren eta 5aren ondoren doana.', why: 'Kopetako 4, 5 eta 6: palo bereko eskailera.' },
          'seven-jack': { text: 'Sorta espainiarrean ez dago 8rik ez 9rik: 7aren ondoren sota dator. Zein kartak jarraitzen du bastoietako 6aren eta 7aren eskailera?', why: '7a eta sota jarraian doaz: bastoietako 6, 7 eta sota eskailera dira.' },
          joker: { text: 'Jokerrak edozein karta ordezkatzen du. Ukitu zure urreetako 3arekin eta 4arekin konbinazioa osatzen duena.', why: 'Jokerra urreetako 2a edo 5a da eta eskailera osatzen du.' },
        },
      },
      turn: {
        title: 'Zure txanda',
        summary: 'Hartu eta baztertu.',
        steps: {
          draw: { text: 'Zure txandan lehenik karta bat hartzen duzu: sortatik (ahoz behera) edo baztertutakoen goikoa. Begiratu zure eskua eta baztertutakoa: nondik hartzen duzu?', why: 'Kopetako 7ak eskailera osatzen du zure kopetako 5arekin eta 6arekin: merezi du hartzea.' },
          discard: { text: 'Hartu ondoren 8 karta dituzu eta bat baztertzen duzu. Eskailera bat eta batekoen talde bat dituzu jada: zein karta botatzen duzu?', why: 'Erregea botata 6a bakarrik geratzen zaizu solte: 6 puntu 16ren ordez.' },
        },
      },
      closing: {
        title: 'Txanda ixtea',
        summary: 'Noiz itxi dezakezun eta zer idazten duzun.',
        steps: {
          close: { text: 'Baztertzean itxi dezakezu gainerako kartak konbinazioetan badaude, gehienez 5 edo gutxiagoko karta solte bat izan ezik (inoiz ez lehen itzulian). Zein kartarekin ixten duzu?', why: 'Erregea botata 2a bakarrik geratzen zaizu solte: itxi dezakezu. Besteek zure konbinazioetan lotzen dituzte beren kartak eta geratzen zaiena zenbatzen dute.' },
          bonus: { text: 'Karta solterik gabe ixten baduzu, saria duzu. Zenbat puntu idazten dituzu?', why: 'Karta solterik gabe ixteak 10 kentzen ditu. Puntu gutxi izatea da ona: 101ekin kanpoan zaude.' },
          chinchon: { text: 'Eta sari handia: palo bereko 7 karta jarraian chinchón bat dira eta 50 kentzen dituzte. 101 puntutik behera geratzen den azken jokalariak irabazten du.' },
        },
      },
    },
    poker: {
      basics: {
        title: 'Kartak eta mahaia',
        summary: 'Zure 2 kartak eta mahaiko 5ak.',
        steps: {
          deal: { text: 'Jokalari bakoitzak berak bakarrik ikusten dituen 2 karta jasotzen ditu. Mahaian 5 karta ateratzen dira denontzat: lehenik 3 (flopa), gero bat (turna) eta beste bat (riverra). Zure eskua 7etatik 5 kartako konbinaziorik onena da.' },
          category: { text: 'Bi zortziko dituzu eta mahaian beste zortziko bat eta bi errege daude. Zer esku duzu?', why: 'Hiru zortziko eta bi errege: full bat, hirukoari eta bi bikoteri irabazten diena.' },
        },
      },
      ranking: {
        title: 'Zein eskuk irabazten du',
        summary: 'Eskuen hurrenkera.',
        steps: {
          'flush-straight': { text: 'Altuenetik: koloreko eskailera, poker, full, kolorea, eskailera, hirukoa, bi bikote, bikotea eta karta altua. Zein eskuk irabazten du?', why: 'Koloreak (palo bereko 5 karta) eskailerari irabazten dio.' },
          'trips-two-pair': { text: 'Eta orain? Zein eskuk irabazten du?', why: 'Hiruko batek, hirukoena izanda ere, bi bikoteri irabazten die.' },
          pairs: { text: 'Bi eskuek bikotea dute. Zeinek irabazten du?', why: 'Esku berarekin altuenak irabazten du: batekoen bikoteak erregeenari irabazten dio.' },
        },
      },
      betting: {
        title: 'Apustu egitea',
        summary: 'Itsuak eta oinarrizko erabakiak.',
        steps: {
          blinds: { text: 'Banatu aurretik, botoiaren ezkerreko bi jokalariek itsu txikia eta handia jartzen dituzte. Zure txandan erretira zaitezke, pasa (inork apusturik egin ez badu), berdindu, apustu egin edo igo.' },
          strong: { text: 'Bi bateko eman dizkizute, flop aurreko eskurik onena. Beste jokalari batek igo du. Zer egiten duzu?', why: 'Hain esku onarekin, igo: horrela fitxa gehiago egongo dira irabaz dezakezun potean.' },
          weak: { text: 'Palo desberdineko 7 bat eta 2 bat dituzu, hasierako eskurik txarrena, eta norbaitek asko igo du. Zer egiten duzu?', why: 'Erretiratzeak ez dizu ezer gehiago kostatzen: gorde zure fitxak esku hobe baterako.' },
          free: { text: '5 kartak atera dira eta ez duzu ezer. Inork ez du apusturik egin. Zer egiten duzu?', why: 'Pasatzea doan da: ez erretiratu ordaindu gabe pasa zaitezkeenean.' },
        },
      },
    },
    ratscrew: {
      play: {
        title: 'Kartak jartzea',
        summary: 'Txandak eta irudiak.',
        steps: {
          turns: { text: 'Bakoitzak ahoz behera dagoen pila bat du. Txandaka, goiko karta erdian jartzen duzu begiratu gabe. Karta guztiekin geratzen denak irabazten du.' },
          king: { text: 'Aurreko jokalariak errege bat jarri du. Kartak jarri behar dituzu beste irudi bat edo bateko bat atera arte. Gehienez zenbat karta?', why: 'J: karta 1, Q: 2, K: 3 eta A: 4. Irudirik ateratzen ez bada, erregea jarri zuenak hartzen du pila.' },
          ace: { text: 'Eta bateko bat jarri badu?', why: 'Batekoak 4 karta arte jartzera behartzen du.' },
        },
      },
      slap: {
        title: 'Pilari kolpea ematea',
        summary: 'Bikoitzak, ogitartekoak eta arrazoirik gabeko kolpeak.',
        steps: {
          double: { text: 'Begiratu pila: kolpea ematen duzu ala itxaroten duzu?', why: 'Bi karta berdin jarraian (bikoitza): kolpea lehenik ematen duenak hartzen du pila.' },
          sandwich: { text: 'Eta orain?', why: 'Bi karta berdin eta beste bat erdian (ogitartekoa): honi ere kolpea ematen zaio.' },
          nothing: { text: 'Eta hemen?', why: 'Ez dago bikoitzik ez ogitartekorik: arrazoirik gabeko kolpeak karta bat kostatzen dizu.' },
        },
      },
    },
  },
  rows: { deck: 'Sorta', hand: 'Zure kartak', discard: 'Baztertutakoak', hole: 'Zure kartak', board: 'Mahaia', pile: 'Erdiko pila' },
  choices: {
    'draw-deck': 'Hartu sortatik', 'draw-discard': 'Hartu baztertutakoa',
    'three-of-a-kind': 'Hirukoa', 'full-house': 'Fulla', 'two-pair': 'Bi bikote', a: 'A eskua', b: 'B eskua',
    fold: 'Erretiratu', call: 'Berdindu', raise: 'Igo', check: 'Pasa', bet: 'Apustu egin', slap: 'Kolpea!', wait: 'Itxaron',
  },
  progress: (done, total) => `${done}/${total} ikasgai`,
  lessonsTitle: 'Ikasgaiak',
  lessonDone: 'Eginda',
  stepOf: (step, total) => `${step}. urratsa ${total}tik`,
  next: 'Hurrengoa',
  finish: 'Amaitu',
  wrong: 'Ez da hori. Saiatu berriro.',
  right: 'Zuzena!',
  lessonComplete: 'Ikasgaia eginda!',
  nextLesson: 'Hurrengo ikasgaia',
  backToLessons: 'Itzuli ikasgaietara',
  allDone: 'Ikasgai guztiak egin dituzu! Orain probatu partida bat.',
  practiceTitle: 'Proba-partida',
  practiceText: 'Jokatu bot errazen aurka. Zalantzarik baduzu, sakatu «Laguntza» eta jokaldi bat proposatuko dizugu.',
  practiceStart: 'Hasi proba-partida',
  galleryTitle: 'Karten galeria',
  galleryText: 'Sorta espainiarreko eta amerikarreko karta guztiak, beren izenarekin.',
  spanishDeck: 'Karta espainiarrak',
  americanDeck: 'Karta amerikarrak',
  chinchonPoints: (points) => `${points} puntu chinchónean`,
  cardBack: 'Atzealdea',
  hints: {
    button: 'Laguntza',
    label: 'Jokaldiaren laguntza',
    intro: 'Proba-partida bot errazen aurka. Sakatu «Laguntza» zer egin ez badakizu.',
    drawDeck: (top) => top ? `Hartu sortatik: ${top}(e)k ez dizu konbinaziorik osatzen laguntzen.` : 'Hartu sortatik.',
    drawDiscard: (card) => `Hartu ${card} baztertutakoetatik: konbinazio baterako balio dizu.`,
    discard: (card, loose, firstLap) => `Baztertu ${card}: ${loose} puntu solte geratzen zaizkizu.${firstLap ? ' Lehen itzulian ezin da oraindik itxi.' : ''}`,
    close: (card) => `Itxi dezakezu! Itxi ${card} baztertuz.`,
    layOff: (card) => `Lotu ${card} itxi duenaren konbinazio batean: horrela ez zaizu zenbatzen.`,
    layOffReady: 'Ez duzu lotzeko ezer: esan prest zaudela.',
    wait: 'Ez da zure txanda: itxaron besteei.',
    poker: (action, percent, toCall, pot) => `${{ fold: 'Erretiratu', check: 'Pasa', call: 'Berdindu', bet: 'Egin apustu', raise: 'Igo', 'all-in': 'Joan all-in' }[action]}. Zure kartekin eta mahaiarekin %${percent} inguru irabaziko zenuke${toCall > 0 ? `; berdintzeak ${toCall} kostatzen du ${pot}ko pote baterako` : ''}.`,
    slap: (reason) => `Kolpea! ${{ double: 'Bikoitza', sandwich: 'Ogitartekoa', marriage: 'Ezkontza', 'top-bottom': 'Goian eta behean', 'sum-ten': '10eko batura' }[reason]} dago.`,
    play: (challenge) => challenge > 0 ? `Zure txanda da: ${challenge === 1 ? 'karta 1' : `${challenge} karta`} dituzu irudi bat edo bateko bat ateratzeko.` : 'Zure txanda: jarri karta bat.',
    ratscrewWait: 'Ez eman kolperik: ez dago bikoitzik ez ogitartekorik. Itxaron zure txandari.',
  },
}

export const learnCopy: Record<Language, LearnCopy> = { es, en, it, eu }
