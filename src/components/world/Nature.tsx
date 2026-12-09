import { useMemo } from 'react'
import * as THREE from 'three'
import { BallCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { zones } from '@/data/portfolio'
import { ISLAND, PLAZA_RADIUS, billboards, stuntPark, zoneById } from './layout'
import type { GroundMap } from './groundMap'
import { radialTexture } from './textures'

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff
  }
}

type TreeKind = 'oak' | 'cherry' | 'birch' | 'pine'
type Tree = { kind: TreeKind; x: number; z: number; s: number; r: number; v: number }
type Rock = { x: number; z: number; s: number; r: number; sand: boolean; v: number }
type Bush = { x: number; z: number; s: number; r: number; v: number }

/** Canopy colours: [shade, mid, lit]. */
const LEAF: Record<TreeKind, [string, string, string]> = {
  oak: ['#3f7a3a', '#5fa553', '#8cc96c'],
  cherry: ['#d97ba0', '#f0a3c0', '#f8c6d8'],
  birch: ['#7fae4a', '#a5cc62', '#c6e07e'],
  pine: ['#2f5e3d', '#3f7a4e', '#5c9a63'],
}
const TRUNK: Record<TreeKind, string> = { oak: '#6e4f36', cherry: '#5e4030', birch: '#e8e2d4', pine: '#5a4030' }

/** True if the spot and a margin around it are all grass, away from areas and boards. */
function clearFor(ground: GroundMap, x: number, z: number, margin: number) {
  if (Math.abs(x) > ISLAND.half - 8 || Math.abs(z) > ISLAND.half - 8) return false
  for (const [dx, dz] of [[0, 0], [margin, 0], [-margin, 0], [0, margin], [0, -margin]]) if (!ground.isGrass(x + dx, z + dz)) return false
  for (const zn of zones) if (Math.hypot(x - zn.center[0], z - zn.center[1]) < PLAZA_RADIUS[zn.id] + margin + 2) return false
  for (const b of billboards) if (Math.hypot(x - b.x, z - b.z) < 7) return false
  if (Math.abs(x) < 10 && z > -70 && z < 16) return false
  const pg = zoneById.playground.center
  if (Math.hypot(x - pg[0], z - pg[1]) < stuntPark.clearRadius) return false
  // Landing strip north of the jump ramp.
  const jx = stuntPark.jump.base[0]
  if (Math.abs(x - jx) < 6 && z > stuntPark.jump.base[1] - 60 && z < stuntPark.jump.base[1]) return false
  return true
}

const dirtTexture = radialTexture([[0, 0.55], [0.5, 0.3], [1, 0]])
const dirtMaterial = new THREE.MeshBasicMaterial({ map: dirtTexture, color: '#3a3a22', transparent: true, depthWrite: false })

/** A canopy made of overlapping flat-shaded blobs, darker underneath, lighter on top. */
function Canopy({ kind, s, v, y }: { kind: TreeKind; s: number; v: number; y: number }) {
  const [shade, mid, lit] = LEAF[kind]
  if (kind === 'pine') {
    return (
      <group position={[0, y, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, i * 1.1 * s, 0]} castShadow>
            <coneGeometry args={[(2.1 - i * 0.42) * s, 1.9 * s, 7]} />
            <meshStandardMaterial color={i === 0 ? shade : i < 3 ? mid : lit} roughness={0.92} flatShading />
          </mesh>
        ))}
      </group>
    )
  }
  // Blobs: a wide shaded base, two mid blobs, a lit crown. Jittered by v so trees don't repeat.
  const j = (v - 0.5) * 0.6
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.2 * s, 0]} castShadow scale={[1.35, 0.85, 1.35]}>
        <icosahedronGeometry args={[1.45 * s, 1]} />
        <meshStandardMaterial color={shade} roughness={0.92} flatShading />
      </mesh>
      <mesh position={[0.75 * s + j * s, 0.95 * s, -0.35 * s]} castShadow>
        <icosahedronGeometry args={[1.05 * s, 1]} />
        <meshStandardMaterial color={mid} roughness={0.92} flatShading />
      </mesh>
      <mesh position={[-0.7 * s, 0.85 * s, 0.5 * s - j * s]} castShadow>
        <icosahedronGeometry args={[1.0 * s, 1]} />
        <meshStandardMaterial color={mid} roughness={0.92} flatShading />
      </mesh>
      <mesh position={[0.1 * s, 1.6 * s, 0.1 * s]} castShadow>
        <icosahedronGeometry args={[0.9 * s, 1]} />
        <meshStandardMaterial color={lit} roughness={0.92} flatShading />
      </mesh>
    </group>
  )
}

