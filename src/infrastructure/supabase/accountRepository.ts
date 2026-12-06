import type { AuthError, Session } from '@supabase/supabase-js'
import { isProfileAvatar, isProfileColor, normalizeEmail, type Profile } from '../../domain/profile'
import { getSupabaseClient } from './client'
import { ensureGuestSession } from './roomRepository'

/**
 * Estado de la cuenta según la sesión de Supabase:
 * - `guest`: sin sesión o con sesión anónima de invitado.
 * - `pending-email`: invitado que ha pedido crear cuenta y aún no ha confirmado el email.
 * - `needs-password`: email confirmado desde el enlace, falta elegir contraseña.
 * - `signed-in`: cuenta completa.
 */
export type AccountSnapshot =
  | { kind: 'guest' }
  | { kind: 'pending-email'; email: string }
  | { kind: 'needs-password'; userId: string; email: string }
  | { kind: 'signed-in'; userId: string; email: string }

export type AccountError =
  | 'not-configured'
  | 'guest-session-failed'
  | 'email-exists'
  | 'email-invalid'
  | 'invalid-credentials'
  | 'email-not-confirmed'
  | 'weak-password'
  | 'same-password'
  | 'code-invalid'
  | 'rate-limit'
  | 'unknown'

export type AccountResult = { ok: true } | { ok: false; error: AccountError; detail?: string }

/** Marca en los metadatos que la cuenta ya tiene contraseña (la conversión desde invitado la pone al final). */
const PASSWORD_SET_FLAG = 'password_set'

export function accountFromSession(session: Session | null): AccountSnapshot {
  const user = session?.user
  if (!user) return { kind: 'guest' }
  if (user.is_anonymous) return user.new_email ? { kind: 'pending-email', email: user.new_email } : { kind: 'guest' }
  const email = user.email ?? ''
  // Quien entra con Google (u otra red social) no necesita contraseña.
  const viaProvider = (user.identities ?? []).some((identity) => identity.provider !== 'email') || (user.app_metadata?.provider ?? 'email') !== 'email'
  if (!viaProvider && user.user_metadata?.[PASSWORD_SET_FLAG] !== true) return { kind: 'needs-password', userId: user.id, email }
  return { kind: 'signed-in', userId: user.id, email }
}

function authError(error: AuthError): AccountResult {
  const byCode: Record<string, AccountError> = {
    email_exists: 'email-exists',
    user_already_exists: 'email-exists',
    email_address_invalid: 'email-invalid',
    validation_failed: 'email-invalid',
    invalid_credentials: 'invalid-credentials',
    email_not_confirmed: 'email-not-confirmed',
    weak_password: 'weak-password',
    same_password: 'same-password',
    otp_expired: 'code-invalid',
    over_email_send_rate_limit: 'rate-limit',
    over_request_rate_limit: 'rate-limit',
  }
  return { ok: false, error: (error.code && byCode[error.code]) || 'unknown', detail: error.message }
}

/** Dirección a la que vuelven los enlaces de los correos: la pantalla de cuenta de esta misma web. */
export function accountRedirectUrl(accountPath: string): string {
  return `${window.location.origin}${accountPath}`
}

export async function getCurrentAccount(): Promise<AccountSnapshot> {
  const supabase = getSupabaseClient()
  if (!supabase) return { kind: 'guest' }
  const { data } = await supabase.auth.getSession()
  return accountFromSession(data.session)
}

export function subscribeToAccount(onChange: (account: AccountSnapshot, recovery: boolean) => void): (() => void) | null {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    onChange(accountFromSession(session), event === 'PASSWORD_RECOVERY')
  })
  return () => data.subscription.unsubscribe()
}

/**
 * Crear cuenta convierte la sesión de invitado en una cuenta: se conserva el mismo usuario,
 * así que las salas en las que está siguen siendo suyas. Supabase envía un correo de confirmación;
 * la contraseña solo se puede guardar después de confirmarlo.
 */
export async function startSignUp(email: string, displayName: string, redirectTo: string): Promise<AccountResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const session = await ensureGuestSession()
  if (!session.ok) return { ok: false, error: 'guest-session-failed', detail: session.detail }
  const { error } = await supabase.auth.updateUser(
    { email: normalizeEmail(email), data: { display_name: displayName.trim() } },
    { emailRedirectTo: redirectTo },
  )
  return error ? authError(error) : { ok: true }
}

/** Confirma el email con el código de 6 cifras del correo, sin salir de la pestaña. */
export async function confirmSignUpCode(email: string, code: string): Promise<AccountResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { error } = await supabase.auth.verifyOtp({ email: normalizeEmail(email), token: code.trim(), type: 'email_change' })
  return error ? authError(error) : { ok: true }
}

export async function resendSignUpEmail(email: string, redirectTo: string): Promise<AccountResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { error } = await supabase.auth.resend({ type: 'email_change', email: normalizeEmail(email), options: { emailRedirectTo: redirectTo } })
  return error ? authError(error) : { ok: true }
}

