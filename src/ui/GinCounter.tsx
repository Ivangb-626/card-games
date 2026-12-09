import { GIN_PLAYERS, GIN_TARGET } from '../domain/gin'
import type { RoundScoreConfig } from '../domain/roundScore'
import type { Language } from './language'
import { ginTitle } from './LocalGin'
import { RoundScoreCounter } from './RoundScoreCounter'

const config: RoundScoreConfig = { minPlayers: GIN_PLAYERS, maxPlayers: GIN_PLAYERS, target: GIN_TARGET, lowestWins: false }
const intro = { es: `Dos jugadores con una baraja real. Al acabar cada mano, apunta lo que se anota quien gana la mano (la diferencia de puntos sueltos; con gin, 25 más los del rival; si el rival le gana al que cierra, 25 más la diferencia) y 0 al otro. Gana quien llega antes a ${GIN_TARGET}.`, en: `Two players with a real deck. After each hand, record what the hand winner scores (the difference in deadwood; with gin, 25 plus the opponent's deadwood; if the defender undercuts, 25 plus the difference) and 0 for the other. The first to reach ${GIN_TARGET} wins.`, it: `Due giocatori con un mazzo vero. A fine mano, segna quanto fa chi vince la mano (la differenza di punti isolati; con il gin, 25 più quelli dell'avversario; se chi difende batte chi ha chiuso, 25 più la differenza) e 0 per l'altro. Vince chi arriva prima a ${GIN_TARGET}.`, eu: `Bi jokalari benetako sortarekin. Esku bakoitzaren ondoren, markatu eskua irabazten duenak zenbat lortzen duen (puntu solteen aldea; gin-ekin, 25 gehi arerioarenak; defendatzen duenak itxi duena gainditzen badu, 25 gehi aldea) eta 0 besteak. ${GIN_TARGET} lehenengo lortzen duenak irabazten du.` } as const

export const GinCounter = ({ language, defaultName }: { language: Language; defaultName?: string }) => <RoundScoreCounter language={language} defaultName={defaultName} storageKey="card-games-gin-score" config={config} rules="gin" title={ginTitle} intro={intro} />
