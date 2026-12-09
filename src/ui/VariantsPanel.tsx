import { useId, useState } from 'react'
import {
  CLASSIC_VARIANTS,
  BOT_LEVELS,
  BRISCA_BEST_OF,
  ESCOBA_TARGETS,
  CINQUILLO_TARGETS,
  SIETE_HANDS,
  ELIMINATION_SCORES,
  isClassic,
  POKER_ANTES,
  POKER_BLIND_INTERVALS,
  POKER_LIMITS,
  TURN_TIMERS,
  type BotLevel,
  MAX_FAVORITE_VARIANTS,
  MAX_VARIANT_NAME_LENGTH,
  sameVariants,
  withDefaultVariants,
  withFavoriteVariants,
  withoutFavoriteVariants,
  type BriscaVariants,
  type ChinchonVariants,
  type EscobaVariants,
  type TuteVariants,
  type CinquilloVariants,
  type SieteYMedioVariants,
  type GameVariants,
  type PokerVariants,
  type RatscrewVariants,
  type VariantGame,
  type VariantPresets,
} from '../domain/variants'
import type { Language } from './language'

const copy = {
  es: {
    rules: 'Reglas',
    classic: 'clásicas',
    change: 'Cambiar reglas',
    hide: 'Cerrar reglas',
    reset: 'Volver a las clásicas',
    favorites: 'Tus combinaciones',
    saveFavorite: 'Guardar como favorita',
    favoriteName: 'Nombre de la combinación',
    favoritePlaceholder: 'Por ejemplo, La de casa',
    save: 'Guardar',
    remove: (name: string) => `Borrar ${name}`,
    makeDefault: 'Usar siempre estas',
    isDefault: 'Son tus reglas predeterminadas',
    signInToSave: 'Inicia sesión para guardar combinaciones y elegir tus reglas predeterminadas.',
    full: `Como mucho ${MAX_FAVORITE_VARIANTS} favoritas: borra alguna para guardar otra.`,
    hostChooses: 'Las elige el anfitrión y aquí verás cada cambio.',
    bots: 'Bots',
    botLevels: { easy: 'Fáciles', normal: 'Normales', hard: 'Difíciles' },
    botHints: {
      easy: 'Se equivocan a menudo y tardan en reaccionar: para aprender o jugar tranquilo.',
      normal: 'Juegan con sentido, sin trucos.',
      hard: 'Juegan mejor, reaccionan antes y, en el póker, a veces van de farol.',
    },
    botShort: { easy: 'Bots fáciles', normal: '', hard: 'Bots difíciles' },
    timer: 'Tiempo por turno',
    timerOptions: (seconds: number) => seconds === 0 ? 'Sin límite' : `${seconds} s`,
    timerHint: (seconds: number) => seconds === 0 ? 'Cada uno se toma el tiempo que quiera.' : `Si en ${seconds} segundos no juegas, la máquina juega ese turno por ti.`,
    timerShort: (seconds: number) => `${seconds} s por turno`,
    chinchon: {
      jokerChinchon: 'Chinchón con comodín vale −50',
      jokerChinchonHint: 'En las clásicas, un chinchón con comodín cuenta como cerrar a −10.',
      noJokers: 'Sin comodines',
      noJokersHint: 'Baraja de 40 cartas.',
      closeOnlyAtZero: 'Cerrar solo con 0',
      closeOnlyAtZeroHint: 'No se puede cerrar con una carta suelta de 5 o menos.',
      elimination: 'Quedas fuera a',
      eliminationShort: (points: number) => `Fuera a ${points}`,
      points: (points: number) => `${points} puntos`,
      eliminationHint: (points: number) => points === 51 ? 'Partidas cortas: se queda fuera antes.'
        : points === 151 ? 'Partidas largas: hace falta mucho más para quedar fuera.'
        : 'Lo clásico: a 101 puntos se queda fuera.',
    },
    ratscrew: {
      marriage: 'Matrimonio',
      marriageHint: 'Se golpea con una reina y un rey juntos arriba, en cualquier orden.',
      topBottom: 'Arriba y abajo',
      topBottomHint: 'Se golpea cuando la carta de arriba es igual que la de abajo del montón (con 3 cartas o más).',
      sumTen: 'Suma 10',
      sumTenHint: 'Se golpea cuando las dos de arriba suman 10: solo números, el as vale 1.',
      doublePenalty: 'Penalización de 2 cartas',
      doublePenaltyHint: 'Golpear sin motivo cuesta 2 cartas en lugar de 1.',
    },
    brisca: {
      arrastre: 'Arrastre',
      arrastreHint: 'Cuando se acaba el mazo hay que asistir al palo y ganar si se puede; sin el palo, fallar con triunfo.',
      sevenSwap: 'Cambiar el 7 de triunfo',
      sevenSwapHint: 'Mientras quede mazo, quien tiene el 7 de triunfo puede cambiarlo por la carta de triunfo.',
      noSevenSwap: 'Sin cambiar el 7',
      sixCards: 'Brisca a 6 cartas',
      sixCardsHint: 'Seis cartas por jugador en lugar de tres.',
      bestOf: 'Partida',
      bestOfOptions: (hands: number) => hands === 1 ? 'Una mano' : `Al mejor de ${hands}`,
      bestOfShort: (hands: number) => hands === 1 ? 'Una mano' : `Al mejor de ${hands}`,
      bestOfHint: (hands: number) => hands === 1 ? 'Gana la partida quien gana la mano.' : `Gana la partida quien gana antes ${Math.floor(hands / 2) + 1} manos.`,
    },
    escoba: {
      target: 'Objetivo',
      targetOptions: (points: number) => `A ${points}`,
      targetHint: (points: number) => `Gana quien llega antes a ${points} puntos.`,
      primera: 'La primera',
      primeraHint: 'En lugar del punto de los sietes, gana un punto quien sume más con su mejor carta de cada palo (7 = 21, 6 = 18, as = 16, 5 = 15…).',
    },
    cinquillo: {
      target: 'Fin de la partida',
      targetOptions: (points: number) => `Hasta ${points}`,
      targetHint: (points: number) => `Al llegar alguien a ${points} puntos, gana quien menos tiene.`,
    },
    sieteymedio: {
      hands: 'Partida',
      handsOptions: (hands: number) => `${hands} manos`,
      handsHint: (hands: number) => `Se juegan ${hands} manos y gana quien más puntos suma.`,
    },
    poker: {
      limit: 'Apuestas',
      limits: { 'no-limit': 'Sin límite', 'pot-limit': 'Hasta el bote', 'fixed-limit': 'Fijas' },
      limitHints: {
        'no-limit': 'Se puede apostar todo lo que se tenga.',
        'pot-limit': 'Como mucho, el bote después de igualar.',
        'fixed-limit': '1 ciega grande en preflop y flop, 2 en turn y river; como mucho 4 apuestas por calle.',
      },
      limitShort: { 'no-limit': '', 'pot-limit': 'Pot-limit', 'fixed-limit': 'Fixed-limit' },
      showAll: 'Enseñar todas en el showdown',
      showAllHint: 'Se ven todas las manos que llegan al final, no solo la ganadora.',
      ante: 'Ante',
      antes: { none: 'Sin ante', half: '½ ciega pequeña', small: '1 ciega pequeña' },
      anteShort: { none: '', half: 'Ante ½ CP', small: 'Ante 1 CP' },
      rising: 'Las ciegas se doblan',
      risingOptions: (hands: number) => hands === 0 ? 'Nunca' : `Cada ${hands} manos`,
      risingShort: (hands: number) => `Ciegas ×2 cada ${hands} manos`,
      rebuys: 'Recompras',
      rebuysHint: 'Quien se queda sin fichas puede pedir recompra entre manos; el anfitrión la aprueba.',
      anteHints: {
        none: 'Solo pagan las ciegas.',
        half: 'Cada jugador pone media ciega pequeña en cada mano: botes algo más grandes.',
        small: 'Cada jugador pone una ciega pequeña en cada mano: más acción desde el principio.',
      },
      risingHint: (hands: number) => hands === 0 ? 'Las ciegas solo cambian si el anfitrión las cambia.' : `Cada ${hands} manos las ciegas se doblan: la partida se acelera y acaba antes.`,
      shortDeck: 'Short deck (6+)',
      shortDeckHint: 'Baraja de 36 cartas, del 6 al as. El trío gana a la escalera, el color gana al full y A-6-7-8-9 es escalera.',
      omaha: 'Omaha',
      omahaHint: 'Cuatro cartas propias; se usan exactamente dos con tres de la mesa.',
      hiLo: 'Hi-Lo (con Omaha)',
      hiLoHint: 'El bote se reparte: mitad para la mejor mano y mitad para la más baja de 8 o menos (el as vale 1).',
    },
  },
  en: {
    rules: 'Rules',
    classic: 'classic',
    change: 'Change rules',
    hide: 'Close rules',
    reset: 'Back to classic',
    favorites: 'Your combinations',
    saveFavorite: 'Save as favourite',
    favoriteName: 'Combination name',
    favoritePlaceholder: 'For example, House rules',
    save: 'Save',
    remove: (name: string) => `Delete ${name}`,
    makeDefault: 'Always use these',
    isDefault: 'These are your default rules',
    signInToSave: 'Sign in to save combinations and choose your default rules.',
    full: `Up to ${MAX_FAVORITE_VARIANTS} favourites: delete one to save another.`,
    hostChooses: 'The host picks them and you will see every change here.',
    bots: 'Bots',
    botLevels: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },
    botHints: {
      easy: 'They make mistakes and react slowly: to learn or play relaxed.',
      normal: 'They play sensibly, no tricks.',
      hard: 'They play better, react faster and, in poker, sometimes bluff.',
    },
    botShort: { easy: 'Easy bots', normal: '', hard: 'Hard bots' },
    timer: 'Time per turn',
    timerOptions: (seconds: number) => seconds === 0 ? 'No limit' : `${seconds} s`,
    timerHint: (seconds: number) => seconds === 0 ? 'Everyone takes as long as they like.' : `If you do not play within ${seconds} seconds, the machine plays that turn for you.`,
    timerShort: (seconds: number) => `${seconds} s per turn`,
    chinchon: {
      jokerChinchon: 'Chinchón with a joker is worth −50',
      jokerChinchonHint: 'In the classic rules, a chinchón with a joker counts as closing at −10.',
      noJokers: 'No jokers',
      noJokersHint: '40-card deck.',
      closeOnlyAtZero: 'Close only at 0',
      closeOnlyAtZeroHint: 'You cannot close with a loose card worth 5 or less.',
      elimination: 'You are out at',
      eliminationShort: (points: number) => `Out at ${points}`,
      points: (points: number) => `${points} points`,
      eliminationHint: (points: number) => points === 51 ? 'Short games: players are out sooner.'
        : points === 151 ? 'Long games: it takes much more to be out.'
        : 'The classic: you are out at 101 points.',
    },
    ratscrew: {
      marriage: 'Marriage',
      marriageHint: 'Slap a queen and a king together on top, in any order.',
      topBottom: 'Top and bottom',
      topBottomHint: 'Slap when the top card matches the bottom card of the pile (3 cards or more).',
      sumTen: 'Adds up to 10',
      sumTenHint: 'Slap when the top two add up to 10: numbers only, the ace counts as 1.',
      doublePenalty: '2-card penalty',
      doublePenaltyHint: 'A wrong slap costs 2 cards instead of 1.',
    },
    brisca: {
      arrastre: 'Must follow at the end',
      arrastreHint: 'Once the deck runs out you must follow suit and win if you can; without the suit, you must trump.',
      sevenSwap: 'Swap the trump seven',
      sevenSwapHint: 'While there is deck, whoever holds the trump seven can swap it for the trump card.',
      noSevenSwap: 'No seven swap',
      sixCards: 'Six-card brisca',
      sixCardsHint: 'Six cards per player instead of three.',
      bestOf: 'Match',
      bestOfOptions: (hands: number) => hands === 1 ? 'One hand' : `Best of ${hands}`,
      bestOfShort: (hands: number) => hands === 1 ? 'One hand' : `Best of ${hands}`,
      bestOfHint: (hands: number) => hands === 1 ? 'Whoever wins the hand wins the match.' : `Whoever first wins ${Math.floor(hands / 2) + 1} hands wins the match.`,
    },
    escoba: {
      target: 'Target',
      targetOptions: (points: number) => `To ${points}`,
      targetHint: (points: number) => `Whoever reaches ${points} points first wins.`,
      primera: 'Primiera',
      primeraHint: 'Instead of the sevens point, the point goes to whoever adds up most with their best card of each suit (7 = 21, 6 = 18, ace = 16, 5 = 15…).',
    },
    cinquillo: {
      target: 'End of the match',
      targetOptions: (points: number) => `Up to ${points}`,
      targetHint: (points: number) => `When someone reaches ${points} points, whoever has the fewest wins.`,
    },
    sieteymedio: {
      hands: 'Match',
      handsOptions: (hands: number) => `${hands} hands`,
      handsHint: (hands: number) => `${hands} hands are played and whoever scores most wins.`,
    },
    poker: {
      limit: 'Betting',
      limits: { 'no-limit': 'No limit', 'pot-limit': 'Pot limit', 'fixed-limit': 'Fixed limit' },
      limitHints: {
        'no-limit': 'You can bet everything you have.',
        'pot-limit': 'At most, the pot after calling.',
        'fixed-limit': '1 big blind preflop and on the flop, 2 on the turn and river; at most 4 bets per street.',
      },
      limitShort: { 'no-limit': '', 'pot-limit': 'Pot limit', 'fixed-limit': 'Fixed limit' },
      showAll: 'Show every hand at showdown',
      showAllHint: 'Every hand that reaches the end is shown, not just the winner.',
      ante: 'Ante',
      antes: { none: 'No ante', half: '½ small blind', small: '1 small blind' },
      anteShort: { none: '', half: 'Ante ½ SB', small: 'Ante 1 SB' },
      rising: 'Blinds double',
      risingOptions: (hands: number) => hands === 0 ? 'Never' : `Every ${hands} hands`,
      risingShort: (hands: number) => `Blinds ×2 every ${hands} hands`,
      rebuys: 'Rebuys',
      rebuysHint: 'Players who run out of chips can ask for a rebuy between hands; the host approves it.',
      anteHints: {
        none: 'Only the blinds pay.',
        half: 'Every player puts in half a small blind each hand: slightly bigger pots.',
        small: 'Every player puts in a small blind each hand: more action from the start.',
      },
      risingHint: (hands: number) => hands === 0 ? 'The blinds only change if the host changes them.' : `Every ${hands} hands the blinds double: the game speeds up and ends sooner.`,
      shortDeck: 'Short deck (6+)',
      shortDeckHint: '36-card deck, 6 to ace. Three of a kind beats a straight, a flush beats a full house and A-6-7-8-9 is a straight.',
      omaha: 'Omaha',
      omahaHint: 'Four hole cards; you use exactly two of them with three from the board.',
      hiLo: 'Hi-Lo (with Omaha)',
      hiLoHint: 'The pot is split: half for the best hand and half for the lowest hand of 8 or less (the ace counts as 1).',
    },
  },
  it: {
    rules: 'Regole',
    classic: 'classiche',
    change: 'Cambia le regole',
    hide: 'Chiudi le regole',
    reset: 'Torna alle classiche',
    favorites: 'Le tue combinazioni',
    saveFavorite: 'Salva come preferita',
    favoriteName: 'Nome della combinazione',
    favoritePlaceholder: 'Per esempio, Quella di casa',
    save: 'Salva',
    remove: (name: string) => `Elimina ${name}`,
    makeDefault: 'Usa sempre queste',
    isDefault: 'Sono le tue regole predefinite',
    signInToSave: 'Accedi per salvare combinazioni e scegliere le tue regole predefinite.',
    full: `Al massimo ${MAX_FAVORITE_VARIANTS} preferite: eliminane una per salvarne un’altra.`,
    hostChooses: 'Le sceglie l’host e qui vedrai ogni cambiamento.',
    bots: 'Bot',
    botLevels: { easy: 'Facili', normal: 'Normali', hard: 'Difficili' },
    botHints: {
      easy: 'Sbagliano spesso e reagiscono lentamente: per imparare o giocare tranquilli.',
      normal: 'Giocano con buon senso, senza trucchi.',
      hard: 'Giocano meglio, reagiscono prima e, a poker, a volte bluffano.',
    },
    botShort: { easy: 'Bot facili', normal: '', hard: 'Bot difficili' },
    timer: 'Tempo per turno',
    timerOptions: (seconds: number) => seconds === 0 ? 'Senza limite' : `${seconds} s`,
    timerHint: (seconds: number) => seconds === 0 ? 'Ognuno si prende il tempo che vuole.' : `Se non giochi entro ${seconds} secondi, la macchina gioca quel turno per te.`,
    timerShort: (seconds: number) => `${seconds} s per turno`,
    chinchon: {
      jokerChinchon: 'Il chinchón con jolly vale −50',
      jokerChinchonHint: 'Nelle regole classiche, un chinchón con jolly conta come chiudere a −10.',
      noJokers: 'Senza jolly',
      noJokersHint: 'Mazzo da 40 carte.',
      closeOnlyAtZero: 'Chiudere solo con 0',
      closeOnlyAtZeroHint: 'Non si può chiudere con una carta sciolta che valga 5 o meno.',
      elimination: 'Sei fuori a',
      eliminationShort: (points: number) => `Fuori a ${points}`,
      points: (points: number) => `${points} punti`,
      eliminationHint: (points: number) => points === 51 ? 'Partite corte: si esce prima.'
        : points === 151 ? 'Partite lunghe: serve molto di più per uscire.'
        : 'Il classico: a 101 punti sei fuori.',
    },
    ratscrew: {
      marriage: 'Matrimonio',
      marriageHint: 'Si schiaffeggia con una regina e un re insieme in cima, in qualsiasi ordine.',
      topBottom: 'Sopra e sotto',
      topBottomHint: 'Si schiaffeggia quando la carta in cima è uguale a quella in fondo al mazzo (con 3 carte o più).',
      sumTen: 'Somma 10',
      sumTenHint: 'Si schiaffeggia quando le due in cima sommano 10: solo numeri, l’asso vale 1.',
      doublePenalty: 'Penalità di 2 carte',
      doublePenaltyHint: 'Uno schiaffo senza motivo costa 2 carte invece di 1.',
    },
    brisca: {
      arrastre: 'Obbligo di rispondere',
      arrastreHint: 'Finito il mazzo bisogna rispondere al seme e prendere se si può; senza il seme, tagliare con la briscola.',
      sevenSwap: 'Cambiare il 7 di briscola',
      sevenSwapHint: 'Finché c’è mazzo, chi ha il 7 di briscola può cambiarlo con la carta di briscola.',
      noSevenSwap: 'Senza cambio del 7',
      sixCards: 'Briscola a 6 carte',
      sixCardsHint: 'Sei carte per giocatore invece di tre.',
      bestOf: 'Partita',
      bestOfOptions: (hands: number) => hands === 1 ? 'Una mano' : `Al meglio di ${hands}`,
      bestOfShort: (hands: number) => hands === 1 ? 'Una mano' : `Al meglio di ${hands}`,
      bestOfHint: (hands: number) => hands === 1 ? 'Vince la partita chi vince la mano.' : `Vince la partita chi vince prima ${Math.floor(hands / 2) + 1} mani.`,
    },
    escoba: {
      target: 'Obiettivo',
      targetOptions: (points: number) => `A ${points}`,
      targetHint: (points: number) => `Vince chi arriva prima a ${points} punti.`,
      primera: 'Primiera',
      primeraHint: 'Invece del punto dei sette, il punto va a chi somma di più con la sua carta migliore di ogni seme (7 = 21, 6 = 18, asso = 16, 5 = 15…).',
    },
    cinquillo: {
      target: 'Fine della partita',
      targetOptions: (points: number) => `Fino a ${points}`,
      targetHint: (points: number) => `Quando qualcuno arriva a ${points} punti, vince chi ne ha di meno.`,
    },
    sieteymedio: {
      hands: 'Partita',
      handsOptions: (hands: number) => `${hands} mani`,
      handsHint: (hands: number) => `Si giocano ${hands} mani e vince chi fa più punti.`,
    },
    poker: {
      limit: 'Puntate',
      limits: { 'no-limit': 'Senza limite', 'pot-limit': 'Fino al piatto', 'fixed-limit': 'Fisse' },
      limitHints: {
        'no-limit': 'Si può puntare tutto quello che si ha.',
        'pot-limit': 'Al massimo, il piatto dopo aver visto.',
        'fixed-limit': '1 grande buio nel preflop e nel flop, 2 nel turn e nel river; al massimo 4 puntate per giro.',
      },
      limitShort: { 'no-limit': '', 'pot-limit': 'Pot-limit', 'fixed-limit': 'Fixed-limit' },
      showAll: 'Mostra tutte allo showdown',
      showAllHint: 'Si vedono tutte le mani che arrivano alla fine, non solo la vincente.',
      ante: 'Ante',
      antes: { none: 'Senza ante', half: '½ piccolo buio', small: '1 piccolo buio' },
      anteShort: { none: '', half: 'Ante ½ PB', small: 'Ante 1 PB' },
      rising: 'I bui raddoppiano',
      risingOptions: (hands: number) => hands === 0 ? 'Mai' : `Ogni ${hands} mani`,
      risingShort: (hands: number) => `Bui ×2 ogni ${hands} mani`,
      rebuys: 'Ricariche',
      rebuysHint: 'Chi resta senza fiches può chiedere una ricarica tra una mano e l’altra; l’host la approva.',
      anteHints: {
        none: 'Pagano solo i bui.',
        half: 'Ogni giocatore mette mezzo piccolo buio a ogni mano: piatti un po’ più grandi.',
        small: 'Ogni giocatore mette un piccolo buio a ogni mano: più azione fin dall’inizio.',
      },
      risingHint: (hands: number) => hands === 0 ? 'I bui cambiano solo se li cambia l’host.' : `Ogni ${hands} mani i bui raddoppiano: la partita accelera e finisce prima.`,
      shortDeck: 'Short deck (6+)',
      shortDeckHint: 'Mazzo da 36 carte, dal 6 all’asso. Il tris batte la scala, il colore batte il full e A-6-7-8-9 è scala.',
      omaha: 'Omaha',
      omahaHint: 'Quattro carte proprie; se ne usano esattamente due con tre del tavolo.',
      hiLo: 'Hi-Lo (con Omaha)',
      hiLoHint: 'Il piatto si divide: metà alla mano migliore e metà alla più bassa da 8 in giù (l’asso vale 1).',
    },
  },
  eu: {
    rules: 'Arauak',
    classic: 'klasikoak',
    change: 'Aldatu arauak',
    hide: 'Itxi arauak',
    reset: 'Itzuli klasikoetara',
    favorites: 'Zure konbinazioak',
    saveFavorite: 'Gorde gogoko gisa',
    favoriteName: 'Konbinazioaren izena',
    favoritePlaceholder: 'Adibidez, Etxekoa',
    save: 'Gorde',
    remove: (name: string) => `Ezabatu ${name}`,
    makeDefault: 'Erabili beti hauek',
    isDefault: 'Hauek dira zure arau lehenetsiak',
    signInToSave: 'Hasi saioa konbinazioak gordetzeko eta zure arau lehenetsiak aukeratzeko.',
    full: `Gehienez ${MAX_FAVORITE_VARIANTS} gogoko: ezabatu bat beste bat gordetzeko.`,
    hostChooses: 'Antolatzaileak aukeratzen ditu eta hemen ikusiko duzu aldaketa bakoitza.',
    bots: 'Botak',
    botLevels: { easy: 'Errazak', normal: 'Normalak', hard: 'Zailak' },
    botHints: {
      easy: 'Askotan oker ibiltzen dira eta poliki erreakzionatzen dute: ikasteko edo lasai jokatzeko.',
      normal: 'Zentzuz jokatzen dute, trikimailurik gabe.',
      hard: 'Hobeto jokatzen dute, lehenago erreakzionatzen dute eta, pokerrean, batzuetan farolak egiten dituzte.',
    },
    botShort: { easy: 'Bot errazak', normal: '', hard: 'Bot zailak' },
    timer: 'Denbora txandako',
    timerOptions: (seconds: number) => seconds === 0 ? 'Mugarik gabe' : `${seconds} s`,
    timerHint: (seconds: number) => seconds === 0 ? 'Bakoitzak nahi duen denbora hartzen du.' : `${seconds} segundotan jokatzen ez baduzu, makinak jokatuko du txanda hori zure ordez.`,
    timerShort: (seconds: number) => `${seconds} s txandako`,
    chinchon: {
      jokerChinchon: 'Jokerdun chinchónak −50 balio du',
      jokerChinchonHint: 'Arau klasikoetan, jokerdun chinchón bat −10ean ixtea bezala kontatzen da.',
      noJokers: 'Jokerrik gabe',
      noJokersHint: '40 kartako sorta.',
      closeOnlyAtZero: 'Itxi 0rekin bakarrik',
      closeOnlyAtZeroHint: 'Ezin da itxi 5 edo gutxiago balio duen karta solte batekin.',
      elimination: 'Kanpoan geratzen zara',
      eliminationShort: (points: number) => `Kanpoan ${points}ean`,
      points: (points: number) => `${points} puntutan`,
      eliminationHint: (points: number) => points === 51 ? 'Partida laburrak: lehenago geratzen da kanpoan.'
        : points === 151 ? 'Partida luzeak: askoz gehiago behar da kanpoan geratzeko.'
        : 'Klasikoa: 101 puntutan kanpoan geratzen zara.',
    },
    ratscrew: {
      marriage: 'Ezkontza',
      marriageHint: 'Kolpea ematen da erregina eta errege bat goian elkarrekin daudenean, edozein ordenatan.',
      topBottom: 'Goian eta behean',
      topBottomHint: 'Kolpea ematen da goiko karta pilaren beheko kartaren berdina denean (3 karta edo gehiagorekin).',
      sumTen: 'Batura 10',
      sumTenHint: 'Kolpea ematen da goiko biek 10 batzen dutenean: zenbakiak bakarrik, batekoak 1 balio du.',
      doublePenalty: '2 kartako zigorra',
      doublePenaltyHint: 'Arrazoirik gabeko kolpeak 2 karta balio ditu 1en ordez.',
    },
    brisca: {
      arrastre: 'Arrastrea',
      arrastreHint: 'Sorta amaitzean paloari erantzun eta ahal bada irabazi behar da; palorik gabe, triunfoz moztu.',
      sevenSwap: 'Triunfoko 7a aldatu',
      sevenSwapHint: 'Sorta dagoen bitartean, triunfoko 7a duenak triunfo-kartarekin alda dezake.',
      noSevenSwap: '7a aldatu gabe',
      sixCards: '6 kartako brisca',
      sixCardsHint: 'Sei karta jokalari bakoitzeko, hiruren ordez.',
      bestOf: 'Partida',
      bestOfOptions: (hands: number) => hands === 1 ? 'Esku bat' : `${hands}etik onena`,
      bestOfShort: (hands: number) => hands === 1 ? 'Esku bat' : `${hands}etik onena`,
      bestOfHint: (hands: number) => hands === 1 ? 'Eskua irabazten duenak irabazten du partida.' : `Lehenik ${Math.floor(hands / 2) + 1} esku irabazten dituenak irabazten du partida.`,
    },
    escoba: {
      target: 'Helburua',
      targetOptions: (points: number) => `${points}era`,
      targetHint: (points: number) => `Lehenik ${points} puntura iristen denak irabazten du.`,
      primera: 'Lehena',
      primeraHint: 'Zazpikoen puntuaren ordez, palo bakoitzeko karta onenarekin gehien batzen duenak irabazten du puntua (7 = 21, 6 = 18, batekoa = 16, 5 = 15…).',
    },
    cinquillo: {
      target: 'Partidaren amaiera',
      targetOptions: (points: number) => `${points} arte`,
      targetHint: (points: number) => `Norbait ${points} puntura iristean, gutxien duenak irabazten du.`,
    },
    sieteymedio: {
      hands: 'Partida',
      handsOptions: (hands: number) => `${hands} esku`,
      handsHint: (hands: number) => `${hands} esku jokatzen dira eta puntu gehien dituenak irabazten du.`,
    },
    poker: {
      limit: 'Apustuak',
      limits: { 'no-limit': 'Mugarik gabe', 'pot-limit': 'Poteraino', 'fixed-limit': 'Finkoak' },
      limitHints: {
        'no-limit': 'Duzun guztia apostatu dezakezu.',
        'pot-limit': 'Gehienez, berdindu ondorengo potea.',
        'fixed-limit': 'Itsu handi 1 preflopean eta flopean, 2 turnean eta riverrean; gehienez 4 apustu txandako.',
      },
      limitShort: { 'no-limit': '', 'pot-limit': 'Pot-limit', 'fixed-limit': 'Fixed-limit' },
      showAll: 'Erakutsi denak showdownean',
      showAllHint: 'Amaierara iristen diren esku guztiak ikusten dira, ez irabazlea bakarrik.',
      ante: 'Antea',
      antes: { none: 'Anterik gabe', half: '½ itsu txiki', small: 'Itsu txiki 1' },
      anteShort: { none: '', half: 'Antea ½ IT', small: 'Antea 1 IT' },
      rising: 'Itsuak bikoiztu egiten dira',
      risingOptions: (hands: number) => hands === 0 ? 'Inoiz ez' : `${hands} eskuro`,
      risingShort: (hands: number) => `Itsuak ×2 ${hands} eskuro`,
      rebuys: 'Berriz erostea',
      rebuysHint: 'Fitxarik gabe geratzen denak berriz erostea eska dezake eskuen artean; antolatzaileak onartzen du.',
      anteHints: {
        none: 'Itsuek bakarrik ordaintzen dute.',
        half: 'Jokalari bakoitzak itsu txikiaren erdia jartzen du esku bakoitzean: pote apur bat handiagoak.',
        small: 'Jokalari bakoitzak itsu txiki bat jartzen du esku bakoitzean: ekintza gehiago hasieratik.',
      },
      risingHint: (hands: number) => hands === 0 ? 'Itsuak antolatzaileak aldatzen baditu bakarrik aldatzen dira.' : `${hands} eskuro itsuak bikoiztu egiten dira: partida bizkortu eta lehenago amaitzen da.`,
      shortDeck: 'Short deck (6+)',
      shortDeckHint: '36 kartako sorta, 6tik batekora. Hirukoak eskailerari irabazten dio, koloreak fullari eta A-6-7-8-9 eskailera da.',
      omaha: 'Omaha',
      omahaHint: 'Lau karta propio; zehazki bi erabiltzen dira mahaiko hirurekin.',
      hiLo: 'Hi-Lo (Omaharekin)',
      hiLoHint: 'Potea banatu egiten da: erdia esku onenarentzat eta erdia 8 edo gutxiagoko esku baxuenarentzat (batekoak 1 balio du).',
    },
  },
} as const