/** Contraseña de una cuenta recién confirmada o nueva contraseña tras recuperarla. Supabase guarda solo su hash. */
export async function setAccountPassword(password: string): Promise<AccountResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { error } = await supabase.auth.updateUser({ password, data: { [PASSWORD_SET_FLAG]: true } })
  return error ? authError(error) : { ok: true }
}

/** Inicio de sesión con Google (paso 5). Solo se muestra si está activado con `VITE_GOOGLE_AUTH=on`. */
export const GOOGLE_AUTH_ENABLED = import.meta.env.VITE_GOOGLE_AUTH === 'on'

/** Lleva a Google y vuelve a la pantalla de cuenta con la sesión iniciada. */
export async function signInWithGoogle(redirectTo: string): Promise<AccountResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })
  return error ? authError(error) : { ok: true }
}

export async function signInWithEmail(email: string, password: string): Promise<AccountResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { data, error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password })
  if (error) return authError(error)
  // Quien entra con contraseña ya la tiene aunque su cuenta no lleve la marca.
  if (data.user?.user_metadata?.[PASSWORD_SET_FLAG] !== true) await supabase.auth.updateUser({ data: { [PASSWORD_SET_FLAG]: true } })
  return { ok: true }
}

/** Cierra la sesión solo en este dispositivo. Para volver a jugar se abre otra sesión de invitado. */
export async function signOutAccount(): Promise<AccountResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  return error ? authError(error) : { ok: true }
}

export async function requestPasswordReset(email: string, redirectTo: string): Promise<AccountResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), { redirectTo })
  return error ? authError(error) : { ok: true }
}

/** Nombre que el invitado escribió al crear la cuenta, para su primer perfil. */
export async function getSignUpDisplayName(): Promise<string> {
  const supabase = getSupabaseClient()
  if (!supabase) return ''
  const { data } = await supabase.auth.getUser()
  const metadata = data.user?.user_metadata ?? {}
  // Con Google el nombre viene en `full_name` o `name`.
  const name = [metadata.display_name, metadata.full_name, metadata.name].find((value) => typeof value === 'string' && value.trim())
  return typeof name === 'string' ? name.trim().slice(0, 24) : ''
}

export type ProfileLoadResult =
  | { ok: true; profile: Profile | null }
  | { ok: false; error: 'not-configured' | 'supabase-error' }

export async function loadProfileFromSupabase(userId: string): Promise<ProfileLoadResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { data, error } = await supabase.from('profiles').select('display_name, avatar, color, avatar_url').eq('id', userId).maybeSingle()
  if (error) return { ok: false, error: 'supabase-error' }
  if (!data) return { ok: true, profile: null }
  return {
    ok: true,
    profile: {
      displayName: String(data.display_name),
      avatar: isProfileAvatar(data.avatar) ? data.avatar : 'spade',
      color: isProfileColor(data.color) ? data.color : 'yellow',
      photoUrl: typeof data.avatar_url === 'string' ? data.avatar_url : null,
    },
  }
}

/** Ruta de la foto en el bucket `avatars`: cada cuenta solo puede escribir en su carpeta. */
const photoPath = (userId: string) => `${userId}/avatar`

/** Sube la foto ya recortada y la guarda en el perfil. Devuelve su URL pública (con versión para no ver la anterior). */
export async function uploadProfilePhoto(userId: string, photo: Blob): Promise<{ ok: true; url: string } | { ok: false; detail?: string }> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false }
  const path = photoPath(userId)
  const upload = await supabase.storage.from('avatars').upload(path, photo, { upsert: true, contentType: photo.type, cacheControl: '3600' })
  if (upload.error) return { ok: false, detail: upload.error.message }
  const url = `${supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl}?v=${Date.now()}`
  const { error } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', userId)
  return error ? { ok: false, detail: error.message } : { ok: true, url }
}

export async function removeProfilePhoto(userId: string): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false
  await supabase.storage.from('avatars').remove([photoPath(userId)])
  const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', userId)
  return !error
}

export async function saveProfileInSupabase(userId: string, profile: Profile): Promise<{ ok: true } | { ok: false; detail?: string }> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false }
  const { error } = await supabase.from('profiles').upsert({
    id: userId,
    display_name: profile.displayName,
    avatar: profile.avatar,
    color: profile.color,
  })
  return error ? { ok: false, detail: error.message } : { ok: true }
}

/** Ajustes guardados en la cuenta (JSON sin validar: los lee `readSettings`). `null` si no hay perfil o falla. */
export async function loadSettingsFromSupabase(userId: string): Promise<unknown> {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const { data, error } = await supabase.from('profiles').select('settings').eq('id', userId).maybeSingle()
  return error || !data ? null : data.settings
}

/** Guarda los ajustes en el perfil. Si todavía no hay perfil, no hace nada: se guardarán con el siguiente cambio. */
export async function saveSettingsInSupabase(userId: string, settings: Record<string, unknown>): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false
  const { error } = await supabase.from('profiles').update({ settings }).eq('id', userId)
  return !error
}
