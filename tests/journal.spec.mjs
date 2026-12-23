import { test, expect } from '@playwright/test'

test('a missing nested URL keeps navigation and search under the project path', async ({
  page,
}) => {
  const response = await page.goto('old/notes/missing/')
  expect(response.status()).toBe(404)
  await expect(page.getByRole('heading', { name: /slipped into the margin/ })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Back to Contents' })).toHaveAttribute(
    'href',
    '/journal/contents/',
  )
  await expect(page.locator('.recent')).toHaveCount(2)
  await expect(page.locator('main a[href="/journal/contents/"]')).toHaveCount(1)
  await expect(page.locator('.recent').first()).toHaveAttribute('href', '/journal/zh/spacing/')
  await page.keyboard.press('/')
  await page.getByRole('searchbox').fill('needle')
  await expect(page.getByRole('dialog').getByRole('link')).toHaveAttribute(
    'href',
    '/journal/en/headings/',
  )
})

test('filters stay in sync between desktop and mobile views', async ({ page }) => {
  await page.goto('contents/')
  await page.getByRole('group', { name: 'Post language' }).getByText('English').click()
  await expect(page.locator('#count')).toHaveText('01')
  await expect(page.locator('.entry:visible')).toHaveAttribute('lang', 'en')
  await page.setViewportSize({ width: 320, height: 700 })
  const language = page.getByRole('combobox', { name: 'Post language' })
  await expect(language).toHaveValue('en')
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(language).toBeFocused()
  await expect(page.locator('.entry:visible')).toHaveCount(2)
  await page.getByRole('combobox', { name: 'Subject' }).selectOption({ label: 'Design' })
  await expect(page.locator('.entry:visible')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('#count')).toHaveText('01')
})

test('subjects link the index, article list and reader without exposing drafts', async ({
  page,
}) => {
  await page.goto('subjects/')
  await expect(page.locator('main h2')).toHaveText(['Design', 'Essay'])
  await page.getByRole('link', { name: /Design.*1 post/ }).click()
  await expect(page).toHaveURL(/\/journal\/subjects\/design\/$/)
  await expect(page.locator('header nav [aria-current="location"]')).toHaveText('Contents')
  await expect(page.locator('main nav [aria-current="location"]')).toHaveText('Subjects')
  await expect(page.locator('main .entry')).toHaveCount(1)
  await page.locator('main .entry').click()
  await expect(page.locator('.trail a')).toHaveAttribute('href', '/journal/subjects/design/')
  await expect(page.locator('link[type="application/rss+xml"]')).toHaveCount(2)
})

test('RSS discovery, language isolation and permanent links agree', async ({ page, request }) => {
  await page.goto('./')
  for (const [id, lang, slug] of [
    ['en', 'en', 'headings'],
    ['zh', 'zh-CN', 'spacing'],
  ]) {
    const path = '/journal/' + id + '/rss.xml'
    await expect(
      page.locator(`link[type="application/rss+xml"][hreflang="${lang}"]`),
    ).toHaveAttribute('href', path)
    const response = await request.get(path)
    expect(response.ok()).toBeTruthy()
    const xml = await response.text()
    if (id === 'en') {
      const root = await (await request.get('rss.xml')).text()
      expect(root).toBe(xml.replace('/journal/en/rss.xml', '/journal/rss.xml'))
    }
    const feed = await page.evaluate((source) => {
      const doc = new globalThis.DOMParser().parseFromString(source, 'application/xml')
      return {
        self: doc
          .getElementsByTagNameNS('http://www.w3.org/2005/Atom', 'link')[0]
          ?.getAttribute('href'),
        language: doc.querySelector('language')?.textContent,
        links: Array.from(doc.querySelectorAll('item link'), (node) => node.textContent),
        description: doc.querySelector('item description')?.textContent,
      }
    }, xml)
    expect(feed.self).toBe('https://example.org' + path)
    expect(feed.language).toBe(lang)
    expect(feed.links).toEqual([`https://example.org/journal/${id}/${slug}/`])
    expect(feed.description).toContain(id === 'en' ? 'unique needle' : 'A & B < C')
  }
})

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
  test('all browsing views and the home link work on mobile', async ({ page }) => {
    await page.goto('contents/')
    await expect(page.locator('header nav a')).toHaveText(['Contents', 'Saved', 'About'])
    await expect(page.locator('.tools')).toBeHidden()
    const views = page.getByRole('navigation', { name: 'Browse posts' })
    for (const name of ['Archive', 'Subjects', 'All posts']) {
      await views.getByText(name).click()
      await expect(views.locator('[aria-current="page"]')).toContainText(name)
    }
    await page.locator('header a.name').click()
    await expect(page).toHaveURL(/\/journal\/$/)
  })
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

