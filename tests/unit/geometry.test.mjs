import test from 'node:test'
import assert from 'node:assert/strict'
import { diffusionPaths } from '../../src/scripts/diffusion.ts'
import {
  descent,
  iterates,
  project,
  floor,
  rotary,
  route,
  rowCenter,
  spacing,
  waveStart,
  waveHeight,
  loss,
  mesh,
  learningRate,
} from '../../src/scripts/geometry.ts'

test('Diffusion generates four deterministic ink bands per panel', () => {
  const paths = diffusionPaths()
  assert.equal(paths.length, 12)
  assert.deepEqual(paths, diffusionPaths())
  for (const path of paths) assert.match(path, /^(M\d+ \d+h\.01)+$/)
})

test('Each update follows the negative gradient and reduces the loss', () => {
  const h = 1e-6
  for (let k = 1; k < iterates.length; k++) {
    const [x, y] = iterates[k - 1]
    const dx = (loss([x + h, y]) - loss([x - h, y])) / (2 * h)
    const dy = (loss([x, y + h]) - loss([x, y - h])) / (2 * h)
    assert.ok(Math.abs(iterates[k][0] - x + learningRate * dx) < 1e-9)
    assert.ok(Math.abs(iterates[k][1] - y + learningRate * dy) < 1e-9)
    assert.ok(loss(iterates[k]) < loss(iterates[k - 1]))
  }
})

test('The full route remains visible above the near slope', () => {
  for (const [x, y] of iterates) {
    const [px, py] = project(x, y, loss([x, y]))
    for (let v = y + 0.01; v <= 1; v += 0.01) {
      const u = (px - project(0, v, 0)[0]) / (project(1, v, 0)[0] - project(0, v, 0)[0])
      if (Math.abs(u) <= 1) assert.ok(project(u, v, loss([u, v]))[1] > py)
    }
  }
})

test('Surface, contour map and descent stay inside the frame', () => {
  const inside = ([x, y]) => x >= 0 && x <= 620 && y >= 0 && y <= 430
  for (const row of mesh()) {
    for (const { x, y, value } of row) {
      assert.ok(inside(project(x, y, value)))
      assert.ok(inside(floor(x, y)))
    }
  }
  assert.ok(route.every(inside))
  for (const [x, y] of iterates)
    assert.ok(
      route.some(
        (p) =>
          Math.hypot(p[0] - project(x, y, loss([x, y]))[0], p[1] - project(x, y, loss([x, y]))[1]) <
          1e-6,
      ),
    )
})

test('Descent eases smoothly and only resets while faded out', () => {
  let previous = descent(0)
  for (let i = 1; i <= 480; i++) {
    const frame = descent(i / 60)
    assert.deepEqual(frame.trail.at(-1), frame.head)
    const [x, y] = frame.head
    const travel = Math.hypot(x - previous.head[0], y - previous.head[1])
    if (travel > 1.5) assert.ok(frame.opacity < 0.06 && previous.opacity < 0.06)
    assert.ok(frame.points.every(([px, py]) => Math.hypot(px - x, py - y) > 9))
    previous = frame
  }
  assert.deepEqual(descent(0), descent(8))
})

test('RoPE hands and their projections share the same token position and loop', () => {
  for (let i = 0; i < 960; i++) {
    const { rows, x, opacity } = rotary(i / 60)
    const m = (x - waveStart) / spacing
    assert.ok(m >= 0 && m < 32 && opacity >= 0 && opacity <= 1)
    assert.equal(rows.length, 3)
    rows.forEach(({ degrees, y }, row) => {
      assert.ok(Math.abs(degrees + (360 * m) / (8 * 2 ** row)) < 1e-8)
      assert.ok(
        Math.abs(rowCenter(row) + waveHeight * Math.sin((Math.PI * degrees) / 180) - y) < 1e-8,
      )
    })
  }
  assert.equal(rotary(10.75).opacity, 0)
  assert.deepEqual(rotary(0), rotary(16))
})
