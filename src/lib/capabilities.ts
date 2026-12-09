/**
 * Decides whether to start the drivable world or show the fallback card that
 * points to the regular site. Runs once at startup.
 */

export type ViewMode = 'play' | 'fallback'

export type Capabilities = {
  mode: ViewMode
  reducedMotion: boolean
  touch: boolean
  /** Lower geometry/shadow budget: phones, few cores, low memory. */
  lowPower: boolean
  reasons: string[]
  /** Capped device pixel ratio for the renderer. */
  dpr: number
}

type NavigatorExtra = Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean }
}

function probeWebGL(): { ok: boolean; renderer: string } {
  try {
    const canvas = document.createElement('canvas')
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (canvas.getContext('webgl') as WebGLRenderingContext | null)
    if (!gl) return { ok: false, renderer: '' }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return { ok: true, renderer }
  } catch {
    return { ok: false, renderer: '' }
  }
}

const STORAGE_KEY = 'ads:view'

/** `?view=play|fallback` in the URL wins; otherwise the user's saved choice. */
export function readModeOverride(): ViewMode | null {
  try {
    const q = new URLSearchParams(window.location.search).get('view')
    if (q === 'play' || q === 'fallback') return q
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'play' || v === 'fallback' ? v : null
  } catch {
    return null
  }
}

export function writeModeOverride(mode: ViewMode | null) {
  try {
    if (mode) localStorage.setItem(STORAGE_KEY, mode)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* private mode etc. */
  }
}

export function detectCapabilities(): Capabilities {
  const reasons: string[] = []
  const nav = navigator as NavigatorExtra

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const touch = window.matchMedia('(pointer: coarse)').matches
  const narrow = window.innerWidth < 768

  const gl = probeWebGL()
  if (!gl.ok) reasons.push('no WebGL')
  else if (/swiftshader|llvmpipe|software/i.test(gl.renderer)) reasons.push('software renderer')
  if (nav.connection?.saveData) reasons.push('data saver')
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 2) reasons.push('low memory')
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) reasons.push('few cores')
  // The world is motion by definition; reduced-motion users get the fallback card and can opt in.
  if (reducedMotion) reasons.push('reduced motion')

  // Phones, and desktops that report very little memory or very few cores. Ordinary 4-core laptops
  // start on high; PerformanceMonitor steps them down if the frame rate says so.
  const lowPower =
    (touch && narrow) ||
    (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) ||
    (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2)

  const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2)

  const override = readModeOverride()
  const mode: ViewMode = override ?? (reasons.length > 0 ? 'fallback' : 'play')

  return { mode, reducedMotion, touch, lowPower, reasons, dpr }
}
