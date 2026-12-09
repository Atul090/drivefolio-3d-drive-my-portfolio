import * as THREE from 'three'
import { zones } from '@/data/portfolio'
import { HALF, ISLAND, PATH_WIDTH, PLAZA_RADIUS, WORLD, palette, zoneById } from './layout'

/**
 * Paints the island's ground once into a canvas: grass with mottling and
 * flowers, sand patches, a beach ring, and tiled paths with grout lines
 * running from the start to every area, ending in tiled plazas.
 *
 * Two outputs share the same geometry:
 *  - `texture`: the colour map on the island mesh
 *  - `mask`:    grass = white, sand = red, tile/water = black; read by the
 *               grass shader (blades only grow on white) and by the scatter
 *               code for trees and rocks.
 *
 * Mapping: u = (x + 100) / 200, v = (100 - z) / 200, i.e. north (-z) at the
 * top of the canvas.
 */

export type GroundMap = {
  texture: THREE.CanvasTexture
  mask: THREE.CanvasTexture
  isGrass: (x: number, z: number) => boolean
  isSand: (x: number, z: number) => boolean
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff
  }
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Quadratic curve from home to a zone, bowed sideways so paths feel laid by hand. */
function pathTo(zoneIndex: number, cx: number, cz: number) {
  const home = zoneById.home.center
  const dx = cx - home[0]
  const dz = cz - home[1]
  const len = Math.hypot(dx, dz)
  const bow = (zoneIndex % 2 === 0 ? 1 : -1) * Math.min(9, len * 0.18)
  const mx = (home[0] + cx) / 2 + (-dz / len) * bow
  const mz = (home[1] + cz) / 2 + (dx / len) * bow
  return { from: home, ctrl: [mx, mz] as [number, number], to: [cx, cz] as [number, number] }
}

const cache = new Map<number, GroundMap>()

