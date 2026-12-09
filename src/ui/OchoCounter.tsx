import { OCHO_MAX_PLAYERS, OCHO_MIN_PLAYERS, OCHO_TARGET } from '../domain/ocho'
import type { RoundScoreConfig } from '../domain/roundScore'
import type { Language } from './language'
import { ochoTitle } from './LocalOcho'
import { RoundScoreCounter } from './RoundScoreCounter'

const config: RoundScoreConfig = { minPlayers: OCHO_MIN_PLAYERS, maxPlayers: OCHO_MAX_PLAYERS, target: OCHO_TARGET, lowestWins: true }
const intro = { es: `Jugáis con una baraja real. Al acabar cada mano, apunta los puntos de las cartas que le quedan a cada uno (el ganador de la mano, 0). Al llegar alguien a ${OCHO_TARGET}, gana quien menos tiene.`, en: `You play with a real deck. After each hand, record the points of the cards each player has left (the hand winner, 0). When someone reaches ${OCHO_TARGET}, the lowest score wins.`, it: `Giocate con un mazzo vero. A fine mano, segna i punti delle carte rimaste a ciascuno (chi ha vinto la mano, 0). Quando qualcuno arriva a ${OCHO_TARGET}, vince chi ha meno punti.`, eu: `Benetako sortarekin jokatzen duzue. Esku bakoitzaren ondoren, markatu bakoitzak geratzen zaizkion kartetako puntuak (eskuaren irabazleak, 0). Norbaitek ${OCHO_TARGET} lortzean, puntu gutxien dituenak irabazten du.` } as const

export const OchoCounter = ({ language, defaultName }: { language: Language; defaultName?: string }) => <RoundScoreCounter language={language} defaultName={defaultName} storageKey="card-games-ocho-score" config={config} rules="ocho" title={ochoTitle} intro={intro} />
