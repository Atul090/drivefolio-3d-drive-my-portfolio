import { RigidBody } from '@react-three/rapier'
import { Label } from './Label'
import { primaryStack } from '@/data/portfolio'
import { palette, zoneById } from './layout'

const SIZE = 1.5
const ROWS = [4, 3, 2, 1]
const COLORS = [palette.teal, palette.mustard, palette.cream, palette.coral]

/**
 * The tech stack as a pyramid of crates in the About area. Each crate is a
 * dynamic body with the tool's name on two faces. Drive into it.
 */
export function StackCrates() {
  const [cx, cz] = zoneById.about.center
  const crates: { name: string; x: number; y: number; z: number; color: string }[] = []
  let i = 0
  ROWS.forEach((count, row) => {
    for (let c = 0; c < count; c++) {
      const item = primaryStack[i]
      if (!item) return
      crates.push({
        name: item.name,
        x: cx + (c - (count - 1) / 2) * (SIZE + 0.04),
        y: SIZE / 2 + row * (SIZE + 0.02) + 0.02,
        z: cz,
        color: COLORS[(row + c) % COLORS.length],
      })
      i++
    }
  })
  // Leftovers beside the pyramid.
  for (; i < primaryStack.length; i++) {
    crates.push({ name: primaryStack[i].name, x: cx + 5 + (i - 10) * (SIZE + 0.6), y: SIZE / 2 + 0.02, z: cz + 2, color: COLORS[i % COLORS.length] })
  }

  return (
    <group>
      {crates.map((c) => (
        <RigidBody key={c.name} colliders="cuboid" density={0.3} friction={0.8} restitution={0.05} position={[c.x, c.y, c.z]} angularDamping={0.5}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[SIZE, SIZE, SIZE]} />
            <meshStandardMaterial color={c.color} roughness={0.8} />
          </mesh>
          {[1, -1].map((side) => (
            <Label
              key={side}
              lines={[{ text: c.name, size: c.name.length > 10 ? 0.22 : 0.28, color: c.color === palette.cream ? palette.navy : palette.ink, weight: 700 }]}
              width={SIZE - 0.1}
              height={SIZE - 0.1}
              position={[0, 0, (side * SIZE) / 2 + side * 0.012]}
              rotation={[0, side === 1 ? 0 : Math.PI, 0]}
              ppu={96}
            />
          ))}
        </RigidBody>
      ))}
    </group>
  )
}
