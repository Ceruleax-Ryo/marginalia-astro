import { motion, rollNumber, selectionMarker } from './motion'

const groups = Array.from(document.querySelectorAll<HTMLDivElement>('.fgroup'), (group) => ({
  buttons: group.querySelectorAll('button'),
  mark: selectionMarker('filter-mark'),
}))
const rows = Array.from(document.querySelectorAll<HTMLElement>('#list .entry'))
const count = document.querySelector('#count')!
const none = document.querySelector<HTMLElement>('#none')!
const modes = document.querySelectorAll<HTMLButtonElement>('[data-mode]')
const language = document.querySelector<HTMLSelectElement>('#post-language')!
const topic = document.querySelector<HTMLSelectElement>('#post-topic')!
const reset = document.querySelector<HTMLButtonElement>('#reset-choice')!
const storageKey = 'marginalia:' + import.meta.env.BASE_URL + ':contents:filter'
let lang = '',
  cat = '',
  compact = false
function persist() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ lang, cat, compact }))
  } catch {}
}
function restore() {
  try {
    const s = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
    if (s) {
      lang =
        [...language.options].some((option) => option.value === s.lang) &&
        rows.some((row) => matchesLanguage(row, s.lang))
          ? s.lang
          : ''
      cat = rows.some((row) => row.dataset.category === s.cat) ? s.cat : ''
      compact = !!s.compact
    }
  } catch {}
}
const rowAnimations: Animation[] = []
function matchesLanguage(row: HTMLElement, value: string) {
  return value === 'both' ? row.hasAttribute('data-paired') : !value || row.lang === value
}
function updateChoices() {
  // Language is primary. Keep the topic if that combination exists.
  const available = new Set(
    rows.filter((row) => matchesLanguage(row, lang)).map((row) => row.dataset.category),
  )
  if (cat && !available.has(cat)) cat = ''
  for (const option of language.options) {
    option.disabled = !rows.some((row) => matchesLanguage(row, option.value))
  }
  for (const option of topic.options) {
    option.disabled = !!option.value && !available.has(option.value)
  }
  language.value = lang
  topic.value = cat
  language.classList.toggle('active', !!lang)
  topic.classList.toggle('active', !!cat)
  reset.hidden = !lang && !cat
  persist()
}
// The first row stays at the same top edge when only its padding changes.
const titles = rows.map((row) => row.querySelector('.info')!)
const positions = () =>
  rows.map((row, i) => (row.hidden ? null : titles[i].getBoundingClientRect().top))
function filter(animate = false) {
  updateChoices()
  const moving = animate && motion.matches
  const before = moving ? positions() : []
  rowAnimations.forEach((animation) => animation.cancel())
  rowAnimations.length = 0
  let shown = 0
  rows.forEach((row) => {
    row.hidden = !matchesLanguage(row, lang) || !!(cat && row.dataset.category !== cat)
    row.classList.toggle('compact', compact)
    if (!row.hidden) shown++
  })
  rollNumber(count, String(shown).padStart(2, '0'), moving)
  none.hidden = shown > 0
  groups.forEach(({ buttons, mark }, groupIndex) => {
    const select = groupIndex === 0 ? language : topic
    buttons.forEach((button, i) => {
      button.disabled = select.options[i].disabled
      const selected = button.dataset.lang === lang || button.dataset.cat === cat
      button.setAttribute('aria-pressed', String(selected))
      if (selected) mark(button, moving)
    })
  })
  modes.forEach((b) =>
    b.setAttribute('aria-pressed', String(compact === (b.dataset.mode === 'brief'))),
  )
  if (!moving) return
  let delay = 0
  positions().forEach((top, i) => {
    if (top === null || top > innerHeight || top === before[i]) return
    const start = before[i]
    const dy = start === null ? 12 : Math.min(32, Math.max(-32, start - top))
    const animation = rows[i].animate(
      [
        { translate: `0 ${dy}px`, opacity: start === null ? 0.15 : 0.68 },
        { translate: '0 0', opacity: 1 },
      ],
      { duration: 260, delay, fill: 'backwards', easing: 'cubic-bezier(.22,.72,.24,1)' },
    )
    rowAnimations.push(animation)
    delay = Math.min(delay + 22, 88)
  })
}
groups.forEach(({ buttons }) =>
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        if (b.getAttribute('aria-pressed') === 'true') return
        if ('lang' in b.dataset) lang = b.dataset.lang!
        else cat = b.dataset.cat!
        filter(true)
      }),
  ),
)
modes.forEach(
  (b) =>
    (b.onclick = () => {
      if (b.getAttribute('aria-pressed') === 'true') return
      compact = b.dataset.mode === 'brief'
      filter(true)
    }),
)
function refresh() {
  restore()
  filter()
}
language.addEventListener('change', () => {
  lang = language.value
  filter(true)
})
topic.addEventListener('change', () => {
  cat = topic.value
  filter(true)
})
function clearFilters() {
  lang = cat = ''
  filter(true)
  const target = language.getClientRects().length ? language : groups[0].buttons[0]
  target.focus({ preventScroll: true })
}
reset.addEventListener('click', clearFilters)
document.querySelector('#clear-filters')?.addEventListener('click', clearFilters)
refresh()
// Translated labels replace their child nodes.
window.addEventListener('ui-change', () => filter())
window.addEventListener('pageshow', (event) => {
  if (event.persisted) refresh()
})
export {}
