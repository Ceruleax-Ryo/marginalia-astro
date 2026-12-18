import * as zh from '../locales/zh.mjs'
import { en } from './language'
import { motion } from './motion'
const key = 'marginalia:theme'
const scheme = matchMedia('(prefers-color-scheme: dark)')
const root = document.documentElement
const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
const header = document.querySelector<HTMLButtonElement>('#uiTheme')
const choices = document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]')
type Mode = 'system' | 'light' | 'dark'
const next: Record<Mode, Mode> = { system: 'light', light: 'dark', dark: 'system' }

function readMode(): Mode {
  try {
    const saved = localStorage.getItem(key)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {}
  return 'system'
}

let mode = readMode()
function applyTheme() {
  if (mode === 'system') delete root.dataset.theme
  else root.dataset.theme = mode
  const dark = mode === 'dark' || (mode === 'system' && scheme.matches)
  if (meta) meta.content = dark ? '#15171b' : '#fafaf9'
  const labels = en
    ? { system: 'System', light: 'Light', dark: 'Dark' }
    : { system: zh.system, light: zh.light, dark: zh.dark }
  const label = en
    ? 'Theme: ' + labels[mode] + '. Switch to ' + labels[next[mode]]
    : zh.themePrefix + labels[mode] + zh.switchTo + labels[next[mode]]
  if (header) {
    header.title = label
    header.setAttribute('aria-label', label)
  }
  window.dispatchEvent(new Event('theme-change'))
  choices.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === mode)),
  )
}

function setTheme(selection: Mode, button: HTMLButtonElement) {
  if (selection === mode) return
  const previous = mode
  mode = selection
  try {
    if (mode === 'system') localStorage.removeItem(key)
    else localStorage.setItem(key, mode)
  } catch {
    /* Keep the current selection for this page if storage is blocked. */
  }
  const isDark = (choice: Mode) => choice === 'dark' || (choice === 'system' && scheme.matches)
  if (
    !motion.matches ||
    !document.startViewTransition ||
    isDark(previous) === isDark(mode) ||
    root.hasAttribute('data-switching')
  )
    return applyTheme()

  const bounds = button.getBoundingClientRect()
  const x = bounds.left + bounds.width / 2
  const y = bounds.top + bounds.height / 2
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  root.style.setProperty('--origin', `${x}px ${y}px`)
  root.style.setProperty('--radius', `${Math.ceil(radius)}px`)
  root.setAttribute('data-switching', '')
  const transition = document.startViewTransition(applyTheme)
  transition.finished.finally(() => {
    root.removeAttribute('data-switching')
    root.style.removeProperty('--origin')
    root.style.removeProperty('--radius')
  })
}
header?.addEventListener('click', () => setTheme(next[mode], header))
choices.forEach((button) =>
  button.addEventListener('click', () => setTheme(button.dataset.themeChoice as Mode, button)),
)
window.addEventListener('ui-change', applyTheme)
scheme.addEventListener('change', applyTheme)
function syncTheme() {
  mode = readMode()
  applyTheme()
}
window.addEventListener('storage', (event) => {
  if (event.key === key || event.key === null) syncTheme()
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted) syncTheme()
})
applyTheme()
