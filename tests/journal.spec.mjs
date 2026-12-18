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

test('the cover respects reduced motion and remembers a manual pause', async ({ page }) => {
  await page.goto('./')
  const field = page.getByRole('img', { name: /magnetic field lines/ })
  await expect(field).toBeVisible()
  const pulse = field.locator('.pulse').first()
  await expect(pulse).toHaveCSS('animation-play-state', 'paused')
  await page.getByRole('button', { name: 'Play animation' }).click()
  await expect(pulse).toHaveCSS('animation-play-state', 'running')
  const offset = () => pulse.evaluate((node) => globalThis.getComputedStyle(node).strokeDashoffset)
  const start = await offset()
  await expect.poll(offset).not.toBe(start)
  await page.getByRole('button', { name: 'Pause animation' }).click()
  await expect(pulse).toHaveCSS('animation-play-state', 'paused')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible()
  await expect(pulse).toHaveCSS('animation-play-state', 'paused')
})

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
  test('the cover renders a static field without playback controls', async ({ page }) => {
    await page.goto('./')
    const field = page.getByRole('img', { name: /magnetic field lines/ })
    await expect(field).toBeVisible()
    await expect(field.locator('.pulse').first()).toHaveCSS('animation-play-state', 'paused')
    await expect(page.locator('figcaption button')).toBeHidden()
  })
  test('mobile chapter links navigate to the correct headings', async ({ page }) => {
    await page.goto('en/headings/')
    await page.locator('details').getByText('On this page', { exact: true }).click()
    await page.getByRole('link', { name: 'Results', exact: true }).click()
    await expect(page).toHaveURL(/#results$/)
    await expect(page.locator('h2#results')).toBeInViewport()
  })
})

test.describe('English defaults', () => {
  test.use({ locale: 'zh-CN' })
  test('language changes are explicit and persist across pages', async ({ page }) => {
    await page.goto('./')
    const html = page.locator('html')
    const picker = page.locator('.language-trigger')
    await expect(html).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('link', { name: 'Contents', exact: true })).toBeVisible()
    await picker.click()
    await page.getByRole('button', { name: 'Chinese', exact: true }).click()
    await expect(html).toHaveAttribute('lang', 'zh-CN')
    await expect(page.locator('nav a').first()).not.toHaveText('Home')
    await page.goto('contents/')
    await expect(html).toHaveAttribute('lang', 'zh-CN')
    await picker.click()
    await page
      .locator('#uiLanguageList')
      .getByRole('button', { name: 'English', exact: true })
      .click()
    await expect(page.getByRole('link', { name: 'Home', exact: true })).toBeVisible()
    await page.reload()
    await expect(html).toHaveAttribute('lang', 'en')
    await picker.click()
    await page.locator('[data-language="auto"]').click()
    await page.reload()
    await expect(html).toHaveAttribute('lang', 'zh-CN')
  })
  test('static pages render in English before scripts run', async ({ request }) => {
    for (const [path, title] of [
      ['contents/', 'Contents'],
      ['archive/', 'Archive'],
      ['saved/', 'Saved'],
      ['about/', 'About'],
    ]) {
      const response = await request.get(path)
      expect(response.ok()).toBeTruthy()
      const markup = await response.text()
      expect(markup).toContain('<html lang="en"')
      expect(markup).toContain('>' + title + ' · ')
    }
  })
})
