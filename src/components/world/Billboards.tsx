import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Label } from './Label'
import { projects } from '@/data/portfolio'
import { useAppStore } from '@/store/useAppStore'
import { billboards, palette } from './layout'
import { glowMaterial, lampMaterial } from './theme'

const W = 6
const H = 3.4
const Y = 2.6

/**
 * One billboard per project. Drive up to one and it lights up; open it with
 * E or the HUD button to read the case study (real HTML, not in the canvas).
 */
export function Billboards() {
  const focused = useAppStore((s) => s.focusedProject)
  return (
    <group>
      {billboards.map((b) => {
        const p = projects.find((x) => x.id === b.id)!
        const hot = focused === b.id
        const metric = p.impact[0]
        return (
          <RigidBody key={b.id} type="fixed" colliders={false} position={[b.x, 0, b.z]} rotation={[0, b.yaw, 0]}>
            {/* posts */}
            {[-W / 2 + 0.4, W / 2 - 0.4].map((x) => (
              <group key={x}>
                <CuboidCollider args={[0.18, Y / 2, 0.18]} position={[x, Y / 2, 0]} />
                <mesh position={[x, Y / 2, 0]} castShadow>
                  <boxGeometry args={[0.36, Y, 0.36]} />
                  <meshStandardMaterial color={palette.woodDark} roughness={0.9} />
                </mesh>
              </group>
            ))}
            {/* panel */}
            <CuboidCollider args={[W / 2, H / 2, 0.15]} position={[0, Y + H / 2 - 0.4, 0]} />
            <mesh position={[0, Y + H / 2 - 0.4, 0]} castShadow receiveShadow>
              <boxGeometry args={[W, H, 0.3]} />
              <meshStandardMaterial color={hot ? palette.cream : palette.navy} roughness={0.85} emissive={hot ? palette.cream : '#000000'} emissiveIntensity={hot ? 0.15 : 0} />
            </mesh>
            {/* lit at night: lamp bar above, warm wash over the face */}
            <mesh material={lampMaterial} position={[0, Y + H - 0.25, 0.22]} castShadow>
              <boxGeometry args={[W * 0.45, 0.14, 0.22]} />
            </mesh>
            <mesh material={glowMaterial} position={[0, Y + H / 2 - 0.4, 0.158]}>
              <planeGeometry args={[W - 0.3, H - 0.3]} />
            </mesh>
            <Label
              lines={[
                { text: `${p.index}  ${p.org.toUpperCase()}`, size: 0.24, color: palette.coral, weight: 700, family: 'mono', letterSpacing: 0.02 },
                { text: p.title, size: 0.62, color: hot ? palette.ink : palette.cream, weight: 700, gap: 0.12 },
                { text: p.kicker, size: 0.24, color: hot ? palette.slate : '#aeb6c8', weight: 500, family: 'sans', gap: 0.2 },
                ...(metric ? [{ text: `${metric.value}  ${metric.label}`, size: 0.3, color: palette.coral, weight: 700, gap: 0.22 }] : []),
              ]}
              width={W - 0.3}
              height={H - 0.2}
              align="left"
              padding={0.28}
              position={[0, Y + H / 2 - 0.4, 0.17]}
              ppu={96}
            />
            {/* parking mark */}
            <mesh position={[0, 0.01, 4.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <ringGeometry args={[2.2, 2.5, 40]} />
              <meshStandardMaterial color={hot ? palette.coral : palette.cream} roughness={1} />
            </mesh>
          </RigidBody>
        )
      })}
    </group>
  )
}
