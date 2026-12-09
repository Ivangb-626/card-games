import type { RoundScoreConfig } from '../domain/roundScore'
import { SPADES_TARGET } from '../domain/spades'
import type { Language } from './language'
import { spadesTitle } from './LocalSpades'
import { RoundScoreCounter } from './RoundScoreCounter'

const config: RoundScoreConfig = { minPlayers: 2, maxPlayers: 2, target: SPADES_TARGET, lowestWins: false, allowNegative: true }
const intro = { es: `Dos equipos con una baraja real. Al acabar cada mano, apunta los puntos de cada equipo: 10 por baza pujada (más 1 por cada baza de más), −10 por baza pujada si no se cumple, ±100 por un nil y −100 por cada 10 bolsas. Gana el primero en llegar a ${SPADES_TARGET}.`, en: `Two teams with a real deck. After each hand, record each team's points: 10 per bid trick (plus 1 per extra trick), −10 per bid trick if the contract fails, ±100 for a nil and −100 for every 10 bags. The first to reach ${SPADES_TARGET} wins.`, it: `Due squadre con un mazzo vero. A fine mano, segna i punti di ogni squadra: 10 per presa dichiarata (più 1 per ogni presa in più), −10 per presa dichiarata se non si rispetta, ±100 per un nil e −100 ogni 10 sacchi. Vince chi arriva prima a ${SPADES_TARGET}.`, eu: `Bi talde benetako sortarekin. Esku bakoitzaren ondoren, markatu talde bakoitzaren puntuak: apustu egindako baza bakoitzeko 10 (gehi sobera dagoen bakoitzeko 1), kontratua betetzen ez bada −10, nil-engatik ±100 eta 10 zaku bakoitzeko −100. ${SPADES_TARGET} lehenengo lortzen duenak irabazten du.` } as const
const labels = {
  es: { name: (n: number) => `Nombre del equipo ${n}`, defaultName: (n: number) => `Equipo ${n}` },
  en: { name: (n: number) => `Team ${n} name`, defaultName: (n: number) => `Team ${n}` },
  it: { name: (n: number) => `Nome della squadra ${n}`, defaultName: (n: number) => `Squadra ${n}` },
  eu: { name: (n: number) => `${n}. taldearen izena`, defaultName: (n: number) => `${n}. taldea` },
} as const

export const SpadesCounter = ({ language, defaultName }: { language: Language; defaultName?: string }) => <RoundScoreCounter language={language} defaultName={defaultName} storageKey="card-games-spades-score" config={config} rules="spades" title={spadesTitle} intro={intro} labels={labels} />
