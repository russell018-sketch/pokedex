import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const backupFile = fileURLToPath(new URL('../fixtures/full-backup.json', import.meta.url))
const setData = {
  id: 'me06',
  name: 'Test Set',
  serie: { name: 'Mega Evolution' },
  cardCount: { official: 1, total: 1 },
  cards: [{ id: 'me06-1', localId: '1', name: 'Mega Rayquaza ex' }],
}
const cardData = {
  id: 'me06-1',
  localId: '1',
  name: 'Mega Rayquaza ex',
  rarity: 'Special illustration rare',
  category: 'Pokemon',
  dexId: [384],
  stage: 'Mega',
  regulationMark: 'J',
  set: { id: 'me06', name: 'Test Set', cardCount: { official: 1 } },
  image: null,
  variants: { normal: true },
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear())
  await page.route('https://api.tcgdex.net/v2/en/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname
    if (pathname.endsWith('/sets/me06')) return route.fulfill({ json: setData })
    if (pathname.endsWith('/cards/me06-1')) return route.fulfill({ json: cardData })
    return route.fulfill({ json: [] })
  })
  await page.route('https://images.pokemontcg.io/**', (route) => route.abort())
})

test('creates an empty deck when no name is entered', async ({ page }) => {
  await page.goto('/decks')
  const createButton = page.getByRole('button', { name: 'Create empty deck' })
  await expect(createButton).toBeEnabled()
  await createButton.click()
  await expect(page.getByRole('heading', { name: 'Deck 1', exact: true })).toBeVisible()
})

test('full backup import restores owned quantities, wishlist entries, and decks', async ({ page }) => {
  await page.goto('/collection')
  await page.locator('input[type="file"]').setInputFiles(backupFile)
  await expect(page.getByRole('status')).toContainText('1 owned cards, 1 wishlist entries, 1 decks.')
  const restored = await page.evaluate(() => ({
    owned: JSON.parse(localStorage.getItem('owned-cards')),
    wishlist: JSON.parse(localStorage.getItem('pokedex-wishlist')),
    decks: JSON.parse(localStorage.getItem('pokedex-decks')),
  }))
  expect(restored.owned['me06-1']).toBe(2)
  expect(restored.wishlist[0].id).toBe('me06-2')
  expect(restored.decks[0].name).toBe('Backup Deck')
})

test('set card grid appears while variant details load in the background', async ({ page }) => {
  await page.route('https://api.tcgdex.net/v2/en/cards/me06-1', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await route.fulfill({ json: cardData })
  })
  await page.goto('/sets/me06')
  await expect(page.getByRole('heading', { name: 'Test Set', exact: true })).toBeVisible()
  await expect(page.getByText('Cards are ready; loading foil and variant details…')).toBeVisible()
  await expect(page.getByText('Cards are ready; loading foil and variant details…')).toBeHidden()
})

test('owned copy controls increment and decrement a set card', async ({ page }) => {
  await page.goto('/sets/me06')
  await page.getByRole('button', { name: 'Add one copy' }).click()
  await expect(page.getByText('1 owned', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Add one copy' }).click()
  await expect(page.getByText('2 owned', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Remove one copy' }).click()
  await expect(page.getByText('1 owned', { exact: true })).toBeVisible()
  const owned = await page.evaluate(() => JSON.parse(localStorage.getItem('owned-cards')))
  expect(owned['me06-1']).toBe(1)
})
