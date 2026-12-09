import { GAME_OPTIONS, type GameOptionValues, type OptionKey, type OptionsGame } from '../domain/gameOptions'
import type { Language } from './language'

const labels: Record<Language, { legend: string; title: Record<OptionKey, string>; value: Record<OptionKey, (n: number) => string> }> = {
  es: { legend: 'Reglas de la partida', title: { target: 'Puntos para ganar', bestOf: 'Juegos de la partida', draw: 'Cartas que se roban' }, value: { target: (n) => `${n}`, bestOf: (n) => n === 1 ? 'A 1 juego' : `Al mejor de ${n}`, draw: (n) => n === 1 ? 'De 1 en 1' : 'De 3 en 3' } },
  en: { legend: 'Game rules', title: { target: 'Points to win', bestOf: 'Games per match', draw: 'Cards drawn' }, value: { target: (n) => `${n}`, bestOf: (n) => n === 1 ? '1 game' : `Best of ${n}`, draw: (n) => n === 1 ? 'One at a time' : 'Three at a time' } },
  it: { legend: 'Regole della partita', title: { target: 'Punti per vincere', bestOf: 'Giochi della partita', draw: 'Carte pescate' }, value: { target: (n) => `${n}`, bestOf: (n) => n === 1 ? '1 gioco' : `Al meglio di ${n}`, draw: (n) => n === 1 ? 'Una alla volta' : 'Tre alla volta' } },
  eu: { legend: 'Partidaren arauak', title: { target: 'Irabazteko puntuak', bestOf: 'Partidako jokoak', draw: 'Hartzen diren kartak' }, value: { target: (n) => `${n}`, bestOf: (n) => n === 1 ? 'Joko 1' : `${n}tik onena`, draw: (n) => n === 1 ? 'Banaka' : 'Hiruka' } },
}

type Props = { game: OptionsGame; language: Language; value: GameOptionValues; onChange: (value: GameOptionValues) => void; idPrefix?: string }

/** Opciones de un juego como grupos de botones de radio; las reglas clásicas son el primer valor por defecto. */
export function GameOptionsPicker({ game, language, value, onChange, idPrefix = game }: Props) {
  const t = labels[language]
  return <fieldset className="variants-panel"><legend>{t.legend}</legend>{GAME_OPTIONS[game].map((spec) => <fieldset className="variants-choice" key={spec.key}><legend>{t.title[spec.key]}</legend>{spec.values.map((option) => <label className="variants-chip" key={option}><input type="radio" name={`${idPrefix}-${spec.key}`} checked={(value[spec.key] ?? spec.default) === option} onChange={() => onChange({ ...value, [spec.key]: option })} /><span>{t.value[spec.key](option)}</span></label>)}</fieldset>)}</fieldset>
}
