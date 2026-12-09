import { useEffect, useRef } from 'react'
import { zones } from '@/data/portfolio'
import { carState, useAppStore } from '@/store/useAppStore'
import { BOUNDS, billboards } from '@/components/world/layout'

const SIZE = 148
const scale = SIZE / (BOUNDS * 2)
const px = (x: number) => SIZE / 2 + x * scale
const pz = (z: number) => SIZE / 2 + z * scale

/** Top-down map of the world with the car's position and heading. Updated outside React. */
export function Minimap() {
  const car = useRef<SVGGElement>(null)
  const active = useAppStore((s) => s.activeZone)

  useEffect(() => {
    let raf = 0
    const tick = () => {
      if (car.current) {
        car.current.setAttribute('transform', `translate(${px(carState.x)} ${pz(carState.z)}) rotate(${(carState.heading * 180) / Math.PI})`)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="Map of the world showing where the car is" className="block">
      <rect x={0.5} y={0.5} width={SIZE - 1} height={SIZE - 1} rx={8} fill="rgba(13,15,20,0.55)" stroke="rgba(245,247,250,0.12)" />
      {zones.map((z) => {
        const on = z.id === active
        return (
          <g key={z.id}>
            <circle cx={px(z.center[0])} cy={pz(z.center[1])} r={z.radius * scale} fill={on ? 'rgba(255,107,87,0.18)' : 'rgba(245,247,250,0.05)'} stroke={on ? '#ff6b57' : 'rgba(245,247,250,0.2)'} strokeWidth={1} />
            <text x={px(z.center[0])} y={pz(z.center[1]) + 3} textAnchor="middle" fontSize={7} fontFamily="var(--font-mono)" fill={on ? '#f5f7fa' : '#969ba8'} letterSpacing={0.5}>
              {z.label.toUpperCase()}
            </text>
          </g>
        )
      })}
      {billboards.map((b) => (
        <rect key={b.id} x={px(b.x) - 2} y={pz(b.z) - 1} width={4} height={2} fill="#1e2a44" />
      ))}
      <g ref={car}>
        <polygon points="0,-5 3.5,4 0,2.5 -3.5,4" fill="#ff6b57" />
      </g>
    </svg>
  )
}