test.describe('Chinese browser locale', () => {
  test.use({ locale: 'zh-CN' })
  test('first visit keeps the same navigation before and after module loading', async ({
    page,
  }) => {
    const gate = Promise.withResolvers()
    await page.route('**/*.js', async (route) => {
      await gate.promise
      await route.continue()
    })
    const nav = page.locator('header nav a')
    try {
      await page.goto('./', { waitUntil: 'commit' })
      await expect(nav).toHaveText(['目录', '收藏', '关于'])
      await expect(page.locator('html')).toHaveAttribute('data-ui', 'zh')
    } finally {
      gate.resolve()
    }
    await page.waitForLoadState('load')
    await expect(nav).toHaveText(['目录', '收藏', '关于'])
    await expect(page.locator('[data-language="auto"]')).toHaveAttribute('aria-pressed', 'true')
  })
  test('language changes persist across pages and auto restores the browser locale', async ({
    page,
  }) => {
    await page.goto('./')
    const html = page.locator('html')
    const picker = page.locator('.language-trigger')
    await expect(html).toHaveAttribute('lang', 'zh-CN')
    await picker.click()
    await page.locator('[data-language="zh"]').click()
    await page.goto('contents/')
    await expect(html).toHaveAttribute('lang', 'zh-CN')
    await picker.click()
    await page
      .locator('#uiLanguageList')
      .getByRole('button', { name: 'English', exact: true })
      .click()
    await expect(page.getByRole('link', { name: 'Contents', exact: true })).toBeVisible()
    await expect(page.locator('#count')).toHaveText('02')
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

test('paired articles share one fallback and identify their own language', async ({ page }) => {
  for (const [path, lang] of [
    ['en/headings/', 'en'],
    ['zh/spacing/', 'zh-CN'],
  ]) {
    await page.goto(path)
    const fallback = page.locator('link[hreflang="x-default"]')
    await expect(fallback).toHaveAttribute('href', 'https://example.org/journal/en/headings/')
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
    expect(data.url).toBe('https://example.org/journal/' + path)
    expect(data.inLanguage).toBe(lang)
  }
})

test('the first Tab lets readers skip the sidebar', async ({ page }) => {
  await page.goto('en/headings/')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to article' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.locator('article')).toBeFocused()
})

test('code uses the selected palette and prints in light colors', async ({ page }) => {
  await page.goto('zh/spacing/')
  const block = page.locator('pre.astro-code')
  const colors = () =>
    block
      .locator('span[style]')
      .evaluateAll((tokens) => [
        ...new Set(tokens.map((token) => globalThis.getComputedStyle(token).color)),
      ])
  await expect(block).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  const light = await colors()
  expect(light.length).toBeGreaterThanOrEqual(4)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(block).toHaveCSS('background-color', 'rgb(33, 40, 48)')
  const dark = await colors()
  expect(dark.length).toBeGreaterThanOrEqual(4)
  expect(dark).not.toEqual(light)
  await page.locator('[data-theme-choice="light"]').click()
  expect(await colors()).toEqual(light)
  await page.locator('[data-theme-choice="dark"]').click()
  expect(await colors()).toEqual(dark)
  await page.emulateMedia({ media: 'print' })
  await expect(block).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  expect(await colors()).toEqual(light)
})

test('repeated interactive figures use separate controls and SVG references', async ({ page }) => {
  await page.goto('zh/spacing/')
  const plots = page.locator('.attention')
  await plots.nth(1).locator('button').first().click()
  await expect(plots.locator('[aria-pressed="true"]')).toHaveText(['it', 'The'])
  for (const selector of ['.fold', '.dipole']) {
    const controls = page.locator(selector + ' button')
    await controls.nth(1).click()
    await expect(controls.first()).toHaveAttribute('aria-label', 'Play animation')
    await expect(controls.nth(1)).toHaveAttribute('aria-label', 'Pause animation')
  }
  const ids = await page
    .locator('.dipole [id]')
    .evaluateAll((nodes) => nodes.map((node) => node.id))
  expect(new Set(ids).size).toBe(ids.length)
})
