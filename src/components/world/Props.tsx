import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { zones } from '@/data/portfolio'
import { PLAZA_RADIUS, palette, zoneById } from './layout'
import { lampMaterial, poolGeometry, poolMaterial } from './theme'

/** A street lantern: post, lamp housing, glowing glass. Two per area, flanking the path mouth. */
function Lantern({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider args={[0.18, 1.6, 0.18]} position={[0, 1.6, 0]} />
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.4, 0.24, 8]} />
        <meshStandardMaterial color={palette.iron} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.11, 2.8, 8]} />
        <meshStandardMaterial color={palette.iron} roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.25, 0]} castShadow material={lampMaterial}>
        <boxGeometry args={[0.6, 0.7, 0.6]} />
      </mesh>
      {/* pool of light on the ground, fades in at night */}
      <mesh geometry={poolGeometry} material={poolMaterial} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} />
      <mesh position={[0, 3.72, 0]} castShadow>
        <coneGeometry args={[0.55, 0.35, 4]} />
        <meshStandardMaterial color={palette.iron} roughness={0.8} />
      </mesh>
    </RigidBody>
  )
}

function Bench({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotation, 0]}>
      <CuboidCollider args={[1.1, 0.5, 0.35]} position={[0, 0.5, 0]} />
      {[-0.85, 0.85].map((x) => (
        <mesh key={x} position={[x, 0.25, 0]} castShadow>
          <boxGeometry args={[0.12, 0.5, 0.55]} />
          <meshStandardMaterial color={palette.iron} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[2.2, 0.1, 0.6]} />
        <meshStandardMaterial color={palette.wood} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.95, -0.27]} rotation={[-0.15, 0, 0]} castShadow>
        <boxGeometry args={[2.2, 0.55, 0.08]} />
        <meshStandardMaterial color={palette.wood} roughness={0.9} />
      </mesh>
    </RigidBody>
  )
}

/** Short run of wooden fence: posts and two rails. */
function Fence({ from, to }: { from: [number, number]; to: [number, number] }) {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const len = Math.hypot(dx, dz)
  const yaw = Math.atan2(dx, dz)
  const posts = Math.max(2, Math.round(len / 2.2) + 1)
  const cx = (from[0] + to[0]) / 2
  const cz = (from[1] + to[1]) / 2
  return (
    <RigidBody type="fixed" colliders={false} position={[cx, 0, cz]} rotation={[0, yaw, 0]}>
      <CuboidCollider args={[0.1, 0.5, len / 2]} position={[0, 0.5, 0]} />
      {Array.from({ length: posts }).map((_, i) => (
        <mesh key={i} position={[0, 0.5, -len / 2 + (i * len) / (posts - 1)]} castShadow>
          <boxGeometry args={[0.16, 1.0, 0.16]} />
          <meshStandardMaterial color={palette.woodDark} roughness={0.9} />
        </mesh>
      ))}
      {[0.4, 0.8].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <boxGeometry args={[0.08, 0.1, len]} />
          <meshStandardMaterial color={palette.wood} roughness={0.9} />
        </mesh>
      ))}
    </RigidBody>
  )
}

/** Lanterns at each area's path mouth, benches at home and contact, a few fences. */
export function Props() {
  const home = zoneById.home.center
  const lanterns: [number, number, number][] = []
  for (const z of zones) {
    if (z.id === 'home') continue
    const dx = home[0] - z.center[0]
    const dz = home[1] - z.center[1]
    const len = Math.hypot(dx, dz)
    const ux = dx / len
    const uz = dz / len
    const r = PLAZA_RADIUS[z.id] + 1.2
    // Perpendicular offset either side of the path mouth.
    const w = 5.5
    lanterns.push([z.center[0] + ux * r + -uz * w, 0, z.center[1] + uz * r + ux * w])
    lanterns.push([z.center[0] + ux * r - -uz * w, 0, z.center[1] + uz * r - ux * w])
  }
  // Home plaza: four lanterns at the diagonals.
  const hr = PLAZA_RADIUS.home - 1.5
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) lanterns.push([home[0] + sx * hr * 0.72, 0, home[1] + sz * hr * 0.72])

  return (
    <group>
      {lanterns.map((p, i) => (
        <Lantern key={i} position={p} />
      ))}
      <Bench position={[-9, 0, 10]} rotation={Math.PI / 2 + 0.3} />
      <Bench position={[9, 0, 10]} rotation={-Math.PI / 2 - 0.3} />
      <Bench position={[zoneById.contact.center[0] - 7, 0, zoneById.contact.center[1] + 6]} rotation={0.6} />
      <Bench position={[zoneById.blog.center[0] + 7.5, 0, zoneById.blog.center[1] + 1]} rotation={-Math.PI / 2 + 0.25} />
      <Fence from={[-18, -16]} to={[-11, -19.5]} />
      <Fence from={[11, -19.5]} to={[18, -16]} />
      <Fence from={[zoneById.experience.center[0] - 12, zoneById.experience.center[1] - 13]} to={[zoneById.experience.center[0] + 12, zoneById.experience.center[1] - 13]} />
    </group>
  )
}
