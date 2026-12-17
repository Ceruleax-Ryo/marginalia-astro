import { rotary, waveStart } from './geometry'
import { landscape } from './landscape'
import { diffusionPaths } from './diffusion'

function drawing(group: SVGElement) {
  const reveal = group.querySelector('[data-elapsed]')!
  const traces = group.querySelectorAll('[data-trace]')
  const cursor = group.querySelector('[data-cursor]')!
  const hands = group.querySelectorAll('[data-hand]')
  const dots = group.querySelectorAll('[data-sample]')
  let elapsed = 0
  return (dt: number) => {
    elapsed = (elapsed + dt) % 16
    const frame = rotary(elapsed)
    reveal.setAttribute('width', String(frame.x - waveStart + 4))
    cursor.setAttribute('transform', 'translate(' + frame.x + ' 0)')
    cursor.setAttribute('opacity', String(frame.opacity))
    traces.forEach((trace) => trace.setAttribute('opacity', String(frame.opacity)))
    frame.rows.forEach(({ degrees, y }, i) => {
      hands[i].setAttribute('transform', 'rotate(' + degrees + ')')
      dots[i].setAttribute('cy', String(y))
    })
  }
}

function prepare(active: SVGElement | HTMLCanvasElement) {
  if (active instanceof HTMLCanvasElement) return landscape(active)
  if (active.dataset.drawing === 'diffusion') {
    // The reveal is animated by CSS. Only generate the halftone once.
    const paths = diffusionPaths()
    active.querySelectorAll('path').forEach((path, i) => path.setAttribute('d', paths[i]))
    return
  }
  return drawing(active)
}

// A single clock, bound to the visible drawing. No elapsed time accrues off screen.
export function plateClock(stage: HTMLElement) {
  const drawings = new Map<Element, ReturnType<typeof prepare>>()
  let draw: ((dt: number) => void) | undefined
  let request = 0
  let last = 0
  function tick(now: number) {
    if (!draw) return
    if (now - last >= 1000 / 60 - 1) {
      draw(Math.min(0.05, (now - last) / 1000))
      last = now
    }
    request = requestAnimationFrame(tick)
  }
  return (playing: boolean) => {
    cancelAnimationFrame(request)
    const active = stage.querySelector<SVGElement | HTMLCanvasElement>(
      '.plate:not([hidden]) [data-drawing]',
    )
    if (!active) return
    if (!drawings.has(active)) drawings.set(active, prepare(active))
    draw = drawings.get(active)
    draw?.(0)
    if (playing && draw) {
      last = performance.now()
      request = requestAnimationFrame(tick)
    }
  }
}
