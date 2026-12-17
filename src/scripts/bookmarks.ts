import { motion } from './motion'
import { en } from './language'

const key = 'marginalia:' + import.meta.env.BASE_URL + ':saved'
const save = document.querySelector<HTMLButtonElement>('#uiSave')
const shelf = document.querySelector<HTMLElement>('#uiShelf')
let saved = new Set<string>()
function sync() {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    saved = new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [])
  } catch {
    saved.clear()
  }
  if (save) {
    const active = saved.has(save.dataset.id!)
    save.setAttribute('aria-pressed', String(active))
    save.title = active ? (en ? 'Remove bookmark' : '取消收藏') : en ? 'Bookmark' : '收藏文章'
    save.setAttribute('aria-label', save.title)
  }
  if (shelf) {
    let count = 0
    shelf.querySelectorAll<HTMLElement>('.entry').forEach((row) => {
      row.hidden = !saved.has(row.dataset.id!)
      if (!row.hidden) count++
    })
    shelf.hidden = false
    document.querySelector('#uiTotal')!.textContent = String(count)
    document.querySelector<HTMLElement>('#uiEmpty')!.hidden = !!count
  }
}
sync()
window.addEventListener('pageshow', sync)
window.addEventListener('ui-change', sync)
window.addEventListener('storage', (event) => {
  if (event.key === key || event.key === null) sync()
})
save?.addEventListener('click', () => {
  sync()
  const id = save.dataset.id!
  if (saved.has(id)) saved.delete(id)
  else saved.add(id)
  try {
    localStorage.setItem(key, JSON.stringify([...saved]))
    if (motion.matches) {
      const adding = saved.has(id)
      save
        .querySelector('svg')
        ?.animate(
          [
            { transform: 'none' },
            { transform: adding ? 'translateY(-3px) scale(1.22)' : 'translateY(2px) scale(.78)' },
            { transform: 'none' },
          ],
          { duration: 320, easing: 'cubic-bezier(.22,.72,.24,1)' },
        )
    }
    window.dispatchEvent(
      new CustomEvent('reader-message', {
        detail: saved.has(id)
          ? en
            ? 'Bookmarked'
            : '已加入本机收藏'
          : en
            ? 'Bookmark removed'
            : '已移出收藏',
      }),
    )
  } catch {
    window.alert(en ? 'Local storage unavailable' : '本机存储不可用，未能保存收藏')
  }
  sync()
})
export {}
