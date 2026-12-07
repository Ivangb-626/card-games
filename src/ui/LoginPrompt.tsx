import { useState, type MouseEvent } from 'react'
import type { Language } from './language'
import { PokerModal } from './PokerModal'

const copy = {
  es: {
    title: 'Desbloquea tu personalización',
    text: 'Con una cuenta guardas tu nombre, avatar y foto (los demás los ven en la mesa), eliges tema, tapete y cartas, y ordenas el inicio y tus juegos favoritos en todos tus dispositivos.',
    signIn: 'Iniciar sesión o crear cuenta',
    guest: 'Seguir como invitado',
    confirmTitle: '¿Seguro que no quieres iniciar sesión?',
    confirmText: 'Como invitado puedes jugar igual, pero sin personalización: se usará la apariencia de siempre y tendrás que escribir tu nombre en cada partida.',
    confirmGuest: 'Sí, seguir como invitado',
    close: 'Cerrar',
  },
  en: {
    title: 'Unlock your personalisation',
    text: 'With an account you keep your name, avatar and photo (others see them at the table), choose theme, felt and cards, and order the home screen and your favourite games on all your devices.',
    signIn: 'Sign in or create an account',
    guest: 'Continue as a guest',
    confirmTitle: 'Are you sure you do not want to sign in?',
    confirmText: 'As a guest you can play just the same, but without personalisation: the usual look is used and you type your name in every game.',
    confirmGuest: 'Yes, continue as a guest',
    close: 'Close',
  },
  it: {
    title: 'Sblocca la tua personalizzazione',
    text: 'Con un account conservi nome, avatar e foto (gli altri li vedono al tavolo), scegli tema, panno e carte, e ordini l’inizio e i tuoi giochi preferiti su tutti i tuoi dispositivi.',
    signIn: 'Accedi o crea un account',
    guest: 'Continua come ospite',
    confirmTitle: 'Sei sicuro di non voler accedere?',
    confirmText: 'Come ospite puoi giocare lo stesso, ma senza personalizzazione: si usa l’aspetto di sempre e devi scrivere il tuo nome in ogni partita.',
    confirmGuest: 'Sì, continua come ospite',
    close: 'Chiudi',
  },
  eu: {
    title: 'Desblokeatu zure pertsonalizazioa',
    text: 'Kontu batekin zure izena, avatarra eta argazkia gordetzen dituzu (besteek mahaian ikusten dituzte), gaia, oihala eta kartak aukeratzen dituzu, eta hasiera eta zure joko gogokoenak ordenatzen dituzu zure gailu guztietan.',
    signIn: 'Hasi saioa edo sortu kontua',
    guest: 'Jarraitu gonbidatu gisa',
    confirmTitle: 'Ziur ez duzula saioa hasi nahi?',
    confirmText: 'Gonbidatu gisa berdin joka dezakezu, baina pertsonalizaziorik gabe: betiko itxura erabiliko da eta partida bakoitzean zure izena idatzi beharko duzu.',
    confirmGuest: 'Bai, jarraitu gonbidatu gisa',
    close: 'Itxi',
  },
} as const

/** Se muestra una vez por visita: al cerrarlo no vuelve hasta que se abre de nuevo la aplicación. */
const DISMISSED_KEY = 'card-games:login-prompt-dismissed'

export function loginPromptDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

function rememberDismissed() {
  try {
    window.sessionStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    // Sin almacenamiento volverá a salir en la siguiente pantalla de modo.
  }
}

type Props = {
  language: Language
  accountLink: { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void }
  onClose: () => void
}

/** Invitación a iniciar sesión en las pantallas de modo. Seguir como invitado pide confirmación. */
export function LoginPrompt({ language, accountLink, onClose }: Props) {
  const t = copy[language]
  const [confirming, setConfirming] = useState(false)
  const close = () => {
    rememberDismissed()
    onClose()
  }
  const signInLink = {
    ...accountLink,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      rememberDismissed()
      accountLink.onClick(event)
    },
  }
  return (
    <PokerModal title={confirming ? t.confirmTitle : t.title} closeLabel={t.close} onClose={() => setConfirming(true)}>
      <p className="poker-modal-text">{confirming ? t.confirmText : t.text}</p>
      <div className="poker-modal-actions login-prompt-actions">
        <a className="button primary" {...signInLink}>{t.signIn}</a>
        {confirming
          ? <button className="button secondary" type="button" onClick={close}>{t.confirmGuest}</button>
          : <button className="button secondary" type="button" onClick={() => setConfirming(true)}>{t.guest}</button>}
      </div>
    </PokerModal>
  )
}
