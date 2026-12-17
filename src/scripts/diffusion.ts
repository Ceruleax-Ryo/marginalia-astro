export function diffusionPaths() {
  // A deterministic halftone landscape. Blend clean samples with Gaussian
  // noise at three signal levels for an illustration of denoising.
  let seed = 142
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return (seed + 0.5) / 4294967296
  }
  const n = 51
  const samples = Array.from({ length: n * n }, (_, i) => {
    const x = i % n,
      y = Math.floor(i / n)
    const moon = Math.hypot(x - 35, y - 13) < 7.5
    const crags = 0.88 * Math.sin(x * 0.84) + 0.52 * Math.sin(x * 1.7)
    const far = 25 - 8 * Math.cos((x - 13) * 0.15) + crags
    const ridge = 19 + Math.abs(x - 18) * 0.85 + crags
    const shore = 36 - 12 * Math.exp(-((x - 46) ** 2) / 155) + crags * 0.5
    let ink = moon ? 0 : 0.52 - 0.009 * y
    if (y >= far) ink = 0.56
    if (y >= ridge) ink = 0.72 + 0.1 * Math.cos(x * 0.37)
    if (y >= shore) ink = 0.94
    if (y >= 37) {
      const reflection = Math.abs(x - 35 + 2 * Math.sin(y * 8)) < (y - 34) * 0.4
      ink = reflection
        ? 0
        : 0.39 + 0.16 * Math.sin(2.7 * y + 0.4 * Math.sin(0.4 * x)) + 0.13 * random()
      if (x < 14 - (y - 37) * 1.25 || x > 44 + (y - 37) * 0.85) ink = 0.9
    }
    const noise = Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random())
    return { x, y, ink, noise }
  })
  return [0, 0.68, 1].flatMap((a) => {
    const paths = ['', '', '', '']
    for (const { x, y, ink, noise } of samples) {
      const value = 0.5 + a * (ink - 0.5) + 0.37 * Math.sqrt(1 - a * a) * noise
      const band = Math.max(0, Math.min(4, Math.round(value * 4)))
      if (band) paths[band - 1] += 'M' + (4 * x + 2) + ' ' + (4 * y + 2) + 'h.01'
    }
    return paths
  })
}
