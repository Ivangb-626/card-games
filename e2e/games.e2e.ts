import { expect, test, type Page } from '@playwright/test'

/** Errores de consola y de página durante la prueba: ninguno debería aparecer. */
function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error' && !/favicon|supabase|Failed to load resource/i.test(message.text())) errors.push(message.text()) })
  return errors
}

const LOCAL_GAMES: { name: string; path: string; table: RegExp }[] = [
  { name: 'Ocho loco', path: '/dispositivo/ocho-loco', table: /Ocho loco/ },
  { name: 'Corazones', path: '/dispositivo/corazones', table: /Corazones/ },
  { name: 'Picas', path: '/dispositivo/picas', table: /Picas/ },
  { name: 'Gin Rummy', path: '/dispositivo/gin-rummy', table: /Gin Rummy/ },
  { name: 'Mus', path: '/dispositivo/mus', table: /Mus/ },
]

test('la portada se llama Naipza', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await expect(page).toHaveTitle(/Naipza/)
  expect(errors).toEqual([])
})

for (const game of LOCAL_GAMES) {
  test(`${game.name}: Todo en uno empieza con bots y se ve la mesa`, async ({ page }, info) => {
    const errors = watchErrors(page)
    await page.goto(game.path)
    await page.locator('.rs-start').click()
    await expect(page.locator('.brisca-table')).toBeVisible()
    await expect(page.locator('.brisca-table h1')).toBeVisible()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `e2e/results/${info.title.replace(/[^a-z0-9]+/gi, '-')}.png` })
    expect(errors).toEqual([])
  })
}

test('Solitario Klondike: se elige el robo, se roba del mazo y se deshace', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/dispositivo/klondike')
  await page.locator('.rs-start').click()
  await expect(page.locator('.kl-board')).toBeVisible()
  await expect(page.locator('.kl-column')).toHaveCount(7)
  await page.locator('.kl-top button').first().click()
  await expect(page.locator('.kl-waste button')).toHaveCount(1)
  await page.screenshot({ path: 'e2e/results/klondike.png' })
  await page.getByRole('button', { name: /Deshacer|Undo/ }).click()
  await expect(page.locator('.kl-waste button')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Contadores: los marcadores nuevos se abren', async ({ page }) => {
  const errors = watchErrors(page)
  for (const path of ['/fisico/ocho-loco', '/fisico/corazones', '/fisico/picas', '/fisico/gin-rummy', '/fisico/klondike']) {
    await page.goto(path)
    await expect(page.locator('.counter-panel')).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('Aprender: las lecciones y la partida de prueba de los juegos nuevos se abren', async ({ page }) => {
  const errors = watchErrors(page)
  for (const path of ['/aprender/ocho-loco', '/aprender/corazones', '/aprender/picas', '/aprender/gin-rummy', '/aprender/klondike', '/aprender/mus']) {
    await page.goto(path)
    await expect(page.locator('.learn-panel')).toBeVisible()
    await expect(page.locator('.learn-lesson').first()).toBeVisible()
  }
  expect(errors).toEqual([])
})
