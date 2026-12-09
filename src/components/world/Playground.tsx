import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BallCollider, CylinderCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useAppStore } from '@/store/useAppStore'
import { audio } from '@/lib/audio'
import { palette, stuntPark } from './layout'
import { StuntPark } from './StuntPark'

/** Bowling (pins that fall over count on the HUD), a brick wall, and the Hot Wheels stunt park. */
export function Playground({ low }: { low: boolean }) {
  const { lane, pins: pinStart, ball } = stuntPark.bowling
  const [bx, bz] = stuntPark.bricks
  const pins = useRef<(RapierRigidBody | null)[]>([])
  const fallen = useRef<boolean[]>([])
  const clock = useRef(0)
  const addKnocked = useAppStore((s) => s.addKnocked)

  // Pin layout: 1-2-3-4 triangle pointing at the approach; you bowl southwards.
  const pinPositions: [number, number][] = []
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) pinPositions.push([pinStart[0] + (i - row / 2) * 0.9, pinStart[1] + row * 0.8])

  useFrame((_, dt) => {
    clock.current += dt
    if (clock.current < 0.4) return
    clock.current = 0
    pins.current.forEach((p, i) => {
      if (!p || fallen.current[i]) return
      const r = p.rotation()
      // Tilt from upright: |up · rotated up| < cos(50°)
      const upY = 1 - 2 * (r.x * r.x + r.z * r.z)
      if (upY < 0.64) {
        fallen.current[i] = true
        addKnocked()
        audio.chime('pin')
      }
    })
  })

  const bricksW = low ? 4 : 6
  const bricksH = low ? 3 : 5

  return (
    <group>
      <StuntPark />

      {/* lane */}
      <mesh position={[lane[0], 0.02, lane[1]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5, 20]} />
        <meshStandardMaterial color={palette.wood} roughness={1} />
      </mesh>

      {pinPositions.map(([x, z], i) => (
        <RigidBody
          key={i}
          ref={(el) => {
            pins.current[i] = el
          }}
          colliders={false}
          density={0.6}
          friction={0.6}
          restitution={0.15}
          position={[x, 0.75, z]}
          angularDamping={0.4}
        >
          <CylinderCollider args={[0.67, 0.2]} />
          <mesh castShadow receiveShadow>
            <capsuleGeometry args={[0.22, 0.9, 4, 10]} />
            <meshStandardMaterial color={palette.cream} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.235, 0.235, 0.12, 12]} />
            <meshStandardMaterial color={palette.coral} roughness={0.7} />
          </mesh>
        </RigidBody>
      ))}

      {/* ball */}
      <RigidBody colliders={false} density={2.2} friction={0.5} restitution={0.2} position={[ball[0], 0.55, ball[1]]} angularDamping={0.6} linearDamping={0.1}>
        <BallCollider args={[0.55]} />
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.55, 20, 20]} />
          <meshStandardMaterial color={palette.navy} roughness={0.5} />
        </mesh>
      </RigidBody>

      {/* brick wall */}
      {Array.from({ length: bricksH }).flatMap((_, row) =>
        Array.from({ length: bricksW }).map((_, col) => {
          const offset = row % 2 === 0 ? 0 : 0.5
          const x = bx + (col - (bricksW - 1) / 2 + offset) * 1.02
          return (
            <RigidBody key={`${row}-${col}`} colliders="cuboid" density={0.5} friction={0.9} restitution={0.02} position={[x, 0.26 + row * 0.52, bz]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[1, 0.5, 0.5]} />
                <meshStandardMaterial color={(row + col) % 3 === 0 ? palette.mustard : palette.coral} roughness={0.9} />
              </mesh>
            </RigidBody>
          )
        }),
      )}
    </group>
  )
}
