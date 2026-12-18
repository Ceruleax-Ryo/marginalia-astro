import * as zh from '../locales/zh.mjs'
import { prepareIndex, search, excerpt } from './search'
import { motion, rollNumber } from './motion'
import { en } from './language'
const find = document.querySelector<HTMLDialogElement>('dialog#uiFind')!
const input = find.querySelector<HTMLInputElement>('#uiQuery')!
const results = find.querySelector<HTMLElement>('#uiResults')!
const summary = find.querySelector<HTMLElement>('#uiResultLabel')!
const count = find.querySelector<HTMLElement>('#uiResultCount')!
let index: ReturnType<typeof prepareIndex> | undefined
let pending: Promise<void> | undefined

function highlight(node: HTMLElement, text: string, terms: string[]) {
  const lower = text.toLowerCase()
  let cursor = 0
  while (cursor < text.length) {
    const matches = terms
      .map((term) => ({ term, at: lower.indexOf(term, cursor) }))
      .filter((m) => m.at >= 0)
    if (!matches.length) break
    const { at, term } = matches.sort((a, b) => a.at - b.at || b.term.length - a.term.length)[0]
    node.append(text.slice(cursor, at))
    const mark = document.createElement('mark')
    cursor = at + term.length
    mark.textContent = text.slice(at, cursor)
    node.append(mark)
  }
  node.append(text.slice(cursor))
}
function filter() {
  if (!index) return
  const { terms, matches } = search(index, input.value)
  const previous = new Set(Array.from(results.children, (row) => row.getAttribute('href')))
  const fragment = document.createDocumentFragment()
  for (const hit of matches) {
    const row = document.createElement('a')
    row.href = hit.href
    if (motion.matches && !previous.has(hit.href) && fragment.childElementCount < 8) {
      row.classList.add('arriving')
      row.style.setProperty('--delay', Math.min(fragment.childElementCount * 16, 80) + 'ms')
    }
    row.lang = hit.lang
    const id = document.createElement('span')
    id.className = 'num'
    highlight(id, 'Nº ' + hit.number, terms)
    const title = document.createElement('strong')
    highlight(title, hit.title, terms)
    const date = document.createElement('time')
    date.dateTime = hit.date
    highlight(date, hit.dateLabel, terms)
    row.append(id, title, date)
    if (terms.length && !title.querySelector('mark')) {
      const snippet = excerpt(hit, terms)
      if (snippet) {
        const paragraph = document.createElement('p')
        highlight(paragraph, snippet, terms)
        row.append(paragraph)
      }
    }
    fragment.append(row)
  }
  results.replaceChildren(fragment)
  results.scrollTop = 0
  summary.textContent = !matches.length
    ? en
      ? 'No matching articles'
      : zh.noResults
    : terms.length
      ? en
        ? 'Results'
        : zh.results
      : en
        ? 'Recent articles'
        : zh.recent
  rollNumber(count, matches.length ? String(matches.length).padStart(2, '0') : '', !!matches.length)
}
async function loadIndex() {
  const response = await fetch(find.dataset.index!)
  if (!response.ok) throw Error('Search index unavailable')
  index = prepareIndex(await response.json())
}

function openSearch() {
  if (find.open) return
  find.showModal()
  if (!index) summary.textContent = en ? 'Searching…' : zh.searching
  input.value = ''
  input.focus()
  if (index) return filter()
  if (pending) return
  pending = loadIndex()
    .then(() => {
      if (find.open) filter()
    })
    .catch(() => {
      summary.textContent = en ? 'Search unavailable' : zh.searchError
    })
    .finally(() => {
      pending = undefined
    })
}
input.oninput = filter
input.addEventListener('keydown', (event) => {
  if (event.isComposing) return
  // Native search inputs consume Escape to clear a nonempty query.
  if (event.key === 'Escape') {
    event.preventDefault()
    find.close()
    return
  }
  if (event.key !== 'Enter' && event.key !== 'ArrowDown') return
  event.preventDefault()
  const first = results.querySelector('a')
  if (event.key === 'Enter') first?.click()
  else first?.focus()
})
results.addEventListener('keydown', (event) => {
  const item = (event.target as HTMLElement).closest('a')
  if (!item || event.altKey || event.ctrlKey || event.metaKey) return
  const next =
    event.key === 'ArrowDown'
      ? item.nextElementSibling
      : event.key === 'ArrowUp'
        ? (item.previousElementSibling ?? input)
        : null
  if (next instanceof HTMLElement) {
    event.preventDefault()
    next.focus({ preventScroll: true })
    next.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }
})
find.querySelector<HTMLButtonElement>('#uiCloseSearch')!.onclick = () => find.close()
find.addEventListener('close', () => {
  const button = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#uiSearch,#uiLocate'),
  ).find((node) => node.getClientRects().length)
  button?.focus({ preventScroll: true })
})
find.onclick = (e) => {
  if (e.target !== find) return
  const r = find.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    find.close()
}
document
  .querySelectorAll('#uiSearch,#uiLocate')
  .forEach((b) => b.addEventListener('click', openSearch))
document.addEventListener('keydown', (e) => {
  if (
    e.key === '/' &&
    !e.isComposing &&
    !e.altKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    !document.querySelector('dialog[open]') &&
    !(e.target as HTMLElement).closest('textarea,input,[contenteditable]')
  ) {
    e.preventDefault()
    openSearch()
  }
})

window.addEventListener('ui-change', () => {
  if (find.open) filter()
})