export function getGroundMap(size: 2048 | 1024): GroundMap {
  const hit = cache.get(size)
  if (hit) return hit

  const s = size / WORLD // px per metre
  const px = (x: number) => (x + HALF) * s
  const pz = (z: number) => (z + HALF) * s
  const m = (v: number) => v * s

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const MASK = 512
  const ms = MASK / WORLD
  const mask = document.createElement('canvas')
  mask.width = MASK
  mask.height = MASK
  const mk = mask.getContext('2d')!
  const mpx = (x: number) => (x + HALF) * ms
  const mpz = (z: number) => (z + HALF) * ms

  const rand = rng(42)

  // --- water everywhere, then the island as sand, then grass inset by the beach ---
  ctx.fillStyle = palette.waterShallow
  ctx.fillRect(0, 0, size, size)
  mk.fillStyle = '#000'
  mk.fillRect(0, 0, MASK, MASK)

  const ih = ISLAND.half
  roundRectPath(ctx, px(-ih), pz(-ih), m(ih * 2), m(ih * 2), m(ISLAND.radius))
  ctx.fillStyle = palette.sand
  ctx.fill()
  roundRectPath(mk, mpx(-ih), mpz(-ih), ih * 2 * ms, ih * 2 * ms, ISLAND.radius * ms)
  mk.fillStyle = '#f00'
  mk.fill()

  const gh = ih - ISLAND.beach
  roundRectPath(ctx, px(-gh), pz(-gh), m(gh * 2), m(gh * 2), m(ISLAND.radius - ISLAND.beach))
  ctx.fillStyle = palette.grass
  ctx.fill()
  roundRectPath(mk, mpx(-gh), mpz(-gh), gh * 2 * ms, gh * 2 * ms, (ISLAND.radius - ISLAND.beach) * ms)
  mk.fillStyle = '#fff'
  mk.fill()

  // --- grass mottling, clipped to the grass shape: large soft patches, then fine speckle ---
  ctx.save()
  roundRectPath(ctx, px(-gh), pz(-gh), m(gh * 2), m(gh * 2), m(ISLAND.radius - ISLAND.beach))
  ctx.clip()
  for (let i = 0; i < 1800; i++) {
    const x = (rand() * 2 - 1) * gh
    const z = (rand() * 2 - 1) * gh
    const r = 2 + rand() * 7
    ctx.fillStyle = rand() < 0.5 ? palette.grassDark : palette.grassLight
    ctx.globalAlpha = 0.14 + rand() * 0.16
    ctx.beginPath()
    ctx.ellipse(px(x), pz(z), m(r), m(r * (0.5 + rand() * 0.6)), rand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 9000; i++) {
    const x = (rand() * 2 - 1) * gh
    const z = (rand() * 2 - 1) * gh
    const r = 0.25 + rand() * 0.9
    ctx.fillStyle = rand() < 0.45 ? '#6c9a3e' : rand() < 0.5 ? palette.grassLight : '#9fbf58'
    ctx.globalAlpha = 0.18 + rand() * 0.2
    ctx.beginPath()
    ctx.ellipse(px(x), pz(z), m(r), m(r * 0.6), rand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  // Fine grain: a small value-noise tile drawn over the grass with overlay blending.
  {
    const N = 256
    const noise = document.createElement('canvas')
    noise.width = N
    noise.height = N
    const nc = noise.getContext('2d')!
    const img = nc.createImageData(N, N)
    const base = new Float32Array(16 * 16)
    for (let i = 0; i < base.length; i++) base[i] = rand()
    const lattice = (x: number, y: number) => base[((y & 15) << 4) | (x & 15)]
    const smooth = (x: number, y: number, f: number) => {
      const fx = (x * f) / N
      const fy = (y * f) / N
      const x0 = Math.floor(fx)
      const y0 = Math.floor(fy)
      const tx = fx - x0
      const ty = fy - y0
      const a = lattice(x0, y0)
      const b = lattice(x0 + 1, y0)
      const c = lattice(x0, y0 + 1)
      const d = lattice(x0 + 1, y0 + 1)
      return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty
    }
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const v = smooth(x, y, 16) * 0.5 + smooth(x, y, 8) * 0.3 + rand() * 0.2
        const k = (y * N + x) * 4
        const g = Math.round(90 + v * 130)
        img.data[k] = g
        img.data[k + 1] = g
        img.data[k + 2] = g
        img.data[k + 3] = 255
      }
    nc.putImageData(img, 0, 0)
    ctx.globalCompositeOperation = 'overlay'
    ctx.globalAlpha = 0.5
    const tile = m(12)
    for (let y = 0; y < size; y += tile) for (let x = 0; x < size; x += tile) ctx.drawImage(noise, x, y, tile, tile)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
  }
  // Dry, yellowed drifts.
  for (let i = 0; i < 160; i++) {
    const x = (rand() * 2 - 1) * gh
    const z = (rand() * 2 - 1) * gh
    const r = 3 + rand() * 6
    ctx.fillStyle = '#b7b85a'
    ctx.globalAlpha = 0.1 + rand() * 0.1
    ctx.beginPath()
    ctx.ellipse(px(x), pz(z), m(r), m(r * 0.5), rand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.restore()

  // --- sand patches ---
  const sandBlob = (x: number, z: number, rx: number, rz: number, rot: number) => {
    ctx.fillStyle = palette.sand
    ctx.beginPath()
    ctx.ellipse(px(x), pz(z), m(rx), m(rz), rot, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = palette.sandDark
    ctx.globalAlpha = 0.35
    for (let i = 0; i < 40; i++) {
      const a = rand() * Math.PI * 2
      const d = rand()
      ctx.beginPath()
      ctx.arc(px(x) + Math.cos(a) * m(rx) * d * 0.9, pz(z) + Math.sin(a) * m(rz) * d * 0.9, m(0.3 + rand() * 0.9), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    mk.fillStyle = '#f00'
    mk.beginPath()
    mk.ellipse(mpx(x), mpz(z), rx * ms, rz * ms, rot, 0, Math.PI * 2)
    mk.fill()
  }
  const pg = zoneById.playground.center
  sandBlob(pg[0], pg[1] - 3, 30, 33, 0)
  sandBlob(-76, 56, 12, 8, -0.4)
  sandBlob(70, -58, 12, 16, 0.9)
  sandBlob(-70, -62, 10, 8, 0.2)
  sandBlob(30, 70, 9, 7, 1.1)

  // --- tile pattern (drawn once, used as a pattern so the grid is continuous) ---
  const tiles = document.createElement('canvas')
  tiles.width = size
  tiles.height = size
  const tc = tiles.getContext('2d')!
  tc.fillStyle = palette.tile
  tc.fillRect(0, 0, size, size)
  const TILE = 1.25
  const n = Math.ceil(WORLD / TILE)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const r = rand()
      if (r < 0.22) tc.fillStyle = palette.tileLight
      else if (r < 0.4) tc.fillStyle = palette.tileDark
      else continue
      tc.fillRect(m(i * TILE), m(j * TILE), m(TILE), m(TILE))
    }
  tc.strokeStyle = palette.grout
  tc.lineWidth = Math.max(1, Math.round(s * 0.18))
  tc.beginPath()
  for (let i = 0; i <= n; i++) {
    tc.moveTo(m(i * TILE), 0)
    tc.lineTo(m(i * TILE), size)
    tc.moveTo(0, m(i * TILE))
    tc.lineTo(size, m(i * TILE))
  }
  tc.stroke()
  const pattern = ctx.createPattern(tiles, 'no-repeat')!

  // --- paths: dark edge, then tiles ---
  const paths = zones.filter((z) => z.id !== 'home').map((z, i) => ({ ...pathTo(i, z.center[0], z.center[1]), width: PATH_WIDTH[z.id] }))
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  mk.lineCap = 'round'
  for (const p of paths) {
    ctx.strokeStyle = '#8f8a4f'
    ctx.globalAlpha = 0.35
    ctx.lineWidth = m(p.width + 3.2)
    ctx.beginPath()
    ctx.moveTo(px(p.from[0]), pz(p.from[1]))
    ctx.quadraticCurveTo(px(p.ctrl[0]), pz(p.ctrl[1]), px(p.to[0]), pz(p.to[1]))
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  for (const p of paths) {
    ctx.strokeStyle = palette.tileEdge
    ctx.lineWidth = m(p.width + 0.9)
    ctx.beginPath()
    ctx.moveTo(px(p.from[0]), pz(p.from[1]))
    ctx.quadraticCurveTo(px(p.ctrl[0]), pz(p.ctrl[1]), px(p.to[0]), pz(p.to[1]))
    ctx.stroke()
  }
  for (const p of paths) {
    ctx.strokeStyle = pattern
    ctx.lineWidth = m(p.width)
    ctx.beginPath()
    ctx.moveTo(px(p.from[0]), pz(p.from[1]))
    ctx.quadraticCurveTo(px(p.ctrl[0]), pz(p.ctrl[1]), px(p.to[0]), pz(p.to[1]))
    ctx.stroke()
    mk.strokeStyle = '#000'
    mk.lineWidth = (p.width + 1.2) * ms
    mk.beginPath()
    mk.moveTo(mpx(p.from[0]), mpz(p.from[1]))
    mk.quadraticCurveTo(mpx(p.ctrl[0]), mpz(p.ctrl[1]), mpx(p.to[0]), mpz(p.to[1]))
    mk.stroke()
  }

  // --- plazas ---
  for (const z of zones) {
    const r = PLAZA_RADIUS[z.id]
    ctx.fillStyle = palette.tileEdge
    ctx.beginPath()
    ctx.arc(px(z.center[0]), pz(z.center[1]), m(r + 0.45), 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = pattern
    ctx.beginPath()
    ctx.arc(px(z.center[0]), pz(z.center[1]), m(r), 0, Math.PI * 2)
    ctx.fill()
    mk.fillStyle = '#000'
    mk.beginPath()
    mk.arc(mpx(z.center[0]), mpz(z.center[1]), (r + 0.8) * ms, 0, Math.PI * 2)
    mk.fill()
  }

  // --- textures ---
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
  // Island geometry UVs are world x / -z in metres; map them onto 0..1.
  texture.repeat.set(1 / WORLD, 1 / WORLD)
  texture.offset.set(0.5, 0.5)

  const maskTex = new THREE.CanvasTexture(mask)
  maskTex.colorSpace = THREE.NoColorSpace
  maskTex.minFilter = THREE.LinearFilter
  maskTex.magFilter = THREE.LinearFilter
  maskTex.generateMipmaps = false

  const data = mk.getImageData(0, 0, MASK, MASK).data
  const at = (x: number, z: number) => {
    const i = Math.min(MASK - 1, Math.max(0, Math.floor((x + HALF) * ms)))
    const j = Math.min(MASK - 1, Math.max(0, Math.floor((z + HALF) * ms)))
    const k = (j * MASK + i) * 4
    return { r: data[k], g: data[k + 1] }
  }

  const out: GroundMap = {
    texture,
    mask: maskTex,
    isGrass: (x, z) => at(x, z).g > 128,
    isSand: (x, z) => {
      const c = at(x, z)
      return c.r > 128 && c.g < 128
    },
  }
  cache.set(size, out)
  return out
}
