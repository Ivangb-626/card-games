import { LANGUAGES, type Language } from './language'

const NAMES: Record<Language, string> = { es: 'Español', en: 'English', it: 'Italiano', eu: 'Euskara' }

type Props = {
  language: Language
  label: string
  onChange: (language: Language) => void
}

export function LanguageToggle({ language, label, onChange }: Props) {
  return (
    <div className="language-toggle" role="group" aria-label={label}>
      {LANGUAGES.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-label={NAMES[option]}
          aria-pressed={option === language}
          onClick={() => onChange(option)}
        >{option.toUpperCase()}</button>
      ))}
    </div>
  )
}
