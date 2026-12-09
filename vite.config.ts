import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { sentryVitePlugin } from '@sentry/vite-plugin'

/** GitHub Pages no reescribe rutas: su 404.html sirve la aplicación para las URL de cada pantalla. */
function pagesSpaFallback(): Plugin {
  return {
    name: 'pages-spa-fallback',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html']
      if (index?.type === 'asset') this.emitFile({ type: 'asset', fileName: '404.html', source: index.source })
    },
  }
}

// Con SENTRY_AUTH_TOKEN (solo en el despliegue de producción) se crea la versión en Sentry, se suben los source maps y se
// borran del resultado para que no se publiquen. Sin él, la compilación es la de siempre.
const sentryToken = process.env.SENTRY_AUTH_TOKEN

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/card-games/' : '/',
  build: { sourcemap: sentryToken ? 'hidden' : false },
  plugins: [
    react(),
    ...(mode === 'pages' ? [pagesSpaFallback()] : []),
    ...(sentryToken
      ? [sentryVitePlugin({
          authToken: sentryToken,
          org: process.env.SENTRY_ORG,
          project: process.env.SENTRY_PROJECT,
          release: { name: process.env.VITE_RELEASE, deploy: { env: 'production' } },
          sourcemaps: { filesToDeleteAfterUpload: ['dist/**/*.map'] },
          telemetry: false,
        })]
      : []),
  ],
}))
