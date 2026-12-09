/**
 * Driving input, merged from keyboard and the touch joystick. Mutable and
 * read every physics step; no React state involved.
 */
export const input = {
  /** -1 (reverse) .. 1 (forward) */
  forward: 0,
  /** -1 (left) .. 1 (right) */
  turn: 0,
  brake: false,
  boost: false,
  horn: false,
}

const keys = {
  forward: new Set(['KeyW', 'ArrowUp']),
  back: new Set(['KeyS', 'ArrowDown']),
  left: new Set(['KeyA', 'ArrowLeft']),
  right: new Set(['KeyD', 'ArrowRight']),
  brake: new Set(['Space']),
  boost: new Set(['ShiftLeft', 'ShiftRight']),
}

const down = new Set<string>()
const joystick = { forward: 0, turn: 0 }

function recompute() {
  const kf = (down.has('KeyW') || down.has('ArrowUp') ? 1 : 0) - (down.has('KeyS') || down.has('ArrowDown') ? 1 : 0)
  const kt = (down.has('KeyD') || down.has('ArrowRight') ? 1 : 0) - (down.has('KeyA') || down.has('ArrowLeft') ? 1 : 0)
  input.forward = Math.abs(joystick.forward) > 0.05 ? joystick.forward : kf
  input.turn = Math.abs(joystick.turn) > 0.05 ? joystick.turn : kt
  input.brake = [...keys.brake].some((k) => down.has(k))
  input.boost = [...keys.boost].some((k) => down.has(k))
}

export function setJoystick(forward: number, turn: number) {
  joystick.forward = Math.max(-1, Math.min(1, forward))
  joystick.turn = Math.max(-1, Math.min(1, turn))
  recompute()
}

export function setBrake(on: boolean) {
  if (on) down.add('Space')
  else down.delete('Space')
  recompute()
}

type Listener = (action: 'interact' | 'reset' | 'escape' | 'night' | 'mute') => void
const listeners = new Set<Listener>()
export function onAction(fn: Listener) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

const DRIVE_KEYS = new Set([...keys.forward, ...keys.back, ...keys.left, ...keys.right, ...keys.brake, ...keys.boost])

let installed = false
/** Installs the global keyboard listeners once. */
export function installKeyboard() {
  if (installed) return
  installed = true
  if (import.meta.env.DEV) (window as unknown as { __input: typeof input }).__input = input
  const isTyping = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null
    return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
  }
  window.addEventListener('keydown', (e) => {
    if (isTyping(e)) return
    if (DRIVE_KEYS.has(e.code)) {
      // Keep the page from scrolling while driving.
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
      down.add(e.code)
      recompute()
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      if (e.code === 'Enter' && (e.target as HTMLElement)?.tagName === 'BUTTON') return
      if (e.code === 'Enter' && (e.target as HTMLElement)?.tagName === 'A') return
      listeners.forEach((l) => l('interact'))
    } else if (e.code === 'KeyR') {
      listeners.forEach((l) => l('reset'))
    } else if (e.code === 'KeyN') {
      listeners.forEach((l) => l('night'))
    } else if (e.code === 'KeyM') {
      listeners.forEach((l) => l('mute'))
    } else if (e.code === 'KeyH') {
      input.horn = true
    } else if (e.code === 'Escape') {
      listeners.forEach((l) => l('escape'))
    }
  })
  window.addEventListener('keyup', (e) => {
    if (DRIVE_KEYS.has(e.code)) {
      down.delete(e.code)
      recompute()
    } else if (e.code === 'KeyH') input.horn = false
  })
  window.addEventListener('blur', () => {
    down.clear()
    input.horn = false
    recompute()
  })
}
