import * as zh from '../locales/zh.mjs'
import { en } from './language'
import { motion } from './motion'
const el = (id: string) => document.getElementById(id)!
const bar = document.querySelector<HTMLElement>('.readerbar')!
export const rail = el('uiReaderRail')
const toggle = bar.querySelector<HTMLButtonElement>('.open-rail')!
export const narrow = matchMedia('(width < 1160px)')
const fold = el('uiFoldRail')
const root = document.documentElement
function syncFold() {
  const compact = root.dataset.rail === 'compact'
  fold.setAttribute('aria-expanded', String(!compact))
  fold.title = compact
    ? en
      ? 'Expand sidebar'
      : zh.expandSidebar
    : en
      ? 'Collapse sidebar'
      : zh.collapseSidebar
  fold.setAttribute('aria-label', fold.title)
}
fold.addEventListener('click', () => {
  const animate = motion.matches
  const before = fold.getBoundingClientRect()
  const start = rail.getBoundingClientRect().width
  if (root.dataset.rail === 'compact') delete root.dataset.rail
  else root.dataset.rail = 'compact'
  try {
    localStorage.setItem('marginalia:rail', root.dataset.rail || 'full')
  } catch {}
  syncFold()
  if (animate) {
    const timing = { duration: 230, easing: 'cubic-bezier(.2,.8,.25,1)' }
    const after = fold.getBoundingClientRect()
    fold.animate(
      [
        { translate: before.x - after.x + 'px ' + (before.y - after.y) + 'px' },
        { translate: '0px' },
      ],
      timing,
    )
    const offset = start > rail.offsetWidth ? 10 : -10
    for (const part of rail.querySelectorAll(':scope > :not(.rail-top), .rail-home')) {
      part.animate(
        [
          { opacity: 0.35, translate: offset + 'px' },
          { opacity: 1, translate: '0px' },
        ],
        timing,
      )
    }
  }
})
window.addEventListener('ui-change', syncFold)
syncFold()
rail.inert = narrow.matches
export function closeSidebar(restore = false) {
  if (toggle.getAttribute('aria-expanded') !== 'true') return
  toggle.setAttribute('aria-expanded', 'false')
  rail.inert = narrow.matches
  if (restore) toggle.focus({ preventScroll: true })
}
toggle.addEventListener('click', (event) => {
  if (toggle.getAttribute('aria-expanded') === 'true') return closeSidebar()
  rail.inert = false
  toggle.setAttribute('aria-expanded', 'true')
  const active = rail.querySelector<HTMLElement>('.active')
  if (active && active.offsetTop > rail.clientHeight - 40)
    rail.scrollTop = active.offsetTop - rail.clientHeight / 2
  else rail.scrollTop = 0
  if (event.detail === 0) (active ?? rail.querySelector('a'))?.focus({ preventScroll: true })
})
narrow.addEventListener('change', () => {
  closeSidebar()
  rail.inert = narrow.matches
})
document.addEventListener('click', (event) => {
  const item = event.target as Element
  if (!item.closest('#uiReaderRail,.open-rail') || item.closest('#uiReaderRail a,.copy,#uiLocate'))
    closeSidebar()
})
document.addEventListener('focusin', (event) => {
  if (event.target !== toggle && !rail.contains(event.target as Node)) closeSidebar()
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSidebar(true)
  if (event.key === '/') closeSidebar()
})
