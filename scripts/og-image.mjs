// Rasterize the dipole cover into public/og.png, the social preview card.
// Regenerate after changing the drawing or the cover palette:
//   npm run og
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { fieldLine, inclination, radius } from '../src/dipole.ts'

// 1200x630 is the size declared in the og:image meta tags.
const WIDTH = 1200
const HEIGHT = 630
const SUPER = 3 // Supersampling factor; the final pass averages each block.
const PAD = 46 // Final-pixel margin around the drawing.
const VIEW = 620 // The cover's viewBox is -310..310 x -210..210.
const TILT = (18 * Math.PI) / 180 // The <g transform="rotate(18)"> in Dipole.astro.
const K = Math.min((WIDTH - 2 * PAD) / VIEW, (HEIGHT - 2 * PAD) / 420)
const CW = WIDTH * SUPER
const CH = HEIGHT * SUPER

// Light-scheme values of the tokens in styles/theme.css and styles/dipole.css.
const PAPER = [0xfa, 0xfa, 0xf9]
const PLOT = [0xda, 0xe6, 0xff]
const BLUE = [0x21, 0x56, 0xcd]
const POLE = [0x0b, 0x29, 0x72]

const canvas = new Uint8Array(CW * CH * 3)
const blend = (x, y, [r, g, b], alpha = 1) => {
  if (x < 0 || y < 0 || x >= CW || y >= CH || alpha <= 0) return
  const at = (y * CW + x) * 3
  canvas[at] += (r - canvas[at]) * alpha
  canvas[at + 1] += (g - canvas[at + 1]) * alpha
  canvas[at + 2] += (b - canvas[at + 2]) * alpha
}

// Cover coordinates map to the canvas the same way as the rotated <g> in Dipole.astro.
const cos = Math.cos(TILT)
const sin = Math.sin(TILT)
const project = (x, y) => [
  Math.round(((x * cos - y * sin) * K + WIDTH / 2) * SUPER),
  Math.round(((x * sin + y * cos) * K + HEIGHT / 2) * SUPER),
]

// Trace a polyline with a round pen, treating the pen as a filled square.
function stroke(points, color, alpha, width) {
  const half = (width * K * SUPER) / 2
  const mark = ([x, y]) => {
    for (let dy = -half; dy <= half; dy++)
      for (let dx = -half; dx <= half; dx++)
        blend(Math.round(x + dx), Math.round(y + dy), color, alpha)
  }
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = project(...points[i - 1])
    const [x1, y1] = project(...points[i])
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (half || 1)) || 1
    for (let s = 0; s <= steps; s++)
      mark([x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps])
  }
}

const dot = (x, y, radiusUnits, color, alpha = 1) => {
  const [cx, cy] = project(x, y)
  const r = radiusUnits * K * SUPER
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++)
      if (dx * dx + dy * dy <= r * r) blend(Math.round(cx + dx), Math.round(cy + dy), color, alpha)
}

// Parse the SVG path strings from dipole.ts into flattened polylines.
function polyline(path) {
  const points = []
  const chunks = path.match(/[MQ][^MQ]+/g) ?? []
  let [x, y] = [0, 0]
  for (const chunk of chunks) {
    const numbers = chunk.slice(1).trim().split(' ').map(Number)
    if (chunk[0] === 'M') {
      ;[x, y] = numbers
      points.push([x, y])
    } else {
      const [cx, cy, u, v] = numbers
      for (let i = 1; i <= 8; i++) {
        const t = i / 8
        const w = 1 - t
        points.push([
          w * w * x + 2 * w * t * cx + t * t * u,
          w * w * y + 2 * w * t * cy + t * t * v,
        ])
      }
      x = u
      y = v
    }
  }
  return points
}

for (let at = 0; at < canvas.length; at += 3) canvas.set(PAPER, at)

const count = 26
const shell = []
for (let i = 0; i < count; i++) {
  const angle = ((i + 0.5) * Math.PI) / count - Math.PI / 2
  shell.push(polyline(fieldLine(285, angle)))
}
const section = []
for (let i = 0; i < 14; i++) section.push(polyline(fieldLine(85 + i * 15, 0)))

