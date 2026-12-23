import assert from 'node:assert/strict'
import test from 'node:test'
import { fieldLine, inclination, radius } from '../../src/dipole.ts'

test('meridian field lines meet the sphere and reach their shell at the equator', () => {
  for (const shell of [85, 175, 285]) {
    const path = fieldLine(shell, 0)
    const points = path
      .split(/[MQ]/)
      .slice(1)
      .map((part) => part.split(' ').map(Number).slice(-2))
    const [x, y] = points[0]
    assert.ok(y < 0)
    // Each projected coordinate is rounded to the nearest tenth of a viewBox unit.
    const tolerance = Math.hypot(0.05, 0.05 / Math.cos(inclination))
    assert.ok(Math.abs(Math.hypot(x, y / Math.cos(inclination)) - radius) <= tolerance)
    assert.deepEqual(points.at(-1), [x, -y])
    assert.equal(Math.max(...points.map(([u]) => u)), shell)
  }
})

test('projected curves stay inside the tilted cover, including their control points', () => {
  const angle = Math.PI / 10
  for (let i = -90; i <= 90; i++) {
    const path = fieldLine(285, (i * Math.PI) / 180)
    const numbers = path.slice(1).split(/[Q ]/).map(Number)
    for (let j = 0; j < numbers.length; j += 2) {
      const x = numbers[j]
      const y = numbers[j + 1]
      assert.ok(Math.abs(x * Math.cos(angle) - y * Math.sin(angle)) < 310)
      assert.ok(Math.abs(x * Math.sin(angle) + y * Math.cos(angle)) < 210)
    }
  }
})
