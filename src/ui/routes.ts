/** Pantallas sin parámetros. */
export type StaticRouteName =
  | 'home'
  | 'physical-games'
  | 'physical'
  | 'physical-poker'
  | 'physical-poker-table'
  | 'physical-counter'
  | 'physical-poker-room'
  | 'digital-games'
  | 'digital'
  | 'digital-poker'
  | 'digital-ratscrew'
  | 'ratscrew-local'
  | 'chinchon-local'
  | 'brisca-local'
  | 'digital-brisca'
  | 'physical-brisca'
  | 'learn-brisca'
  | 'escoba-local'
  | 'physical-escoba'
  | 'learn-escoba'
  | 'digital-escoba'
  | 'tute-local'
  | 'physical-tute'
  | 'learn-tute'
  | 'digital-tute'
  | 'cinquillo-local'
  | 'physical-cinquillo'
  | 'learn-cinquillo'
  | 'digital-cinquillo'
  | 'sieteymedio-local'
  | 'physical-sieteymedio'
  | 'learn-sieteymedio'
  | 'digital-sieteymedio'
  | 'mus-local'
  | 'digital-mus'
  | 'blackjack-local'
  | 'ocho-local'
  | 'hearts-local'
  | 'spades-local'
  | 'gin-local'
  | 'klondike-local'
  | 'physical-blackjack'
  | 'physical-ocho'
  | 'physical-hearts'
  | 'physical-spades'
  | 'physical-gin'
  | 'physical-klondike'
  | 'learn-blackjack'
  | 'learn-ocho'
  | 'learn-hearts'
  | 'learn-spades'
  | 'learn-gin'
  | 'learn-klondike'
  | 'digital-blackjack'
  | 'digital-ocho'
  | 'digital-hearts'
  | 'digital-spades'
  | 'digital-gin'
  | 'digital-klondike'
  | 'physical-mus'
  | 'learn-mus'
  | 'poker-local'
  | 'account'
  | 'settings'
  | 'local-games'
  | 'learn'
  | 'learn-chinchon'
  | 'learn-poker'
  | 'learn-ratscrew'
  | 'learn-gallery'

export type Route = { name: StaticRouteName } | { name: 'room'; code: string }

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
  'digital-brisca': 'digital/brisca',
  'physical-brisca': 'fisico/brisca',
  'learn-brisca': 'aprender/brisca',
  'escoba-local': 'dispositivo/escoba',
  'physical-escoba': 'fisico/escoba',
  'learn-escoba': 'aprender/escoba',
  'digital-escoba': 'digital/escoba',
  'tute-local': 'dispositivo/tute',
  'physical-tute': 'fisico/tute',
  'learn-tute': 'aprender/tute',
  'digital-tute': 'digital/tute',
  'cinquillo-local': 'dispositivo/cinquillo',
  'physical-cinquillo': 'fisico/cinquillo',
  'learn-cinquillo': 'aprender/cinquillo',
  'digital-cinquillo': 'digital/cinquillo',
  'sieteymedio-local': 'dispositivo/siete-y-medio',
  'physical-sieteymedio': 'fisico/siete-y-medio',
  'learn-sieteymedio': 'aprender/siete-y-medio',
  'digital-sieteymedio': 'digital/siete-y-medio',
  'mus-local': 'dispositivo/mus',
  'digital-mus': 'digital/mus',
  'blackjack-local': 'dispositivo/blackjack',
  'ocho-local': 'dispositivo/ocho-loco',
  'hearts-local': 'dispositivo/corazones',
  'spades-local': 'dispositivo/picas',
  'gin-local': 'dispositivo/gin-rummy',
  'klondike-local': 'dispositivo/klondike',
  'physical-blackjack': 'fisico/blackjack',
  'physical-ocho': 'fisico/ocho-loco',
  'physical-hearts': 'fisico/corazones',
  'physical-spades': 'fisico/picas',
  'physical-gin': 'fisico/gin-rummy',
  'physical-klondike': 'fisico/klondike',
  'learn-blackjack': 'aprender/blackjack',
  'learn-ocho': 'aprender/ocho-loco',
  'learn-hearts': 'aprender/corazones',
  'learn-spades': 'aprender/picas',
  'learn-gin': 'aprender/gin-rummy',
  'learn-klondike': 'aprender/klondike',
  'digital-blackjack': 'digital/blackjack',
  'digital-ocho': 'digital/ocho-loco',
  'digital-hearts': 'digital/corazones',
  'digital-spades': 'digital/picas',
  'digital-gin': 'digital/gin-rummy',
  'digital-klondike': 'digital/klondike',
  'physical-mus': 'fisico/mus',
  'learn-mus': 'aprender/mus',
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
