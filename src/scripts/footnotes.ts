import * as zh from '../locales/zh.mjs'
import { en } from './language'
const el = (id: string) => document.getElementById(id)!
const box = el('uiNoteBox') as HTMLDialogElement
el('uiDismiss').onclick = () => box.close()
box.onclick = (e) => {
  if ((e.target as Element).closest('a[href^="#"]')) box.close()
  if (e.target !== box) return
  const bounds = box.getBoundingClientRect()
  if (
    e.clientX < bounds.left ||
    e.clientX > bounds.right ||
    e.clientY < bounds.top ||
    e.clientY > bounds.bottom
  )
    box.close()
}
el('uiToNote').onclick = () => box.close()
document.querySelectorAll<HTMLAnchorElement>('a[data-footnote-ref]').forEach((a) => {
  a.onclick = (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1)))
    if (!target) return
    e.preventDefault()
    const note = target.cloneNode(true) as HTMLElement
    note.querySelectorAll('[data-footnote-backref]').forEach((n) => n.remove())
    el('uiNoteTitle').textContent = (en ? 'Note ' : zh.note) + a.textContent
    note.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'))
    el('uiDefinition').replaceChildren(...Array.from(note.childNodes))
    el('uiToNote').setAttribute('href', a.hash)
    box.showModal()
  }
})
export {}
