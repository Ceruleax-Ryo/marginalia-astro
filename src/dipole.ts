// Orthographic view of a dipole, with its north pole tipped toward the reader.
export const radius = 60
export const inclination = 0.26

export function fieldLine(shell: number, azimuth: number) {
  const start = Math.asin(Math.sqrt(radius / shell))
  const project = (theta: number) => {
    const r = shell * Math.sin(theta) ** 2
    const radial = r * Math.sin(theta)
    const x = radial * Math.cos(azimuth)
    const y =
      radial * Math.sin(azimuth) * Math.sin(inclination) -
      r * Math.cos(theta) * Math.cos(inclination)
    return [x, y]
  }

  // Fit each quadratic through the exact midpoint to keep the SVG compact.
  const pair = (x: number, y: number) => x.toFixed(2) + ' ' + y.toFixed(2)
  const segments = 16
  const step = (Math.PI - 2 * start) / segments
  let [x, y] = project(start)
  let d = 'M' + pair(x, y)
  for (let i = 1; i <= segments; i++) {
    const [mx, my] = project(start + (i - 0.5) * step)
    const [u, v] = project(start + i * step)
    d += 'Q' + pair(2 * mx - (x + u) / 2, 2 * my - (y + v) / 2) + ' ' + pair(u, v)
    x = u
    y = v
  }
  return d
}