/**
 * Variantes que se pueden elegir en cada sitio. `scoreboard`: con cartas reales, solo las que no dependen del reparto
 * (en el Chinchón, los puntos de eliminación; en el póker, el ante y las ciegas que suben).
 */
export type ChinchonVariantFields = 'all' | 'scoreboard'

/** Lo que cuenta de unas variantes con cartas reales; el resto se queda en lo clásico. */
export function scoreboardPart<G extends VariantGame>(game: G, value: GameVariants[G]): GameVariants[G] {
  if (game === 'chinchon') return { ...CLASSIC_VARIANTS.chinchon, eliminationScore: (value as ChinchonVariants).eliminationScore } as GameVariants[G]
  if (game === 'poker') {
    const poker = value as PokerVariants
    return { ...CLASSIC_VARIANTS.poker, limit: poker.limit, ante: poker.ante, risingBlinds: poker.risingBlinds } as GameVariants[G]
  }
  if (game === 'brisca') return { ...CLASSIC_VARIANTS.brisca, bestOf: (value as BriscaVariants).bestOf } as GameVariants[G]
  if (game === 'sieteymedio') return { ...CLASSIC_VARIANTS.sieteymedio, hands: (value as SieteYMedioVariants).hands } as GameVariants[G]
  if (game === 'cinquillo') return { ...CLASSIC_VARIANTS.cinquillo, target: (value as CinquilloVariants).target } as GameVariants[G]
  if (game === 'tute') return { ...CLASSIC_VARIANTS.tute, bestOf: (value as TuteVariants).bestOf } as GameVariants[G]
  if (game === 'escoba') return { ...CLASSIC_VARIANTS.escoba, target: (value as EscobaVariants).target } as GameVariants[G]
  return value
}

