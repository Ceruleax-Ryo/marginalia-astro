import { test, expect } from '@playwright/test'

test('common headings keep their anchors and search still opens', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('en/headings/')
  for (const id of ['find', 'results', 'search', 'top', 'shelf', 'save', 'query']) {
    await expect(page.locator('#' + id)).toHaveCount(1)
    await expect(page.locator('h2#' + id)).toBeVisible()
  }
  await page.getByRole('link', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/#search$/)
  await page.getByRole('button', { name: 'Search posts' }).filter({ visible: true }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('searchbox').fill('needle')
  await expect(dialog.getByRole('link')).toContainText('Working with search')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await page.keyboard.press('/')
  await expect(dialog).toBeVisible()
  expect(errors).toEqual([])
})

test('bookmark, footnote and mobile sidebar work together', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('en/headings/')
  await page.getByRole('button', { name: 'Open sidebar' }).click()
  await page.getByRole('link', { name: 'Find', exact: true }).click()
  await expect(page).toHaveURL(/#find$/)
  await page.locator('a[data-footnote-ref]').click()
  await expect(page.getByRole('dialog')).toContainText('Extra detail')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Bookmark', exact: true }).click()
  await page.goto('saved/')
  await expect(page.getByRole('link', { name: /Working with search/ })).toBeVisible()
})

test('each MDX slider updates only its own diagram', async ({ page }) => {
  await page.goto('zh/spacing/')
  const sliders = page.getByRole('slider')
  await expect(sliders).toHaveCount(2)
  await sliders.nth(1).press('ArrowRight')
  await expect(page.locator('figure output')).toHaveText(['2 px', '3 px'])
})

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
  test('mobile chapter links navigate to the correct headings', async ({ page }) => {
    await page.goto('en/headings/')
    await page.getByText('On this page', { exact: true }).click()
    await page.getByRole('link', { name: 'Results', exact: true }).click()
    await expect(page).toHaveURL(/#results$/)
    await expect(page.locator('h2#results')).toBeInViewport()
  })
})