/** Trees, bushes and rocks placed on the grass. Static bodies; you bounce off them. */
export function Nature({ ground, low }: { ground: GroundMap; low: boolean }) {
  const { trees, rocks, bushes } = useMemo(() => {
    const rand = rng(23)
    const trees: Tree[] = []
    const rocks: Rock[] = []
    const bushes: Bush[] = []
    const want = low ? 70 : 130
    let guard = 0
    while (trees.length < want && guard++ < want * 60) {
      const x = (rand() * 2 - 1) * (ISLAND.half - 10)
      const z = (rand() * 2 - 1) * (ISLAND.half - 10)
      if (!clearFor(ground, x, z, 2.2)) continue
      if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 5.5)) continue
      const k = rand()
      // Pines cluster toward the island's edge, cherries toward the middle.
      const edge = Math.max(Math.abs(x), Math.abs(z)) / ISLAND.half
      const kind: TreeKind = k < 0.22 + edge * 0.3 ? 'pine' : k < 0.6 ? 'oak' : k < 0.8 + (1 - edge) * 0.1 ? 'cherry' : 'birch'
      trees.push({ kind, x, z, s: 0.8 + rand() * 0.8, r: rand() * Math.PI * 2, v: rand() })
    }
    guard = 0
    const wantBush = low ? 40 : 90
    while (bushes.length < wantBush && guard++ < wantBush * 60) {
      const x = (rand() * 2 - 1) * (ISLAND.half - 8)
      const z = (rand() * 2 - 1) * (ISLAND.half - 8)
      if (!clearFor(ground, x, z, 1.0)) continue
      if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.5) || bushes.some((b) => Math.hypot(b.x - x, b.z - z) < 3)) continue
      bushes.push({ x, z, s: 0.5 + rand() * 0.6, r: rand() * Math.PI * 2, v: rand() })
    }
    guard = 0
    const wantRocks = low ? 30 : 60
    while (rocks.length < wantRocks && guard++ < wantRocks * 60) {
      const x = (rand() * 2 - 1) * (ISLAND.half - 7)
      const z = (rand() * 2 - 1) * (ISLAND.half - 7)
      const sand = ground.isSand(x, z)
      if (!sand && !clearFor(ground, x, z, 1.2)) continue
      if (sand && zones.some((zn) => Math.hypot(x - zn.center[0], z - zn.center[1]) < PLAZA_RADIUS[zn.id] + 3)) continue
      if (Math.hypot(x - zoneById.playground.center[0], z - zoneById.playground.center[1]) < stuntPark.clearRadius) continue
      if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 3) || rocks.some((r) => Math.hypot(r.x - x, r.z - z) < 4)) continue
      rocks.push({ x, z, s: 0.5 + rand() * 0.9, r: rand() * Math.PI * 2, sand, v: rand() })
    }
    return { trees, rocks, bushes }
  }, [ground, low])

  return (
    <group>
      {trees.map((t, i) => {
        const h = (t.kind === 'birch' ? 3.4 : t.kind === 'pine' ? 2.2 : 2.6) * t.s
        const trunkR = (t.kind === 'pine' ? 0.22 : 0.26) * t.s
        return (
          <RigidBody key={`t${i}`} type="fixed" colliders={false} position={[t.x, 0, t.z]} rotation={[0, t.r, 0]}>
            <CylinderCollider args={[h / 2, trunkR + 0.1]} position={[0, h / 2, 0]} />
            {/* trunk, tapered, with a flare at the root */}
            <mesh position={[0, h / 2, 0]} castShadow>
              <cylinderGeometry args={[trunkR * 0.7, trunkR, h, 7]} />
              <meshStandardMaterial color={TRUNK[t.kind]} roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.18 * t.s, 0]} castShadow>
              <cylinderGeometry args={[trunkR, trunkR * 1.7, 0.36 * t.s, 7]} />
              <meshStandardMaterial color={TRUNK[t.kind]} roughness={0.95} />
            </mesh>
            {t.kind === 'birch' && (
              <mesh position={[0, h * 0.55, 0]}>
                <cylinderGeometry args={[trunkR * 0.86, trunkR * 0.92, h * 0.5, 7]} />
                <meshStandardMaterial color="#3a3530" roughness={0.9} transparent opacity={0.35} />
              </mesh>
            )}
            <Canopy kind={t.kind} s={t.s} v={t.v} y={h} />
            {/* bare earth under the canopy */}
            <mesh material={dirtMaterial} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
              <planeGeometry args={[4.2 * t.s, 4.2 * t.s]} />
            </mesh>
          </RigidBody>
        )
      })}

      {bushes.map((b, i) => (
        <RigidBody key={`b${i}`} type="fixed" colliders={false} position={[b.x, 0, b.z]} rotation={[0, b.r, 0]}>
          <BallCollider args={[0.7 * b.s]} position={[0, 0.4 * b.s, 0]} />
          <mesh position={[0, 0.45 * b.s, 0]} castShadow scale={[1.3, 0.8, 1.1]}>
            <icosahedronGeometry args={[0.75 * b.s, 1]} />
            <meshStandardMaterial color={b.v < 0.5 ? '#4f8d3f' : '#67a44e'} roughness={0.95} flatShading />
          </mesh>
          <mesh position={[0.5 * b.s, 0.5 * b.s, 0.2 * b.s]} castShadow>
            <icosahedronGeometry args={[0.5 * b.s, 1]} />
            <meshStandardMaterial color="#7fb95a" roughness={0.95} flatShading />
          </mesh>
          {b.v > 0.7 && (
            <mesh position={[-0.3 * b.s, 0.75 * b.s, -0.2 * b.s]}>
              <icosahedronGeometry args={[0.22 * b.s, 0]} />
              <meshStandardMaterial color={b.v > 0.85 ? '#ff7a9c' : '#fff1a8'} roughness={0.8} flatShading />
            </mesh>
          )}
        </RigidBody>
      ))}

      {rocks.map((r, i) => (
        <RigidBody key={`r${i}`} type="fixed" colliders={false} position={[r.x, 0.22 * r.s, r.z]} rotation={[0, r.r, 0]}>
          <BallCollider args={[0.7 * r.s]} />
          <mesh castShadow receiveShadow scale={[1.15 * r.s, 0.7 * r.s, 0.95 * r.s]} rotation={[0.1 * r.v, 0, 0.15 * (1 - r.v)]}>
            <dodecahedronGeometry args={[0.8, 1]} />
            <meshStandardMaterial color={r.sand ? '#c9b28f' : r.v < 0.5 ? '#8c8f8a' : '#a7a69b'} roughness={1} flatShading />
          </mesh>
          {/* a smaller stone leaning on the big one */}
          {r.v > 0.4 && (
            <mesh position={[0.8 * r.s, -0.1 * r.s, 0.3 * r.s]} castShadow scale={[0.5 * r.s, 0.32 * r.s, 0.45 * r.s]}>
              <dodecahedronGeometry args={[0.8, 0]} />
              <meshStandardMaterial color={r.sand ? '#bea47f' : '#7e817c'} roughness={1} flatShading />
            </mesh>
          )}
        </RigidBody>
      ))}
    </group>
  )
}
