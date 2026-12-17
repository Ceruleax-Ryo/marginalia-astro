// Both plates use the same geometry at rest and in motion.
export type Point = [number, number]
const samples = <T>(n: number, f: (t: number) => T) =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n))
const tau = Math.PI * 2

// Three illustrative RoPE pairs. Integer positions mark the actual samples.
// Each completes a whole number of turns so the hands never jump at wrap.
export const frequencies = [tau / 8, tau / 16, tau / 32]
export const tokenCount = 32
export const spacing = 12
export const waveStart = 195
export const waveHeight = 48
export const rowCenter = (i: number) => 78 + 125 * i
export function rotary(time: number) {
  const m = (((time % 16) + 5.25) % 16) * 2
  return {
    x: waveStart + m * spacing,
    opacity: Math.min(1, m * 2, (tokenCount - m) * 2),
    rows: frequencies.map((theta, i) => ({
      degrees: (-360 * theta * m) / tau,
      y: rowCenter(i) - waveHeight * Math.sin(theta * m),
    })),
  }
}

// A smooth, non-convex demonstration surface. Both the engraving and the
// optimizer sample these same hills, with a broad valley on the near side.
const hills = [
  // amplitude, x, y, radii, shear
  [1.03, -0.53, -0.32, 0.32, 0.51, 0.12],
  [0.31, -0.08, -0.76, 0.45, 0.22, 0.32],
  [0.51, 0.62, -0.59, 0.28, 0.4, 0.46],
  [0.41, 0.89, 0.02, 0.32, 0.31, -0.21],
  [0.33, -0.68, 0.65, 0.42, 0.28, -0.5],
  [-0.21, 0.39, 0.41, 0.59, 0.51, -0.28],
]
function surface([x, y]: Point) {
  let value = 0.24 + 0.045 * (x * x + y * y),
    dx = 0.09 * x,
    dy = 0.09 * y
  for (const [amplitude, cx, cy, width, depth, shear] of hills) {
    const u = (x - cx + shear * (y - cy)) / width,
      v = (y - cy) / depth
    const z = amplitude * Math.exp(-u * u - v * v)
    value += z
    dx -= (2 * z * u) / width
    dy -= 2 * z * (v / depth + (shear * u) / width)
  }
  return { value, dx, dy }
}
export const loss = (p: Point) => surface(p).value
export const learningRate = 0.047
export function step(p: Point): Point {
  const { dx, dy } = surface(p)
  return [p[0] - learningRate * dx, p[1] - learningRate * dy]
}
export const iterates: Point[] = [[-0.486, -0.26]]
for (let i = 0; i < 40; i++) iterates.push(step(iterates[i]))

// Keep the axes and the contour map registered throughout the animation.
export const project = (x: number, y: number, z: number): Point => [
  310 + 203 * x + 86 * y,
  226 - 35 * x + 83 * y - 144 * z,
]
export const floor = (x: number, y: number) => project(x, y, -0.5)

// Only the visible plate needs a mesh. Store the shading with each vertex.
export const mesh = () =>
  samples(44, (v) =>
    samples(96, (u) => {
      const x = 2 * u - 1,
        y = 2 * v - 1
      const { value, dx, dy } = surface([x, y])
      const light = (0.87 * dx + 0.28 * dy + 0.72) / Math.hypot(dx, dy, 1)
      const ink = Math.min(
        0.94,
        0.015 + 0.32 * Math.max(0, 1 - light) ** 1.5 + 0.14 * Math.max(0, 0.52 - value),
      )
      return { x, y, value, ink }
    }),
  )

// Subdivide the parameter updates on the actual surface. Travel by projected
// arc length so a steep update cannot cross half the drawing in one beat.
const divisions = 8
const track = iterates.flatMap(([x, y], i) => {
  const next = iterates[i + 1]
  if (!next) return [project(x, y, loss([x, y]))]
  return samples(divisions, (t) => {
    const u = x + (next[0] - x) * t
    const v = y + (next[1] - y) * t
    return project(u, v, loss([u, v]))
  }).slice(0, -1)
})
const distances = [0]
for (let i = 1; i < track.length; i++) {
  const [x, y] = track[i]
  distances.push(distances[i - 1] + Math.hypot(x - track[i - 1][0], y - track[i - 1][1]))
}
const length = distances[distances.length - 1]
const marks: { distance: number; point: Point }[] = []
for (let i = 0; i < track.length; i += divisions) {
  const distance = distances[i]
  if (length - distance < 16) break
  if (!marks.length || distance - marks[marks.length - 1].distance >= 22)
    marks.push({ distance, point: track[i] })
}

export const route = track
export function descent(time: number) {
  const t = ((time % 8) + 4.35) % 8
  const progress = Math.max(0, Math.min(1, (t - 0.35) / 6.3))
  const distance = (length * (1 - Math.cos(Math.PI * progress))) / 2
  const end = Math.max(
    1,
    distances.findIndex((d) => d >= distance),
  )
  const u = (distance - distances[end - 1]) / (distances[end] - distances[end - 1])
  const [x, y] = track[end - 1]
  const head: Point = [x + (track[end][0] - x) * u, y + (track[end][1] - y) * u]
  return {
    head,
    trail: [...track.slice(0, end), head],
    points: marks.filter((m) => m.distance < distance - 11).map((m) => m.point),
    opacity: Math.min(1, t / 0.35, (8 - t) / 0.55),
  }
}
