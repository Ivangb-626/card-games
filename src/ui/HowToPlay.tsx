import type { Language } from './language'
import { ratscrewCopy } from './RatscrewTable'

export type RulesGame = 'chinchon' | 'poker' | 'ratscrew' | 'brisca' | 'escoba' | 'tute' | 'cinquillo'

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
    brisca: [
      'Baraja española de 40 cartas (con 3 jugadores se quita el 2 de oros). Cada uno tiene 3 cartas; con 4, se juega por parejas.',
      'La última carta del mazo, boca arriba, marca el palo de triunfo. Quien tiene el 7 de triunfo puede cambiarlo por ella mientras quede mazo.',
      'Por turnos, cada uno juega una carta. Gana la baza el triunfo más alto o, si no hay triunfos, la más alta del palo que salió. No hay que asistir.',
      'Orden de cada palo, de más a menos: as, tres, rey, caballo, sota, 7, 6, 5, 4 y 2. Quien gana la baza roba primero y sale.',
      'Al final se cuentan las cartas ganadas: as 11, tres 10, rey 4, caballo 3 y sota 2 (120 en total). Gana la mano quien más suma.',
      'Gana la partida quien gana antes la mayoría de las manos (al mejor de 3, salvo que se elija otra cosa).',
    ],
    escoba: [
      'Baraja española de 40 cartas. Del as al 7 valen su número; la sota 8, el caballo 9 y el rey 10. Con 4 jugadores, por parejas.',
      'Se reparten 3 cartas a cada uno y 4 a la mesa. Si las de la mesa suman 15 (o 30 en dos grupos), son escoba para quien reparte.',
      'Por turnos, cada uno juega una carta: se lleva las cartas de la mesa que sumen 15 con ella o la deja en la mesa. Llevarse toda la mesa es escoba.',
      'Cuando nadie tiene cartas, se reparten 3 más. Al acabarse el mazo, lo que queda en la mesa es para el último que se llevó cartas.',
      'Puntos de cada mano: 1 por escoba, y 1 para quien tenga más cartas, más oros, el 7 de oros y más sietes. Con empate, ese punto no es para nadie.',
      'Gana la partida quien llega antes a 21 puntos (o al objetivo elegido) sin empatar con nadie.',
    ],
    tute: [
      'Baraja española de 40 cartas (con 3 jugadores se quita el 2 de oros). Con 2 o 3 se reparten 8 cartas y se roba tras cada baza; con 4, por parejas, se reparten las 10.',
      'La última carta del mazo (o, con 4, la última de quien reparte) marca el triunfo. Mientras quede mazo se juega libre; quien tiene el 7 de triunfo puede cambiarlo por ella.',
      'Sin mazo hay arrastre: hay que asistir al palo y ganar si se puede; sin el palo, fallar con triunfo.',
      'Quien gana una baza puede cantar: rey y caballo del mismo palo valen 20, y 40 si son de triunfo. Con los cuatro reyes o los cuatro caballos se canta tute y se gana la mano.',
      'Al final se suman las cartas ganadas (as 11, tres 10, rey 4, caballo 3 y sota 2), los cantes y 10 de últimas. Gana la mano quien más suma.',
      'Gana la partida quien gana antes la mayoría de las manos (al mejor de 3, salvo que se elija otra cosa).',
    ],
    cinquillo: [
      'Baraja española de 40 cartas, de 3 a 6 jugadores. Se reparten todas las cartas.',
      'Empieza quien tiene el 5 de oros, poniéndolo en la mesa. Después se sigue por turnos.',
      'Cada palo se abre con su 5 y crece hacia abajo (4, 3, 2, as) y hacia arriba (6, 7, sota, caballo, rey), carta a carta.',
      'Si puedes poner una carta, estás obligado a hacerlo; si no, pasas.',
      'La mano acaba cuando alguien se queda sin cartas. Los demás suman un punto por cada carta que les queda.',
      'Cuando alguien llega a 25 puntos (o al objetivo elegido), gana quien menos puntos tiene.',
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
    brisca: [
      'Spanish 40-card deck (with 3 players the 2 of coins is removed). Everyone has 3 cards; with 4, you play in pairs.',
      'The last card of the deck, face up, sets the trump suit. Whoever holds the trump seven can swap it for that card while there is deck.',
      'Taking turns, everyone plays a card. The highest trump wins the trick or, with no trumps, the highest of the suit led. You need not follow suit.',
      'Order within a suit, highest first: ace, three, king, knight, jack, 7, 6, 5, 4 and 2. The trick winner draws first and leads.',
      'At the end the won cards are counted: ace 11, three 10, king 4, knight 3 and jack 2 (120 in all). Whoever has more wins the hand.',
      'Whoever first wins most of the hands wins the match (best of 3, unless you choose otherwise).',
    ],
    escoba: [
      'Spanish 40-card deck. Ace to 7 are worth their number; the jack 8, the knight 9 and the king 10. With 4 players, in pairs.',
      'Everyone gets 3 cards and 4 go to the table. If the table cards make 15 (or 30 in two groups), they are a sweep for the dealer.',
      'Taking turns, everyone plays a card: they take the table cards that make 15 with it, or leave it on the table. Taking the whole table is a sweep (escoba).',
      'When nobody has cards left, 3 more are dealt. When the deck runs out, whatever is left on the table goes to the last player who captured.',
      'Points each hand: 1 per sweep, and 1 for whoever has most cards, most coins, the 7 of coins and most sevens. On a tie, nobody gets that point.',
      'Whoever first reaches 21 points (or the chosen target) without a tie wins the match.',
    ],
    tute: [
      'Spanish 40-card deck (with 3 players the 2 of coins is removed). With 2 or 3 everyone gets 8 cards and draws after each trick; with 4, in pairs, all 10 are dealt.',
      'The last card of the deck (or, with 4, the dealer’s last card) sets the trump. While there is deck play is free; whoever holds the trump seven can swap it for that card.',
      'Without deck you must follow: follow suit and win if you can; without the suit, trump.',
      'Whoever wins a trick may declare: king and knight of the same suit are worth 20, or 40 in trumps. With all four kings or all four knights you declare tute and win the hand.',
      'At the end the cards won (ace 11, three 10, king 4, knight 3 and jack 2), the declarations and 10 for the last trick are added. Whoever has more wins the hand.',
      'Whoever first wins most of the hands wins the match (best of 3, unless you choose otherwise).',
    ],
    cinquillo: [
      'Spanish 40-card deck, 3 to 6 players. All the cards are dealt.',
      'Whoever holds the 5 of coins starts by placing it on the table. Then play goes round in turns.',
      'Each suit opens with its 5 and grows down (4, 3, 2, ace) and up (6, 7, jack, knight, king), one card at a time.',
      'If you can place a card, you must; otherwise you pass.',
      'The hand ends when someone runs out of cards. Everyone else scores one point per card left.',
      'When someone reaches 25 points (or the chosen target), whoever has the fewest points wins.',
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
    brisca: [
      'Mazzo spagnolo da 40 carte (in 3 si toglie il 2 di denari). Ognuno ha 3 carte; in 4 si gioca a coppie.',
      'L’ultima carta del mazzo, scoperta, indica la briscola. Chi ha il 7 di briscola può cambiarlo con quella carta finché c’è mazzo.',
      'A turno, ognuno gioca una carta. Prende la briscola più alta o, senza briscole, la più alta del seme uscito. Non c’è obbligo di rispondere.',
      'Ordine di ogni seme, dalla più alta: asso, tre, re, cavallo, fante, 7, 6, 5, 4 e 2. Chi prende pesca per primo ed esce.',
      'Alla fine si contano le carte prese: asso 11, tre 10, re 4, cavallo 3 e fante 2 (120 in tutto). Vince la mano chi ne ha di più.',
      'Vince la partita chi vince prima la maggioranza delle mani (al meglio di 3, salvo scelta diversa).',
    ],
    escoba: [
      'Mazzo spagnolo da 40 carte. Dall’asso al 7 valgono il loro numero; il fante 8, il cavallo 9 e il re 10. In 4, a coppie.',
      'Si danno 3 carte a ognuno e 4 al tavolo. Se quelle del tavolo fanno 15 (o 30 in due gruppi), sono scopa per chi distribuisce.',
      'A turno, ognuno gioca una carta: prende le carte del tavolo che fanno 15 con essa o la lascia sul tavolo. Prendere tutto il tavolo è scopa.',
      'Quando nessuno ha più carte se ne danno altre 3. Finito il mazzo, quello che resta sul tavolo va all’ultimo che ha preso.',
      'Punti di ogni mano: 1 per scopa, e 1 a chi ha più carte, più denari, il 7 di denari e più sette. In caso di pareggio quel punto non va a nessuno.',
      'Vince la partita chi arriva prima a 21 punti (o all’obiettivo scelto) senza pareggio.',
    ],
    tute: [
      'Mazzo spagnolo da 40 carte (in 3 si toglie il 2 di denari). In 2 o 3 si danno 8 carte e si pesca dopo ogni presa; in 4, a coppie, si danno tutte le 10.',
      'L’ultima carta del mazzo (o, in 4, l’ultima di chi distribuisce) indica la briscola. Finché c’è mazzo si gioca liberi; chi ha il 7 di briscola può cambiarlo con quella carta.',
      'Senza mazzo c’è l’obbligo: rispondere al seme e prendere se si può; senza il seme, tagliare con la briscola.',
      'Chi vince una presa può accusare: re e cavallo dello stesso seme valgono 20, e 40 se di briscola. Con i quattro re o i quattro cavalli si accusa il tute e si vince la mano.',
      'Alla fine si sommano le carte prese (asso 11, tre 10, re 4, cavallo 3 e fante 2), le accuse e 10 per l’ultima presa. Vince la mano chi ne ha di più.',
      'Vince la partita chi vince prima la maggioranza delle mani (al meglio di 3, salvo scelta diversa).',
    ],
    cinquillo: [
      'Mazzo spagnolo da 40 carte, da 3 a 6 giocatori. Si distribuiscono tutte le carte.',
      'Comincia chi ha il 5 di denari, mettendolo sul tavolo. Poi si va avanti a turno.',
      'Ogni seme si apre con il suo 5 e cresce verso il basso (4, 3, 2, asso) e verso l’alto (6, 7, fante, cavallo, re), una carta alla volta.',
      'Se puoi mettere una carta devi farlo; altrimenti passi.',
      'La mano finisce quando qualcuno resta senza carte. Gli altri segnano un punto per ogni carta rimasta.',
      'Quando qualcuno arriva a 25 punti (o all’obiettivo scelto), vince chi ha meno punti.',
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
    brisca: [
      '40 kartako sorta espainiarra (3 jokalarirekin urreetako 2a kentzen da). Bakoitzak 3 karta ditu; 4rekin, bikoteka jokatzen da.',
      'Sortako azken kartak, ahoz gora, triunfoko paloa markatzen du. Triunfoko 7a duenak karta horrekin alda dezake sorta dagoen bitartean.',
      'Txandaka, bakoitzak karta bat jokatzen du. Triunfo altuenak irabazten du baza edo, triunforik ez badago, ateratako paloko altuenak. Ez da paloari erantzun behar.',
      'Palo bakoitzeko hurrenkera, altuenetik: batekoa, hirukoa, erregea, zaldia, sota, 7, 6, 5, 4 eta 2. Baza irabazten duenak hartzen du lehenik eta ateratzen du.',
      'Amaieran irabazitako kartak zenbatzen dira: batekoa 11, hirukoa 10, erregea 4, zaldia 3 eta sota 2 (120 guztira). Gehien batzen duenak irabazten du eskua.',
      'Lehenik esku gehienak irabazten dituenak irabazten du partida (3tik onena, beste zerbait aukeratu ezean).',
    ],
    escoba: [
      '40 kartako sorta espainiarra. Batekotik 7ra beren zenbakia balio dute; sotak 8, zaldiak 9 eta erregeak 10. 4 jokalarirekin, bikoteka.',
      'Bakoitzari 3 karta eta mahaiari 4 banatzen zaizkio. Mahaikoek 15 egiten badute (edo 30 bi taldetan), banatzen duenarentzat escoba dira.',
      'Txandaka, bakoitzak karta bat jokatzen du: harekin 15 egiten duten mahaiko kartak hartzen ditu edo mahaian uzten du. Mahai osoa hartzea escoba da.',
      'Inork kartarik ez duenean, beste 3 banatzen dira. Sorta amaitzean, mahaian geratzen dena kartak azkena hartu dituenarentzat da.',
      'Esku bakoitzeko puntuak: 1 escoba bakoitzeko, eta 1 karta gehien, urre gehien, urreetako 7a eta zazpiko gehien dituenarentzat. Berdinketan, puntu hori ez da inorentzat.',
      'Lehenik 21 puntura (edo aukeratutako helburura) inorekin berdindu gabe iristen denak irabazten du partida.',
    ],
    tute: [
      '40 kartako sorta espainiarra (3 jokalarirekin urreetako 2a kentzen da). 2 edo 3rekin 8 karta banatzen dira eta baza bakoitzaren ondoren hartzen da; 4rekin, bikoteka, 10ak banatzen dira.',
      'Sortako azken kartak (edo, 4rekin, banatzen duenaren azkenak) triunfoa markatzen du. Sorta dagoen bitartean libre jokatzen da; triunfoko 7a duenak karta horrekin alda dezake.',
      'Sortarik gabe arrastrea dago: paloari erantzun eta ahal bada irabazi; palorik gabe, triunfoz moztu.',
      'Baza irabazten duenak kanta dezake: palo bereko erregeak eta zaldiak 20 balio dute, eta 40 triunfokoak badira. Lau erregeekin edo lau zaldiekin tutea kantatzen da eta eskua irabazten da.',
      'Amaieran irabazitako kartak (batekoa 11, hirukoa 10, erregea 4, zaldia 3 eta sota 2), kantuak eta azken bazaren 10ak batzen dira. Gehien batzen duenak irabazten du eskua.',
      'Lehenik esku gehienak irabazten dituenak irabazten du partida (3tik onena, beste zerbait aukeratu ezean).',
    ],
    cinquillo: [
      '40 kartako sorta espainiarra, 3tik 6ra jokalari. Karta guztiak banatzen dira.',
      'Urreetako 5a duenak hasten du, mahaian jarriz. Gero txandaka jarraitzen da.',
      'Palo bakoitza bere 5arekin irekitzen da eta behera (4, 3, 2, batekoa) eta gora (6, 7, sota, zaldia, erregea) hazten da, karta banaka.',
      'Karta bat jar badezakezu, jarri egin behar duzu; bestela, pasatu.',
      'Eskua norbait kartarik gabe geratzean amaitzen da. Besteek geratzen zaien karta bakoitzeko puntu bat batzen dute.',
      'Norbait 25 puntura (edo aukeratutako helburura) iristean, puntu gutxien dituenak irabazten du.',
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
