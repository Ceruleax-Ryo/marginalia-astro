import { project, floor, loss, descent, mesh, route, type Point } from './geometry'

function palette() {
  const mode = document.documentElement.dataset.theme
  const dark = mode ? mode === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  const paper = dark ? [21, 23, 27] : [250, 250, 249]
  const ink = dark ? [145, 186, 255] : [21, 73, 212]
  const mix = (t: number) =>
    'rgb(' + paper.map((p, i) => Math.round(p + (ink[i] - p) * t)).join(',') + ')'
  return { dark, paper: mix(0), blue: mix(1), accent: dark ? '#e6f3ff' : '#0a215e', mix }
}

// Draw back to front in narrow strips. The opaque wash hides the far side
// of each ridge. Stroke the two families of mesh lines at different weights.
export function landscape(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const grid = mesh()
  const backdrop = document.createElement('canvas')
  let time = 0
  let colors = palette()
  function shades() {
    return grid.map((row) => row.filter((_, i) => i % 4 === 0).map(({ ink }) => colors.mix(ink)))
  }
  let tones = shades()
  function stroke(color: string, width: number, alpha = ctx.globalAlpha) {
    const saved = ctx.globalAlpha
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.globalAlpha = alpha
    ctx.stroke()
    ctx.globalAlpha = saved
  }
  function dot([x, y]: Point, r: number, fill: string) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
    stroke(colors.accent, 2.4)
  }
  function paintBackground() {
    const current = palette()
    if (current.dark !== colors.dark) {
      colors = current
      tones = shades()
      backdrop.width = 0
    }
    // Limit downsampling on narrow screens so hairlines don't break up.
    const scale = Math.min(3, Math.max(2, devicePixelRatio))
    const width = Math.max(620, Math.min(1860, Math.round(canvas.clientWidth * scale)))
    if (canvas.width !== width) {
      canvas.width = width
      canvas.height = Math.round((width * 430) / 620)
    }

    if (canvas.width === backdrop.width) return
    ctx.setTransform(canvas.width / 620, 0, 0, canvas.height / 430, 0, 0)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.clearRect(0, 0, 620, 430)
    drawBase()
    let prev: Point[] = []
    grid.forEach((vertices, j) => {
      const row = vertices.map(({ x, y, value }) => project(x, y, value))
      const end = row.length - 1
      if (j) {
        const wash = ctx.createLinearGradient(row[0][0], 0, row[end][0], 0)
        ctx.beginPath()
        for (let i = 0; i <= end; i++) {
          ctx.lineTo(...row[i])
          if (i % 4 === 0) wash.addColorStop(i / end, tones[j][i / 4])
        }
        for (let i = end; i >= 0; i--) ctx.lineTo(...prev[i])
        ctx.fillStyle = wash
        ctx.fill()
        ctx.beginPath()
        for (let i = 0; i <= end; i += 4) {
          ctx.moveTo(...prev[i])
          ctx.lineTo(...row[i])
        }
        stroke(colors.blue, canvas.width < 900 ? 1.1 : 0.88, 0.48)
      }
      ctx.beginPath()
      for (const p of row) ctx.lineTo(...p)
      stroke(colors.blue, canvas.width < 900 ? 1.35 : 1.12, 0.84)
      prev = row
    })

    ctx.beginPath()
    for (const p of route) ctx.lineTo(...p)
    stroke(colors.paper, 5, 0.88)
    ctx.setLineDash([3, 6])
    stroke(colors.accent, 2.2, 0.75)
    ctx.setLineDash([])
    backdrop.width = canvas.width
    backdrop.height = canvas.height
    backdrop.getContext('2d')!.drawImage(canvas, 0, 0)
  }

  function drawBase() {
    const corners: Point[] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    ctx.beginPath()
    for (const p of corners) ctx.lineTo(...floor(...p))
    ctx.closePath()
    ctx.fillStyle = colors.mix(0.045)
    ctx.fill()
    stroke(colors.blue, 1.5, 0.75)
    ctx.beginPath()
    for (const [x, y] of corners) {
      ctx.moveTo(...floor(x, y))
      ctx.lineTo(...project(x, y, loss([x, y])))
    }
    ctx.setLineDash([3, 5])
    stroke(colors.blue, 1.25, 0.6)
    ctx.setLineDash([])

    // Intersect each triangle of the same mesh with evenly spaced loss levels.
    type Vertex = (typeof grid)[number][number]
    ctx.beginPath()
    function section(a: Vertex, b: Vertex, c: Vertex) {
      const [lo, mid, hi] = [a, b, c].sort((p, q) => p.value - q.value)
      function cross(p: Vertex, q: Vertex, z: number) {
        const u = (z - p.value) / (q.value - p.value)
        return floor(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u)
      }
      for (let j = Math.floor(lo.value * 12) + 1; j <= hi.value * 12; j++) {
        const z = j / 12
        ctx.moveTo(...cross(lo, hi, z))
        ctx.lineTo(...(z <= mid.value ? cross(lo, mid, z) : cross(mid, hi, z)))
      }
    }
    for (let j = 1; j < grid.length; j++) {
      const a = grid[j - 1],
        b = grid[j]
      for (let i = 1; i < a.length; i++) {
        section(a[i - 1], a[i], b[i])
        section(a[i - 1], b[i - 1], b[i])
      }
    }
    stroke(colors.blue, 1.25, 0.62)
  }

  return (dt: number) => {
    if (!dt || !backdrop.width) paintBackground()
    time = (time + dt) % 8
    ctx.clearRect(0, 0, 620, 430)
    ctx.drawImage(backdrop, 0, 0, 620, 430)
    const { trail, head, points, opacity } = descent(time)
    ctx.beginPath()
    for (const p of trail) ctx.lineTo(...p)
    stroke(colors.paper, 8, opacity)
    stroke(colors.accent, 3.8, opacity)
    ctx.globalAlpha = opacity
    points.forEach((p, i) => dot(p, i ? 4 : 5.5, colors.paper))
    ctx.beginPath()
    ctx.arc(...head, 13, 0, Math.PI * 2)
    ctx.fillStyle = colors.paper
    ctx.globalAlpha = opacity * 0.72
    ctx.fill()
    ctx.globalAlpha = opacity
    dot(head, 8.6, '#54dae4')
    ctx.globalAlpha = 1
  }
}
