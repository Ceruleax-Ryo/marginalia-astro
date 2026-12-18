import * as zh from '../locales/zh.mjs'
import { en } from './language'
import { motion, rollNumber, selectionMarker } from './motion'
import { rail, narrow, closeSidebar } from './reader-sidebar'
import './footnotes'
const el = (id: string) => document.getElementById(id)!
const englishArticle = document.querySelector('article')?.lang === 'en'
const bar = document.querySelector<HTMLElement>('.readerbar')!
const chapters = Array.from(document.querySelectorAll<HTMLAnchorElement>('#uiChapbox a')).flatMap(
  (link) => {
    const section = document.getElementById(decodeURIComponent(link.hash.slice(1)))
    return section ? [{ link, section }] : []
  },
)
const progress = el('uiBarline')
const markChapter = selectionMarker('chapter-mark')
const pin = el('uiPin')
const compact = bar.querySelector<HTMLElement>('.progress-value')!
let lastPercent = -1
let lastChapter = -1
let frame = 0
function track() {
  frame = 0
  const end = document.documentElement.scrollHeight - document.documentElement.clientHeight
  const bottom = end <= 1 || scrollY >= end - 1
  const fraction = bottom ? 1 : Math.max(0, scrollY / end)
  const percent = bottom ? 100 : Math.floor(fraction * 100)
  const line = Math.max(bar.offsetHeight + 12, innerHeight * 0.3)
  // Headings follow document order. Only measure the ones needed to locate the reading line.
  let active = bottom && end > 1 ? chapters.length - 1 : 0
  let high = chapters.length
  while (active + 1 < high) {
    const mid = Math.floor((active + high) / 2)
    if (chapters[mid].section.getBoundingClientRect().top <= line) active = mid
    else high = mid
  }
  if (active !== lastChapter) {
    const previous = chapters[lastChapter]?.link
    previous?.classList.remove('active')
    previous?.removeAttribute('aria-current')
    const current = chapters[active]?.link
    current?.classList.add('active')
    current?.setAttribute('aria-current', 'location')
    if (current) markChapter(current, !narrow.matches)
    if (!narrow.matches && current && lastChapter !== -1) {
      const top = current.getBoundingClientRect().top - rail.getBoundingClientRect().top
      if (top < 0 || top + current.offsetHeight > rail.clientHeight)
        rail.scrollTop += top - rail.clientHeight / 2
    }
    lastChapter = active
  }
  bar.classList.toggle('scrolled', scrollY > 1)
  progress.style.transform = 'scaleX(' + fraction + ')'
  pin.style.top = fraction * 100 + '%'
  if (lastPercent !== percent) {
    compact.textContent = pin.textContent = percent + '%'
    progress.setAttribute('aria-valuenow', String(percent))
    lastPercent = percent
  }
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(track)
}
addEventListener('scroll', schedule, { passive: true })
addEventListener('resize', schedule)
addEventListener('pageshow', schedule)
new ResizeObserver(schedule).observe(document.body)
document.fonts.ready.then(schedule)

const setting = 'marginalia:' + import.meta.env.BASE_URL + ':text-size'
const article = document.querySelector('article')!
const smaller = el('uiMinus') as HTMLButtonElement
const larger = el('uiPlus') as HTMLButtonElement
let size = 16
function resize(delta: number) {
  size = Math.max(14, Math.min(21, size + delta))
  article.style.setProperty('--size', size + 'px')
  rollNumber(el('uiFontValue'), String(size + (englishArticle ? 2 : 0)) + 'px', delta !== 0)
  smaller.disabled = size === 14
  larger.disabled = size === 21
  if (delta)
    try {
      localStorage.setItem(setting, String(size))
    } catch {
      /* private browsing */
    }
  schedule()
}
function restore() {
  try {
    const stored = Number(localStorage.getItem(setting))
    if (Number.isInteger(stored) && stored >= 14 && stored <= 21) size = stored
  } catch {
    /* storage disabled */
  }
  resize(0)
}
smaller.onclick = () => resize(-1)
larger.onclick = () => resize(1)
restore()
addEventListener('pageshow', restore)
track()
document.querySelectorAll('.print').forEach((b) =>
  b.addEventListener('click', () => {
    closeSidebar()
    window.print()
  }),
)
let timer = 0
let feedback: Animation | undefined
function announce(message: string) {
  const notice = el('uiNotice')
  feedback?.cancel()
  const label = document.createElement('span')
  label.textContent = message
  notice.replaceChildren(label)
  notice.hidden = false
  if (motion.matches) {
    feedback = notice.animate(
      [
        { opacity: 0, translate: '0 8px' },
        { opacity: 1, translate: '0 0', offset: 0.12 },
        { opacity: 1, translate: '0 0', offset: 0.88 },
        { opacity: 0, translate: '0 -4px' },
      ],
      { duration: 1800, fill: 'forwards' },
    )
  }
  clearTimeout(timer)
  timer = window.setTimeout(() => (notice.hidden = true), 1800)
}
window.addEventListener('reader-message', (event) =>
  announce((event as CustomEvent<string>).detail),
)
document.querySelectorAll<HTMLButtonElement>('.copy').forEach((b) =>
  b.addEventListener('click', async () => {
    const url =
      document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ??
      location.origin + location.pathname
    const line = b.dataset.citation + ' ' + url
    try {
      await navigator.clipboard.writeText(line)
      announce(en ? 'Citation copied' : zh.copied)
    } catch {
      window.prompt(en ? 'Copy citation' : zh.copyCitation, line)
    }
  }),
)
