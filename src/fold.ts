const { sin, cos, PI } = Math
const count = 168
const sections = Array.from({ length: count }, (_, i) => {
  // A half step keeps the resting view clear of edge-on, zero-width ellipses.
  const u = (2 * PI * (i + 0.5)) / count
  return { u, x: cos(u), y: sin(u) }
})

// Each section is a unit circle mapped onto two projected 3D axes.
// The same projection draws the static print and the moving sculpture.
export function fold(phase = 0, yaw = 0, pitch = 0) {
  const breath = sin(phase)
  const tilt = 0.78 + pitch + 0.045 * breath
  const ct = cos(tilt),
    st = sin(tilt),
    cosYaw = cos(yaw),
    sy = sin(yaw)
  const a = 76 + 5 * cos(phase)
  const b = 41 - 3 * breath
  const twistOffset = 0.45 + 0.15 * sin(phase + 0.5)
  const project = (x: number, y: number, z: number) => [
    x * cosYaw + (y * st + z * ct) * sy,
    y * ct - z * st,
    (y * st + z * ct) * cosYaw - x * sy,
  ]
  return sections
    .map(({ u, x, y }) => {
      const radius = 122 + 10 * cos(3 * u + 0.65) + 3 * breath
      const height = 39 * sin(2 * u + 0.6 + 0.16 * breath)
      const twist = 1.5 * u + twistOffset
      const [cx, cy, depth] = project(radius * x, radius * y, height)
      const [ax, ay] = project(a * cos(twist) * x, a * cos(twist) * y, a * sin(twist))
      const [bx, by] = project(-b * sin(twist) * x, -b * sin(twist) * y, b * cos(twist))
      // Keep a hairline visible as the camera crosses a section's plane.
      const area = ax * by - ay * bx
      const offset =
        Math.abs(area) < 12
          ? ((Math.sign(area) || 1) * (12 - Math.abs(area))) / (ax * ax + ay * ay)
          : 0
      const matrix = [ax, ay, bx - ay * offset, by + ax * offset, cx, cy]
        .map((n) => n.toFixed(2))
        .join(' ')
      return { depth, transform: 'matrix(' + matrix + ')' }
    })
    .sort((a, b) => a.depth - b.depth)
}
