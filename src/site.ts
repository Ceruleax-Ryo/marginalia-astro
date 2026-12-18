import * as zh from './locales/zh.mjs'
export const site = {
  name: import.meta.env.SITE_NAME || 'Marginalia',
  owner: import.meta.env.SITE_OWNER || 'Alex Chen',
  subtitle: import.meta.env.SITE_SUBTITLE || zh.subtitle,
  subtitleEn: import.meta.env.SITE_SUBTITLE_EN || 'A notebook on reading, typography, and code.',
  about: import.meta.env.SITE_ABOUT || zh.bio,
  aboutEn:
    import.meta.env.SITE_ABOUT_EN ||
    'I jot questions in the margins of books. Some fit on a single line. Others need a diagram or a few lines of code. This is where I keep the ones that outgrow the page.',
}

export const url = (path = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path
export const serial = (n: number) => String(n).padStart(3, '0')
export const day = (date: Date) => date.toISOString().slice(0, 10)

// Match translations in filters while keeping the author's original label in print.
const categories = new Map([
  ['design', zh.design],
  ['technology', zh.technology],
  ['essay', zh.essay],
])
export const categoryKey = (label: string) =>
  categories.get(label.trim().toLowerCase()) ?? label.trim()

export function categoryEnglish(label: string) {
  for (const [key, chinese] of categories) {
    if (chinese === categoryKey(label)) return key[0].toUpperCase() + key.slice(1)
  }
  return label
}
