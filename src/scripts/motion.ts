export const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const easing = 'cubic-bezier(.22,.72,.24,1)'

// Each marker belongs to the active control. Its final position follows text
// wrapping, font changes and responsive layout without resize listeners.
export function selectionMarker(className: string) {
  const marker = document.createElement('i')
  marker.className = className
  marker.setAttribute('aria-hidden', 'true')
  let animation: Animation | undefined
  return (target: HTMLElement, animate = true) => {
    if (marker.parentElement === target) return
    const before =
      animate && motion.matches && marker.isConnected ? marker.getBoundingClientRect() : null
    animation?.cancel()
    target.append(marker)
    if (!before?.width) return
    const after = marker.getBoundingClientRect()
    if (!after.width) return
    const x = before.left - after.left
    const y = before.top - after.top
    animation = marker.animate(
      [
        { transform: `translate(${x}px, ${y}px) scaleX(${before.width / after.width})` },
        { transform: 'none' },
      ],
      { duration: 265, easing },
    )
  }
}

export function rollNumber(node: Element, value: string, animate: boolean) {
  if (node.textContent === value) return
  const direction = parseInt(value) > parseInt(node.textContent || '0') ? 1 : -1
  node.textContent = value
  if (!animate || !motion.matches) return
  node.animate(
    [
      { translate: `0 ${direction * 6}px`, opacity: 0.35 },
      { translate: '0 0', opacity: 1 },
    ],
    { duration: 200, easing },
  )
}
