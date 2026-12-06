// Service worker de Card Games: permite abrir la aplicación sin conexión (sobre todo el modo físico).
// Las páginas van primero a la red y, sin conexión, usan la copia guardada. Los archivos con hash de la build
// (JS, CSS, fuentes) se sirven desde la caché y se guardan la primera vez que se piden.
// Supabase y otros orígenes nunca se guardan: las salas digitales siempre necesitan conexión.
const CACHE = 'card-games-v1'
const SCOPE = self.registration.scope
const SHELL = [SCOPE, `${SCOPE}manifest.webmanifest`, `${SCOPE}icon.svg`]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const sameOrigin = url.origin === self.location.origin
  const isFont = url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com'
  if (!sameOrigin && !isFont) return

  // Navegación: red primero; sin conexión, la aplicación guardada (es una SPA, todas las rutas usan index.html).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(SCOPE, copy))
          return response
        })
        .catch(() => caches.match(SCOPE).then((cached) => cached || Response.error())),
    )
    return
  }

  // Archivos: de la caché si están; si no, de la red y se guardan para la próxima vez.
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok || response.type === 'opaque') {
        const copy = response.clone()
        caches.open(CACHE).then((cache) => cache.put(request, copy))
      }
      return response
    })),
  )
})