/** Resumen de las variantes de una partida: «clásicas» o la lista de las que cambian. */
export function describeVariants<G extends VariantGame>(game: G, variants: GameVariants[G], language: Language): string {
  const t = copy[language]
  if (isClassic(game, variants)) return t.classic
  // Lo común a todos los juegos (bots y tiempo) va al final.
  const common = variants as { botLevel: BotLevel; turnTimer?: number }
  const extra = [common.botLevel !== 'normal' && t.botShort[common.botLevel], common.turnTimer && t.timerShort(common.turnTimer)].filter(Boolean)
  const own = describeOwn(game, variants, language)
  return [own, ...extra].filter(Boolean).join(' · ') || t.classic
}

function describeOwn<G extends VariantGame>(game: G, variants: GameVariants[G], language: Language): string {
  const t = copy[language]
  if (game === 'poker') {
    const k = t.poker
    const v = variants as PokerVariants
    return [v.omaha && (v.hiLo ? 'Omaha Hi-Lo' : k.omaha), v.shortDeck && k.shortDeck, v.limit !== 'no-limit' && k.limitShort[v.limit], v.showAll && k.showAll, v.ante !== 'none' && k.anteShort[v.ante], v.risingBlinds > 0 && k.risingShort(v.risingBlinds), v.rebuys && k.rebuys]
      .filter(Boolean).join(' · ')
  }
  if (game === 'brisca') {
    const b = t.brisca
    const v = variants as BriscaVariants
    return [v.arrastre && b.arrastre, !v.sevenSwap && b.noSevenSwap, v.sixCards && b.sixCards, v.bestOf !== CLASSIC_VARIANTS.brisca.bestOf && b.bestOfShort(v.bestOf)].filter(Boolean).join(' · ')
  }
  if (game === 'sieteymedio') {
    const v = variants as SieteYMedioVariants
    return v.hands !== CLASSIC_VARIANTS.sieteymedio.hands ? t.sieteymedio.handsOptions(v.hands) : ''
  }
  if (game === 'cinquillo') {
    const v = variants as CinquilloVariants
    return v.target !== CLASSIC_VARIANTS.cinquillo.target ? t.cinquillo.targetOptions(v.target) : ''
  }
  if (game === 'tute') {
    const b = t.brisca
    const v = variants as TuteVariants
    return [!v.sevenSwap && b.noSevenSwap, v.bestOf !== CLASSIC_VARIANTS.tute.bestOf && b.bestOfShort(v.bestOf)].filter(Boolean).join(' · ')
  }
  if (game === 'escoba') {
    const e = t.escoba
    const v = variants as EscobaVariants
    return [v.target !== CLASSIC_VARIANTS.escoba.target && e.targetOptions(v.target), v.primera && e.primera].filter(Boolean).join(' · ')
  }
  if (game === 'ratscrew') {
    const r = t.ratscrew
    const v = variants as RatscrewVariants
    return [v.marriage && r.marriage, v.topBottom && r.topBottom, v.sumTen && r.sumTen, v.doublePenalty && r.doublePenalty].filter(Boolean).join(' · ')
  }
  const c = t.chinchon
  const v = variants as ChinchonVariants
  return [
    v.jokerChinchon && c.jokerChinchon,
    v.noJokers && c.noJokers,
    v.closeOnlyAtZero && c.closeOnlyAtZero,
    v.eliminationScore !== CLASSIC_VARIANTS.chinchon.eliminationScore && c.eliminationShort(v.eliminationScore),
  ].filter(Boolean).join(' · ')
}

