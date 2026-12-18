export function diagram(s: number) {
  const w = 192 + 5 * s
  const x = 24,
    first = x + 32
  let cells = '',
    gaps = ''
  const dim = (l: number, r: number, y: number) =>
    `<path d="M${l} ${y}H${r} M${l - 1.8} ${y + 2}l3.6 -4 M${r - 1.8} ${y + 2}l3.6 -4"/>`
  Array.from('MARGIN').forEach((c, i) => {
    const a = x + i * (32 + s)
    cells += `<rect x="${a}" y="37" width="32" height="32"/><path d="M${a + 16} 37v32M${a} 53h32" stroke-dasharray="1 1.3" opacity=".28"/><text x="${a + 16}" y="64" class="character">${c}</text>`
    if (i < 5)
      gaps += `<rect fill="url(#hatch)" stroke="none" x="${a + 32}" y="37" width="${s}" height="32"/>`
  })
  return `<svg role="img" aria-label="Six 32 px letters spaced ${s} px apart, ${w} px in total" viewBox="0 0 292 110">
 <defs><pattern id="hatch" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="var(--plot-gap)"/><path d="M0 2L2 0" stroke="currentColor" stroke-width=".5"/></pattern></defs>
 <g stroke="currentColor" stroke-width=".43" fill="none" text-anchor="middle">
 <path d="M${x} 34V18 M${x + w} 34V18 M${x} 72V87 M${first} 72V87 M${first + s} 72V87" opacity=".65"/>
 ${dim(x, x + w, 21)}<text x="${x + w / 2}" y="14">W = ${w} px</text>
 ${gaps}${cells}
 ${dim(x, first, 83)}<text x="${x + 16}" y="95">32 px</text>
 <path d="M${first + s / 2} 74l12 13h9"/><circle cx="${first + s / 2}" cy="74" r=".85" fill="currentColor"/><text x="${first + s / 2 + 54}" y="89.4">s = ${s} px</text>
 <path d="M${x + w - 40} 83h40" opacity=".55"/>${Array.from({ length: 41 }, (_, i) => `<path d="M${x + w - i} 83v-${i % 5 ? 2 : 5}"/>`).join('')}<text x="${x + w - 20}" y="95">40 px</text>
 </g></svg>`
}
