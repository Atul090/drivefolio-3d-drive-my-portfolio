import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { BOUNDS, ISLAND, palette } from './layout'
import type { GroundMap } from './groundMap'

const CLIFF = 2.6

/**
 * The island: a rounded square extruded downwards so it has a visible cliff
 * above the water. The top carries the painted ground map. Physics: one flat
 * collider plus invisible walls at the beach.
 */
export function Island({ ground }: { ground: GroundMap }) {
  const geometry = useMemo(() => {
    const h = ISLAND.half
    const r = ISLAND.radius
    const shape = new THREE.Shape()
    shape.moveTo(-h + r, -h)
    shape.lineTo(h - r, -h)
    shape.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false)
    shape.lineTo(h, h - r)
    shape.absarc(h - r, h - r, r, 0, Math.PI / 2, false)
    shape.lineTo(-h + r, h)
    shape.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false)
    shape.lineTo(-h, -h + r)
    shape.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false)
    const geo = new THREE.ExtrudeGeometry(shape, { depth: CLIFF, bevelEnabled: false, curveSegments: 24 })
    return geo
  }, [])

  const materials = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ map: ground.texture, roughness: 1, metalness: 0 }),
      new THREE.MeshStandardMaterial({ color: palette.cliff, roughness: 1, metalness: 0 }),
    ],
    [ground],
  )

  return (
    <>
      <mesh geometry={geometry} material={materials} rotation={[-Math.PI / 2, 0, 0]} position={[0, -CLIFF, 0]} receiveShadow />
      <RigidBody type="fixed" colliders={false} friction={1}>
        <CuboidCollider args={[ISLAND.half + 20, 0.5, ISLAND.half + 20]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[0.5, 4, BOUNDS]} position={[BOUNDS, 4, 0]} />
        <CuboidCollider args={[0.5, 4, BOUNDS]} position={[-BOUNDS, 4, 0]} />
        <CuboidCollider args={[BOUNDS, 4, 0.5]} position={[0, 4, BOUNDS]} />
        <CuboidCollider args={[BOUNDS, 4, 0.5]} position={[0, 4, -BOUNDS]} />
      </RigidBody>
    </>
  )
}
