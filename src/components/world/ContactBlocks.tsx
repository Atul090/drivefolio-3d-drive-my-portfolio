import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Label } from './Label'
import { links, person } from '@/data/portfolio'
import { GROUND_TEXT_ROT, palette, zoneById } from './layout'

const SOCIAL = [links.github, links.x, links.leetcode, links.linkedin, links.blog]
const SIZE = 1.6

/** A mailbox and five knockable blocks carrying the social handles. The clickable links live in the HUD panel. */
export function ContactBlocks() {
  const [cx, cz] = zoneById.contact.center
  return (
    <group>
      {/* mailbox */}
      <RigidBody type="fixed" colliders={false} position={[cx, 0, cz - 6]}>
        <CuboidCollider args={[0.15, 1.1, 0.15]} position={[0, 1.1, 0]} />
        <CuboidCollider args={[0.9, 0.6, 0.6]} position={[0, 2.6, 0]} />
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[0.3, 2.2, 0.3]} />
          <meshStandardMaterial color={palette.woodDark} roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 1.2, 1.2]} />
          <meshStandardMaterial color={palette.coral} roughness={0.8} />
        </mesh>
        <Label lines={[{ text: person.email, size: 0.2, color: palette.cream, weight: 600, family: 'mono' }]} width={1.7} height={1.1} position={[0, 2.6, 0.62]} ppu={128} />
        <Label lines={[{ text: 'SAY HELLO', size: 0.6, color: palette.navy, weight: 700 }]} width={6} position={[0, 0.02, 2.4]} rotation={[-Math.PI / 2, 0, GROUND_TEXT_ROT]} ppu={64} />
      </RigidBody>

      {SOCIAL.map((l, i) => {
        const x = cx + (i - 2) * (SIZE + 1.2)
        const color = [palette.teal, palette.cream, palette.mustard, palette.teal, palette.cream][i]
        return (
          <RigidBody key={l.href} colliders="cuboid" density={0.3} friction={0.8} position={[x, SIZE / 2 + 0.02, cz + 2]} angularDamping={0.5}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[SIZE, SIZE, SIZE]} />
              <meshStandardMaterial color={color} roughness={0.8} />
            </mesh>
            {[1, -1].map((side) => (
              <Label
                key={side}
                lines={[
                  { text: l.label, size: 0.3, color: palette.ink, weight: 700 },
                  { text: l.handle, size: 0.16, color: palette.slate, weight: 500, family: 'mono', gap: 0.04 },
                ]}
                width={SIZE - 0.1}
                height={SIZE - 0.1}
                position={[0, 0, (side * SIZE) / 2 + side * 0.012]}
                rotation={[0, side === 1 ? 0 : Math.PI, 0]}
                ppu={96}
              />
            ))}
          </RigidBody>
        )
      })}
    </group>
  )
}
