export type Route =
  | { name: 'home' }
  | { name: 'physical-games' }
  | { name: 'physical' }
  | { name: 'physical-poker' }
  | { name: 'physical-poker-table' }
  | { name: 'physical-counter' }
  | { name: 'physical-poker-room' }
  | { name: 'digital-games' }
  | { name: 'digital' }
  | { name: 'digital-poker' }
  | { name: 'digital-ratscrew' }
  | { name: 'ratscrew-local' }
  | { name: 'chinchon-local' }
  | { name: 'brisca-local' }
  | { name: 'physical-brisca' }
  | { name: 'learn-brisca' }
  | { name: 'poker-local' }
  | { name: 'room'; code: string }
  | { name: 'account' }
  | { name: 'settings' }
  | { name: 'local-games' }
  | { name: 'learn' }
  | { name: 'learn-chinchon' }
  | { name: 'learn-poker' }
  | { name: 'learn-ratscrew' }
  | { name: 'learn-gallery' }

type StaticRouteName = Exclude<Route['name'], 'room'>

const STATIC_PATHS: Record<StaticRouteName, string> = {
  home: '',
  'physical-games': 'fisico',
  physical: 'fisico/chinchon',
  'physical-poker': 'fisico/poker',
  'physical-poker-table': 'fisico/poker/mesa',
  'physical-counter': 'fisico/contador',
  'physical-poker-room': 'fisico/poker/sala',
  'digital-games': 'digital',
  digital: 'digital/chinchon',
  'digital-poker': 'digital/poker',
  'digital-ratscrew': 'digital/ratscrew',
  'ratscrew-local': 'dispositivo/ratscrew',
  'chinchon-local': 'dispositivo/chinchon',
  'brisca-local': 'dispositivo/brisca',
  'physical-brisca': 'fisico/brisca',
  'learn-brisca': 'aprender/brisca',
  'poker-local': 'dispositivo/poker',
  account: 'cuenta',
  settings: 'ajustes',
  'local-games': 'dispositivo',
  learn: 'aprender',
  'learn-chinchon': 'aprender/chinchon',
  'learn-poker': 'aprender/poker',
  'learn-ratscrew': 'aprender/ratscrew',
  'learn-gallery': 'aprender/cartas',
}

const ROOM_PREFIX = 'sala/'
const ROOM_CODE = /^[A-Za-z0-9]{4,8}$/

function trimSlashes(value: string): string {
  return value.replace(/^\/+|\/+$/g, '')
}

/** Ruta de la aplicación para una URL, o `null` si no corresponde a ninguna pantalla. */
export function parseRoute(pathname: string, base: string): Route | null {
  const cleanBase = trimSlashes(base)
  let path = trimSlashes(pathname)
  if (cleanBase) {
    if (path === cleanBase) path = ''
    else if (path.startsWith(`${cleanBase}/`)) path = path.slice(cleanBase.length + 1)
    else return null
  }
  path = trimSlashes(path).toLowerCase()
  const staticName = (Object.keys(STATIC_PATHS) as StaticRouteName[]).find((name) => STATIC_PATHS[name] === path)
  if (staticName) return { name: staticName }
  if (path.startsWith(ROOM_PREFIX)) {
    const code = path.slice(ROOM_PREFIX.length)
    if (ROOM_CODE.test(code)) return { name: 'room', code: code.toUpperCase() }
  }
  return null
}

export function routePath(route: Route, base: string): string {
  const cleanBase = trimSlashes(base)
  const path = route.name === 'room' ? `${ROOM_PREFIX}${route.code}` : STATIC_PATHS[route.name]
  return `/${[cleanBase, path].filter(Boolean).join('/')}`
}

export function sameRoute(first: Route, second: Route): boolean {
  return first.name === second.name && (first.name !== 'room' || second.name !== 'room' || first.code === second.code)
}