/** Línea «Reglas: …» para la sala y la mesa. */
export function VariantsSummary<G extends VariantGame>({ game, variants, language }: { game: G; variants: GameVariants[G]; language: Language }) {
  const t = copy[language]
  return <p className="variants-summary"><strong>{t.rules}:</strong> {describeVariants(game, variants, language)}</p>
}

type Props<G extends VariantGame> = {
  game: G
  language: Language
  value: GameVariants[G]
  onChange: (variants: GameVariants[G]) => void
  fields?: ChinchonVariantFields
  /** Combinaciones guardadas; `null` sin la sesión iniciada (no se pueden guardar). */
  presets: VariantPresets | null
  onPresetsChange?: (presets: VariantPresets) => void
}

/**
 * Panel plegable para elegir las variantes de una partida: resumen «Reglas: clásicas», interruptores por variante,
 * combinaciones favoritas y la predeterminada. Las variantes se combinan libremente.
 */
export function VariantsPanel<G extends VariantGame>({ game, language, value, onChange, fields = 'all', presets, onPresetsChange }: Props<G>) {
  const t = copy[language]
  const id = useId()
  const [open, setOpen] = useState(false)
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const preset = presets?.[game]
  const favorites = (preset?.favorites ?? []) as { name: string; variants: GameVariants[G] }[]
  const isDefault = presets !== null && sameVariants(value, (preset?.default as GameVariants[G] | null) ?? CLASSIC_VARIANTS[game])
  const scoreboardOnly = fields === 'scoreboard'
  // Con cartas reales solo cuentan algunas variantes: el resumen y las favoritas se leen igual.
  const shown = scoreboardOnly ? scoreboardPart(game, value) : value

  const chinchon = value as ChinchonVariants
  const setChinchon = (change: Partial<ChinchonVariants>) => {
    const next = { ...chinchon, ...change }
    if (next.noJokers) next.jokerChinchon = false
    onChange(next as GameVariants[G])
  }

  const saveFavorite = () => {
    if (!presets || !onPresetsChange) return
    // Sin nombre, la combinación se llama como su resumen de reglas.
    onPresetsChange(withFavoriteVariants(presets, game, name.trim() || describeVariants(game, value, language), value))
    setName('')
    setNaming(false)
  }

  const c = t.chinchon
  return (
    <section className={`variants-panel${open ? ' is-open' : ''}`} aria-labelledby={`${id}-title`}>
      <div className="variants-head">
        <p id={`${id}-title`}><strong>{t.rules}:</strong> {describeVariants(game, shown, language)}</p>
        <button className="text-button" type="button" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen(!open)}>
          {open ? t.hide : t.change}
        </button>
      </div>
      {open && (
        <div className="variants-body" id={`${id}-body`}>
          {favorites.length > 0 && (
            <div className="variants-favorites" role="group" aria-label={t.favorites}>
              <span className="variants-label">{t.favorites}</span>
              {favorites.map((favorite) => (
                <span className="variants-favorite" key={favorite.name}>
                  <button className="button secondary" type="button" aria-pressed={sameVariants(value, favorite.variants)} onClick={() => onChange(favorite.variants)}>
                    {favorite.name}
                  </button>
                  {presets && onPresetsChange && (
                    <button className="variants-remove" type="button" aria-label={t.remove(favorite.name)} onClick={() => onPresetsChange(withoutFavoriteVariants(presets, game, favorite.name))}>×</button>
                  )}
                </span>
              ))}
            </div>
          )}

          {game === 'chinchon' && (
            <div className="variants-options">
              {!scoreboardOnly && (
                <>
                  <label className="variants-toggle">
                    <input type="checkbox" checked={chinchon.noJokers} onChange={(event) => setChinchon({ noJokers: event.target.checked })} />
                    <span>{c.noJokers}<small>{c.noJokersHint}</small></span>
                  </label>
                  <label className="variants-toggle">
                    <input type="checkbox" checked={chinchon.jokerChinchon} disabled={chinchon.noJokers} onChange={(event) => setChinchon({ jokerChinchon: event.target.checked })} />
                    <span>{c.jokerChinchon}<small>{c.jokerChinchonHint}</small></span>
                  </label>
                  <label className="variants-toggle">
                    <input type="checkbox" checked={chinchon.closeOnlyAtZero} onChange={(event) => setChinchon({ closeOnlyAtZero: event.target.checked })} />
                    <span>{c.closeOnlyAtZero}<small>{c.closeOnlyAtZeroHint}</small></span>
                  </label>
                </>
              )}
              <fieldset className="variants-choice">
                <legend>{c.elimination}</legend>
                {ELIMINATION_SCORES.map((score) => (
                  <label key={score} className="variants-chip">
                    <input type="radio" name={`${id}-elimination`} checked={chinchon.eliminationScore === score} onChange={() => setChinchon({ eliminationScore: score })} />
                    <span>{c.points(score)}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{c.eliminationHint(chinchon.eliminationScore)}</small>
              </fieldset>
            </div>
          )}

          {game === 'poker' && (
            <div className="variants-options">
              {!scoreboardOnly && (
                <>
                  {(['omaha', 'hiLo', 'shortDeck'] as const).map((key) => (
                    <label className="variants-toggle" key={key}>
                      <input
                        type="checkbox"
                        checked={(value as PokerVariants)[key]}
                        disabled={key === 'hiLo' && !(value as PokerVariants).omaha}
                        onChange={(event) => {
                          const next = { ...(value as PokerVariants), [key]: event.target.checked }
                          if (!next.omaha) next.hiLo = false
                          onChange(next as GameVariants[G])
                        }}
                      />
                      <span>{t.poker[key]}<small>{t.poker[`${key}Hint`]}</small></span>
                    </label>
                  ))}
                  <label className="variants-toggle">
                    <input type="checkbox" checked={(value as PokerVariants).showAll} onChange={(event) => onChange({ ...(value as PokerVariants), showAll: event.target.checked } as GameVariants[G])} />
                    <span>{t.poker.showAll}<small>{t.poker.showAllHint}</small></span>
                  </label>
                  <label className="variants-toggle">
                    <input type="checkbox" checked={(value as PokerVariants).rebuys} onChange={(event) => onChange({ ...(value as PokerVariants), rebuys: event.target.checked } as GameVariants[G])} />
                    <span>{t.poker.rebuys}<small>{t.poker.rebuysHint}</small></span>
                  </label>
                </>
              )}
              <fieldset className="variants-choice">
                <legend>{t.poker.limit}</legend>
                {POKER_LIMITS.map((limit) => (
                  <label key={limit} className="variants-chip" title={t.poker.limitHints[limit]}>
                    <input type="radio" name={`${id}-limit`} checked={(value as PokerVariants).limit === limit} onChange={() => onChange({ ...(value as PokerVariants), limit } as GameVariants[G])} />
                    <span>{t.poker.limits[limit]}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.poker.limitHints[(value as PokerVariants).limit]}</small>
              </fieldset>
              <fieldset className="variants-choice">
                <legend>{t.poker.ante}</legend>
                {POKER_ANTES.map((ante) => (
                  <label key={ante} className="variants-chip">
                    <input type="radio" name={`${id}-ante`} checked={(value as PokerVariants).ante === ante} onChange={() => onChange({ ...(value as PokerVariants), ante } as GameVariants[G])} />
                    <span>{t.poker.antes[ante]}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.poker.anteHints[(value as PokerVariants).ante]}</small>
              </fieldset>
              <fieldset className="variants-choice">
                <legend>{t.poker.rising}</legend>
                {POKER_BLIND_INTERVALS.map((hands) => (
                  <label key={hands} className="variants-chip">
                    <input type="radio" name={`${id}-rising`} checked={(value as PokerVariants).risingBlinds === hands} onChange={() => onChange({ ...(value as PokerVariants), risingBlinds: hands } as GameVariants[G])} />
                    <span>{t.poker.risingOptions(hands)}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.poker.risingHint((value as PokerVariants).risingBlinds)}</small>
              </fieldset>
            </div>
          )}

          {game === 'ratscrew' && (
            <div className="variants-options">
              {(['marriage', 'topBottom', 'sumTen', 'doublePenalty'] as const).map((key) => (
                <label className="variants-toggle" key={key}>
                  <input
                    type="checkbox"
                    checked={(value as RatscrewVariants)[key]}
                    onChange={(event) => onChange({ ...(value as RatscrewVariants), [key]: event.target.checked } as GameVariants[G])}
                  />
                  <span>{t.ratscrew[key]}<small>{t.ratscrew[`${key}Hint`]}</small></span>
                </label>
              ))}
            </div>
          )}

          {game === 'brisca' && (
            <div className="variants-options">
              {!scoreboardOnly && (['arrastre', 'sevenSwap', 'sixCards'] as const).map((key) => (
                <label className="variants-toggle" key={key}>
                  <input
                    type="checkbox"
                    checked={(value as BriscaVariants)[key]}
                    onChange={(event) => onChange({ ...(value as BriscaVariants), [key]: event.target.checked } as GameVariants[G])}
                  />
                  <span>{t.brisca[key]}<small>{t.brisca[`${key}Hint`]}</small></span>
                </label>
              ))}
              <fieldset className="variants-choice">
                <legend>{t.brisca.bestOf}</legend>
                {BRISCA_BEST_OF.map((hands) => (
                  <label key={hands} className="variants-chip">
                    <input type="radio" name={`${id}-best-of`} checked={(value as BriscaVariants).bestOf === hands} onChange={() => onChange({ ...(value as BriscaVariants), bestOf: hands } as GameVariants[G])} />
                    <span>{t.brisca.bestOfOptions(hands)}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.brisca.bestOfHint((value as BriscaVariants).bestOf)}</small>
              </fieldset>
            </div>
          )}

          {game === 'sieteymedio' && (
            <div className="variants-options">
              <fieldset className="variants-choice">
                <legend>{t.sieteymedio.hands}</legend>
                {SIETE_HANDS.map((hands) => (
                  <label key={hands} className="variants-chip">
                    <input type="radio" name={`${id}-siete-hands`} checked={(value as SieteYMedioVariants).hands === hands} onChange={() => onChange({ ...(value as SieteYMedioVariants), hands } as GameVariants[G])} />
                    <span>{t.sieteymedio.handsOptions(hands)}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.sieteymedio.handsHint((value as SieteYMedioVariants).hands)}</small>
              </fieldset>
            </div>
          )}

          {game === 'cinquillo' && (
            <div className="variants-options">
              <fieldset className="variants-choice">
                <legend>{t.cinquillo.target}</legend>
                {CINQUILLO_TARGETS.map((points) => (
                  <label key={points} className="variants-chip">
                    <input type="radio" name={`${id}-cinquillo-target`} checked={(value as CinquilloVariants).target === points} onChange={() => onChange({ ...(value as CinquilloVariants), target: points } as GameVariants[G])} />
                    <span>{t.cinquillo.targetOptions(points)}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.cinquillo.targetHint((value as CinquilloVariants).target)}</small>
              </fieldset>
            </div>
          )}

          {game === 'tute' && (
            <div className="variants-options">
              {!scoreboardOnly && (
                <label className="variants-toggle">
                  <input
                    type="checkbox"
                    checked={(value as TuteVariants).sevenSwap}
                    onChange={(event) => onChange({ ...(value as TuteVariants), sevenSwap: event.target.checked } as GameVariants[G])}
                  />
                  <span>{t.brisca.sevenSwap}<small>{t.brisca.sevenSwapHint}</small></span>
                </label>
              )}
              <fieldset className="variants-choice">
                <legend>{t.brisca.bestOf}</legend>
                {BRISCA_BEST_OF.map((hands) => (
                  <label key={hands} className="variants-chip">
                    <input type="radio" name={`${id}-tute-best-of`} checked={(value as TuteVariants).bestOf === hands} onChange={() => onChange({ ...(value as TuteVariants), bestOf: hands } as GameVariants[G])} />
                    <span>{t.brisca.bestOfOptions(hands)}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.brisca.bestOfHint((value as TuteVariants).bestOf)}</small>
              </fieldset>
            </div>
          )}

          {game === 'escoba' && (
            <div className="variants-options">
              <fieldset className="variants-choice">
                <legend>{t.escoba.target}</legend>
                {ESCOBA_TARGETS.map((points) => (
                  <label key={points} className="variants-chip">
                    <input type="radio" name={`${id}-target`} checked={(value as EscobaVariants).target === points} onChange={() => onChange({ ...(value as EscobaVariants), target: points } as GameVariants[G])} />
                    <span>{t.escoba.targetOptions(points)}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.escoba.targetHint((value as EscobaVariants).target)}</small>
              </fieldset>
              {!scoreboardOnly && (
                <label className="variants-toggle">
                  <input
                    type="checkbox"
                    checked={(value as EscobaVariants).primera}
                    onChange={(event) => onChange({ ...(value as EscobaVariants), primera: event.target.checked } as GameVariants[G])}
                  />
                  <span>{t.escoba.primera}<small>{t.escoba.primeraHint}</small></span>
                </label>
              )}
            </div>
          )}

          {!scoreboardOnly && (
            <div className="variants-options">
              <fieldset className="variants-choice">
                <legend>{t.bots}</legend>
                {BOT_LEVELS.map((level) => (
                  <label key={level} className="variants-chip">
                    <input type="radio" name={`${id}-bots`} checked={(value as { botLevel: BotLevel }).botLevel === level} onChange={() => onChange({ ...value, botLevel: level } as GameVariants[G])} />
                    <span>{t.botLevels[level]}</span>
                  </label>
                ))}
                <small className="variants-note variants-choice-hint">{t.botHints[(value as { botLevel: BotLevel }).botLevel]}</small>
              </fieldset>
              {game !== 'ratscrew' && (
                <fieldset className="variants-choice">
                  <legend>{t.timer}</legend>
                  {TURN_TIMERS.map((seconds) => (
                    <label key={seconds} className="variants-chip">
                      <input type="radio" name={`${id}-timer`} checked={(value as { turnTimer: number }).turnTimer === seconds} onChange={() => onChange({ ...value, turnTimer: seconds } as GameVariants[G])} />
                      <span>{t.timerOptions(seconds)}</span>
                    </label>
                  ))}
                  <small className="variants-note variants-choice-hint">{t.timerHint((value as { turnTimer: number }).turnTimer)}</small>
                </fieldset>
              )}
            </div>
          )}

          <div className="variants-actions">
            {!isClassic(game, shown) && (
              <button className="text-button" type="button" onClick={() => onChange(CLASSIC_VARIANTS[game])}>{t.reset}</button>
            )}
            {presets && onPresetsChange ? (
              <>
                {isDefault
                  ? <span className="variants-note">{t.isDefault}</span>
                  : <button className="text-button" type="button" onClick={() => onPresetsChange(withDefaultVariants(presets, game, value))}>{t.makeDefault}</button>}
                {!naming && favorites.length < MAX_FAVORITE_VARIANTS && (
                  <button className="text-button" type="button" onClick={() => setNaming(true)}>{t.saveFavorite}</button>
                )}
                {favorites.length >= MAX_FAVORITE_VARIANTS && <span className="variants-note">{t.full}</span>}
              </>
            ) : <span className="variants-note">{t.signInToSave}</span>}
          </div>
          {naming && presets && (
            <form className="variants-name" onSubmit={(event) => { event.preventDefault(); saveFavorite() }}>
              <label htmlFor={`${id}-name`}>{t.favoriteName}</label>
              <div>
                <input id={`${id}-name`} value={name} maxLength={MAX_VARIANT_NAME_LENGTH} placeholder={t.favoritePlaceholder} autoFocus onChange={(event) => setName(event.target.value)} />
                <button className="button secondary" type="submit">{t.save}</button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  )
}

/** Aviso para quien no es anfitrión mientras espera en la sala. */
export function HostChoosesRules({ language }: { language: Language }) {
  return <p className="variants-summary">{copy[language].hostChooses}</p>
}
