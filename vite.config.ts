import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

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

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/card-games/' : '/',
  plugins: [react(), ...(mode === 'pages' ? [pagesSpaFallback()] : [])],
}))