for (const mirror of [1, -1]) {
  shell.forEach((line, i) => {
    const alpha = i < count / 2 ? 0.26 : 0.72
    stroke(
      line.map(([x, y]) => [x * mirror, y]),
      BLUE,
      alpha,
      1.35,
    )
  })
  section.forEach((line) =>
    stroke(
      line.map(([x, y]) => [x * mirror, y]),
      BLUE,
      0.8,
      1.35,
    ),
  )
}

// The globe: a radial gradient from the upper left, then paper-coloured latitudes.
const gx = -radius * 0.44
const gy = -radius * 0.6
const gr = radius * 1.64
for (let py = 0; py < CH; py++) {
  const y = (py / SUPER - HEIGHT / 2) / K
  for (let px = 0; px < CW; px++) {
    const x = (px / SUPER - WIDTH / 2) / K
    const lx = x * cos + y * sin
    const ly = -x * sin + y * cos
    if (lx * lx + ly * ly > radius * radius) continue
    const t = Math.min(1, Math.hypot(lx - gx, ly - gy) / gr)
    const stops = [
      [0, PAPER],
      [0.35, PLOT],
      [0.9, BLUE],
      [1, POLE],
    ]
    let from = stops[0]
    let to = stops.at(-1)
    for (let i = 1; i < stops.length; i++)
      if (t <= stops[i][0]) {
        from = stops[i - 1]
        to = stops[i]
        break
      }
    const span = to[0] - from[0]
    const mix = span > 0 ? (t - from[0]) / span : 0
    const shade = from[1].map((c, i) => Math.round(c + (to[1][i] - c) * mix))
    blend(px, py, shade)
  }
}

const latitudes = []
for (let i = 0; i < 43; i++) {
  const angle = ((i - 21) * Math.PI) / 44
  const line = []
  for (let step = 0; step <= 16; step++) {
    const t = Math.PI - (step / 16) * Math.PI
    line.push([
      radius * Math.cos(angle) * Math.cos(t),
      radius * Math.sin(angle) * Math.cos(inclination) +
        radius * Math.cos(angle) * Math.sin(t) * Math.sin(inclination),
    ])
  }
  latitudes.push(line)
}
latitudes.forEach((line, i) => stroke(line, PAPER, 0.7, i === 21 ? 1.65 : 0.85))
// The dashed dipole axis, three units on and five off as in Dipole.astro.
for (let start = -165; start < 165; start += 8) {
  stroke(
    [
      [0, start],
      [0, Math.min(start + 3, 165)],
    ],
    BLUE,
    1,
    1.35,
  )
}

// A static echo of the pulse dots, placed with the same golden-ratio phases.
for (const mirror of [1, -1]) {
  shell.forEach((line, i) => {
    if (i < count / 2) return
    const t = (i * 0.618 + (mirror > 0 ? 0.14 : 0)) % 1
    const at = Math.min(line.length - 1, Math.round(t * (line.length - 1)))
    dot(line[at][0] * mirror, line[at][1], 2.4, POLE)
  })
}

// Average each supersampled block into the final image.
const image = Buffer.alloc(WIDTH * HEIGHT * 3)
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    const totals = [0, 0, 0]
    for (let dy = 0; dy < SUPER; dy++)
      for (let dx = 0; dx < SUPER; dx++) {
        const at = ((y * SUPER + dy) * CW + x * SUPER + dx) * 3
        totals[0] += canvas[at]
        totals[1] += canvas[at + 1]
        totals[2] += canvas[at + 2]
      }
    image.set(
      totals.map((c) => Math.round(c / (SUPER * SUPER))),
      (y * WIDTH + x) * 3,
    )
  }
}

// Minimal PNG encoder: RGB rows with filter 0, one IDAT chunk.
const TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  TABLE[n] = c >>> 0
}
const crc32 = (buffer) => {
  let c = 0xffffffff
  for (const byte of buffer) c = TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(WIDTH, 0)
ihdr.writeUInt32BE(HEIGHT, 4)
ihdr[8] = 8 // Bit depth.
ihdr[9] = 2 // Truecolor, no alpha.
const raw = Buffer.alloc(HEIGHT * (WIDTH * 3 + 1))
for (let y = 0; y < HEIGHT; y++) {
  const row = y * (WIDTH * 3 + 1)
  image.copy(raw, row + 1, y * WIDTH * 3, (y + 1) * WIDTH * 3)
}
writeFileSync(
  new URL('../public/og.png', import.meta.url),
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]),
)
console.log(`Wrote public/og.png (${WIDTH}x${HEIGHT})`)
