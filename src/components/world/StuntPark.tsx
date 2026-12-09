import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { palette, stuntPark } from './layout'

/**
 * Hot Wheels in the playground: a loop, a jump ramp with a hoop to fly
 * through, a quarter pipe and two booster pads. Curved surfaces are built from
 * short cuboid planks (robust against a fast car); the visuals are orange
 * track with blue rails. Everything here is static.
 */

const PLANK = 0.3 // track thickness
const RAIL_H = 0.9

const trackMat = new THREE.MeshStandardMaterial({ color: palette.track, roughness: 0.75 })
const trackDarkMat = new THREE.MeshStandardMaterial({ color: palette.trackDark, roughness: 0.8 })
const railMat = new THREE.MeshStandardMaterial({ color: palette.rail, roughness: 0.7 })
const chevronMat = new THREE.MeshBasicMaterial({ color: palette.chevron })
const postMat = new THREE.MeshStandardMaterial({ color: palette.navy, roughness: 0.85 })

/* ------------------------------------------------------------------ loop */

function Loop() {
  const { bottom, radius: r, width: w, shift } = stuntPark.loop
  const N = 48
  // Each plank is yawed about its own normal so the track follows the helix without sideways steps.
  const pitch = Math.atan2(shift / (2 * Math.PI), r)
  const segLen = Math.hypot(2 * Math.PI * r, shift) / N + 0.1
  const planks = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const th = (i / N) * Math.PI * 2
        // Point on the inner surface; the plank frame is tilted by th about x and yawed by -pitch.
        return { th, pos: [(shift * th) / (2 * Math.PI), r - r * Math.cos(th), -r * Math.sin(th)] as [number, number, number], blue: i % 8 === 0 }
      }),
    [r, shift],
  )
  const railX = w / 2 - 0.1

  return (
    <RigidBody type="fixed" colliders={false} position={[bottom[0], 0, bottom[1]]}>
      {planks.map((p, i) => (
        <group key={i} position={p.pos} rotation={[p.th, -pitch, 0]}>
          <CuboidCollider args={[w / 2, PLANK / 2, segLen / 2]} position={[0, -PLANK / 2, 0]} />
          <mesh position={[0, -PLANK / 2, 0]} material={p.blue ? railMat : trackMat} castShadow receiveShadow>
            <boxGeometry args={[w, PLANK, segLen]} />
          </mesh>
          {[-railX, railX].map((x) => (
            <group key={x}>
              <CuboidCollider args={[0.1, RAIL_H / 2, segLen / 2]} position={[x, RAIL_H / 2, 0]} />
              <mesh position={[x, RAIL_H / 2, 0]} material={railMat} castShadow>
                <boxGeometry args={[0.2, RAIL_H, segLen]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* flat exit plank where the helix comes back to the ground */}
      <mesh position={[shift, -PLANK / 2, 0]} material={trackMat} receiveShadow>
        <boxGeometry args={[w, PLANK, segLen * 1.6]} />
      </mesh>
      {/* side posts: west of the entry lane, east of the exit lane */}
      {[-(w / 2 + 0.45), shift + w / 2 + 0.45].map((x) => (
        <group key={x}>
          <CuboidCollider args={[0.18, r * 0.68, 0.18]} position={[x, r * 0.68, -r * 0.75]} />
          <mesh position={[x, r * 0.68, -r * 0.75]} material={postMat} castShadow>
            <boxGeometry args={[0.36, r * 1.36, 0.36]} />
          </mesh>
        </group>
      ))}
    </RigidBody>
  )
}

/* ------------------------------------------------------------------ jump */

function JumpRamp() {
  const { base, length: L, height: H, width: W } = stuntPark.jump
  // Right triangle in shape space: x → world z (north is -z), extrude depth → world -x.
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(-L, 0)
    shape.lineTo(-L, H)
    shape.closePath()
    return new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false })
  }, [L, H, W])
  const slope = Math.hypot(L, H)
  const alpha = Math.atan2(H, L)
  const nz = H / slope // slope normal (0, L, H)/slope
  const ny = L / slope
  const railX = W / 2 - 0.1
  const railPos = (x: number): [number, number, number] => [base[0] + x, H / 2 + (RAIL_H / 2) * ny, base[1] - L / 2 + (RAIL_H / 2) * nz]

  return (
    <group>
      <RigidBody type="fixed" colliders="hull" position={[base[0] + W / 2, 0, base[1]]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh geometry={geometry} material={trackMat} castShadow receiveShadow />
      </RigidBody>
      <RigidBody type="fixed" colliders={false}>
        {[-railX, railX].map((x) => (
          <group key={x}>
            <CuboidCollider args={[0.1, RAIL_H / 2, slope / 2]} position={railPos(x)} rotation={[alpha, 0, 0]} />
            <mesh position={railPos(x)} rotation={[alpha, 0, 0]} material={railMat} castShadow>
              <boxGeometry args={[0.2, RAIL_H, slope]} />
            </mesh>
          </group>
        ))}
        {/* back wall of the wedge gets a dark face so it reads as solid */}
        <mesh position={[base[0], H / 2, base[1] - L - 0.01]} material={trackDarkMat}>
          <boxGeometry args={[W, H, 0.02]} />
        </mesh>
      </RigidBody>
    </group>
  )
}

/* ------------------------------------------------------------------ hoop */

function Hoop() {
  const { center, y, radius } = stuntPark.hoop
  const postX = radius + 0.6
  return (
    <RigidBody type="fixed" colliders={false} position={[center[0], 0, center[1]]}>
      <mesh position={[0, y, 0]} material={chevronMat}>
        <torusGeometry args={[radius, 0.2, 10, 40]} />
      </mesh>
      {[-postX, postX].map((x) => (
        <group key={x}>
          <CuboidCollider args={[0.15, y / 2, 0.15]} position={[x, y / 2, 0]} />
          <mesh position={[x, y / 2, 0]} material={postMat} castShadow>
            <boxGeometry args={[0.3, y, 0.3]} />
          </mesh>
          <mesh position={[x * 0.5, y + radius * 0.2, 0]} rotation={[0, 0, x < 0 ? -0.5 : 0.5]} material={postMat}>
            <boxGeometry args={[0.16, radius * 1.1, 0.16]} />
          </mesh>
        </group>
      ))}
    </RigidBody>
  )
}

/* ---------------------------------------------------------- quarter pipe */

function QuarterPipe() {
  const { edge, radius: R, length } = stuntPark.pipe
  const N = 12
  const arcLen = ((Math.PI / 2) * R) / N + 0.08
  // Physics: planks around the quarter circle. Centre of the arc is at (edge.z, y = R); the surface rises southwards.
  const planks = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const phi = ((i + 0.5) / N) * (Math.PI / 2)
        const s = Math.sin(phi)
        const c = Math.cos(phi)
        return { phi, pos: [0, R - R * c - (c * PLANK) / 2, R * s + (s * PLANK) / 2] as [number, number, number] }
      }),
    [R],
  )
  // Visual: one solid extruded profile (area under the arc), so there are no seams.
  const profile = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    const steps = 24
    for (let i = 1; i <= steps; i++) {
      const phi = (i / steps) * (Math.PI / 2)
      shape.lineTo(R * Math.sin(phi), R - R * Math.cos(phi))
    }
    shape.lineTo(R + 0.6, R)
    shape.lineTo(R + 0.6, 0)
    shape.closePath()
    return new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false })
  }, [R, length])

  return (
    <RigidBody type="fixed" colliders={false} position={[edge[0], 0, edge[1]]}>
      {planks.map((p, i) => (
        <CuboidCollider key={i} args={[length / 2, PLANK / 2, arcLen / 2]} position={p.pos} rotation={[-p.phi, 0, 0]} />
      ))}
      {/* back wall + coping colliders */}
      <CuboidCollider args={[length / 2, R / 2, 0.3]} position={[0, R / 2, R + 0.3]} />
      <CuboidCollider args={[length / 2 + 0.3, 0.2, 0.5]} position={[0, R + 0.1, R + 0.2]} />
      {/* shape x → world z, extrude depth → world -x */}
      <mesh geometry={profile} material={trackMat} position={[length / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow />
      {/* dark back face and ends so the block reads as the back of a ramp */}
      <mesh position={[0, R / 2, R + 0.61]} material={trackDarkMat}>
        <boxGeometry args={[length, R, 0.02]} />
      </mesh>
      <mesh position={[0, R + 0.1, R + 0.2]} material={railMat} castShadow>
        <boxGeometry args={[length + 0.6, 0.4, 1.0]} />
      </mesh>
    </RigidBody>
  )
}

/* ---------------------------------------------------------------- booster */

const chevron = (() => {
  const s = new THREE.Shape()
  s.moveTo(-1.5, -0.6)
  s.lineTo(0, 0.6)
  s.lineTo(1.5, -0.6)
  s.lineTo(1.5, 0.1)
  s.lineTo(0, 1.3)
  s.lineTo(-1.5, 0.1)
  s.closePath()
  return new THREE.ShapeGeometry(s)
})()

function Booster({ center, length, width }: { center: [number, number]; length: number; width: number }) {
  return (
    <group position={[center[0], 0, center[1]]}>
      <mesh position={[0, 0.03, 0]} material={trackMat} receiveShadow>
        <boxGeometry args={[width, 0.06, length]} />
      </mesh>
      {[-1.7, 0, 1.7].map((z) => (
        <mesh key={z} geometry={chevron} material={chevronMat} position={[0, 0.07, z]} rotation={[-Math.PI / 2, 0, 0]} />
      ))}
    </group>
  )
}

export function StuntPark() {
  return (
    <group>
      <Loop />
      <JumpRamp />
      <Hoop />
      <QuarterPipe />
      {stuntPark.boosters.map((b, i) => (
        <Booster key={i} {...b} />
      ))}
    </group>
  )
}
