import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  PASSWORD_MIN,
  PROFILE_AVATARS,
  PROFILE_COLORS,
  PROFILE_NAME_MAX,
  validateEmail,
  validateNewPassword,
  validateProfile,
  type CredentialsError,
  type ProfileError,
} from '../domain/profile'
import {
  accountRedirectUrl,
  confirmSignUpCode,
  GOOGLE_AUTH_ENABLED,
  removeProfilePhoto,
  signInWithGoogle,
  uploadProfilePhoto,
  requestPasswordReset,
  resendSignUpEmail,
  setAccountPassword,
  signInWithEmail,
  signOutAccount,
  startSignUp,
  type AccountError,
} from '../infrastructure/supabase/accountRepository'
import type { AppSettings } from '../domain/appSettings'
import { AppearanceSettings } from './AppearanceSettings'
import type { Language } from './language'
import { AVATAR_GLYPHS, COLOR_VALUES, PlayerAvatar } from './PlayerAvatar'
import { prepareProfilePhoto, type PhotoError } from './profilePhoto'
import type { AccountController } from './useAccount'

const copy = {
  es: {
    eyebrow: 'Cuenta',
    loading: 'Cargando tu cuenta…',
    guestTitle: 'Tu cuenta',
    guestIntro: 'Puedes seguir jugando como invitado. Con una cuenta guardas tu nombre, tu avatar y tu color, y los demás los ven en la mesa.',
    signInTab: 'Iniciar sesión',
    signUpTab: 'Crear cuenta',
    email: 'Email',
    password: 'Contraseña',
    newPassword: 'Nueva contraseña',
    confirmPassword: 'Repite la contraseña',
    passwordHint: `Al menos ${PASSWORD_MIN} caracteres. Se guarda cifrada: nadie puede leerla.`,
    displayName: 'Nombre visible',
    signIn: 'Entrar',
    signingIn: 'Entrando…',
    signUp: 'Crear cuenta',
    signingUp: 'Creando cuenta…',
    signUpNote: 'Si estás en una sala como invitado, sigues en ella con tu cuenta.',
    google: 'Continuar con Google',
    or: 'o con tu email',
    forgot: '¿Has olvidado tu contraseña?',
    resetTitle: 'Recuperar contraseña',
    resetIntro: 'Te enviaremos un enlace para elegir una contraseña nueva.',
    sendReset: 'Enviar enlace',
    sendingReset: 'Enviando…',
    resetSent: (email: string) => `Si ${email} tiene cuenta, te hemos enviado un enlace. Ábrelo en este dispositivo.`,
    backToSignIn: 'Volver a iniciar sesión',
    pendingTitle: 'Confirma tu email',
    pendingIntro: (email: string) => `Te hemos enviado un correo a ${email}. Escribe aquí el código que contiene o pulsa su enlace.`,
    code: 'Código del correo',
    confirm: 'Confirmar',
    confirming: 'Confirmando…',
    resend: 'Reenviar correo',
    resent: 'Correo reenviado.',
    otherEmail: 'Usar otro email',
    needsPasswordTitle: 'Elige tu contraseña',
    needsPasswordIntro: (email: string) => `Email ${email} confirmado. Falta la contraseña para terminar de crear la cuenta.`,
    recoveryTitle: 'Nueva contraseña',
    recoveryIntro: 'Escribe la contraseña nueva de tu cuenta.',
    savePassword: 'Guardar contraseña',
    savingPassword: 'Guardando…',
    passwordSaved: 'Contraseña guardada.',
    profileTitle: 'Tu perfil',
    signedInAs: (email: string) => `Has iniciado sesión como ${email}.`,
    avatar: 'Avatar',
    color: 'Color de jugador',
    preview: 'Así te verán en la mesa',
    photo: 'Foto de perfil',
    photoHint: 'Opcional. Se recorta en cuadrado y la ven los demás en la mesa en lugar del avatar.',
    uploadPhoto: 'Subir foto',
    changePhoto: 'Cambiar foto',
    removePhoto: 'Quitar foto',
    uploadingPhoto: 'Subiendo…',
    photoSaved: 'Foto guardada.',
    photoRemoved: 'Foto quitada.',
    photoFailed: 'No se pudo guardar la foto. Comprueba la conexión.',
    photoErrors: {
      'not-image': 'Elige una imagen.',
      'too-big': 'La imagen es demasiado grande (máximo 15 MB).',
      unreadable: 'No se pudo leer la imagen.',
    } satisfies Record<PhotoError, string>,
    saveProfile: 'Guardar perfil',
    savingProfile: 'Guardando…',
    profileSaved: 'Perfil guardado.',
    profileSaveFailed: 'No se pudo guardar el perfil. Comprueba la conexión.',
    profileOffline: 'Sin conexión: se muestra la copia guardada en este dispositivo.',
    signOut: 'Cerrar sesión',
    signingOut: 'Cerrando sesión…',
    linkError: 'El enlace del correo ha caducado o ya se ha usado. Pide otro.',
    close: 'Cerrar aviso',
    avatarNames: {
      spade: 'Picas', heart: 'Corazones', diamond: 'Diamantes', club: 'Tréboles', joker: 'Comodín', crown: 'Corona',
      star: 'Estrella', moon: 'Luna', fox: 'Zorro', owl: 'Búho', cat: 'Gato', frog: 'Rana',
    },
    colorNames: {
      yellow: 'Amarillo', coral: 'Coral', lilac: 'Lila', mint: 'Menta', sky: 'Celeste', rose: 'Rosa', orange: 'Naranja', lime: 'Lima',
    },
    credentialErrors: {
      'email-invalid': 'Escribe un email válido.',
      'password-short': `La contraseña necesita al menos ${PASSWORD_MIN} caracteres.`,
      'password-mismatch': 'Las contraseñas no coinciden.',
    } satisfies Record<CredentialsError, string>,
    profileErrors: {
      'name-empty': 'Escribe un nombre visible.',
      'name-too-long': `El nombre admite como mucho ${PROFILE_NAME_MAX} caracteres.`,
      'invalid-avatar': 'Elige un avatar de la lista.',
      'invalid-color': 'Elige un color de la lista.',
    } satisfies Record<ProfileError, string>,
    accountErrors: {
      'not-configured': 'Supabase no está configurado en este entorno.',
      'guest-session-failed': 'No se pudo abrir la sesión de invitado.',
      'email-exists': 'Ya hay una cuenta con ese email. Inicia sesión.',
      'email-invalid': 'Escribe un email válido.',
      'invalid-credentials': 'El email o la contraseña no son correctos.',
      'email-not-confirmed': 'Aún no has confirmado tu email. Revisa tu correo.',
      'weak-password': 'Esa contraseña es demasiado débil. Prueba con otra más larga.',
      'same-password': 'La contraseña nueva debe ser distinta de la anterior.',
      'code-invalid': 'El código no es correcto o ha caducado.',
      'rate-limit': 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
      unknown: 'Algo ha fallado. Vuelve a intentarlo.',
    } satisfies Record<AccountError, string>,
  },
  en: {
    eyebrow: 'Account',
    loading: 'Loading your account…',
    guestTitle: 'Your account',
    guestIntro: 'You can keep playing as a guest. An account keeps your name, avatar and colour, and other players see them at the table.',
    signInTab: 'Sign in',
    signUpTab: 'Create account',
    email: 'Email',
    password: 'Password',
    newPassword: 'New password',
    confirmPassword: 'Repeat the password',
    passwordHint: `At least ${PASSWORD_MIN} characters. It is stored encrypted: nobody can read it.`,
    displayName: 'Display name',
    signIn: 'Sign in',
    signingIn: 'Signing in…',
    signUp: 'Create account',
    signingUp: 'Creating account…',
    signUpNote: 'If you are in a room as a guest, you stay in it with your account.',
    google: 'Continue with Google',
    or: 'or with your email',
    forgot: 'Forgot your password?',
    resetTitle: 'Reset password',
    resetIntro: 'We will email you a link to choose a new password.',
    sendReset: 'Send link',
    sendingReset: 'Sending…',
    resetSent: (email: string) => `If ${email} has an account, we have sent you a link. Open it on this device.`,
    backToSignIn: 'Back to sign in',
    pendingTitle: 'Confirm your email',
    pendingIntro: (email: string) => `We have emailed ${email}. Type the code it contains here or open its link.`,
    code: 'Code from the email',
    confirm: 'Confirm',
    confirming: 'Confirming…',
    resend: 'Resend email',
    resent: 'Email sent again.',
    otherEmail: 'Use another email',
    needsPasswordTitle: 'Choose your password',
    needsPasswordIntro: (email: string) => `Email ${email} confirmed. Choose a password to finish creating your account.`,
    recoveryTitle: 'New password',
    recoveryIntro: 'Type the new password for your account.',
    savePassword: 'Save password',
    savingPassword: 'Saving…',
    passwordSaved: 'Password saved.',
    profileTitle: 'Your profile',
    signedInAs: (email: string) => `Signed in as ${email}.`,
    avatar: 'Avatar',
    color: 'Player colour',
    preview: 'How others see you at the table',
    photo: 'Profile photo',
    photoHint: 'Optional. It is cropped square and others see it at the table instead of the avatar.',
    uploadPhoto: 'Upload photo',
    changePhoto: 'Change photo',
    removePhoto: 'Remove photo',
    uploadingPhoto: 'Uploading…',
    photoSaved: 'Photo saved.',
    photoRemoved: 'Photo removed.',
    photoFailed: 'The photo could not be saved. Check your connection.',
    photoErrors: {
      'not-image': 'Pick an image.',
      'too-big': 'The image is too big (15 MB at most).',
      unreadable: 'The image could not be read.',
    } satisfies Record<PhotoError, string>,
    saveProfile: 'Save profile',
    savingProfile: 'Saving…',
    profileSaved: 'Profile saved.',
    profileSaveFailed: 'The profile could not be saved. Check your connection.',
    profileOffline: 'Offline: showing the copy saved on this device.',
    signOut: 'Sign out',
    signingOut: 'Signing out…',
    linkError: 'The email link has expired or was already used. Ask for a new one.',
    close: 'Dismiss',
    avatarNames: {
      spade: 'Spades', heart: 'Hearts', diamond: 'Diamonds', club: 'Clubs', joker: 'Joker', crown: 'Crown',
      star: 'Star', moon: 'Moon', fox: 'Fox', owl: 'Owl', cat: 'Cat', frog: 'Frog',
    },
    colorNames: {
      yellow: 'Yellow', coral: 'Coral', lilac: 'Lilac', mint: 'Mint', sky: 'Sky', rose: 'Pink', orange: 'Orange', lime: 'Lime',
    },
    credentialErrors: {
      'email-invalid': 'Type a valid email.',
      'password-short': `The password needs at least ${PASSWORD_MIN} characters.`,
      'password-mismatch': 'The passwords do not match.',
    } satisfies Record<CredentialsError, string>,
    profileErrors: {
      'name-empty': 'Type a display name.',
      'name-too-long': `The name allows at most ${PROFILE_NAME_MAX} characters.`,
      'invalid-avatar': 'Pick an avatar from the list.',
      'invalid-color': 'Pick a colour from the list.',
    } satisfies Record<ProfileError, string>,
    accountErrors: {
      'not-configured': 'Supabase is not configured in this environment.',
      'guest-session-failed': 'The guest session could not be opened.',
      'email-exists': 'There is already an account with that email. Sign in.',
      'email-invalid': 'Type a valid email.',
      'invalid-credentials': 'The email or password is not correct.',
      'email-not-confirmed': 'You have not confirmed your email yet. Check your inbox.',
      'weak-password': 'That password is too weak. Try a longer one.',
      'same-password': 'The new password must be different from the old one.',
      'code-invalid': 'The code is wrong or has expired.',
      'rate-limit': 'Too many attempts. Wait a few minutes and try again.',
      unknown: 'Something went wrong. Try again.',
    } satisfies Record<AccountError, string>,
  },
} as const

