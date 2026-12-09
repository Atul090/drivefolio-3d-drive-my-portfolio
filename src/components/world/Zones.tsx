import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { zones } from '@/data/portfolio'
import { carState, useAppStore } from '@/store/useAppStore'
import { BILLBOARD_FOCUS_RADIUS, billboards } from './layout'

/**
 * Decides which area the car is in and which billboard it is parked next
 * to. Cheap distance checks a few times a second; writes to the store only
 * on change.
 */
export function Zones() {
  const clock = useRef(0)
  useFrame((_, dt) => {
    clock.current += dt
    if (clock.current < 0.12) return
    clock.current = 0
    const { x, z } = carState

    let best = zones[0]
    let bestD = Infinity
    for (const zn of zones) {
      const d = Math.hypot(x - zn.center[0], z - zn.center[1])
      if (d < zn.radius && d < bestD) {
        best = zn
        bestD = d
      }
    }
    const s = useAppStore.getState()
    if (bestD === Infinity) {
      // Between areas: keep the last one.
    } else if (s.activeZone !== best.id) s.setActiveZone(best.id)

    let focus: string | null = null
    let fd = BILLBOARD_FOCUS_RADIUS
    for (const b of billboards) {
      const d = Math.hypot(x - b.x, z - (b.z + 4.5))
      if (d < fd) {
        fd = d
        focus = b.id
      }
    }
    if (s.focusedProject !== focus) s.setFocusedProject(focus)
  })
  return null
}
