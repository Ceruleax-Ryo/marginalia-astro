export const site = {
  name: import.meta.env.SITE_NAME || 'Marginalia',
  owner: import.meta.env.SITE_OWNER || 'Alex Chen',
  subtitle: import.meta.env.SITE_SUBTITLE || '关于阅读、排版与编程的双语笔记。',
  subtitleEn:
    import.meta.env.SITE_SUBTITLE_EN || 'A bilingual notebook on reading, typography and code.',
  about:
    import.meta.env.SITE_ABOUT ||
    '读书时，我习惯在页边写下问题。有些只占一行，有些需要画张图，或者写几行代码。这里收录的是那些在页边写不下的笔记。',
  aboutEn:
    import.meta.env.SITE_ABOUT_EN ||
    'I jot questions in the margins of books. Some fit on a single line. Others need a diagram or a few lines of code. This is where I keep the ones that outgrow the page.',
}

export const url = (path = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path
export const serial = (n: number) => String(n).padStart(3, '0')
export const day = (date: Date) => date.toISOString().slice(0, 10)

// Match translations in filters while keeping the author's original label in print.
const categories = new Map([
  ['design', '设计'],
  ['technology', '技术'],
  ['essay', '随笔'],
])
export const categoryKey = (label: string) =>
  categories.get(label.trim().toLowerCase()) ?? label.trim()

export function categoryEnglish(label: string) {
  for (const [key, zh] of categories) {
    if (zh === categoryKey(label)) return key[0].toUpperCase() + key.slice(1)
  }
  return label
}
