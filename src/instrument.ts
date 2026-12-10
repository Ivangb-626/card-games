import * as Sentry from '@sentry/react'

// Monitorización de errores (decisión del 2026-12-09, Fase 27). Solo se activa si hay `VITE_SENTRY_DSN`; sin él, la
// aplicación funciona igual. No se envían datos personales (es el valor por defecto) y no se activan Session Replay
// ni el widget de comentarios: la aplicación admite invitados y nombres de jugador.
const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined

if (dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_RELEASE as string | undefined,
    integrations: [Sentry.browserTracingIntegration()],
    // En desarrollo se muestrean todas las trazas para verlas; en producción, una de cada diez.
    tracesSampleRate: import.meta.env.DEV ? 1.0 : 0.1,
    tracePropagationTargets: [/^\//],
    // Ruido de extensiones del navegador (bloqueadores de anuncios, gestores de contraseñas…), no de Naipza.
    denyUrls: [/^chrome-extension:\/\//, /^moz-extension:\/\//, /^safari-extension:\/\//, /^extension:\/\//],
    ignoreErrors: [
      'ResizeObserver loop',
      'Non-Error promise rejection captured',
      // Scripts inyectados por bots/escáneres externos (HeadlessChrome) que comprueban sourcemaps, no de Naipza.
      "Cannot read properties of null (reading 'sourcemapCheck')",
    ],
  })
}

export { Sentry }
