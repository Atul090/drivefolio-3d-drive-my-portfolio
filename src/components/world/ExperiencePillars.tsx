import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Label } from './Label'
import { education, experience } from '@/data/portfolio'
import { GROUND_TEXT_ROT, palette, zoneById } from './layout'

/** Months between two yyyy-mm strings (or now). */
function months(start: string, end: string | 'present') {
  const [sy, sm] = start.split('-').map(Number)
  const now = new Date()
  const [ey, em] = end === 'present' ? [now.getFullYear(), now.getMonth() + 1] : end.split('-').map(Number)
  return Math.max(1, (ey - sy) * 12 + (em - sm))
}

/**
 * Experience as a row of pillars whose height follows the duration of each
 * role, newest first, with a ground line linking them. Static, so you can
 * lean on them.
 */
export function ExperiencePillars() {
  const [cx, cz] = zoneById.experience.center
  const items = [
    ...experience.map((e) => ({ id: e.id, h: Math.min(7, 1.6 + months(e.start, e.end) * 0.2), title: e.role, sub: e.company, period: e.period, color: palette.teal })),
    { id: 'edu', h: 2.2, title: education.degree, sub: education.institution.split(',')[0], period: education.detail.split(' · ')[1] ?? 'Class of 2023', color: palette.mustard },
  ]
  const gap = 6
  const x0 = cx - ((items.length - 1) * gap) / 2

  return (
    <group>
      {/* ground line */}
      <mesh position={[cx, 0.06, cz]} receiveShadow>
        <boxGeometry args={[(items.length - 1) * gap + 2, 0.08, 0.25]} />
        <meshStandardMaterial color={palette.cream} roughness={1} />
      </mesh>

      {items.map((it, i) => {
        const x = x0 + i * gap
        const w = 1.8
        return (
          <RigidBody key={it.id} type="fixed" colliders={false} position={[x, 0, cz]}>
            <CuboidCollider args={[w / 2, it.h / 2, w / 2]} position={[0, it.h / 2, 0]} />
            <mesh position={[0, it.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, it.h, w]} />
              <meshStandardMaterial color={it.color} roughness={0.8} />
            </mesh>
            {/* cap */}
            <mesh position={[0, it.h + 0.1, 0]} castShadow>
              <boxGeometry args={[w + 0.3, 0.2, w + 0.3]} />
              <meshStandardMaterial color={palette.cream} roughness={0.9} />
            </mesh>
            {/* label on the camera-facing side */}
            <Label
              lines={[
                { text: it.period, size: 0.26, color: palette.ink, weight: 700 },
                { text: it.sub, size: 0.2, color: palette.ink, weight: 500, family: 'sans', gap: 0.04 },
              ]}
              width={w - 0.1}
              position={[0, Math.min(it.h - 0.75, 2.4), w / 2 + 0.02]}
              ppu={128}
            />
            <Label
              lines={[{ text: it.title, size: 0.42, color: palette.slate, weight: 700 }]}
              width={5.5}
              position={[0, 0.02, w / 2 + 1.7]}
              rotation={[-Math.PI / 2, 0, GROUND_TEXT_ROT]}
              ppu={64}
            />
          </RigidBody>
        )
      })}
    </group>
  )
}
