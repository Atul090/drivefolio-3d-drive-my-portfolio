import * as THREE from 'three'

/** Soft radial alpha texture (white, fading out). Used for light pools, dirt under trees, cloud puffs. */
export function radialTexture(stops: [number, number][] = [[0, 1], [0.45, 0.55], [1, 0]], size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** A puffy cloud: overlapping soft discs on a transparent canvas. Seeded so every cloud is different. */
export function cloudTexture(seed: number, w = 256, h = 128): THREE.CanvasTexture {
  let s = seed >>> 0
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff
  }
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const puffs = 7 + Math.floor(rand() * 5)
  for (let i = 0; i < puffs; i++) {
    const cx = w * (0.22 + rand() * 0.56)
    const cy = h * (0.42 + rand() * 0.26)
    const r = h * (0.18 + rand() * 0.22)
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.7)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  }
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
