import * as Sentry from '@sentry/react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { clearSavedDigitalRoom } from '../infrastructure/storage/digitalRoomStorage'
import { isLanguage } from './language'

type State = { error: Error | null }

const copy = {
  es: {
    title: 'Algo ha fallado',
    text: 'La pantalla no se ha podido mostrar. Si estabas en una sala, puedes salir de ella y volver al inicio.',
    detail: 'Detalle del error',
    retry: 'Reintentar',
    home: 'Salir de la sala y volver al inicio',
  },
  en: {
    title: 'Something went wrong',
    text: 'This screen could not be shown. If you were in a room, you can leave it and go back to the start.',
    detail: 'Error details',
    retry: 'Try again',
    home: 'Leave the room and go back to the start',
  },
  it: {
    title: 'Qualcosa è andato storto',
    text: 'Non è stato possibile mostrare questa schermata. Se eri in una stanza, puoi uscire e tornare all’inizio.',
    detail: 'Dettagli dell’errore',
    retry: 'Riprova',
    home: 'Esci dalla stanza e torna all’inizio',
  },
  eu: {
    title: 'Zerbaitek huts egin du',
    text: 'Ezin izan da pantaila hau erakutsi. Gela batean bazeunden, irten eta hasierara itzul zaitezke.',
    detail: 'Errorearen xehetasunak',
    retry: 'Saiatu berriro',
    home: 'Irten gelatik eta itzuli hasierara',
  },
}

/**
 * Si una pantalla falla al pintarse, muestra el error en lugar de dejar la página en blanco y permite salir de la
 * sala guardada, que es lo que se recupera al recargar.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Naipza]', error, info.componentStack)
    Sentry.captureException(error, { contexts: { react: { componentStack: info.componentStack } } })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const lang = document.documentElement.lang
    const t = copy[isLanguage(lang) ? lang : 'es']
    return (
      <div className="app-shell">
        <main>
          <section className="physical-panel error-panel" role="alert">
            <h1>{t.title}</h1>
            <p>{t.text}</p>
            <details>
              <summary>{t.detail}</summary>
              <pre>{error.message}</pre>
            </details>
            <div className="poker-action-buttons">
              <button className="button primary" type="button" onClick={() => this.setState({ error: null })}>{t.retry}</button>
              <button
                className="button secondary"
                type="button"
                onClick={() => {
                  clearSavedDigitalRoom()
                  window.location.assign(import.meta.env.BASE_URL)
                }}
              >{t.home}</button>
            </div>
          </section>
        </main>
      </div>
    )
  }
}
