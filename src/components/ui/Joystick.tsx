import { useRef } from 'react'
import { setBrake, setJoystick } from '@/lib/input'

const RADIUS = 60 // px, half of .joy minus knob

/** On-screen joystick for touch devices. Drag anywhere on the pad. */
export function Joystick() {
  const pad = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const active = useRef<number | null>(null)

  const update = (e: React.PointerEvent) => {
    const el = pad.current
    if (!el) return
    const r = el.getBoundingClientRect()
    let dx = e.clientX - (r.left + r.width / 2)
    let dy = e.clientY - (r.top + r.height / 2)
    const len = Math.hypot(dx, dy)
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS
      dy = (dy / len) * RADIUS
    }
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`
    setJoystick(-dy / RADIUS, dx / RADIUS)
  }

  const release = () => {
    active.current = null
    if (knob.current) knob.current.style.transform = ''
    setJoystick(0, 0)
  }

  return (
    <div className="pointer-events-auto flex items-end gap-4">
      <div
        ref={pad}
        className="joy"
        role="application"
        aria-label="Driving joystick"
        onPointerDown={(e) => {
          active.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          update(e)
        }}
        onPointerMove={(e) => {
          if (active.current === e.pointerId) update(e)
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div ref={knob} className="joy-knob" />
      </div>
      <button
        type="button"
        className="touch-btn"
        aria-label="Brake"
        onPointerDown={() => setBrake(true)}
        onPointerUp={() => setBrake(false)}
        onPointerCancel={() => setBrake(false)}
        onPointerLeave={() => setBrake(false)}
      >
        Brake
      </button>
    </div>
  )
}