type Copy = typeof copy[Language]
type Message = { tone: 'error' | 'success'; text: string } | null

type Props = {
  language: Language
  controller: AccountController
  guestName: string
  accountPath: string
  /** Ajustes de apariencia: solo se muestran con la sesión iniciada. */
  settings: AppSettings
  onSettingsChange: (patch: Partial<Omit<AppSettings, 'updatedAt'>>) => void
}

function Feedback({ message }: { message: Message }) {
  if (!message) return null
  return message.tone === 'error'
    ? <p className="form-error" role="alert">{message.text}</p>
    : <p className="account-success" role="status">{message.text}</p>
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="account-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  )
}

/** Formulario para elegir contraseña: al terminar de crear la cuenta o al recuperarla. */
function PasswordForm({ t, onSaved }: { t: Copy; onSaved: () => void }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const invalid = validateNewPassword(password, confirmation)
    if (invalid) return setMessage({ tone: 'error', text: t.credentialErrors[invalid] })
    setPending(true)
    const result = await setAccountPassword(password)
    setPending(false)
    if (!result.ok) return setMessage({ tone: 'error', text: t.accountErrors[result.error] })
    setMessage({ tone: 'success', text: t.passwordSaved })
    onSaved()
  }

  return (
    <form className="account-form" onSubmit={(event) => void submit(event)} noValidate>
      <Field id="account-new-password" label={t.newPassword} hint={t.passwordHint}>
        <input id="account-new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} aria-describedby="account-new-password-hint" />
      </Field>
      <Field id="account-new-password-confirm" label={t.confirmPassword}>
        <input id="account-new-password-confirm" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
      </Field>
      <button className="button primary" type="submit" disabled={pending}>{pending ? t.savingPassword : t.savePassword}</button>
      <Feedback message={message} />
    </form>
  )
}

