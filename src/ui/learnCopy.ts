// Textos del modo «Aprender» (Fase 12). Italiano y euskera, traducidos por el agente y pendientes de revisión nativa.
import type { LearnGame } from '../domain/learn'
import type { SlapReason } from '../domain/ratscrew'
import type { Language } from './language'

type StepCopy = { text: string; why?: string }
type LessonCopy = { title: string; summary: string; steps: Record<string, StepCopy> }
type PokerHintAction = 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'all-in'
type EscobaHintType = 'escoba' | 'capture' | 'drop-safe' | 'drop'
type BriscaHintType = 'swap-seven' | 'lead-low' | 'win-cheap' | 'win-trump' | 'partner-winning' | 'dump-low' | 'only-option'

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
    brisca: (type: BriscaHintType, card: string, trickPoints: number) => string
    escoba: (type: EscobaHintType, card: string, captured: string) => string
    tuteSing: (suit: string, points: number) => string
    tuteTute: string
    cinquillo: (type: 'only-option' | 'unlock' | 'safe', card: string) => string
    cinquilloPass: string
    siete: (type: 'hit' | 'stand', total: string, percent: number) => string
  }
}

const es: LearnCopy = {
  title: 'Aprender',
  intro: 'Lecciones cortas con cartas en la mesa, una partida de prueba con pistas y la galería de cartas.',
  modeText: 'Aprende a jugar paso a paso, practica con pistas y repasa las cartas de cada baraja.',
  games: {
    chinchon: { title: 'Chinchón', text: 'Baraja española: combinaciones, robar, descartar y cerrar.' },
    brisca: { title: 'Brisca', text: 'Baraja española: bazas, triunfo y cuándo gastar las cartas buenas.' },
    escoba: { title: 'Escoba', text: 'Baraja española: sumar 15, hacer escobas y contar los puntos.' },
    tute: { title: 'Tute', text: 'Baraja española: bazas, cantes de 20 y 40 y el arrastre.' },
    cinquillo: { title: 'Cinquillo', text: 'Baraja española: abrir con los cincos y deshacerse antes de las cartas.' },
    sieteymedio: { title: 'Siete y medio', text: 'Baraja española: acercarse a siete y medio sin pasarse, contra la banca.' },
    blackjack: { title: 'Blackjack', text: 'Baraja americana: acercarse a 21 contra la banca.' },
    ocho: { title: 'Ocho loco', text: 'Baraja americana: jugar del mismo palo o número y usar los ochos.' },
    hearts: { title: 'Corazones', text: 'Baraja americana: bazas, pase de cartas y evitar la dama de picas.' },
    spades: { title: 'Picas', text: 'Baraja americana: pujar bazas, triunfo de picas y jugar por parejas.' },
    gin: { title: 'Gin Rummy', text: 'Baraja americana: combinar, robar, descartar y cerrar con pocos puntos sueltos.' },
    klondike: { title: 'Solitario Klondike', text: 'Baraja americana: columnas, fundaciones y cómo no atascarte.' },
    mus: { title: 'Mus', text: 'Baraja española, por parejas: los cuatro lances y cómo se cuentan las piedras.' },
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
    brisca: {
      cards: {
        title: 'Cartas y puntos',
        summary: 'Qué vale cada carta y cuál gana a cuál.',
        steps: {
          deck: { text: 'Se juega con la baraja española de 40 cartas. En cada palo, de más a menos: as, tres, rey, caballo, sota, 7, 6, 5, 4 y 2. Solo cinco cartas valen puntos: as 11, tres 10, rey 4, caballo 3 y sota 2.' },
          points: { text: '¿Cuál de estas cartas vale más puntos?', why: 'El tres vale 10: solo el as (11) vale más.' },
        },
      },
      tricks: {
        title: 'Ganar bazas',
        summary: 'El palo que sale y el triunfo.',
        steps: {
          suit: { text: 'Cada uno juega una carta y gana la baza la más alta del palo que salió. El triunfo es copas. ¿Qué carta gana a este 7 de oros?', why: 'El rey de oros es del mismo palo y más alto. El as de bastos no sirve: no es del palo que salió ni triunfo.' },
          order: { text: 'Cuidado con el orden: el tres va justo después del as. ¿Qué carta gana a este rey de espadas?', why: 'El tres de espadas gana al rey. El caballo es más bajo y el as de oros es de otro palo.' },
          trump: { text: 'La carta de debajo del mazo marca el triunfo: aquí, copas. Cualquier triunfo gana a las cartas de otros palos. ¿Qué carta gana a este as de oros?', why: 'Hasta el 2 de copas gana al as de oros, porque copas es el triunfo.' },
        },
      },
      play: {
        title: 'Jugar bien',
        summary: 'El 7 de triunfo y cuándo gastar.',
        steps: {
          swap: { text: 'Tienes el 7 de copas y el triunfo es copas, con el as de copas boca arriba. Mientras quede mazo, ¿qué haces?', why: 'Cambia el 7 por el as de triunfo: te quedas la carta más fuerte de la partida.' },
          dump: { text: 'Tu rival ha salido con un 4 de oros, que no vale nada. El triunfo es copas. ¿Qué juegas?', why: 'La baza no vale puntos: no gastes el as de triunfo. Suelta el 2 de oros, que no vale nada.' },
          rich: { text: 'Ahora tu rival ha salido con el as de oros: 11 puntos. El triunfo es copas. ¿Qué juegas?', why: 'Merece la pena: llévate los 11 puntos con tu triunfo más bajo, el 4 de copas.' },
          pairs: { text: 'Con 4 jugadores se juega por parejas: el 1 con el 3 y el 2 con el 4, y se suman sus puntos. Si tu pareja va ganando la baza, cárgale puntos. Con el arrastre, al acabarse el mazo hay que asistir al palo y ganar si se puede.' },
        },
      },
    },
    escoba: {
      cards: {
        title: 'Cartas y valores',
        summary: 'Lo que vale cada carta para sumar 15.',
        steps: {
          deck: { text: 'Se juega con la baraja española de 40 cartas. Del as al 7 valen su número; la sota vale 8, el caballo 9 y el rey 10.' },
          value: { text: '¿Cuánto vale el caballo para sumar 15?', why: 'El caballo vale 9: la sota 8, el caballo 9 y el rey 10.' },
        },
      },
      capture: {
        title: 'Llevarse cartas',
        summary: 'Sumar 15 y hacer escoba.',
        steps: {
          sum: { text: 'Juegas el 5 de copas. Te llevas las cartas de la mesa que, con tu carta, sumen 15. ¿Qué te llevas?', why: 'El rey vale 10, y 10 + 5 = 15. Con el 4, el 3 y el 2 solo llegas a 14.' },
          several: { text: 'Puedes llevarte varias cartas a la vez si suman 15 con la tuya. Juegas el rey de oros (10). ¿Qué te llevas?', why: 'El 2 y el 3 suman 5, y con tu rey, 15. El 6 y el caballo se pasan.' },
          sweep: { text: 'Si te llevas todas las cartas de la mesa, haces escoba: 1 punto. En la mesa suman 7. ¿Con qué carta haces escoba?', why: 'Con la sota, que vale 8: 3 + 4 + 8 = 15, y la mesa queda vacía.' },
        },
      },
      points: {
        title: 'Puntos y estrategia',
        summary: 'Qué puntúa al acabar la mano y cómo jugar.',
        steps: {
          count: { text: 'Al acabar la mano, cada escoba vale 1 punto, y hay otro punto para quien tenga más cartas, más oros, el 7 de oros (el «siete de velo») y más sietes. Si hay empate, ese punto no es para nadie. Gana quien llega antes a 21.' },
          seven: { text: 'El 7 de oros vale un punto por sí solo. Tienes el rey de bastos y el as de copas. ¿Qué juegas?', why: 'Con el as (1) te llevas el 7 de oros, el 4 y el 3: 1 + 7 + 4 + 3 = 15. Con el rey solo te llevarías el 5.' },
          safe: { text: 'No sumas 15 con ninguna carta, y lo que dejes en la mesa puede darle una escoba al siguiente. ¿Qué sueltas?', why: 'Con el rey, la mesa suma 16: nadie puede hacer escoba con una sola carta. Y el 7 de oros, mejor guardarlo.' },
          pairs: { text: 'Con 4 jugadores se juega por parejas: el 1 con el 3 y el 2 con el 4, y se juntan sus cartas. Si las 4 cartas que se reparten a la mesa suman 15, son escoba para quien reparte. Al acabarse el mazo, lo que queda en la mesa es para el último que se llevó cartas.' },
        },
      },
    },
    tute: {
      basics: {
        title: 'Cartas y robo',
        summary: 'Lo que vale cada carta y cuándo se juega libre.',
        steps: {
          deck: { text: 'Se juega con la baraja española de 40 cartas y las cartas valen lo mismo que en la Brisca: as 11, tres 10, rey 4, caballo 3 y sota 2. Además, quien gana la última baza se lleva 10 de últimas.' },
          free: { text: 'Con 2 o 3 jugadores se reparten 8 cartas y, tras cada baza, se roba del mazo; la última carta marca el triunfo. Mientras quede mazo se juega libre: no hace falta asistir. Con 4 jugadores (por parejas) se reparten las 10 cartas y no hay mazo.' },
        },
      },
      songs: {
        title: 'Los cantes',
        summary: 'Rey y caballo del mismo palo.',
        steps: {
          twenty: { text: '¿Con cuál de estas parejas puedes cantar? Se canta justo después de ganar una baza.', why: 'Rey y caballo del mismo palo: las 20 en oros. Las otras mezclan palos o llevan una sota.' },
          forty: { text: 'El triunfo es copas y tienes las dos parejas. ¿Qué cante vale más?', why: 'Rey y caballo del palo de triunfo son las 40; en otro palo, 20.' },
          tute: { text: 'Con los cuatro reyes (o los cuatro caballos) cantas tute y ganas la mano en el acto.' },
        },
      },
      arrastre: {
        title: 'El arrastre',
        summary: 'Sin mazo hay que asistir y ganar.',
        steps: {
          follow: { text: 'Ya no queda mazo. Han salido con el 7 de oros y el triunfo es copas. ¿Qué carta tienes que jugar?', why: 'Hay que asistir al palo y, si puedes, ganar: el tres de oros gana al 7. El 4 de oros asiste pero no gana, y no puedes fallar si tienes oros.' },
          cut: { text: 'Sin mazo, han salido con el as de espadas y no tienes espadas. El triunfo es copas. ¿Qué juegas?', why: 'Sin el palo que salió hay que fallar con triunfo: el 2 de copas.' },
          last: { text: 'Al final se suman las cartas ganadas, los cantes y las 10 de últimas, y gana la mano quien más tiene. La partida, al mejor de 3 manos. Con 4 jugadores se juega por parejas: el 1 con el 3 y el 2 con el 4.' },
        },
      },
    },
    cinquillo: {
      basics: {
        title: 'Cómo empieza',
        summary: 'Los cincos y la primera carta.',
        steps: {
          deck: { text: 'Se reparten todas las cartas. Cada palo se juega en una línea que empieza por su 5 y crece hacia abajo (4, 3, 2, as) y hacia arriba (6, 7, sota, caballo, rey).' },
          first: { text: 'La mesa está vacía. ¿Con qué carta se empieza?', why: 'Siempre empieza el 5 de oros, y lo pone quien lo tiene.' },
        },
      },
      lines: {
        title: 'Construir las líneas',
        summary: 'Cartas seguidas y nuevos palos.',
        steps: {
          next: { text: 'En oros hay del 4 al 6. ¿Qué carta puedes poner?', why: 'El 7 de oros sigue al 6. El 2 tendría que ir después del 3, y copas aún no se ha abierto.' },
          open: { text: 'Solo está el 5 de oros. ¿Qué carta puedes poner?', why: 'Un palo nuevo se abre con su 5: el 5 de copas. El 4 de copas tendrá que esperar.' },
          jump: { text: 'En oros hay del 5 al 7. ¿Qué va después del 7?', why: 'Después del 7 va la sota; luego el caballo y el rey.' },
        },
      },
      strategy: {
        title: 'Estrategia',
        summary: 'Qué carta poner y cómo se puntúa.',
        steps: {
          unlock: { text: 'Puedes poner el 7 de oros o el 5 de copas, y tienes también el 4 de copas. ¿Qué pones?', why: 'El 5 de copas te deja poner después tu 4 de copas. El 7 de oros solo ayuda a los demás.' },
          points: { text: 'Si puedes poner carta, tienes que hacerlo; si no, pasas. La mano acaba cuando alguien se queda sin cartas, y los demás suman una por cada carta que les queda. Cuando alguien llega a 25, gana la partida quien menos puntos tiene.' },
        },
      },
    },
    sieteymedio: {
      basics: {
        title: 'Valores',
        summary: 'Lo que vale cada carta y cuándo te pasas.',
        steps: {
          deck: { text: 'Se juega con la baraja española de 40 cartas. Del as al 7 valen su número; la sota, el caballo y el rey valen medio punto.' },
          value: { text: 'Tienes un 4 y un caballo. ¿Cuánto sumas?', why: 'El 4 vale 4 y el caballo, medio: 4 y medio.' },
          bust: { text: 'Quien pasa de siete y medio pierde. ¿Cuál de estas manos se pasa?', why: 'Dos cuatros suman 8: te pasas. El 7 con una figura es justo siete y medio, la mejor jugada.' },
        },
      },
      bank: {
        title: 'La banca',
        summary: 'Contra quién juegas y cómo se puntúa.',
        steps: {
          rules: { text: 'Juegas contra la banca, que siempre lleva la máquina. Al empezar recibes una carta tapada y la banca, una a la vista. Cuando todos han jugado, la banca pide carta mientras tenga menos de seis y medio.' },
          points: { text: 'Si te acercas más que la banca sin pasarte, ganas 1 punto; con siete y medio justo, 2. Si empatas con la banca, gana la banca. Si la banca se pasa, ganan todos los que no se pasaron.' },
        },
      },
      strategy: {
        title: 'Estrategia',
        summary: 'Cuándo pedir y cuándo plantarse.',
        steps: {
          low: { text: 'Llevas 3 y medio. ¿Pides carta o te plantas?', why: 'Con 3 y medio no te pasas con ninguna carta de 4 o menos: merece la pena pedir.' },
          high: { text: 'Llevas 6. ¿Pides carta o te plantas?', why: 'Con 6 solo no te pasas con un as o una figura: casi siempre conviene plantarse.' },
        },
      },
    },
    blackjack: {
      basics: { title: 'Valores', summary: 'Ases, figuras y blackjack.', steps: { deck: { text: 'Las cartas del 2 al 10 valen su número, las figuras 10 y el as 1 u 11.' }, ace: { text: 'Un as y un 9 suman 20: el as vale 11 sin pasarse.', why: 'El as puede valer 1 u 11.' }, blackjack: { text: 'As y rey hacen 21 con las dos primeras cartas: es blackjack.', why: 'El blackjack suma 2 puntos.' } } },
      turn: { title: 'Tu turno', summary: 'Pedir o plantarse.', steps: { hit: { text: 'Con 11 puntos conviene pedir carta para acercarse a 21.', why: 'Con 11 no puedes pasarte con una sola carta.' }, stand: { text: 'Con 17 puedes plantarte: la banca pide hasta 17.', why: 'Plantarse protege un total fuerte.' } } },
      dealer: { title: 'La banca', summary: 'Cómo termina la mano.', steps: { rules: { text: 'La banca descubre su carta tapada y pide hasta llegar a 17.' }, result: { text: 'Gana quien tenga más puntos sin pasarse. El empate no suma.' } } },
    },
    ocho: {
      basics: { title: 'Jugar cartas', summary: 'Mismo palo o mismo número.', steps: { goal: { text: 'Gana la mano quien se queda antes sin cartas. En tu turno juegas una carta de la mesa o robas.' }, match: { text: 'En la mesa hay un 5 de corazones. ¿Qué carta puedes jugar?', why: 'El 5 de tréboles tiene el mismo número que el de la mesa.' }, suit: { text: 'En la mesa hay un 5 de corazones. ¿Qué carta puedes jugar?', why: 'El 2 de corazones tiene el mismo palo.' } } },
      eights: { title: 'Los ochos', summary: 'Valen para cualquier palo.', steps: { wild: { text: 'Un 8 se puede jugar sobre cualquier carta y quien lo juega elige el palo que sigue.' }, keep: { text: 'Tienes un 8, un 5 y un 9. ¿Qué juegas sobre el 5 de corazones?', why: 'Conviene guardar el 8 para cuando no tengas otra carta: el 5 de tréboles también vale.' }, choose: { text: 'Juegas el 8 y te quedan tres corazones. ¿Qué palo eliges?', why: 'Elige el palo del que más cartas tienes para poder seguir jugando.' } } },
      scoring: { title: 'Los puntos', summary: 'Cuánto cuestan las cartas que quedan.', steps: { points: { text: 'Se te quedan un 8, un rey y un 3. ¿Cuántos puntos sumas?', why: 'El 8 vale 50, las figuras y el 10 valen 10, el as 1 y el resto su número: 50 + 10 + 3.' }, end: { text: 'Quien se queda sin cartas gana la mano y los demás suman las suyas. Al llegar alguien a 100 acaba la partida y gana quien menos puntos tiene.' } } },
    },
    hearts: {
      basics: { title: 'Los puntos', summary: 'Qué cartas hay que evitar.', steps: { goal: { text: 'En Corazones se evita llevarse puntos: cada corazón vale 1 y la dama de picas 13. Gana quien menos puntos tiene.' }, points: { text: 'Te llevas una baza con la dama de picas, un 5 de corazones y un 9 de tréboles. ¿Cuántos puntos sumas?', why: 'La dama de picas son 13 y el corazón 1: 14 puntos.' } } },
      tricks: { title: 'Las bazas', summary: 'Seguir el palo y librarse de puntos.', steps: { follow: { text: 'Ha salido un 7 de diamantes. ¿Qué juegas?', why: 'Hay que seguir el palo; con el 3 no te llevas la baza.' }, void: { text: 'Ha salido un 7 de diamantes y no tienes diamantes. ¿Qué juegas?', why: 'Si no tienes el palo puedes soltar la dama de picas y quitarte 13 puntos de encima.' } } },
      passing: { title: 'Pasar cartas', summary: 'Qué cartas dar al de al lado.', steps: { queen: { text: 'Antes de jugar pasas 3 cartas. ¿Cuál conviene pasar primero?', why: 'La dama de picas es la carta más peligrosa: mejor que la tenga otro.' }, moon: { text: 'Si un jugador se lleva todos los corazones y la dama de picas dispara a la luna: se apunta 0 y los demás suman 26. Al llegar alguien a 100, gana quien menos puntos tiene.' } } },
    },
    spades: {
      basics: { title: 'Las pujas', summary: 'Cuántas bazas prometes.', steps: { goal: { text: 'En Picas se juega por parejas: cada jugador puja cuántas bazas ganará y la pareja suma sus pujas. Las picas son triunfo.' }, bid: { text: 'Tienes dos ases, un rey, la dama de picas y cinco picas en total. ¿Cuántas bazas pujas más o menos?', why: 'Cuenta los ases, los reyes acompañados y las picas altas: unas 5 bazas.' } } },
      tricks: { title: 'Las bazas', summary: 'Triunfo y compañero.', steps: { trump: { text: 'Ha salido el as de corazones y el siguiente ha fallado con un 2 de picas. Tú tienes el rey de corazones, un 5 de picas y un 9 de tréboles. ¿Qué juegas?', why: 'Hay que seguir el palo: el rey de corazones es tu única opción legal.' }, partner: { text: 'Ha salido el rey de diamantes y tu compañero va ganando la baza. ¿Qué juegas?', why: 'No gastes el as: tu compañero ya gana, así que suelta la carta más baja que sigue el palo.' } } },
      scoring: { title: 'Los puntos', summary: 'Contratos, bolsas y nil.', steps: { contract: { text: 'Tu pareja pujó 7 y ganó 8 bazas. ¿Cuántos puntos suma?', why: '7 bazas × 10 = 70 y la baza de más es una bolsa: +1.' }, end: { text: 'Si no cumplís, perdéis 10 por baza pujada. Un nil que se cumple da +100 y si falla, −100. Cada 10 bolsas restan 100. Gana la primera pareja que llega a 250.' } } },
    },
    gin: {
      basics: { title: 'Combinaciones', summary: 'Grupos y escaleras.', steps: { goal: { text: 'En el Gin Rummy se combinan las cartas en grupos de 3 o 4 del mismo número y escaleras de 3 o más del mismo palo. Las cartas que no entran en ninguna son los puntos sueltos.' }, melds: { text: 'Tienes una escalera de picas, tres sietes, un 9 y un rey sueltos. ¿Cuántos puntos sueltos tienes?', why: 'El 9 vale 9 y el rey 10: 19 puntos. El as vale 1 y las figuras 10.' } } },
      turn: { title: 'Tu turno', summary: 'Robar y descartar.', steps: { draw: { text: 'Tienes el 2 y el 3 de picas y en el descarte hay un 4 de picas. ¿Qué haces?', why: 'Con el 4 de picas completas la escalera 2-3-4.' }, discard: { text: 'Con esta mano, ¿qué carta descartas?', why: 'El rey suelto es la carta que más puntos sueltos te deja: descártala.' } } },
      knocking: { title: 'Cerrar', summary: 'Cuándo cerrar y cuánto se gana.', steps: { knock: { text: 'Tras descartar te quedan combinadas todas las cartas menos un 6 de corazones. ¿Puedes cerrar?', why: 'Puedes cerrar con 10 puntos sueltos o menos; con 6 puedes.' }, score: { text: 'Cierras con 4 puntos sueltos y tu rival se queda con 20. ¿Cuántos puntos te anotas?', why: 'Te anotas la diferencia: 20 − 4 = 16.' }, end: { text: 'Si no te queda ninguna carta suelta es gin: 25 puntos más los sueltos del rival. Si el rival tiene los mismos o menos puntos que quien cerró, le sorprende y se anota 25 más la diferencia. Gana quien llega antes a 100.' } } },
    },
    klondike: {
      basics: { title: 'El tablero', summary: 'Columnas alternando colores.', steps: { goal: { text: 'El objetivo es llevar las 52 cartas a las cuatro fundaciones, una por palo, de la A al rey. En el tablero hay siete columnas con cartas tapadas.' }, stack: { text: 'En una columna se colocan cartas en orden descendente alternando colores. ¿Qué carta puedes poner sobre la dama de corazones?', why: 'Va una carta negra un número por debajo: la jota de picas.' } } },
      foundations: { title: 'Las fundaciones', summary: 'Subir de la A al rey.', steps: { found: { text: 'En la fundación de corazones hay el as y el 2. ¿Qué carta sube a continuación?', why: 'Cada fundación sube de una en una y del mismo palo: el 3 de corazones.' }, reveal: { text: 'Puedes mover tu 7 de picas sobre un 8 de diamantes de otra columna y así descubrir una carta tapada. ¿Qué haces?', why: 'Descubrir cartas tapadas es lo que más ayuda a desbloquear la partida.' } } },
      special: { title: 'Huecos y mazo', summary: 'Reyes y robo.', steps: { king: { text: 'Una columna se ha quedado vacía. ¿Qué carta puede ocupar ese hueco?', why: 'Solo un rey puede colocarse en una columna vacía.' }, stock: { text: 'Cuando no haya más jugadas, roba del mazo de 1 o 3 en 3 cartas; solo se puede usar la carta de arriba del descarte. Al acabarse el mazo, el descarte se da la vuelta.' } } },
    },
    mus: {
      basics: {
        title: 'Cartas y lances',
        summary: 'Cómo cuentan las cartas y qué se juega en cada mano.',
        steps: {
          deck: { text: 'El Mus se juega con la baraja española de 40 cartas, normalmente por parejas. Los treses cuentan como reyes y los doses como ases: así hay ocho reyes y ocho ases.' },
          lances: { text: 'Cada mano tiene cuatro lances, en este orden: grande (gana la mano con cartas más altas), chica (la de cartas más bajas), pares (parejas, medias o duples) y juego (sumar 31 o más; si nadie llega, se juega al punto).' },
        },
      },
      juego: {
        title: 'El juego',
        summary: 'Cuánto vale cada carta para el juego.',
        steps: {
          count: { text: 'Para el juego, las figuras y los treses valen 10, los ases y los doses valen 1 y el resto, su número. Con 31 o más se tiene juego; la mejor jugada es 31.' },
          which: { text: '¿Cuál de estas manos tiene juego?', why: 'Rey, tres y caballo valen 10 cada uno, y el as 1: 31, juego. Las otras se quedan en 28 y 29.' },
        },
      },
      stones: {
        title: 'Las piedras',
        summary: 'Cómo se apuntan los tantos.',
        steps: {
          amarracos: { text: 'Los tantos se cuentan con piedras: cada amarraco vale 5. Un juego se gana al llegar a 40 tantos (o a 30, en la versión corta), y la partida al mejor de 3 juegos, que se llaman vacas.' },
          ordago: { text: 'Un órdago es apostar el juego entero en un lance: quien lo gana se lleva el juego en el acto. En el contador de Mus tienes botones para sumar piedras, amarracos y órdagos.' },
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
  rows: { bank: 'Banca', dealer: 'Banca', table: 'Mesa', card: 'Tu carta', trump: 'Triunfo', trick: 'Baza en la mesa', deck: 'Baraja', hand: 'Tus cartas', discard: 'Descarte', hole: 'Tus cartas', board: 'Mesa', pile: 'Montón central' },
  choices: {
    'halves-8': '4', 'halves-9': '4 y medio', 'halves-10': '5', 'total-10': '10', 'total-20': '20', 'total-21': '21', ordinary: 'Victoria normal', blackjack: 'Blackjack', bust: 'Te pasas', hit: 'Pedir carta', stand: 'Plantarse',
    'play-covered': 'Moverlo para descubrir', 
    'points-19': '19', 'points-10': '10', 'points-29': '29', 'points-16': '16', 'points-4': '4', 'points-25': '25', 'knock-yes': 'Cerrar', 'knock-no': 'Seguir jugando',
    'bid-1': '1', 'bid-5': '5', 'bid-11': '11', 'points-71': '71', 'points-70': '70', 'points-30': '30',
    'points-14': '14', 'points-1': '1', 'points-27': '27',
    'suit-hearts': 'Corazones', 'suit-spades': 'Picas', 'suit-clubs': 'Tréboles', 'points-63': '63', 'points-13': '13', 'points-61': '61',
    'swap-seven': 'Cambiar el 7 por el as', keep: 'Dejarlo como está', 'draw-deck': 'Robar del mazo', 'draw-discard': 'Coger del descarte',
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
    brisca: (type, card, points) => ({
      'swap-seven': `Cambia tu 7 de triunfo por ${card}: es mejor carta y te la quedas.`,
      'lead-low': `Sales tú: juega ${card}, la que menos vale, y guarda triunfos y cartas de puntos.`,
      'win-cheap': `Gana la baza con ${card}: es la más barata que gana.`,
      'win-trump': `La baza vale ${points} puntos: llévatela con ${card}, tu triunfo más bajo que gana.`,
      'partner-winning': `Tu pareja va ganando la baza: juega ${card}.`,
      'dump-low': `No compensa ganar esta baza: suelta ${card}, la que menos vale.`,
      'only-option': `Solo puedes jugar ${card}.`,
    })[type],
    escoba: (type, card, captured) => ({
      escoba: `¡Escoba! Juega ${card} y llévate toda la mesa.`,
      capture: `Juega ${card} y llévate ${captured}: suman 15.`,
      'drop-safe': `No puedes sumar 15: suelta ${card}, que no le deja una escoba fácil al siguiente.`,
      drop: `No puedes sumar 15: suelta ${card}, la que menos te cuesta.`,
    })[type],
    tuteSing: (suit, points) => `Acabas de ganar la baza: canta las ${points} en ${suit}.`,
    tuteTute: '¡Tienes tute! Cántalo y ganas la mano.',
    cinquillo: (type, card) => ({
      'only-option': `Solo puedes poner ${card}.`,
      unlock: `Pon ${card}: te deja jugar después otras cartas tuyas.`,
      safe: `Pon ${card}: es la que menos camino abre a los demás.`,
    })[type],
    cinquilloPass: 'No tienes ninguna carta que poner: pasa.',
    siete: (type, total, percent) => type === 'hit' ? `Llevas ${total}: pide carta (te pasarías con un ${percent} % de probabilidad).` : `Llevas ${total}: plántate (te pasarías con un ${percent} % de probabilidad).`,
  },
}

const en: LearnCopy = {
  title: 'Learn',
  intro: 'Short lessons with cards on the table, a practice game with hints and the card gallery.',
  modeText: 'Learn to play step by step, practise with hints and go over the cards of each deck.',
  games: {
    chinchon: { title: 'Chinchón', text: 'Spanish deck: melds, drawing, discarding and closing.' },
    brisca: { title: 'Brisca', text: 'Spanish deck: tricks, trumps and when to spend your good cards.' },
    escoba: { title: 'Escoba', text: 'Spanish deck: making 15, sweeps and counting the points.' },
    tute: { title: 'Tute', text: 'Spanish deck: tricks, 20 and 40 declarations and must-follow.' },
    cinquillo: { title: 'Cinquillo', text: 'Spanish deck: open with the fives and get rid of your cards first.' },
    sieteymedio: { title: 'Seven and a half', text: 'Spanish deck: get close to seven and a half without going over, against the bank.' },
    blackjack: { title: 'Blackjack', text: 'American deck: get close to 21 against the dealer.' },
    ocho: { title: 'Crazy Eights', text: 'American deck: match suit or rank and use the eights.' },
    hearts: { title: 'Hearts', text: 'American deck: tricks, card passing and avoiding the queen of spades.' },
    spades: { title: 'Spades', text: 'American deck: bidding tricks, spades as trump and playing in pairs.' },
    gin: { title: 'Gin Rummy', text: 'American deck: melding, drawing, discarding and knocking with little deadwood.' },
    klondike: { title: 'Klondike Solitaire', text: 'American deck: columns, foundations and how not to get stuck.' },
    mus: { title: 'Mus', text: 'Spanish deck, in pairs: the four rounds and how the stones are counted.' },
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
    brisca: {
      cards: {
        title: 'Cards and points',
        summary: 'What each card is worth and which beats which.',
        steps: {
          deck: { text: 'It is played with the 40-card Spanish deck. In each suit, highest first: ace, three, king, knight, jack, 7, 6, 5, 4 and 2. Only five cards are worth points: ace 11, three 10, king 4, knight 3 and jack 2.' },
          points: { text: 'Which of these cards is worth the most points?', why: 'The three is worth 10: only the ace (11) is worth more.' },
        },
      },
      tricks: {
        title: 'Winning tricks',
        summary: 'The suit led and the trump.',
        steps: {
          suit: { text: 'Everyone plays a card and the highest of the suit led wins the trick. Cups are trumps. Which card beats this 7 of coins?', why: 'The king of coins is the same suit and higher. The ace of clubs does not help: it is neither the suit led nor a trump.' },
          order: { text: 'Mind the order: the three comes right after the ace. Which card beats this king of swords?', why: 'The three of swords beats the king. The knight is lower and the ace of coins is another suit.' },
          trump: { text: 'The card under the deck sets the trump: here, cups. Any trump beats cards of other suits. Which card beats this ace of coins?', why: 'Even the 2 of cups beats the ace of coins, because cups are trumps.' },
        },
      },
      play: {
        title: 'Playing well',
        summary: 'The trump seven and when to spend.',
        steps: {
          swap: { text: 'You hold the 7 of cups, cups are trumps and the ace of cups is face up. While there is deck, what do you do?', why: 'Swap the 7 for the trump ace: you keep the strongest card of the game.' },
          dump: { text: 'Your opponent led a 4 of coins, worth nothing. Cups are trumps. What do you play?', why: 'The trick is worth no points: do not spend the trump ace. Let go of the 2 of coins, worth nothing.' },
          rich: { text: 'Now your opponent led the ace of coins: 11 points. Cups are trumps. What do you play?', why: 'It is worth it: take the 11 points with your lowest trump, the 4 of cups.' },
          pairs: { text: 'With 4 players you play in pairs: 1 with 3 and 2 with 4, adding up their points. If your partner is winning the trick, give them points. With must-follow, once the deck runs out you must follow suit and win if you can.' },
        },
      },
    },
    escoba: {
      cards: {
        title: 'Cards and values',
        summary: 'What each card is worth to make 15.',
        steps: {
          deck: { text: 'It is played with the 40-card Spanish deck. Ace to 7 are worth their number; the jack is worth 8, the knight 9 and the king 10.' },
          value: { text: 'How much is the knight worth to make 15?', why: 'The knight is worth 9: jack 8, knight 9 and king 10.' },
        },
      },
      capture: {
        title: 'Capturing cards',
        summary: 'Making 15 and sweeping.',
        steps: {
          sum: { text: 'You play the 5 of cups. You take the table cards that make 15 together with your card. What do you take?', why: 'The king is worth 10, and 10 + 5 = 15. With the 4, the 3 and the 2 you only reach 14.' },
          several: { text: 'You can take several cards at once if they make 15 with yours. You play the king of coins (10). What do you take?', why: 'The 2 and the 3 make 5, and with your king, 15. The 6 and the knight go over.' },
          sweep: { text: 'If you take every card on the table, it is a sweep (escoba): 1 point. The table adds up to 7. Which card makes a sweep?', why: 'The jack, worth 8: 3 + 4 + 8 = 15, and the table is left empty.' },
        },
      },
      points: {
        title: 'Points and strategy',
        summary: 'What scores at the end of the hand and how to play.',
        steps: {
          count: { text: 'At the end of the hand, each sweep is worth 1 point, and there is one more point each for most cards, most coins, the 7 of coins and most sevens. On a tie, nobody gets that point. Whoever reaches 21 first wins.' },
          seven: { text: 'The 7 of coins is worth a point on its own. You hold the king of clubs and the ace of cups. What do you play?', why: 'With the ace (1) you take the 7 of coins, the 4 and the 3: 1 + 7 + 4 + 3 = 15. With the king you would only take the 5.' },
          safe: { text: 'No card of yours makes 15, and whatever you leave on the table may give the next player a sweep. What do you drop?', why: 'With the king the table adds up to 16: nobody can sweep with a single card. And better keep the 7 of coins.' },
          pairs: { text: 'With 4 players you play in pairs: 1 with 3 and 2 with 4, and their cards are put together. If the 4 cards dealt to the table make 15, they are a sweep for the dealer. When the deck runs out, whatever is left on the table goes to the last player who captured.' },
        },
      },
    },
    tute: {
      basics: {
        title: 'Cards and drawing',
        summary: 'What each card is worth and when play is free.',
        steps: {
          deck: { text: 'It is played with the 40-card Spanish deck and cards are worth the same as in Brisca: ace 11, three 10, king 4, knight 3 and jack 2. On top of that, whoever wins the last trick gets 10 for the last.' },
          free: { text: 'With 2 or 3 players everyone gets 8 cards and draws from the deck after each trick; the last card sets the trump. While there is deck play is free: you need not follow suit. With 4 players (in pairs) all 10 cards are dealt and there is no deck.' },
        },
      },
      songs: {
        title: 'Declarations',
        summary: 'King and knight of the same suit.',
        steps: {
          twenty: { text: 'Which of these pairs can you declare? You declare right after winning a trick.', why: 'King and knight of the same suit: 20 in coins. The others mix suits or include a jack.' },
          forty: { text: 'Cups are trumps and you hold both pairs. Which declaration is worth more?', why: 'King and knight of the trump suit are worth 40; in any other suit, 20.' },
          tute: { text: 'With all four kings (or all four knights) you declare tute and win the hand on the spot.' },
        },
      },
      arrastre: {
        title: 'Must follow',
        summary: 'Without deck you must follow and win.',
        steps: {
          follow: { text: 'The deck is gone. The 7 of coins was led and cups are trumps. Which card must you play?', why: 'You must follow suit and win if you can: the three of coins beats the 7. The 4 of coins follows but loses, and you cannot trump while holding coins.' },
          cut: { text: 'No deck, the ace of swords was led and you have no swords. Cups are trumps. What do you play?', why: 'Without the suit led you must trump: the 2 of cups.' },
          last: { text: 'At the end you add the cards won, the declarations and the 10 for the last trick, and whoever has more wins the hand. The match is best of 3 hands. With 4 players you play in pairs: 1 with 3 and 2 with 4.' },
        },
      },
    },
    cinquillo: {
      basics: {
        title: 'How it starts',
        summary: 'The fives and the first card.',
        steps: {
          deck: { text: 'All the cards are dealt. Each suit is played in a line that starts with its 5 and grows down (4, 3, 2, ace) and up (6, 7, jack, knight, king).' },
          first: { text: 'The table is empty. Which card starts?', why: 'The 5 of coins always starts, played by whoever holds it.' },
        },
      },
      lines: {
        title: 'Building the lines',
        summary: 'Cards in sequence and new suits.',
        steps: {
          next: { text: 'Coins go from 4 to 6. Which card can you place?', why: 'The 7 of coins follows the 6. The 2 would have to come after the 3, and cups is not open yet.' },
          open: { text: 'Only the 5 of coins is down. Which card can you place?', why: 'A new suit opens with its 5: the 5 of cups. The 4 of cups has to wait.' },
          jump: { text: 'Coins go from 5 to 7. What comes after the 7?', why: 'After the 7 comes the jack; then the knight and the king.' },
        },
      },
      strategy: {
        title: 'Strategy',
        summary: 'Which card to place and how scoring works.',
        steps: {
          unlock: { text: 'You can place the 7 of coins or the 5 of cups, and you also hold the 4 of cups. What do you place?', why: 'The 5 of cups lets you place your 4 of cups later. The 7 of coins only helps the others.' },
          points: { text: 'If you can place a card, you must; otherwise you pass. The hand ends when someone runs out of cards, and everyone else scores one point per card left. When someone reaches 25, whoever has the fewest points wins.' },
        },
      },
    },
    sieteymedio: {
      basics: {
        title: 'Values',
        summary: 'What each card is worth and when you go bust.',
        steps: {
          deck: { text: 'It is played with the 40-card Spanish deck. Ace to 7 are worth their number; the jack, the knight and the king are worth half a point.' },
          value: { text: 'You hold a 4 and a knight. How much do you have?', why: 'The 4 is worth 4 and the knight a half: 4 and a half.' },
          bust: { text: 'Going over seven and a half loses. Which of these hands is bust?', why: 'Two fours make 8: bust. The 7 with a face card is exactly seven and a half, the best hand.' },
        },
      },
      bank: {
        title: 'The bank',
        summary: 'Who you play against and how scoring works.',
        steps: {
          rules: { text: 'You play against the bank, always run by the machine. At the start you get a face-down card and the bank one face up. When everyone has played, the bank draws while it has less than six and a half.' },
          points: { text: 'If you get closer than the bank without going bust, you score 1 point; with exactly seven and a half, 2. Ties go to the bank. If the bank goes bust, everyone who did not go bust wins.' },
        },
      },
      strategy: {
        title: 'Strategy',
        summary: 'When to hit and when to stand.',
        steps: {
          low: { text: 'You have 3 and a half. Hit or stand?', why: 'With 3 and a half no card of 4 or less makes you bust: hitting is worth it.' },
          high: { text: 'You have 6. Hit or stand?', why: 'With 6 only an ace or a face card keeps you in: it is almost always better to stand.' },
        },
      },
    },
    blackjack: {
      basics: { title: 'Values', summary: 'Aces, face cards and blackjack.', steps: { deck: { text: 'Cards 2 to 10 are worth their number, face cards 10 and an ace 1 or 11.' }, ace: { text: 'An ace and a 9 make 20: the ace is worth 11 without going over.', why: 'An ace can be worth 1 or 11.' }, blackjack: { text: 'An ace and a king make 21 with the first two cards: blackjack.', why: 'Blackjack scores 2 points.' } } },
      turn: { title: 'Your turn', summary: 'Hit or stand.', steps: { hit: { text: 'With 11 points, hit to get closer to 21.', why: 'You cannot bust with one card from 11.' }, stand: { text: 'With 17 you can stand: the dealer hits until 17.', why: 'Standing protects a strong total.' } } },
      dealer: { title: 'The dealer', summary: 'How the hand ends.', steps: { rules: { text: 'The dealer reveals the hole card and hits until reaching 17.' }, result: { text: 'The highest total without busting wins. A push scores nothing.' } } },
    },
    ocho: {
      basics: { title: 'Playing cards', summary: 'Same suit or same rank.', steps: { goal: { text: 'The first player to get rid of all their cards wins the hand. On your turn you play a card onto the pile or draw.' }, match: { text: 'The top card is the 5 of hearts. Which card can you play?', why: 'The 5 of clubs has the same rank as the top card.' }, suit: { text: 'The top card is the 5 of hearts. Which card can you play?', why: 'The 2 of hearts has the same suit.' } } },
      eights: { title: 'The eights', summary: 'They are wild.', steps: { wild: { text: 'An 8 can be played on any card, and whoever plays it chooses the next suit.' }, keep: { text: 'You hold an 8, a 5 and a 9. What do you play on the 5 of hearts?', why: 'Keep the 8 for when you have nothing else: the 5 of clubs works too.' }, choose: { text: 'You play the 8 and keep three hearts. Which suit do you choose?', why: 'Pick the suit you hold the most of, so you can keep playing.' } } },
      scoring: { title: 'Scoring', summary: 'What the cards left are worth.', steps: { points: { text: 'You are left with an 8, a king and a 3. How many points do you score?', why: 'An 8 is worth 50, face cards and 10 are worth 10, an ace 1 and the rest their number: 50 + 10 + 3.' }, end: { text: 'Whoever runs out of cards wins the hand and the others add up theirs. When someone reaches 100 the match ends and the lowest score wins.' } } },
    },
    hearts: {
      basics: { title: 'Points', summary: 'Which cards to avoid.', steps: { goal: { text: 'In Hearts you avoid taking points: each heart is worth 1 and the queen of spades 13. The lowest score wins.' }, points: { text: 'You take a trick with the queen of spades, a 5 of hearts and a 9 of clubs. How many points do you score?', why: 'The queen of spades is 13 and the heart 1: 14 points.' } } },
      tricks: { title: 'Tricks', summary: 'Follow suit and dump points.', steps: { follow: { text: 'A 7 of diamonds has been led. What do you play?', why: 'You must follow suit; with the 3 you do not win the trick.' }, void: { text: 'A 7 of diamonds has been led and you have no diamonds. What do you play?', why: 'With no cards of the suit you can dump the queen of spades and get rid of 13 points.' } } },
      passing: { title: 'Passing cards', summary: 'What to hand to your neighbour.', steps: { queen: { text: 'Before playing you pass 3 cards. Which is best to pass first?', why: 'The queen of spades is the most dangerous card: better in someone else’s hand.' }, moon: { text: 'If one player takes all the hearts and the queen of spades they shoot the moon: they score 0 and the others get 26. When someone reaches 100, the lowest score wins.' } } },
    },
    spades: {
      basics: { title: 'Bidding', summary: 'How many tricks you promise.', steps: { goal: { text: 'Spades is played in pairs: each player bids how many tricks they will win and the pair adds up its bids. Spades are trump.' }, bid: { text: 'You hold two aces, a king, the queen of spades and five spades in total. Roughly how many tricks do you bid?', why: 'Count aces, supported kings and high spades: about 5 tricks.' } } },
      tricks: { title: 'Tricks', summary: 'Trump and partner.', steps: { trump: { text: 'The ace of hearts was led and the next player trumped with a 2 of spades. You hold the king of hearts, a 5 of spades and a 9 of clubs. What do you play?', why: 'You must follow suit: the king of hearts is your only legal card.' }, partner: { text: 'The king of diamonds was led and your partner is winning the trick. What do you play?', why: 'Do not waste the ace: your partner already wins, so play the lowest card that follows suit.' } } },
      scoring: { title: 'Scoring', summary: 'Contracts, bags and nil.', steps: { contract: { text: 'Your pair bid 7 and won 8 tricks. How many points is that?', why: '7 tricks × 10 = 70 and the extra trick is a bag: +1.' }, end: { text: 'If you miss the contract you lose 10 per bid trick. A made nil is +100 and a failed one −100. Every 10 bags cost 100. The first pair to reach 250 wins.' } } },
    },
    gin: {
      basics: { title: 'Melds', summary: 'Sets and runs.', steps: { goal: { text: 'In Gin Rummy you group cards into sets of 3 or 4 of the same rank and runs of 3 or more of the same suit. Cards that fit nowhere are deadwood.' }, melds: { text: 'You hold a run of spades, three sevens, a 9 and a king left over. How many deadwood points do you have?', why: 'The 9 is worth 9 and the king 10: 19 points. An ace is 1 and face cards are 10.' } } },
      turn: { title: 'Your turn', summary: 'Draw and discard.', steps: { draw: { text: 'You hold the 2 and 3 of spades and the discard pile shows a 4 of spades. What do you do?', why: 'The 4 of spades completes the 2-3-4 run.' }, discard: { text: 'With this hand, which card do you discard?', why: 'The loose king leaves the most deadwood: discard it.' } } },
      knocking: { title: 'Knocking', summary: 'When to knock and what you win.', steps: { knock: { text: 'After discarding, every card is melded except a 6 of hearts. Can you knock?', why: 'You can knock with 10 deadwood points or fewer; with 6 you can.' }, score: { text: 'You knock with 4 deadwood points and your opponent is left with 20. How many points do you score?', why: 'You score the difference: 20 − 4 = 16.' }, end: { text: 'If you have no deadwood at all it is gin: 25 points plus the opponent’s deadwood. If the opponent has the same or less deadwood than the knocker they undercut and score 25 plus the difference. The first to 100 wins.' } } },
    },
    klondike: {
      basics: { title: 'The layout', summary: 'Columns alternating colours.', steps: { goal: { text: 'The goal is to move all 52 cards to the four foundations, one per suit, from ace to king. The layout has seven columns with face-down cards.' }, stack: { text: 'On a column you place cards in descending order, alternating colours. Which card can go on the queen of hearts?', why: 'A black card one rank lower goes on it: the jack of spades.' } } },
      foundations: { title: 'Foundations', summary: 'Build from ace to king.', steps: { found: { text: 'The hearts foundation holds the ace and the 2. Which card goes up next?', why: 'Each foundation builds one by one in the same suit: the 3 of hearts.' }, reveal: { text: 'You can move your 7 of spades onto an 8 of diamonds in another column and uncover a face-down card. What do you do?', why: 'Uncovering face-down cards is what helps most to unlock the game.' } } },
      special: { title: 'Gaps and stock', summary: 'Kings and drawing.', steps: { king: { text: 'A column has become empty. Which card can fill the gap?', why: 'Only a king can be placed on an empty column.' }, stock: { text: 'When there are no more moves, draw from the stock, 1 or 3 at a time; only the top card of the waste can be used. When the stock runs out, the waste is turned over.' } } },
    },
    mus: {
      basics: {
        title: 'Cards and rounds',
        summary: 'How the cards count and what is played each hand.',
        steps: {
          deck: { text: 'Mus is played with the 40-card Spanish deck, usually in pairs. Threes count as kings and twos as aces: so there are eight kings and eight aces.' },
          lances: { text: 'Each hand has four rounds, in this order: grande (highest cards win), chica (lowest cards win), pares (pairs, three of a kind or two pairs) and juego (adding up to 31 or more; if nobody gets there, punto is played instead).' },
        },
      },
      juego: {
        title: 'The juego',
        summary: 'What each card is worth for the juego.',
        steps: {
          count: { text: 'For the juego, face cards and threes are worth 10, aces and twos are worth 1 and the rest their number. With 31 or more you have juego; the best is 31.' },
          which: { text: 'Which of these hands has juego?', why: 'King, three and knight are worth 10 each, and the ace 1: 31, juego. The others stop at 28 and 29.' },
        },
      },
      stones: {
        title: 'The stones',
        summary: 'How points are kept.',
        steps: {
          amarracos: { text: 'Points are counted with stones: each amarraco is worth 5. A game is won on reaching 40 points (or 30, in the short version), and the match is best of 3 games.' },
          ordago: { text: 'An órdago bets the whole game on one round: whoever wins it takes the game on the spot. The Mus counter has buttons to add stones, amarracos and órdagos.' },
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
  rows: { bank: 'Bank', dealer: 'Dealer', table: 'Table', card: 'Your card', trump: 'Trump', trick: 'Trick on the table', deck: 'Deck', hand: 'Your cards', discard: 'Discard pile', hole: 'Your cards', board: 'Table', pile: 'Centre pile' },
  choices: {
    'halves-8': '4', 'halves-9': '4 and a half', 'halves-10': '5', 'total-10': '10', 'total-20': '20', 'total-21': '21', ordinary: 'Ordinary win', blackjack: 'Blackjack', bust: 'Bust', hit: 'Hit', stand: 'Stand',
    'play-covered': 'Move it to uncover cards', 
    'points-19': '19', 'points-10': '10', 'points-29': '29', 'points-16': '16', 'points-4': '4', 'points-25': '25', 'knock-yes': 'Knock', 'knock-no': 'Keep playing',
    'bid-1': '1', 'bid-5': '5', 'bid-11': '11', 'points-71': '71', 'points-70': '70', 'points-30': '30',
    'points-14': '14', 'points-1': '1', 'points-27': '27',
    'suit-hearts': 'Hearts', 'suit-spades': 'Spades', 'suit-clubs': 'Clubs', 'points-63': '63', 'points-13': '13', 'points-61': '61',
    'swap-seven': 'Swap the 7 for the ace', keep: 'Leave it', 'draw-deck': 'Draw from the deck', 'draw-discard': 'Take the discard',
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
    brisca: (type, card, points) => ({
      'swap-seven': `Swap your trump seven for the ${card}: it is a better card and you keep it.`,
      'lead-low': `You lead: play the ${card}, your cheapest card, and keep trumps and point cards.`,
      'win-cheap': `Win the trick with the ${card}: it is the cheapest card that wins.`,
      'win-trump': `The trick is worth ${points} points: take it with the ${card}, your lowest trump that wins.`,
      'partner-winning': `Your partner is winning the trick: play the ${card}.`,
      'dump-low': `This trick is not worth winning: let go of the ${card}, your cheapest card.`,
      'only-option': `You can only play the ${card}.`,
    })[type],
    escoba: (type, card, captured) => ({
      escoba: `Sweep! Play ${card} and take the whole table.`,
      capture: `Play ${card} and take ${captured}: they make 15.`,
      'drop-safe': `You cannot make 15: drop ${card}, which leaves no easy sweep for the next player.`,
      drop: `You cannot make 15: drop ${card}, the one that costs you least.`,
    })[type],
    tuteSing: (suit, points) => `You just won the trick: declare ${points} in ${suit}.`,
    tuteTute: 'You have tute! Declare it and win the hand.',
    cinquillo: (type, card) => ({
      'only-option': `You can only place ${card}.`,
      unlock: `Place ${card}: it lets you play more of your cards later.`,
      safe: `Place ${card}: it opens the least for the others.`,
    })[type],
    cinquilloPass: 'You have no card to place: pass.',
    siete: (type, total, percent) => type === 'hit' ? `You have ${total}: hit (a ${percent}% chance of going bust).` : `You have ${total}: stand (hitting would bust you ${percent}% of the time).`,
  },
}

const it: LearnCopy = {
  title: 'Impara',
  intro: 'Lezioni brevi con le carte sul tavolo, una partita di prova con suggerimenti e la galleria delle carte.',
  modeText: 'Impara a giocare passo dopo passo, esercitati con i suggerimenti e ripassa le carte di ogni mazzo.',
  games: {
    chinchon: { title: 'Chinchón', text: 'Mazzo spagnolo: combinazioni, pescare, scartare e chiudere.' },
    brisca: { title: 'Briscola', text: 'Mazzo spagnolo: prese, briscola e quando giocare le carte buone.' },
    escoba: { title: 'Scopa del 15', text: 'Mazzo spagnolo: fare 15, fare scopa e contare i punti.' },
    tute: { title: 'Tute', text: 'Mazzo spagnolo: prese, accuse da 20 e 40 e l’obbligo di rispondere.' },
    cinquillo: { title: 'Cinquillo', text: 'Mazzo spagnolo: aprire con i cinque e liberarsi prima delle carte.' },
    sieteymedio: { title: 'Sette e mezzo', text: 'Mazzo spagnolo: avvicinarsi a sette e mezzo senza sballare, contro il banco.' },
    blackjack: { title: 'Blackjack', text: 'Mazzo francese: avvicinarsi a 21 contro il banco.' },
    ocho: { title: 'Otto matto', text: 'Mazzo francese: stesso seme o numero e uso degli otto.' },
    hearts: { title: 'Cuori', text: 'Mazzo francese: prese, passaggio di carte e come evitare la donna di picche.' },
    spades: { title: 'Picche', text: 'Mazzo francese: dichiarare le prese, picche di briscola e gioco a coppie.' },
    gin: { title: 'Ginnala', text: 'Mazzo francese: combinare, pescare, scartare e chiudere con pochi punti isolati.' },
    klondike: { title: 'Solitario Klondike', text: 'Mazzo francese: colonne, fondazioni e come non bloccarsi.' },
    mus: { title: 'Mus', text: 'Mazzo spagnolo, a coppie: le quattro fasi e come si contano le pietre.' },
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
    brisca: {
      cards: {
        title: 'Carte e punti',
        summary: 'Quanto vale ogni carta e quale batte quale.',
        steps: {
          deck: { text: 'Si gioca con il mazzo spagnolo da 40 carte. In ogni seme, dalla più alta: asso, tre, re, cavallo, fante, 7, 6, 5, 4 e 2. Solo cinque carte valgono punti: asso 11, tre 10, re 4, cavallo 3 e fante 2.' },
          points: { text: 'Quale di queste carte vale più punti?', why: 'Il tre vale 10: solo l’asso (11) vale di più.' },
        },
      },
      tricks: {
        title: 'Fare prese',
        summary: 'Il seme uscito e la briscola.',
        steps: {
          suit: { text: 'Ognuno gioca una carta e prende la più alta del seme uscito. La briscola è coppe. Quale carta batte questo 7 di denari?', why: 'Il re di denari è dello stesso seme e più alto. L’asso di bastoni non serve: non è del seme uscito né briscola.' },
          order: { text: 'Attenzione all’ordine: il tre viene subito dopo l’asso. Quale carta batte questo re di spade?', why: 'Il tre di spade batte il re. Il cavallo è più basso e l’asso di denari è di un altro seme.' },
          trump: { text: 'La carta sotto il mazzo indica la briscola: qui, coppe. Qualsiasi briscola batte le carte degli altri semi. Quale carta batte questo asso di denari?', why: 'Perfino il 2 di coppe batte l’asso di denari, perché coppe è briscola.' },
        },
      },
      play: {
        title: 'Giocare bene',
        summary: 'Il 7 di briscola e quando spendere.',
        steps: {
          swap: { text: 'Hai il 7 di coppe, la briscola è coppe e l’asso di coppe è scoperto. Finché c’è mazzo, cosa fai?', why: 'Cambia il 7 con l’asso di briscola: tieni la carta più forte della partita.' },
          dump: { text: 'Il tuo avversario è uscito con un 4 di denari, che non vale niente. La briscola è coppe. Cosa giochi?', why: 'La presa non vale punti: non sprecare l’asso di briscola. Lascia il 2 di denari, che non vale niente.' },
          rich: { text: 'Ora il tuo avversario è uscito con l’asso di denari: 11 punti. La briscola è coppe. Cosa giochi?', why: 'Ne vale la pena: prendi gli 11 punti con la tua briscola più bassa, il 4 di coppe.' },
          pairs: { text: 'In 4 si gioca a coppie: l’1 con il 3 e il 2 con il 4, sommando i punti. Se il tuo compagno sta prendendo, caricalo di punti. Con l’obbligo di rispondere, finito il mazzo bisogna rispondere al seme e prendere se si può.' },
        },
      },
    },
    escoba: {
      cards: {
        title: 'Carte e valori',
        summary: 'Quanto vale ogni carta per fare 15.',
        steps: {
          deck: { text: 'Si gioca con il mazzo spagnolo da 40 carte. Dall’asso al 7 valgono il loro numero; il fante vale 8, il cavallo 9 e il re 10.' },
          value: { text: 'Quanto vale il cavallo per fare 15?', why: 'Il cavallo vale 9: fante 8, cavallo 9 e re 10.' },
        },
      },
      capture: {
        title: 'Prendere carte',
        summary: 'Fare 15 e fare scopa.',
        steps: {
          sum: { text: 'Giochi il 5 di coppe. Prendi le carte del tavolo che fanno 15 insieme alla tua. Cosa prendi?', why: 'Il re vale 10, e 10 + 5 = 15. Con il 4, il 3 e il 2 arrivi solo a 14.' },
          several: { text: 'Puoi prendere più carte insieme se fanno 15 con la tua. Giochi il re di denari (10). Cosa prendi?', why: 'Il 2 e il 3 fanno 5, e con il tuo re, 15. Il 6 e il cavallo sono troppo.' },
          sweep: { text: 'Se prendi tutte le carte del tavolo fai scopa: 1 punto. Sul tavolo la somma è 7. Con quale carta fai scopa?', why: 'Con il fante, che vale 8: 3 + 4 + 8 = 15, e il tavolo resta vuoto.' },
        },
      },
      points: {
        title: 'Punti e strategia',
        summary: 'Cosa conta alla fine della mano e come giocare.',
        steps: {
          count: { text: 'Alla fine della mano ogni scopa vale 1 punto, e c’è un punto in più per chi ha più carte, più denari, il 7 di denari e più sette. In caso di pareggio quel punto non va a nessuno. Vince chi arriva prima a 21.' },
          seven: { text: 'Il 7 di denari vale un punto da solo. In mano hai il re di bastoni e l’asso di coppe. Cosa giochi?', why: 'Con l’asso (1) prendi il 7 di denari, il 4 e il 3: 1 + 7 + 4 + 3 = 15. Con il re prenderesti solo il 5.' },
          safe: { text: 'Nessuna tua carta fa 15, e quello che lasci sul tavolo può dare la scopa al prossimo. Cosa scarti?', why: 'Con il re il tavolo fa 16: nessuno può fare scopa con una sola carta. E il 7 di denari è meglio tenerlo.' },
          pairs: { text: 'In 4 si gioca a coppie: l’1 con il 3 e il 2 con il 4, e si uniscono le loro carte. Se le 4 carte date al tavolo fanno 15, sono scopa per chi distribuisce. Finito il mazzo, quello che resta sul tavolo va all’ultimo che ha preso.' },
        },
      },
    },
    tute: {
      basics: {
        title: 'Carte e pesca',
        summary: 'Quanto vale ogni carta e quando si gioca liberi.',
        steps: {
          deck: { text: 'Si gioca con il mazzo spagnolo da 40 carte e le carte valgono come nella Briscola: asso 11, tre 10, re 4, cavallo 3 e fante 2. In più, chi vince l’ultima presa prende 10 punti.' },
          free: { text: 'In 2 o 3 si danno 8 carte e dopo ogni presa si pesca dal mazzo; l’ultima carta indica la briscola. Finché c’è mazzo si gioca liberi: non c’è obbligo di rispondere. In 4 (a coppie) si danno tutte le 10 carte e non c’è mazzo.' },
        },
      },
      songs: {
        title: 'Le accuse',
        summary: 'Re e cavallo dello stesso seme.',
        steps: {
          twenty: { text: 'Con quale di queste coppie puoi accusare? Si accusa subito dopo aver vinto una presa.', why: 'Re e cavallo dello stesso seme: le 20 a denari. Le altre mescolano semi o hanno un fante.' },
          forty: { text: 'La briscola è coppe e hai entrambe le coppie. Quale accusa vale di più?', why: 'Re e cavallo di briscola valgono 40; in un altro seme, 20.' },
          tute: { text: 'Con i quattro re (o i quattro cavalli) accusi il tute e vinci subito la mano.' },
        },
      },
      arrastre: {
        title: 'L’obbligo',
        summary: 'Senza mazzo bisogna rispondere e prendere.',
        steps: {
          follow: { text: 'Il mazzo è finito. È uscito il 7 di denari e la briscola è coppe. Quale carta devi giocare?', why: 'Devi rispondere al seme e prendere se puoi: il tre di denari batte il 7. Il 4 di denari risponde ma non prende, e non puoi tagliare se hai denari.' },
          cut: { text: 'Senza mazzo, è uscito l’asso di spade e non hai spade. La briscola è coppe. Cosa giochi?', why: 'Senza il seme uscito devi tagliare con la briscola: il 2 di coppe.' },
          last: { text: 'Alla fine si sommano le carte prese, le accuse e i 10 dell’ultima presa, e vince la mano chi ne ha di più. La partita, al meglio di 3 mani. In 4 si gioca a coppie: l’1 con il 3 e il 2 con il 4.' },
        },
      },
    },
    cinquillo: {
      basics: {
        title: 'Come si comincia',
        summary: 'I cinque e la prima carta.',
        steps: {
          deck: { text: 'Si distribuiscono tutte le carte. Ogni seme si gioca in una fila che comincia dal 5 e cresce verso il basso (4, 3, 2, asso) e verso l’alto (6, 7, fante, cavallo, re).' },
          first: { text: 'Il tavolo è vuoto. Con quale carta si comincia?', why: 'Si comincia sempre con il 5 di denari, e lo mette chi ce l’ha.' },
        },
      },
      lines: {
        title: 'Costruire le file',
        summary: 'Carte in sequenza e semi nuovi.',
        steps: {
          next: { text: 'A denari ci sono dal 4 al 6. Quale carta puoi mettere?', why: 'Il 7 di denari segue il 6. Il 2 dovrebbe andare dopo il 3, e coppe non è ancora aperto.' },
          open: { text: 'C’è solo il 5 di denari. Quale carta puoi mettere?', why: 'Un seme nuovo si apre con il suo 5: il 5 di coppe. Il 4 di coppe dovrà aspettare.' },
          jump: { text: 'A denari ci sono dal 5 al 7. Cosa va dopo il 7?', why: 'Dopo il 7 va il fante; poi il cavallo e il re.' },
        },
      },
      strategy: {
        title: 'Strategia',
        summary: 'Quale carta mettere e come si contano i punti.',
        steps: {
          unlock: { text: 'Puoi mettere il 7 di denari o il 5 di coppe, e hai anche il 4 di coppe. Cosa metti?', why: 'Il 5 di coppe ti permette di mettere poi il tuo 4 di coppe. Il 7 di denari aiuta solo gli altri.' },
          points: { text: 'Se puoi mettere una carta, devi farlo; altrimenti passi. La mano finisce quando qualcuno resta senza carte, e gli altri segnano un punto per ogni carta rimasta. Quando qualcuno arriva a 25, vince chi ha meno punti.' },
        },
      },
    },
    sieteymedio: {
      basics: {
        title: 'Valori',
        summary: 'Quanto vale ogni carta e quando sballi.',
        steps: {
          deck: { text: 'Si gioca con il mazzo spagnolo da 40 carte. Dall’asso al 7 valgono il loro numero; fante, cavallo e re valgono mezzo punto.' },
          value: { text: 'Hai un 4 e un cavallo. Quanto fai?', why: 'Il 4 vale 4 e il cavallo mezzo: 4 e mezzo.' },
          bust: { text: 'Chi supera sette e mezzo perde. Quale di queste mani sballa?', why: 'Due quattro fanno 8: sballi. Il 7 con una figura fa esattamente sette e mezzo, la mano migliore.' },
        },
      },
      bank: {
        title: 'Il banco',
        summary: 'Contro chi giochi e come si contano i punti.',
        steps: {
          rules: { text: 'Giochi contro il banco, che lo fa sempre la macchina. All’inizio ricevi una carta coperta e il banco una scoperta. Quando tutti hanno giocato, il banco chiede carta finché ha meno di sei e mezzo.' },
          points: { text: 'Se ti avvicini più del banco senza sballare, fai 1 punto; con sette e mezzo esatto, 2. In caso di pareggio vince il banco. Se il banco sballa, vincono tutti quelli che non hanno sballato.' },
        },
      },
      strategy: {
        title: 'Strategia',
        summary: 'Quando chiedere carta e quando stare.',
        steps: {
          low: { text: 'Hai 3 e mezzo. Chiedi carta o stai?', why: 'Con 3 e mezzo nessuna carta da 4 in giù ti fa sballare: conviene chiedere.' },
          high: { text: 'Hai 6. Chiedi carta o stai?', why: 'Con 6 solo un asso o una figura non ti fanno sballare: quasi sempre conviene stare.' },
        },
      },
    },
    blackjack: {
      basics: { title: 'Valori', summary: 'Assi, figure e blackjack.', steps: { deck: { text: 'Le carte dal 2 al 10 valgono il numero, le figure 10 e l’asso 1 o 11.' }, ace: { text: 'Un asso e un 9 fanno 20: l’asso vale 11 senza sballare.', why: 'L’asso può valere 1 o 11.' }, blackjack: { text: 'Asso e re fanno 21 con le prime due carte: blackjack.', why: 'Il blackjack vale 2 punti.' } } },
      turn: { title: 'Il tuo turno', summary: 'Chiedere o stare.', steps: { hit: { text: 'Con 11 punti conviene chiedere carta.', why: 'Con 11 non puoi sballare con una carta.' }, stand: { text: 'Con 17 puoi stare: il banco chiede fino a 17.', why: 'Stare protegge un totale forte.' } } },
      dealer: { title: 'Il banco', summary: 'Come finisce la mano.', steps: { rules: { text: 'Il banco scopre la carta coperta e chiede fino a 17.' }, result: { text: 'Vince il totale più alto senza sballare. Il pareggio non dà punti.' } } },
    },
    ocho: {
      basics: { title: 'Giocare le carte', summary: 'Stesso seme o stesso numero.', steps: { goal: { text: 'Vince la mano chi finisce prima le carte. Al tuo turno giochi una carta sul mazzo o peschi.' }, match: { text: 'In tavola c’è il 5 di cuori. Quale carta puoi giocare?', why: 'Il 5 di fiori ha lo stesso numero della carta in tavola.' }, suit: { text: 'In tavola c’è il 5 di cuori. Quale carta puoi giocare?', why: 'Il 2 di cuori ha lo stesso seme.' } } },
      eights: { title: 'Gli otto', summary: 'Valgono per qualsiasi seme.', steps: { wild: { text: 'Un 8 si può giocare su qualsiasi carta e chi lo gioca sceglie il seme successivo.' }, keep: { text: 'Hai un 8, un 5 e un 9. Cosa giochi sul 5 di cuori?', why: 'Conviene tenere l’8 per quando non hai altro: anche il 5 di fiori va bene.' }, choose: { text: 'Giochi l’8 e ti restano tre cuori. Che seme scegli?', why: 'Scegli il seme di cui hai più carte per poter continuare a giocare.' } } },
      scoring: { title: 'I punti', summary: 'Quanto valgono le carte rimaste.', steps: { points: { text: 'Ti restano un 8, un re e un 3. Quanti punti fai?', why: 'L’8 vale 50, le figure e il 10 valgono 10, l’asso 1 e il resto il suo numero: 50 + 10 + 3.' }, end: { text: 'Chi finisce le carte vince la mano e gli altri sommano le loro. Quando qualcuno arriva a 100 la partita finisce e vince chi ha meno punti.' } } },
    },
    hearts: {
      basics: { title: 'I punti', summary: 'Quali carte evitare.', steps: { goal: { text: 'A Cuori si evita di prendere punti: ogni cuore vale 1 e la donna di picche 13. Vince chi ha meno punti.' }, points: { text: 'Prendi una mano con la donna di picche, un 5 di cuori e un 9 di fiori. Quanti punti fai?', why: 'La donna di picche vale 13 e il cuore 1: 14 punti.' } } },
      tricks: { title: 'Le prese', summary: 'Seguire il seme e liberarsi dei punti.', steps: { follow: { text: 'È uscito un 7 di quadri. Cosa giochi?', why: 'Bisogna seguire il seme; con il 3 non prendi la mano.' }, void: { text: 'È uscito un 7 di quadri e non hai quadri. Cosa giochi?', why: 'Se non hai il seme puoi scartare la donna di picche e toglierti 13 punti.' } } },
      passing: { title: 'Passare le carte', summary: 'Cosa dare al vicino.', steps: { queen: { text: 'Prima di giocare passi 3 carte. Quale conviene passare per prima?', why: 'La donna di picche è la carta più pericolosa: meglio che l’abbia un altro.' }, moon: { text: 'Se un giocatore prende tutti i cuori e la donna di picche spara alla luna: segna 0 e gli altri fanno 26. Quando qualcuno arriva a 100, vince chi ha meno punti.' } } },
    },
    spades: {
      basics: { title: 'Le dichiarazioni', summary: 'Quante prese prometti.', steps: { goal: { text: 'A Picche si gioca a coppie: ogni giocatore dichiara quante prese farà e la coppia somma le dichiarazioni. Le picche sono briscola.' }, bid: { text: 'Hai due assi, un re, la donna di picche e cinque picche in tutto. Quante prese dichiari circa?', why: 'Conta gli assi, i re accompagnati e le picche alte: circa 5 prese.' } } },
      tricks: { title: 'Le prese', summary: 'Briscola e compagno.', steps: { trump: { text: 'È uscito l’asso di cuori e il successivo ha tagliato con un 2 di picche. Tu hai il re di cuori, un 5 di picche e un 9 di fiori. Cosa giochi?', why: 'Bisogna seguire il seme: il re di cuori è la tua unica carta legale.' }, partner: { text: 'È uscito il re di quadri e il tuo compagno sta vincendo la presa. Cosa giochi?', why: 'Non sprecare l’asso: il compagno vince già, quindi gioca la carta più bassa che segue il seme.' } } },
      scoring: { title: 'I punti', summary: 'Contratti, sacchi e nil.', steps: { contract: { text: 'La tua coppia ha dichiarato 7 e ha fatto 8 prese. Quanti punti fa?', why: '7 prese × 10 = 70 e la presa in più è un sacco: +1.' }, end: { text: 'Se non rispettate il contratto perdete 10 per presa dichiarata. Un nil riuscito dà +100 e se fallisce −100. Ogni 10 sacchi tolgono 100. Vince la prima coppia che arriva a 250.' } } },
    },
    gin: {
      basics: { title: 'Combinazioni', summary: 'Tris e scale.', steps: { goal: { text: 'A Ginnala si combinano le carte in tris o poker dello stesso numero e scale di 3 o più dello stesso seme. Le carte che non entrano in nessuna sono i punti isolati.' }, melds: { text: 'Hai una scala di picche, tre sette, un 9 e un re isolati. Quanti punti isolati hai?', why: 'Il 9 vale 9 e il re 10: 19 punti. L’asso vale 1 e le figure 10.' } } },
      turn: { title: 'Il tuo turno', summary: 'Pescare e scartare.', steps: { draw: { text: 'Hai il 2 e il 3 di picche e negli scarti c’è un 4 di picche. Cosa fai?', why: 'Con il 4 di picche completi la scala 2-3-4.' }, discard: { text: 'Con questa mano, quale carta scarti?', why: 'Il re isolato è la carta che lascia più punti isolati: scartalo.' } } },
      knocking: { title: 'Chiudere', summary: 'Quando chiudere e quanto si vince.', steps: { knock: { text: 'Dopo lo scarto hai tutte le carte combinate tranne un 6 di cuori. Puoi chiudere?', why: 'Puoi chiudere con 10 punti isolati o meno; con 6 puoi.' }, score: { text: 'Chiudi con 4 punti isolati e il rivale ne ha 20. Quanti punti segni?', why: 'Segni la differenza: 20 − 4 = 16.' }, end: { text: 'Se non ti resta nessuna carta isolata è gin: 25 punti più quelli isolati del rivale. Se il rivale ha gli stessi punti isolati o meno di chi ha chiuso, lo sorprende e segna 25 più la differenza. Vince chi arriva prima a 100.' } } },
    },
    klondike: {
      basics: { title: 'Il tavolo', summary: 'Colonne a colori alternati.', steps: { goal: { text: 'L’obiettivo è portare tutte le 52 carte nelle quattro fondazioni, una per seme, dall’asso al re. Il tavolo ha sette colonne con carte coperte.' }, stack: { text: 'In una colonna si mettono carte in ordine decrescente a colori alternati. Quale carta puoi mettere sulla donna di cuori?', why: 'Va una carta nera di un numero in meno: il fante di picche.' } } },
      foundations: { title: 'Le fondazioni', summary: 'Salire dall’asso al re.', steps: { found: { text: 'Nella fondazione dei cuori ci sono l’asso e il 2. Quale carta sale dopo?', why: 'Ogni fondazione sale una alla volta dello stesso seme: il 3 di cuori.' }, reveal: { text: 'Puoi spostare il tuo 7 di picche su un 8 di quadri di un’altra colonna e scoprire una carta coperta. Cosa fai?', why: 'Scoprire le carte coperte è ciò che aiuta di più a sbloccare la partita.' } } },
      special: { title: 'Spazi e mazzo', summary: 'Re e pesca.', steps: { king: { text: 'Una colonna è rimasta vuota. Quale carta può occupare lo spazio?', why: 'Solo un re può essere messo in una colonna vuota.' }, stock: { text: 'Quando non ci sono più mosse, pesca dal mazzo, da 1 o da 3 carte; si può usare solo la carta in cima agli scarti. Quando il mazzo finisce, gli scarti si girano.' } } },
    },
    mus: {
      basics: {
        title: 'Carte e fasi',
        summary: 'Come contano le carte e cosa si gioca a ogni mano.',
        steps: {
          deck: { text: 'Il Mus si gioca con il mazzo spagnolo da 40 carte, di solito a coppie. I tre contano come re e i due come assi: così ci sono otto re e otto assi.' },
          lances: { text: 'Ogni mano ha quattro fasi, in quest’ordine: grande (vincono le carte più alte), chica (le più basse), pares (coppie, tris o doppie coppie) e juego (sommare 31 o più; se nessuno ci arriva, si gioca al punto).' },
        },
      },
      juego: {
        title: 'Il juego',
        summary: 'Quanto vale ogni carta per il juego.',
        steps: {
          count: { text: 'Per il juego le figure e i tre valgono 10, gli assi e i due valgono 1 e il resto il loro numero. Con 31 o più si ha juego; il migliore è 31.' },
          which: { text: 'Quale di queste mani ha juego?', why: 'Re, tre e cavallo valgono 10 ciascuno e l’asso 1: 31, juego. Le altre si fermano a 28 e 29.' },
        },
      },
      stones: {
        title: 'Le pietre',
        summary: 'Come si segnano i punti.',
        steps: {
          amarracos: { text: 'I punti si contano con le pietre: ogni amarraco vale 5. Un gioco si vince arrivando a 40 punti (o a 30, nella versione corta), e la partita al meglio di 3 giochi.' },
          ordago: { text: 'Un órdago è puntare tutto il gioco su una fase: chi lo vince si prende subito il gioco. Nel segnapunti del Mus hai pulsanti per sommare pietre, amarracos e órdago.' },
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
  rows: { bank: 'Banco', dealer: 'Banco', table: 'Tavolo', card: 'La tua carta', trump: 'Briscola', trick: 'Presa sul tavolo', deck: 'Mazzo', hand: 'Le tue carte', discard: 'Scarti', hole: 'Le tue carte', board: 'Tavolo', pile: 'Mazzo centrale' },
  choices: {
    'halves-8': '4', 'halves-9': '4 e mezzo', 'halves-10': '5', 'total-10': '10', 'total-20': '20', 'total-21': '21', ordinary: 'Vittoria normale', blackjack: 'Blackjack', bust: 'Sballo', hit: 'Carta', stand: 'Stai',
    'play-covered': 'Spostarlo per scoprire carte', 
    'points-19': '19', 'points-10': '10', 'points-29': '29', 'points-16': '16', 'points-4': '4', 'points-25': '25', 'knock-yes': 'Chiudere', 'knock-no': 'Continuare a giocare',
    'bid-1': '1', 'bid-5': '5', 'bid-11': '11', 'points-71': '71', 'points-70': '70', 'points-30': '30',
    'points-14': '14', 'points-1': '1', 'points-27': '27',
    'suit-hearts': 'Cuori', 'suit-spades': 'Picche', 'suit-clubs': 'Fiori', 'points-63': '63', 'points-13': '13', 'points-61': '61',
    'swap-seven': 'Cambia il 7 con l’asso', keep: 'Lascialo così', 'draw-deck': 'Pesca dal mazzo', 'draw-discard': 'Prendi dagli scarti',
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
    brisca: (type, card, points) => ({
      'swap-seven': `Cambia il tuo 7 di briscola con questa carta, che è migliore: ${card}.`,
      'lead-low': `Esci tu: gioca la carta che vale meno (${card}) e tieni briscole e carichi.`,
      'win-cheap': `Prendi con questa carta, la più economica che vince: ${card}.`,
      'win-trump': `La presa vale ${points} punti: prendila con la tua briscola più bassa che vince (${card}).`,
      'partner-winning': `Il tuo compagno sta prendendo: gioca questa carta (${card}).`,
      'dump-low': `Non conviene prendere: lascia la carta che vale meno (${card}).`,
      'only-option': `Puoi giocare solo questa carta: ${card}.`,
    })[type],
    escoba: (type, card, captured) => ({
      escoba: `Scopa! Gioca ${card} e prendi tutto il tavolo.`,
      capture: `Gioca ${card} e prendi ${captured}: fanno 15.`,
      'drop-safe': `Non puoi fare 15: scarta ${card}, che non lascia una scopa facile al prossimo.`,
      drop: `Non puoi fare 15: scarta ${card}, quella che ti costa meno.`,
    })[type],
    tuteSing: (suit, points) => `Hai appena preso: accusa le ${points} a ${suit}.`,
    tuteTute: 'Hai il tute! Accusalo e vinci la mano.',
    cinquillo: (type, card) => ({
      'only-option': `Puoi mettere solo ${card}.`,
      unlock: `Metti ${card}: dopo ti permette di giocare altre tue carte.`,
      safe: `Metti ${card}: è quella che apre meno strada agli altri.`,
    })[type],
    cinquilloPass: 'Non hai nessuna carta da mettere: passa.',
    siete: (type, total, percent) => type === 'hit' ? `Hai ${total}: chiedi carta (sballi con una probabilità del ${percent} %).` : `Hai ${total}: stai (chiedendo sballeresti con una probabilità del ${percent} %).`,
  },
}

const eu: LearnCopy = {
  title: 'Ikasi',
  intro: 'Ikasgai laburrak kartak mahaian dituzula, proba-partida bat laguntzekin eta karten galeria.',
  modeText: 'Ikasi jokatzen urratsez urrats, egin praktika laguntzekin eta errepasatu sorta bakoitzeko kartak.',
  games: {
    chinchon: { title: 'Chinchón', text: 'Karta espainiarrak: konbinazioak, hartu, baztertu eta itxi.' },
    brisca: { title: 'Brisca', text: 'Karta espainiarrak: bazak, triunfoa eta noiz erabili karta onak.' },
    escoba: { title: 'Escoba', text: 'Karta espainiarrak: 15 batu, escobak egin eta puntuak zenbatu.' },
    tute: { title: 'Tute', text: 'Karta espainiarrak: bazak, 20ko eta 40ko kantuak eta arrastrea.' },
    cinquillo: { title: 'Cinquillo', text: 'Karta espainiarrak: bostekoekin ireki eta kartak lehenik kendu.' },
    sieteymedio: { title: 'Zazpi eta erdi', text: 'Karta espainiarrak: zazpi eta erdira hurbildu pasatu gabe, bankaren aurka.' },
    blackjack: { title: 'Blackjack', text: 'Karta frantsesak: 21era hurbildu bankaren aurka.' },
    ocho: { title: 'Zortzi eroa', text: 'Karta frantsesak: palu edo zenbaki bera jokatu eta zortziak erabili.' },
    hearts: { title: 'Bihotzak', text: 'Karta frantsesak: bazak, karta-pasea eta pikako erregina saihestea.' },
    spades: { title: 'Pikak', text: 'Karta frantsesak: bazak apustu egin, pikak triunfo eta bikoteka jokatu.' },
    gin: { title: 'Gin Rummy', text: 'Karta frantsesak: konbinatu, hartu, baztertu eta puntu solte gutxirekin itxi.' },
    klondike: { title: 'Klondike solitarioa', text: 'Karta frantsesak: zutabeak, oinarriak eta nola ez trabatu.' },
    mus: { title: 'Musa', text: 'Karta espainiarrak, bikoteka: lau jokaldiak eta harriak nola zenbatzen diren.' },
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
    brisca: {
      cards: {
        title: 'Kartak eta puntuak',
        summary: 'Karta bakoitzak zenbat balio duen eta zeinek irabazten dion zeini.',
        steps: {
          deck: { text: '40 kartako sorta espainiarrarekin jokatzen da. Palo bakoitzean, altuenetik: batekoa, hirukoa, erregea, zaldia, sota, 7, 6, 5, 4 eta 2. Bost kartak bakarrik balio dute puntu: batekoak 11, hirukoak 10, erregeak 4, zaldiak 3 eta sotak 2.' },
          points: { text: 'Karta hauetatik zeinek balio du puntu gehien?', why: 'Hirukoak 10 balio ditu: batekoak (11) bakarrik balio du gehiago.' },
        },
      },
      tricks: {
        title: 'Bazak irabaztea',
        summary: 'Ateratako paloa eta triunfoa.',
        steps: {
          suit: { text: 'Bakoitzak karta bat jokatzen du eta ateratako paloko altuenak irabazten du baza. Triunfoa kopak dira. Zein kartak irabazten dio urreetako 7 honi?', why: 'Urreetako erregea palo berekoa eta altuagoa da. Bastoietako batekoak ez du balio: ez da ateratako palokoa ezta triunfoa ere.' },
          order: { text: 'Kontuz hurrenkerarekin: hirukoa batekoaren ondoren dator. Zein kartak irabazten dio ezpatetako errege honi?', why: 'Ezpatetako hirukoak erregeari irabazten dio. Zaldia baxuagoa da eta urreetako batekoa beste palo batekoa.' },
          trump: { text: 'Sortaren azpiko kartak markatzen du triunfoa: hemen, kopak. Edozein triunfok irabazten die beste paloetako kartei. Zein kartak irabazten dio urreetako bateko honi?', why: 'Kopetako 2ak ere irabazten dio urreetako batekoari, kopak triunfoa direlako.' },
        },
      },
      play: {
        title: 'Ondo jokatzea',
        summary: 'Triunfoko 7a eta noiz gastatu.',
        steps: {
          swap: { text: 'Kopetako 7a duzu, triunfoa kopak dira eta kopetako batekoa ahoz gora dago. Sorta dagoen bitartean, zer egiten duzu?', why: 'Aldatu 7a triunfoko batekoarekin: partidako kartarik indartsuena geratzen zaizu.' },
          dump: { text: 'Zure aurkaria urreetako 4 batekin atera da, ezer balio ez duena. Triunfoa kopak dira. Zer jokatzen duzu?', why: 'Bazak ez du punturik balio: ez gastatu triunfoko batekoa. Bota urreetako 2a, ezer balio ez duena.' },
          rich: { text: 'Orain zure aurkaria urreetako batekoarekin atera da: 11 puntu. Triunfoa kopak dira. Zer jokatzen duzu?', why: 'Merezi du: eraman 11 puntuak zure triunfo baxuenarekin, kopetako 4arekin.' },
          pairs: { text: '4 jokalarirekin bikoteka jokatzen da: 1a 3arekin eta 2a 4arekin, eta puntuak batzen dira. Zure bikotea baza irabazten ari bada, eman puntuak. Arrastrearekin, sorta amaitzean paloari erantzun eta ahal bada irabazi behar da.' },
        },
      },
    },
    escoba: {
      cards: {
        title: 'Kartak eta balioak',
        summary: 'Karta bakoitzak zenbat balio duen 15 batzeko.',
        steps: {
          deck: { text: '40 kartako sorta espainiarrarekin jokatzen da. Batekotik 7ra beren zenbakia balio dute; sotak 8, zaldiak 9 eta erregeak 10.' },
          value: { text: 'Zenbat balio du zaldiak 15 batzeko?', why: 'Zaldiak 9 balio du: sota 8, zaldia 9 eta erregea 10.' },
        },
      },
      capture: {
        title: 'Kartak hartu',
        summary: '15 batu eta escoba egin.',
        steps: {
          sum: { text: 'Kopako 5a jokatzen duzu. Zure kartarekin 15 egiten duten mahaiko kartak hartzen dituzu. Zer hartzen duzu?', why: 'Erregeak 10 balio du, eta 10 + 5 = 15. 4arekin, 3arekin eta 2arekin 14ra baino ez zara iristen.' },
          several: { text: 'Hainbat karta batera har ditzakezu zurearekin 15 egiten badute. Urreetako erregea (10) jokatzen duzu. Zer hartzen duzu?', why: '2ak eta 3ak 5 egiten dute, eta zure erregearekin, 15. 6a eta zaldia pasatu egiten dira.' },
          sweep: { text: 'Mahaiko karta guztiak hartzen badituzu, escoba egiten duzu: puntu 1. Mahaian 7 batzen dute. Zein kartarekin egiten duzu escoba?', why: 'Sotarekin, 8 balio baitu: 3 + 4 + 8 = 15, eta mahaia hutsik geratzen da.' },
        },
      },
      points: {
        title: 'Puntuak eta estrategia',
        summary: 'Eskuaren amaieran zerk puntuatzen duen eta nola jokatu.',
        steps: {
          count: { text: 'Eskuaren amaieran, escoba bakoitzak puntu 1 balio du, eta beste puntu bat dago karta gehien, urre gehien, urreetako 7a eta zazpiko gehien dituenarentzat. Berdinketan, puntu hori ez da inorentzat. Lehenik 21era iristen denak irabazten du.' },
          seven: { text: 'Urreetako 7ak berez puntu bat balio du. Bastoietako erregea eta kopako batekoa dituzu. Zer jokatzen duzu?', why: 'Batekoarekin (1) urreetako 7a, 4a eta 3a hartzen dituzu: 1 + 7 + 4 + 3 = 15. Erregearekin 5a bakarrik hartuko zenuke.' },
          safe: { text: 'Ezin duzu inongo kartarekin 15 batu, eta mahaian uzten duzunak hurrengoari escoba eman diezaioke. Zer botatzen duzu?', why: 'Erregearekin mahaiak 16 batzen du: inork ezin du karta bakarrarekin escoba egin. Eta urreetako 7a hobe gordetzea.' },
          pairs: { text: '4 jokalarirekin bikoteka jokatzen da: 1a 3arekin eta 2a 4arekin, eta haien kartak elkartu egiten dira. Mahaira banatutako 4 kartek 15 egiten badute, banatzen duenarentzat escoba dira. Sorta amaitzean, mahaian geratzen dena kartak azkena hartu dituenarentzat da.' },
        },
      },
    },
    tute: {
      basics: {
        title: 'Kartak eta sorta',
        summary: 'Karta bakoitzak zer balio duen eta noiz jokatzen den libre.',
        steps: {
          deck: { text: '40 kartako sorta espainiarrarekin jokatzen da eta kartek Briscan bezala balio dute: batekoa 11, hirukoa 10, erregea 4, zaldia 3 eta sota 2. Gainera, azken baza irabazten duenak 10 puntu hartzen ditu.' },
          free: { text: '2 edo 3 jokalarirekin 8 karta banatzen dira eta baza bakoitzaren ondoren sortatik hartzen da; azken kartak triunfoa markatzen du. Sorta dagoen bitartean libre jokatzen da: ez da paloari erantzun behar. 4 jokalarirekin (bikoteka) 10 kartak banatzen dira eta ez dago sortarik.' },
        },
      },
      songs: {
        title: 'Kantuak',
        summary: 'Palo bereko erregea eta zaldia.',
        steps: {
          twenty: { text: 'Bikote hauetako zeinekin kanta dezakezu? Baza bat irabazi eta berehala kantatzen da.', why: 'Palo bereko erregea eta zaldia: urreetan 20. Besteek paloak nahasten dituzte edo sota dute.' },
          forty: { text: 'Triunfoa kopak dira eta bi bikoteak dituzu. Zein kantuk balio du gehiago?', why: 'Triunfo-paloko erregeak eta zaldiak 40 balio dute; beste palo batean, 20.' },
          tute: { text: 'Lau erregeekin (edo lau zaldiekin) tutea kantatzen duzu eta eskua berehala irabazten duzu.' },
        },
      },
      arrastre: {
        title: 'Arrastrea',
        summary: 'Sortarik gabe erantzun eta irabazi egin behar da.',
        steps: {
          follow: { text: 'Ez dago sortarik. Urreetako 7arekin atera dira eta triunfoa kopak dira. Zein karta jokatu behar duzu?', why: 'Paloari erantzun eta ahal baduzu irabazi behar duzu: urreetako hirukoak 7a irabazten du. Urreetako 4ak erantzuten du baina ez du irabazten, eta ezin duzu moztu urreak badituzu.' },
          cut: { text: 'Sortarik gabe, ezpaten batekoarekin atera dira eta ez duzu ezpatarik. Triunfoa kopak dira. Zer jokatzen duzu?', why: 'Ateratako palorik gabe triunfoz moztu behar da: kopako 2a.' },
          last: { text: 'Amaieran irabazitako kartak, kantuak eta azken bazaren 10ak batzen dira, eta gehien duenak irabazten du eskua. Partida, 3 eskutik onena. 4 jokalarirekin bikoteka jokatzen da: 1a 3arekin eta 2a 4arekin.' },
        },
      },
    },
    cinquillo: {
      basics: {
        title: 'Nola hasten den',
        summary: 'Bostekoak eta lehen karta.',
        steps: {
          deck: { text: 'Karta guztiak banatzen dira. Palo bakoitza bere 5etik hasten den lerro batean jokatzen da, eta behera (4, 3, 2, batekoa) eta gora (6, 7, sota, zaldia, erregea) hazten da.' },
          first: { text: 'Mahaia hutsik dago. Zein kartarekin hasten da?', why: 'Beti urreetako 5arekin hasten da, eta hura duenak jartzen du.' },
        },
      },
      lines: {
        title: 'Lerroak eraiki',
        summary: 'Segidako kartak eta palo berriak.',
        steps: {
          next: { text: 'Urreetan 4tik 6ra daude. Zein karta jar dezakezu?', why: 'Urreetako 7ak 6aren ondoren doa. 2ak 3aren ondoren joan beharko luke, eta kopak oraindik ez dira ireki.' },
          open: { text: 'Urreetako 5a bakarrik dago. Zein karta jar dezakezu?', why: 'Palo berri bat bere 5arekin irekitzen da: kopako 5a. Kopako 4ak itxaron beharko du.' },
          jump: { text: 'Urreetan 5etik 7ra daude. Zer doa 7aren ondoren?', why: '7aren ondoren sota doa; gero zaldia eta erregea.' },
        },
      },
      strategy: {
        title: 'Estrategia',
        summary: 'Zein karta jarri eta nola puntuatzen den.',
        steps: {
          unlock: { text: 'Urreetako 7a edo kopako 5a jar ditzakezu, eta kopako 4a ere baduzu. Zer jartzen duzu?', why: 'Kopako 5ak zure kopako 4a gero jartzen uzten dizu. Urreetako 7ak besteei bakarrik laguntzen die.' },
          points: { text: 'Karta bat jar badezakezu, jarri egin behar duzu; bestela, pasatu. Eskua norbait kartarik gabe geratzean amaitzen da, eta besteek geratzen zaien karta bakoitzeko puntu bat batzen dute. Norbait 25era iristean, puntu gutxien dituenak irabazten du.' },
        },
      },
    },
    sieteymedio: {
      basics: {
        title: 'Balioak',
        summary: 'Karta bakoitzak zer balio duen eta noiz pasatzen zaren.',
        steps: {
          deck: { text: '40 kartako sorta espainiarrarekin jokatzen da. Batekotik 7ra beren zenbakia balio dute; sotak, zaldiak eta erregeak puntu erdi.' },
          value: { text: '4 bat eta zaldi bat dituzu. Zenbat batzen duzu?', why: '4ak 4 balio du eta zaldiak erdi: 4 eta erdi.' },
          bust: { text: 'Zazpi eta erditik pasatzen dena galtzen du. Esku hauetako zein pasatzen da?', why: 'Bi laukok 8 egiten dute: pasatu egiten zara. 7a irudi batekin zazpi eta erdi justua da, eskurik onena.' },
        },
      },
      bank: {
        title: 'Banka',
        summary: 'Noren aurka jokatzen duzun eta nola puntuatzen den.',
        steps: {
          rules: { text: 'Bankaren aurka jokatzen duzu, eta makinak eramaten du beti. Hasieran karta estali bat jasotzen duzu eta bankak bat agerian. Denek jokatu dutenean, bankak karta eskatzen du sei eta erdi baino gutxiago duen bitartean.' },
          points: { text: 'Bankak baino gehiago hurbiltzen bazara pasatu gabe, puntu 1 irabazten duzu; zazpi eta erdi justuarekin, 2. Bankarekin berdintzen baduzu, bankak irabazten du. Banka pasatzen bada, pasatu ez diren guztiek irabazten dute.' },
        },
      },
      strategy: {
        title: 'Estrategia',
        summary: 'Noiz eskatu eta noiz gelditu.',
        steps: {
          low: { text: '3 eta erdi dituzu. Karta eskatu ala gelditu?', why: '3 eta erdirekin 4 edo gutxiagoko kartek ez zaituzte pasatzen: merezi du eskatzea.' },
          high: { text: '6 dituzu. Karta eskatu ala gelditu?', why: '6rekin batekoak edo irudi batek bakarrik ez zaituzte pasatzen: ia beti hobe da gelditzea.' },
        },
      },
    },
    blackjack: {
      basics: { title: 'Balioak', summary: 'Batekoak, irudiak eta blackjacka.', steps: { deck: { text: '2tik 10era beren zenbakia dute, irudiek 10 eta batekoak 1 edo 11.' }, ace: { text: 'Bateko batek eta 9 batek 20 egiten dute: batekoak 11 balio du pasatu gabe.', why: 'Batekoak 1 edo 11 izan daitezke.' }, blackjack: { text: 'Batekoak eta erregeak 21 egiten dute lehen bi kartekin: blackjacka.', why: 'Blackjackak 2 puntu ematen ditu.' } } },
      turn: { title: 'Zure txanda', summary: 'Eskatu edo gelditu.', steps: { hit: { text: '11 punturekin karta eskatzea komeni da.', why: '11rekin ezin zara karta bakarrarekin pasatu.' }, stand: { text: '17rekin gelditu zaitezke: bankak 17ra arte eskatzen du.', why: 'Gelditzeak guztizko ona babesten du.' } } },
      dealer: { title: 'Banka', summary: 'Eskua nola amaitzen den.', steps: { rules: { text: 'Bankak karta estalia erakutsi eta 17ra arte eskatzen du.' }, result: { text: 'Pasatu gabe guztizko handiena duenak irabazten du. Berdinketak ez du punturik ematen.' } } },
    },
    ocho: {
      basics: { title: 'Kartak jokatzea', summary: 'Palu bera edo zenbaki bera.', steps: { goal: { text: 'Kartak lehenengo amaitzen dituenak irabazten du eskua. Zure txandan karta bat jokatzen duzu edo hartu egiten duzu.' }, match: { text: 'Mahaian bihotzetako 5a dago. Zein karta jokatu dezakezu?', why: 'Hirustetako 5ak mahaiko kartaren zenbaki bera du.' }, suit: { text: 'Mahaian bihotzetako 5a dago. Zein karta jokatu dezakezu?', why: 'Bihotzetako 2ak palu bera du.' } } },
      eights: { title: 'Zortziak', summary: 'Edozein palutarako balio dute.', steps: { wild: { text: 'Zortzi bat edozein kartaren gainean jokatu daiteke eta jokatzen duenak aukeratzen du hurrengo palua.' }, keep: { text: 'Zortzi bat, 5 bat eta 9 bat dituzu. Zer jokatzen duzu bihotzetako 5aren gainean?', why: 'Komeni da zortzia gordetzea beste kartarik ez duzunerako: hirustetako 5ak ere balio du.' }, choose: { text: 'Zortzia jokatzen duzu eta hiru bihotz geratzen zaizkizu. Zein palu aukeratzen duzu?', why: 'Aukeratu karta gehien dituzun palua, jokatzen jarraitu ahal izateko.' } } },
      scoring: { title: 'Puntuak', summary: 'Geratzen diren kartek zenbat balio duten.', steps: { points: { text: 'Zortzi bat, errege bat eta 3 bat geratzen zaizkizu. Zenbat puntu egiten dituzu?', why: 'Zortziak 50 balio du, irudiek eta 10ak 10, batekoak 1 eta gainerakoek beren zenbakia: 50 + 10 + 3.' }, end: { text: 'Kartarik gabe geratzen denak irabazten du eskua eta besteek beren puntuak gehitzen dituzte. Norbaitek 100 lortzean partida amaitzen da eta puntu gutxien dituenak irabazten du.' } } },
    },
    hearts: {
      basics: { title: 'Puntuak', summary: 'Zein karta saihestu.', steps: { goal: { text: 'Bihotzetan puntuak ez hartzea bilatzen da: bihotz bakoitzak 1 balio du eta pikako erreginak 13. Puntu gutxien dituenak irabazten du.' }, points: { text: 'Baza bat hartzen duzu pikako erreginarekin, bihotzetako 5ekin eta hirustetako 9rekin. Zenbat puntu egiten dituzu?', why: 'Pikako erreginak 13 balio du eta bihotzak 1: 14 puntu.' } } },
      tricks: { title: 'Bazak', summary: 'Palua jarraitu eta puntuak kendu.', steps: { follow: { text: 'Diamanteetako 7a atera da. Zer jokatzen duzu?', why: 'Palua jarraitu behar da; 3arekin ez duzu baza hartzen.' }, void: { text: 'Diamanteetako 7a atera da eta ez daukazu diamanterik. Zer jokatzen duzu?', why: 'Palurik ez baduzu, pikako erregina bota dezakezu eta 13 puntu kendu.' } } },
      passing: { title: 'Kartak pasatzea', summary: 'Zer eman albokoari.', steps: { queen: { text: 'Jokatu aurretik 3 karta pasatzen dituzu. Zein da onena lehenik pasatzeko?', why: 'Pikako erregina da karta arriskutsuena: hobe beste norbaitek izatea.' }, moon: { text: 'Jokalari batek bihotz guztiak eta pikako erregina hartzen baditu, ilargira tiro egiten du: 0 egiten du eta besteek 26. Norbaitek 100 lortzean, puntu gutxien dituenak irabazten du.' } } },
    },
    spades: {
      basics: { title: 'Apustuak', summary: 'Zenbat baza agintzen dituzun.', steps: { goal: { text: 'Pikak bikoteka jokatzen da: jokalari bakoitzak zenbat baza irabaziko dituen apustu egiten du eta bikoteak apustuak gehitzen ditu. Pikak triunfo dira.' }, bid: { text: 'Bi bateko, errege bat, pikako erregina eta guztira bost pika dituzu. Gutxi gorabehera zenbat baza apustu egiten duzu?', why: 'Zenbatu batekoak, errege lagunduak eta pika altuak: 5 baza inguru.' } } },
      tricks: { title: 'Bazak', summary: 'Triunfoa eta bikotekidea.', steps: { trump: { text: 'Bihotzetako batekoa atera da eta hurrengoak pikako 2arekin hartu du. Zuk bihotzetako erregea, pikako 5a eta hirustetako 9a dituzu. Zer jokatzen duzu?', why: 'Palua jarraitu behar da: bihotzetako erregea da zure karta legal bakarra.' }, partner: { text: 'Diamanteetako erregea atera da eta zure bikotekidea baza irabazten ari da. Zer jokatzen duzu?', why: 'Ez galdu batekoa: bikotekideak irabazten du, beraz bota palua jarraitzen duen karta baxuena.' } } },
      scoring: { title: 'Puntuak', summary: 'Kontratuak, zakuak eta nil.', steps: { contract: { text: 'Zure bikoteak 7 apustu egin zuen eta 8 baza irabazi zituen. Zenbat puntu dira?', why: '7 baza × 10 = 70 eta soberako baza zaku bat da: +1.' }, end: { text: 'Kontratua betetzen ez baduzue, apustu egindako baza bakoitzeko 10 galtzen dituzue. Nil beteak +100 ematen du eta huts egiten badu −100. 10 zaku bakoitzak 100 kentzen ditu. 250 lehenengo lortzen duen bikoteak irabazten du.' } } },
    },
    gin: {
      basics: { title: 'Konbinazioak', summary: 'Taldeak eta eskailerak.', steps: { goal: { text: 'Gin Rummyn kartak zenbaki bereko 3 edo 4ko taldeetan eta paluko 3 edo gehiagoko eskaileretan konbinatzen dira. Inon sartzen ez diren kartak puntu solteak dira.' }, melds: { text: 'Pikako eskailera bat, hiru zazpi, 9 bat eta errege bat dituzu soltean. Zenbat puntu solte dituzu?', why: '9ak 9 balio du eta erregeak 10: 19 puntu. Batekoak 1 balio du eta irudiek 10.' } } },
      turn: { title: 'Zure txanda', summary: 'Hartu eta baztertu.', steps: { draw: { text: 'Pikako 2a eta 3a dituzu eta baztertutakoen artean pikako 4a dago. Zer egiten duzu?', why: 'Pikako 4arekin 2-3-4 eskailera osatzen duzu.' }, discard: { text: 'Esku honekin, zein karta baztertzen duzu?', why: 'Errege soltea da puntu solte gehien uzten dituena: baztertu.' } } },
      knocking: { title: 'Ixtea', summary: 'Noiz itxi eta zenbat irabazi.', steps: { knock: { text: 'Baztertu ondoren karta guztiak konbinatuta daude bihotzetako 6 bat izan ezik. Itxi dezakezu?', why: '10 puntu solte edo gutxiagorekin itxi dezakezu; 6rekin bai.' }, score: { text: '4 puntu solterekin ixten duzu eta zure arerioak 20 ditu. Zenbat puntu lortzen dituzu?', why: 'Aldea lortzen duzu: 20 − 4 = 16.' }, end: { text: 'Karta solterik ez baduzu gin da: 25 puntu gehi arerioaren solteak. Arerioak itxi duenak adina puntu solte edo gutxiago baditu, gainditu egiten du eta 25 gehi aldea lortzen du. 100 lehenengo lortzen duenak irabazten du.' } } },
    },
    klondike: {
      basics: { title: 'Taula', summary: 'Zutabeak koloreak txandakatuz.', steps: { goal: { text: 'Helburua 52 kartak lau oinarrietara eramatea da, paluko bat, batekotik erregera. Taulan zazpi zutabe daude karta estalirekin.' }, stack: { text: 'Zutabe batean kartak jaisten ordenan jartzen dira koloreak txandakatuz. Zein karta jarri dezakezu bihotzetako erreginaren gainean?', why: 'Zenbaki bat beheragoko karta beltz bat doa: pikako txanka.' } } },
      foundations: { title: 'Oinarriak', summary: 'Batekotik erregera igo.', steps: { found: { text: 'Bihotzen oinarrian batekoa eta 2a daude. Zein karta igotzen da ondoren?', why: 'Oinarri bakoitza banan-banan igotzen da paluko berean: bihotzetako 3a.' }, reveal: { text: 'Zure pikako 7a beste zutabe bateko diamanteetako 8aren gainera mugi dezakezu eta karta estali bat agerian utzi. Zer egiten duzu?', why: 'Karta estaliak agerian uztea da partida desblokeatzen gehien laguntzen duena.' } } },
      special: { title: 'Hutsuneak eta mazoa', summary: 'Erregeak eta hartzea.', steps: { king: { text: 'Zutabe bat hutsik geratu da. Zein karta jarri daiteke hutsunean?', why: 'Errege bat bakarrik jar daiteke zutabe huts batean.' }, stock: { text: 'Jokaldirik gelditzen ez denean, hartu mazotik, 1ean edo 3an; baztertuen goiko karta bakarrik erabil daiteke. Mazoa agortzen denean, baztertuak itzultzen dira.' } } },
    },
    mus: {
      basics: {
        title: 'Kartak eta jokaldiak',
        summary: 'Kartek nola balio duten eta esku bakoitzean zer jokatzen den.',
        steps: {
          deck: { text: 'Musa 40 kartako sorta espainiarrarekin jokatzen da, normalean bikoteka. Hirukoak errege gisa kontatzen dira eta bikoak bateko gisa: horrela zortzi errege eta zortzi bateko daude.' },
          lances: { text: 'Esku bakoitzak lau jokaldi ditu, ordena honetan: handia (karta altuenek irabazten dute), txikia (baxuenek), pareak (bikoteak, mediak edo dupleak) eta jokoa (31 edo gehiago batu; inor iristen ez bada, puntua jokatzen da).' },
        },
      },
      juego: {
        title: 'Jokoa',
        summary: 'Karta bakoitzak zenbat balio duen jokorako.',
        steps: {
          count: { text: 'Jokorako, irudiek eta hirukoek 10 balio dute, batekoek eta bikoek 1 eta gainerakoek beren zenbakia. 31 edo gehiagorekin jokoa dago; onena 31 da.' },
          which: { text: 'Esku hauetako zeinek du jokoa?', why: 'Erregeak, hirukoak eta zaldiak 10 balio dute bakoitzak, eta batekoak 1: 31, jokoa. Besteak 28an eta 29an geratzen dira.' },
        },
      },
      stones: {
        title: 'Harriak',
        summary: 'Tantoak nola idazten diren.',
        steps: {
          amarracos: { text: 'Tantoak harriekin zenbatzen dira: hamarreko bakoitzak 5 balio du. Joko bat 40 tantora iristean irabazten da (edo 30era, bertsio laburrean), eta partida 3 jokotik onena da.' },
          ordago: { text: 'Hordagoa joko osoa jokaldi batean apustu egitea da: irabazten duenak jokoa berehala eramaten du. Mus-kontagailuan harriak, hamarrekoak eta hordagoak batzeko botoiak dituzu.' },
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
  rows: { bank: 'Banka', dealer: 'Banka', table: 'Mahaia', card: 'Zure karta', trump: 'Triunfoa', trick: 'Mahaiko baza', deck: 'Sorta', hand: 'Zure kartak', discard: 'Baztertutakoak', hole: 'Zure kartak', board: 'Mahaia', pile: 'Erdiko pila' },
  choices: {
    'halves-8': '4', 'halves-9': '4 eta erdi', 'halves-10': '5', 'total-10': '10', 'total-20': '20', 'total-21': '21', ordinary: 'Garaipen arrunta', blackjack: 'Blackjacka', bust: 'Pasatu', hit: 'Eskatu karta', stand: 'Gelditu',
    'play-covered': 'Mugitu karta estaliak agertzeko', 
    'points-19': '19', 'points-10': '10', 'points-29': '29', 'points-16': '16', 'points-4': '4', 'points-25': '25', 'knock-yes': 'Itxi', 'knock-no': 'Jokatzen jarraitu',
    'bid-1': '1', 'bid-5': '5', 'bid-11': '11', 'points-71': '71', 'points-70': '70', 'points-30': '30',
    'points-14': '14', 'points-1': '1', 'points-27': '27',
    'suit-hearts': 'Bihotzak', 'suit-spades': 'Pikak', 'suit-clubs': 'Hirustak', 'points-63': '63', 'points-13': '13', 'points-61': '61',
    'swap-seven': 'Aldatu 7a batekoarekin', keep: 'Utzi dagoen bezala', 'draw-deck': 'Hartu sortatik', 'draw-discard': 'Hartu baztertutakoa',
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
    brisca: (type, card, points) => ({
      'swap-seven': `Aldatu zure triunfoko 7a karta honekin, hobea baita: ${card}.`,
      'lead-low': `Zu ateratzen zara: jokatu gutxien balio duena (${card}) eta gorde triunfoak eta puntu-kartak.`,
      'win-cheap': `Irabazi baza merkeena den eta irabazten duen karta honekin: ${card}.`,
      'win-trump': `Bazak ${points} puntu balio ditu: eraman irabazten duen zure triunfo baxuenarekin (${card}).`,
      'partner-winning': `Zure bikotea baza irabazten ari da: jokatu karta hau (${card}).`,
      'dump-low': `Ez du merezi baza hau irabaztea: bota gutxien balio duena (${card}).`,
      'only-option': `Karta hau bakarrik joka dezakezu: ${card}.`,
    })[type],
    escoba: (type, card, captured) => ({
      escoba: `Escoba! Jokatu ${card} eta hartu mahai osoa.`,
      capture: `Jokatu ${card} eta hartu ${captured}: 15 egiten dute.`,
      'drop-safe': `Ezin duzu 15 batu: bota ${card}, hurrengoari escoba errazik uzten ez diona.`,
      drop: `Ezin duzu 15 batu: bota ${card}, gutxien kostatzen zaizuna.`,
    })[type],
    tuteSing: (suit, points) => `Baza irabazi berri duzu: kantatu ${points}ko kantua (${suit}).`,
    tuteTute: 'Tutea duzu! Kantatu eta eskua irabaziko duzu.',
    cinquillo: (type, card) => ({
      'only-option': `${card} bakarrik jar dezakezu.`,
      unlock: `Jarri ${card}: gero zure beste karta batzuk jokatzen uzten dizu.`,
      safe: `Jarri ${card}: besteei bide gutxien irekitzen diena.`,
    })[type],
    cinquilloPass: 'Ez duzu jartzeko kartarik: pasatu.',
    siete: (type, total, percent) => type === 'hit' ? `${total} dituzu: eskatu karta (% ${percent}eko probabilitatea pasatzeko).` : `${total} dituzu: gelditu (eskatuz gero, % ${percent}eko probabilitatea pasatzeko).`,
  },
}

export const learnCopy: Record<Language, LearnCopy> = { es, en, it, eu }
