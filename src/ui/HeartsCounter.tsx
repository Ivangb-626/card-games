import { HEARTS_PLAYERS, HEARTS_TARGET } from '../domain/hearts'
import type { RoundScoreConfig } from '../domain/roundScore'
import type { Language } from './language'
import { heartsTitle } from './LocalHearts'
import { RoundScoreCounter } from './RoundScoreCounter'

const config: RoundScoreConfig = { minPlayers: HEARTS_PLAYERS, maxPlayers: HEARTS_PLAYERS, target: HEARTS_TARGET, lowestWins: true }
const intro = { es: `Cuatro jugadores con una baraja real. Al acabar cada mano, apunta los puntos de cada uno: cada corazón 1 y la dama de picas 13 (suman 26; si uno se lleva todo, los demás suman 26). Al llegar alguien a ${HEARTS_TARGET}, gana quien menos tiene.`, en: `Four players with a real deck. After each hand, record each player's points: each heart 1 and the queen of spades 13 (26 in total; if one player takes everything, the others get 26). When someone reaches ${HEARTS_TARGET}, the lowest score wins.`, it: `Quattro giocatori con un mazzo vero. A fine mano, segna i punti di ciascuno: ogni cuore 1 e la donna di picche 13 (26 in tutto; se uno prende tutto, gli altri fanno 26). Quando qualcuno arriva a ${HEARTS_TARGET}, vince chi ha meno punti.`, eu: `Lau jokalari benetako sortarekin. Esku bakoitzaren ondoren, markatu bakoitzaren puntuak: bihotz bakoitza 1 eta pikako erreginak 13 (guztira 26; batek dena hartzen badu, besteek 26 dituzte). Norbaitek ${HEARTS_TARGET} lortzean, puntu gutxien dituenak irabazten du.` } as const

export const HeartsCounter = ({ language, defaultName }: { language: Language; defaultName?: string }) => <RoundScoreCounter language={language} defaultName={defaultName} storageKey="card-games-hearts-score" config={config} rules="hearts" title={heartsTitle} intro={intro} />
