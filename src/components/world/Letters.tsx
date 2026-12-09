import { RigidBody } from '@react-three/rapier'
import { Text3D } from '@react-three/drei'
import { person } from '@/data/portfolio'
import { palette } from './layout'

const FONT = '/fonts/helvetiker_bold.typeface.json'
const SIZE = 2.1
const DEPTH = 0.7

/** Rough advance widths for Helvetiker Bold uppercase, in em. */
const ADV: Record<string, number> = { I: 0.34, J: 0.6, L: 0.62, T: 0.64, F: 0.64, E: 0.68, P: 0.68, S: 0.68, A: 0.74, N: 0.76, H: 0.76, U: 0.76, D: 0.76, G: 0.8, M: 0.9, W: 0.98, ' ': 0.45 }
const adv = (c: string) => (ADV[c] ?? 0.72) * SIZE

/**
 * The name as physical 3D letters in front of the start. Low density so the
 * car can push them around. Knocking them over is the point.
 */
export function Letters() {
  const text = person.name.toUpperCase()
  const total = [...text].reduce((w, c) => w + adv(c), 0)
  let x = -total / 2
  const letters: { c: string; x: number }[] = []
  for (const c of text) {
    if (c !== ' ') letters.push({ c, x })
    x += adv(c)
  }
  const z = -12

  return (
    <group>
      {letters.map((l, i) => (
        <RigidBody
          key={i}
          colliders="cuboid"
          density={0.22}
          friction={0.7}
          restitution={0.1}
          linearDamping={0.3}
          angularDamping={0.6}
          position={[l.x, 0.02, z]}
        >
          <Text3D font={FONT} size={SIZE} height={DEPTH} curveSegments={3} bevelEnabled={false} castShadow receiveShadow>
            {l.c}
            <meshStandardMaterial color={i % 2 === 0 ? palette.lavender : palette.lavenderDark} roughness={0.7} />
          </Text3D>
        </RigidBody>
      ))}
    </group>
  )
}
