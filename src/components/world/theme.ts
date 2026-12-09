import * as THREE from 'three'
import type { ThemeName } from '@/lib/theme'
import { useAppStore } from '@/store/useAppStore'

/**
 * Everything in the world that changes between day and night. <Atmosphere>
 * lerps `themeState.current` toward `themeState.target` every frame; lights,
 * fog, the grass and water shaders and the shared materials below read from
 * `current`, so a toggle is a two-second dusk rather than a cut.
 *
 * Light intensities are in three.js's physically-correct units: an upward
 * face receives roughly (hemiIntensity + sunIntensity × 0.82) / π of its
 * albedo. Day is tuned to land near 1.1 so the pastel colours stay bright.
 */
export type Theme = {
  clear: THREE.Color
  fog: THREE.Color
  fogNear: number
  fogFar: number
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  hemiIntensity: number
  sun: THREE.Color
  sunIntensity: number
  grassBase: THREE.Color
  grassTip: THREE.Color
  /** Yellowed blades mixed into clumps. */
  grassDry: THREE.Color
  skyZenith: THREE.Color
  /** Also the fog colour, so sea, sky and haze meet in one tone. */
  skyHorizon: THREE.Color
  cloud: THREE.Color
  waterDeep: THREE.Color
  waterShallow: THREE.Color
  foam: THREE.Color
  /** Multiplies every in-world text label. */
  labelTint: THREE.Color
  /** 0 = lamps off (day) … 1 = lamps on (night). */
  lamp: number
}

const c = (hex: string) => new THREE.Color(hex)

/** Direction to the sun (and the moon at night). Matches the directional light's position. */
export const SUN_DIR = new THREE.Vector3(12, 24, 8).normalize()

export const THEMES: Record<ThemeName, Theme> = {
  day: {
    clear: c('#3b9ac0'),
    fog: c('#b4dde9'),
    fogNear: 95,
    fogFar: 230,
    hemiSky: c('#fff6e6'),
    hemiGround: c('#9fb27a'),
    hemiIntensity: 1.75,
    sun: c('#fff1d6'),
    sunIntensity: 2.1,
    grassBase: c('#5b9a33'),
    grassTip: c('#c6e36e'),
    grassDry: c('#c8c56a'),
    skyZenith: c('#4e9fdc'),
    skyHorizon: c('#b4dde9'),
    cloud: c('#ffffff'),
    waterDeep: c('#3b9ac0'),
    waterShallow: c('#86d6dc'),
    foam: c('#eefbfb'),
    labelTint: c('#ffffff'),
    lamp: 0,
  },
  night: {
    clear: c('#0b1630'),
    fog: c('#101f3f'),
    fogNear: 70,
    fogFar: 200,
    hemiSky: c('#3d4f99'),
    hemiGround: c('#1b2238'),
    hemiIntensity: 1.1,
    sun: c('#aebcff'),
    sunIntensity: 1.3,
    grassBase: c('#1d3a22'),
    grassTip: c('#4a7d50'),
    grassDry: c('#2f4a33'),
    skyZenith: c('#050a1a'),
    skyHorizon: c('#101f3f'),
    cloud: c('#2b3759'),
    waterDeep: c('#0d2140'),
    waterShallow: c('#163a5c'),
    foam: c('#5d7a99'),
    labelTint: c('#a9b3cf'),
    lamp: 1,
  },
}

const COLOR_KEYS = ['clear', 'fog', 'hemiSky', 'hemiGround', 'sun', 'grassBase', 'grassTip', 'grassDry', 'skyZenith', 'skyHorizon', 'cloud', 'waterDeep', 'waterShallow', 'foam', 'labelTint'] as const
const NUMBER_KEYS = ['fogNear', 'fogFar', 'hemiIntensity', 'sunIntensity', 'lamp'] as const

function cloneTheme(t: Theme): Theme {
  const out = { ...t }
  for (const k of COLOR_KEYS) out[k] = t[k].clone()
  return out
}

const initial = THEMES[useAppStore.getState().theme]

/** Live values. The Color instances in `current` are stable, so materials can hold them by reference. */
export const themeState = {
  current: cloneTheme(initial),
  target: initial,
}

export function setThemeTarget(name: ThemeName) {
  themeState.target = THEMES[name]
}

export function lerpTheme(dt: number) {
  const k = 1 - Math.exp(-dt * 1.6)
  const a = themeState.current
  const b = themeState.target
  for (const key of COLOR_KEYS) a[key].lerp(b[key], k)
  for (const key of NUMBER_KEYS) a[key] += (b[key] - a[key]) * k
}

/** Scene fog, assigned once in Canvas.onCreated and mutated by <Atmosphere>. */
export const sceneFog = new THREE.Fog(initial.fog.clone(), initial.fogNear, initial.fogFar)

/* ---------- shared materials that react to the lamp value ---------- */

/** Lantern glass, billboard lamp bars, anything that should glow at night. */
export const lampMaterial = new THREE.MeshStandardMaterial({ color: '#ffd85c', emissive: '#ffd85c', emissiveIntensity: 0.5, roughness: 0.4 })
/** Radial falloff for light pools: bright centre, transparent edge. */
function makePoolTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Warm pool of light on the ground under a lantern. */
export const poolMaterial = new THREE.MeshBasicMaterial({ color: '#ff9f45', map: makePoolTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
/** Soft wash over a billboard face. */
export const glowMaterial = new THREE.MeshBasicMaterial({ color: '#ffe3b3', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
export const poolGeometry = new THREE.PlaneGeometry(11, 11)

export function applySharedMaterials() {
  const l = themeState.current.lamp
  lampMaterial.emissiveIntensity = 0.5 + l * 1.9
  poolMaterial.opacity = l * 0.75
  glowMaterial.opacity = l * 0.22
}