/** Pantalla de cuenta: iniciar sesión, crear cuenta, recuperar la contraseña, editar el perfil y cerrar sesión. */
export function AccountPage({ language, controller, guestName, accountPath, settings, onSettingsChange }: Props) {
  const t = copy[language]
  const { account, profile, saveProfile, setPhoto, recovering, finishRecovery, linkError, clearLinkError } = controller
  const redirectTo = accountRedirectUrl(accountPath)
  const [mode, setMode] = useState<'sign-in' | 'sign-up' | 'reset'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [displayName, setDisplayName] = useState(guestName)
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  // Contraseña elegida al crear la cuenta: se guarda en cuanto el código del correo confirma el email.
  const [signUpPassword, setSignUpPassword] = useState<string | null>(null)
  const [retypingEmail, setRetypingEmail] = useState(false)
  const [draft, setDraft] = useState(profile)

  useEffect(() => { setDraft(profile) }, [profile])
  useEffect(() => { setMessage(null) }, [account.kind, mode])

  const run = async (action: () => Promise<Message | void>) => {
    setPending(true)
    setMessage(null)
    const result = await action()
    setPending(false)
    if (result) setMessage(result)
  }

  const signIn = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      const invalid = validateEmail(email)
      if (invalid) return { tone: 'error', text: t.credentialErrors[invalid] }
      const result = await signInWithEmail(email, password)
      if (!result.ok) return { tone: 'error', text: t.accountErrors[result.error] }
      setPassword('')
    })
  }

  const signUp = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      const profileCheck = validateProfile({ displayName, avatar: 'spade', color: 'yellow' })
      if (!profileCheck.ok) return { tone: 'error', text: t.profileErrors[profileCheck.error] }
      const invalid = validateEmail(email) ?? validateNewPassword(password, confirmation)
      if (invalid) return { tone: 'error', text: t.credentialErrors[invalid] }
      const result = await startSignUp(email, displayName, redirectTo)
      if (!result.ok) return { tone: 'error', text: t.accountErrors[result.error] }
      setSignUpPassword(password)
      setRetypingEmail(false)
      setPassword('')
      setConfirmation('')
    })
  }

  const confirmCode = (pendingEmail: string) => (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      const result = await confirmSignUpCode(pendingEmail, code)
      if (!result.ok) return { tone: 'error', text: t.accountErrors[result.error] }
      setCode('')
      if (signUpPassword) {
        const saved = await setAccountPassword(signUpPassword)
        setSignUpPassword(null)
        if (!saved.ok) return { tone: 'error', text: t.accountErrors[saved.error] }
      }
    })
  }

  const sendReset = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      const invalid = validateEmail(email)
      if (invalid) return { tone: 'error', text: t.credentialErrors[invalid] }
      const result = await requestPasswordReset(email, redirectTo)
      if (!result.ok) return { tone: 'error', text: t.accountErrors[result.error] }
      return { tone: 'success', text: t.resetSent(email.trim()) }
    })
  }

  const submitProfile = (event: FormEvent) => {
    event.preventDefault()
    if (!draft) return
    void run(async () => {
      const checked = validateProfile(draft)
      if (!checked.ok) return { tone: 'error', text: t.profileErrors[checked.error] }
      return await saveProfile({ ...checked.profile, photoUrl: draft.photoUrl ?? null })
        ? { tone: 'success', text: t.profileSaved }
        : { tone: 'error', text: t.profileSaveFailed }
    })
  }

  const signOut = () => void run(async () => {
    const result = await signOutAccount()
    if (!result.ok) return { tone: 'error', text: t.accountErrors[result.error] }
  })

  let body: ReactNode
  if (account.kind === 'loading') {
    body = <p className="room-status" role="status">{t.loading}</p>
  } else if (recovering && account.kind !== 'guest') {
    body = (
      <>
        <h1>{t.recoveryTitle}</h1>
        <p>{t.recoveryIntro}</p>
        <PasswordForm t={t} onSaved={finishRecovery} />
      </>
    )
  } else if (account.kind === 'needs-password') {
    body = (
      <>
        <h1>{t.needsPasswordTitle}</h1>
        <p>{t.needsPasswordIntro(account.email)}</p>
        <PasswordForm t={t} onSaved={() => undefined} />
      </>
    )
  } else if (account.kind === 'pending-email' && !retypingEmail) {
    body = (
      <>
        <h1>{t.pendingTitle}</h1>
        <p>{t.pendingIntro(account.email)}</p>
        <form className="account-form" onSubmit={confirmCode(account.email)} noValidate>
          <Field id="account-code" label={t.code}>
            <input id="account-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} inputMode="numeric" autoComplete="one-time-code" maxLength={10} />
          </Field>
          <button className="button primary" type="submit" disabled={pending || code.length < 6}>{pending ? t.confirming : t.confirm}</button>
        </form>
        <div className="account-links">
          <button className="text-button" type="button" disabled={pending} onClick={() => void run(async () => {
            const result = await resendSignUpEmail(account.email, redirectTo)
            return result.ok ? { tone: 'success', text: t.resent } : { tone: 'error', text: t.accountErrors[result.error] }
          })}>{t.resend}</button>
          <button className="text-button" type="button" onClick={() => { setRetypingEmail(true); setMode('sign-up') }}>{t.otherEmail}</button>
        </div>
      </>
    )
  } else if (account.kind === 'signed-in') {
    body = (
      <>
        <h1>{t.profileTitle}</h1>
        <p>{t.signedInAs(account.email)}</p>
        {!draft ? <p className="room-status" role="status">{t.loading}</p> : (
          <form className="account-form" onSubmit={submitProfile} noValidate>
            <div className="account-preview">
              <PlayerAvatar name={draft.displayName} avatar={draft.avatar} color={draft.color} photoUrl={draft.photoUrl} size="large" />
              <span>
                <small>{t.preview}</small>
                <strong>{draft.displayName || '—'}</strong>
              </span>
            </div>
            <div className="account-field">
              <span className="account-field-label">{t.photo}</span>
              <div className="account-photo-actions">
                <label className="button secondary account-photo-upload">
                  {pending ? t.uploadingPhoto : draft.photoUrl ? t.changePhoto : t.uploadPhoto}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={pending}
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      event.target.value = ''
                      if (!file || account.kind !== 'signed-in') return
                      const userId = account.userId
                      void run(async () => {
                        const prepared = await prepareProfilePhoto(file)
                        if (!prepared.ok) return { tone: 'error', text: t.photoErrors[prepared.error] }
                        const uploaded = await uploadProfilePhoto(userId, prepared.photo)
                        if (!uploaded.ok) return { tone: 'error', text: t.photoFailed }
                        setPhoto(uploaded.url)
                        return { tone: 'success', text: t.photoSaved }
                      })
                    }}
                  />
                </label>
                {draft.photoUrl && (
                  <button className="text-button" type="button" disabled={pending} onClick={() => {
                    if (account.kind !== 'signed-in') return
                    const userId = account.userId
                    void run(async () => {
                      if (!await removeProfilePhoto(userId)) return { tone: 'error', text: t.photoFailed }
                      setPhoto(null)
                      return { tone: 'success', text: t.photoRemoved }
                    })
                  }}>{t.removePhoto}</button>
                )}
              </div>
              <small>{t.photoHint}</small>
            </div>
            <Field id="account-display-name" label={t.displayName}>
              <input id="account-display-name" value={draft.displayName} maxLength={PROFILE_NAME_MAX} autoComplete="nickname" onChange={(event) => setDraft({ ...draft, displayName: event.target.value })} />
            </Field>
            <fieldset className="account-choices">
              <legend>{t.avatar}</legend>
              {PROFILE_AVATARS.map((avatar) => (
                <label key={avatar} className="account-choice" title={t.avatarNames[avatar]}>
                  <input type="radio" name="avatar" value={avatar} checked={draft.avatar === avatar} onChange={() => setDraft({ ...draft, avatar })} aria-label={t.avatarNames[avatar]} />
                  <span aria-hidden="true">{AVATAR_GLYPHS[avatar]}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="account-choices is-colors">
              <legend>{t.color}</legend>
              {PROFILE_COLORS.map((color) => (
                <label key={color} className="account-choice" title={t.colorNames[color]}>
                  <input type="radio" name="color" value={color} checked={draft.color === color} onChange={() => setDraft({ ...draft, color })} aria-label={t.colorNames[color]} />
                  <span aria-hidden="true" style={{ background: COLOR_VALUES[color] }} />
                </label>
              ))}
            </fieldset>
            <button className="button primary" type="submit" disabled={pending}>{pending ? t.savingProfile : t.saveProfile}</button>
          </form>
        )}
        <AppearanceSettings language={language} settings={settings} onChange={onSettingsChange} />
        <button className="button secondary account-sign-out" type="button" disabled={pending} onClick={signOut}>{pending ? t.signingOut : t.signOut}</button>
      </>
    )
  } else if (mode === 'reset') {
    body = (
      <>
        <h1>{t.resetTitle}</h1>
        <p>{t.resetIntro}</p>
        <form className="account-form" onSubmit={sendReset} noValidate>
          <Field id="account-reset-email" label={t.email}>
            <input id="account-reset-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </Field>
          <button className="button primary" type="submit" disabled={pending}>{pending ? t.sendingReset : t.sendReset}</button>
        </form>
        <div className="account-links">
          <button className="text-button" type="button" onClick={() => setMode('sign-in')}>{t.backToSignIn}</button>
        </div>
      </>
    )
  } else {
    body = (
      <>
        <h1>{t.guestTitle}</h1>
        <p>{t.guestIntro}</p>
        {GOOGLE_AUTH_ENABLED && (
          <>
            <button className="button secondary account-google" type="button" disabled={pending} onClick={() => void run(async () => {
              const result = await signInWithGoogle(redirectTo)
              if (!result.ok) return { tone: 'error', text: t.accountErrors[result.error] }
            })}>
              <span aria-hidden="true">G</span> {t.google}
            </button>
            <p className="account-divider">{t.or}</p>
          </>
        )}
        <div className="account-tabs" role="group" aria-label={t.guestTitle}>
          <button type="button" aria-pressed={mode === 'sign-in'} onClick={() => setMode('sign-in')}>{t.signInTab}</button>
          <button type="button" aria-pressed={mode === 'sign-up'} onClick={() => setMode('sign-up')}>{t.signUpTab}</button>
        </div>
        {mode === 'sign-in' ? (
          <>
            <form className="account-form" onSubmit={signIn} noValidate>
              <Field id="account-email" label={t.email}>
                <input id="account-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
              </Field>
              <Field id="account-password" label={t.password}>
                <input id="account-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
              </Field>
              <button className="button primary" type="submit" disabled={pending}>{pending ? t.signingIn : t.signIn}</button>
            </form>
            <div className="account-links">
              <button className="text-button" type="button" onClick={() => setMode('reset')}>{t.forgot}</button>
            </div>
          </>
        ) : (
          <form className="account-form" onSubmit={signUp} noValidate>
            <Field id="account-signup-name" label={t.displayName}>
              <input id="account-signup-name" value={displayName} maxLength={PROFILE_NAME_MAX} autoComplete="nickname" onChange={(event) => setDisplayName(event.target.value)} />
            </Field>
            <Field id="account-signup-email" label={t.email}>
              <input id="account-signup-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </Field>
            <Field id="account-signup-password" label={t.password} hint={t.passwordHint}>
              <input id="account-signup-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} aria-describedby="account-signup-password-hint" />
            </Field>
            <Field id="account-signup-confirm" label={t.confirmPassword}>
              <input id="account-signup-confirm" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
            </Field>
            <p className="account-note">{t.signUpNote}</p>
            <button className="button primary" type="submit" disabled={pending}>{pending ? t.signingUp : t.signUp}</button>
          </form>
        )}
      </>
    )
  }

  return (
    <div className="digital-room-panel account-panel">
      <p className="eyebrow">{t.eyebrow}</p>
      {linkError && (
        <p className="form-error" role="alert">
          {t.linkError} <button className="text-button" type="button" onClick={clearLinkError} aria-label={t.close}>×</button>
        </p>
      )}
      {body}
      <Feedback message={message} />
    </div>
  )
}
