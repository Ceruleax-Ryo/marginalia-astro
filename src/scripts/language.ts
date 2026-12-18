import * as zh from '../locales/zh.mjs'
import { preference, resolveLanguage, type Preference } from '../languages'

// Keep article text, chapter titles and content filters independent from UI preferences.
const root = document.documentElement
const key =
  import.meta.env.BASE_URL === '/'
    ? 'marginalia:ui'
    : 'marginalia:' + import.meta.env.BASE_URL + ':ui'
const picker = document.querySelector<HTMLElement>('.language-picker')!
const trigger = picker.querySelector<HTMLButtonElement>('.language-trigger')!
const list = picker.querySelector<HTMLElement>('#uiLanguageList')!
const choices = [...list.querySelectorAll<HTMLButtonElement>('[data-language]')]
let mode: Preference = 'en'
export let en = true

function render(next: Preference) {
  mode = next
  const locale = resolveLanguage(mode, navigator.language)
  en = locale === 'en'
  // Site.astro repeats the first half of this swap in an inline script so a
  // saved Chinese preference paints before the bundle arrives. Keep in sync.
  root.dataset.ui = locale
  // Only explicitly marked interface strings participate in translation.
  root.lang = en ? 'en' : 'zh-CN'
  document.querySelectorAll<HTMLElement>('[data-zh]').forEach((node) => {
    node.dataset.en ??= node.textContent?.trim() ?? ''
    node.textContent = en ? node.dataset.en! : node.dataset.zh!
    if (node.hasAttribute('lang')) node.lang = root.lang
  })
  document.querySelectorAll<HTMLElement>('[data-label-zh]').forEach((node) => {
    node.dataset.labelEn ??= node.getAttribute('aria-label') ?? ''
    const label = en ? node.dataset.labelEn! : node.dataset.labelZh!
    node.setAttribute('aria-label', label)
    if (node.hasAttribute('title')) node.setAttribute('title', label)
    if (node instanceof HTMLInputElement && node.dataset.placeholderZh) {
      node.dataset.placeholderEn ??= node.placeholder
      node.placeholder = en ? node.dataset.placeholderEn : node.dataset.placeholderZh
    }
  })
  choices.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.language === mode))
  })
  list.querySelector('small')!.textContent =
    resolveLanguage('auto', navigator.language) === 'zh' ? 'ZH' : 'EN'
  const current = en ? 'English' : zh.chinese
  trigger.title = en ? 'Interface language · ' + current : zh.interfacePrefix + current
  trigger.setAttribute('aria-label', trigger.title)
  window.dispatchEvent(new Event('ui-change'))
}

function syncLanguage() {
  try {
    mode = preference(localStorage.getItem(key) ?? 'en')
  } catch {
    /* Keep the current choice in memory when storage is blocked. */
  }
  render(mode)
}

function openPicker() {
  list.hidden = false
  trigger.setAttribute('aria-expanded', 'true')
  choices.find((button) => button.dataset.language === mode)?.focus({ preventScroll: true })
}
function closePicker(restore = false) {
  if (list.hidden) return
  list.hidden = true
  trigger.setAttribute('aria-expanded', 'false')
  if (restore) trigger.focus({ preventScroll: true })
}
trigger.addEventListener('click', () => (list.hidden ? openPicker() : closePicker()))
choices.forEach((button) => {
  button.addEventListener('click', () => {
    const next = preference(button.dataset.language!)
    closePicker(true)
    try {
      localStorage.setItem(key, next)
    } catch {}
    render(next)
  })
})
picker.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !list.hidden) {
    event.stopPropagation()
    closePicker(true)
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  if (list.hidden) return openPicker()
  const i = choices.indexOf(document.activeElement as HTMLButtonElement)
  choices[(i + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length].focus()
})
for (const name of ['click', 'focusin']) {
  document.addEventListener(name, (event) => {
    if (!picker.contains(event.target as Node)) closePicker()
  })
}
window.addEventListener('languagechange', () => {
  if (mode === 'auto') render(mode)
})
window.addEventListener('storage', (event) => {
  if (event.key === key || event.key === null) syncLanguage()
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    closePicker()
    syncLanguage()
  }
})
syncLanguage()
