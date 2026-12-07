import type { MouseEvent } from 'react'
import type { Profile } from '../domain/profile'
import type { Language } from './language'
import { PlayerAvatar } from './PlayerAvatar'

const copy = {
  es: { guest: 'Iniciar sesión o crear cuenta', account: (name: string) => `Tu cuenta: ${name}`, pending: 'Tu cuenta: falta confirmar' },
  en: { guest: 'Sign in or create an account', account: (name: string) => `Your account: ${name}`, pending: 'Your account: confirmation pending' },
  it: { guest: 'Accedi o crea un account', account: (name: string) => `Il tuo account: ${name}`, pending: 'Il tuo account: conferma in sospeso' },
  eu: { guest: 'Hasi saioa edo sortu kontua', account: (name: string) => `Zure kontua: ${name}`, pending: 'Zure kontua: berretsi gabe' },
} as const

type Props = {
  language: Language
  profile: Profile | null
  /** La cuenta espera que confirmes el email o elijas contraseña. */
  pending: boolean
  link: { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void }
}

/** Acceso a la cuenta junto al idioma y los ajustes: el avatar si has iniciado sesión. */
export function AccountButton({ language, profile, pending, link }: Props) {
  const t = copy[language]
  const label = profile ? t.account(profile.displayName) : pending ? t.pending : t.guest
  return (
    <a className={`settings-button account-button${pending ? ' is-pending' : ''}`} aria-label={label} title={label} {...link}>
      {profile ? (
        <PlayerAvatar name={profile.displayName} avatar={profile.avatar} color={profile.color} photoUrl={profile.photoUrl} />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 12.2a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
          <path d="M4.5 20.5c.8-3.6 3.8-5.8 7.5-5.8s6.7 2.2 7.5 5.8" />
        </svg>
      )}
    </a>
  )
}
