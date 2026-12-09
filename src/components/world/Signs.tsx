import * as THREE from 'three'
import { zones, world } from '@/data/portfolio'
import { Label } from './Label'
import { useAppStore } from '@/store/useAppStore'
import { GROUND_TEXT_ROT, PLAZA_RADIUS, palette, stuntPark, zoneById } from './layout'

/** Text painted flat on the ground. */
/** Rotated so it reads horizontally from the fixed camera. */
function Paint({ text, position, size = 1.2, color = palette.paint, width = 24, weight = 700 }: { text: string; position: [number, number, number]; size?: number; color?: string; width?: number; weight?: number }) {
  return <Label lines={[{ text, size, color, weight }]} width={width} position={position} rotation={[-Math.PI / 2, 0, GROUND_TEXT_ROT]} ppu={64} />
}

/** Zone name painted on the ground with a triangle pointing the way. */
function Arrow({ to, from, dist, label }: { to: [number, number]; from: [number, number, number]; dist: number; label: string }) {
  const dx = to[0] - from[0]
  const dz = to[1] - from[2]
  const len = Math.hypot(dx, dz)
  const ux = dx / len
  const uz = dz / len
  const x = from[0] + ux * dist
  const z = from[2] + uz * dist
  // Triangle: local +Y (after the -90° tilt) points to -Z, rotate so it points along (ux, uz).
  const yaw = Math.atan2(-ux, -uz)
  return (
    <group>
      <Paint text={label.toUpperCase()} position={[x, 0.02, z]} size={1} width={12} />
      <mesh position={[x + ux * 5.2, 0.02, z + uz * 5.2]} rotation={[-Math.PI / 2, 0, yaw]}>
        <shapeGeometry args={[arrow]} />
        <meshBasicMaterial color={palette.paint} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Arrow glyph pointing +Y in shape space: head plus a tail. */
const arrow = (() => {
  const s = new THREE.Shape()
  s.moveTo(0, 1.1)
  s.lineTo(0.8, 0.1)
  s.lineTo(0.3, 0.1)
  s.lineTo(0.3, -1.1)
  s.lineTo(-0.3, -1.1)
  s.lineTo(-0.3, 0.1)
  s.lineTo(-0.8, 0.1)
  s.closePath()
  return s
})()

export function Signs() {
  const home = zoneById.home
  const touch = useAppStore((s) => s.touch)
  return (
    <group>
      <Paint text={world.signs.tagline} position={[0, 0.02, -4.2]} size={1.2} color={palette.paint} width={30} />
      <Paint text={touch ? 'DRAG THE JOYSTICK TO DRIVE' : 'WASD / ARROWS TO DRIVE'} position={[0, 0.02, 13]} size={0.7} color={palette.paint} width={14} weight={600} />

      {/* Start pad */}
      <mesh position={[0, 0.01, 8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.4, 2.8, 48]} />
        <meshStandardMaterial color={palette.cream} roughness={1} />
      </mesh>

      {zones
        .filter((z) => z.id !== 'home')
        .map((z) => (
          <Arrow key={z.id} to={z.center} from={[home.center[0], 0, home.center[1]]} label={z.label} dist={z.id === 'projects' ? 20 : 17} />
        ))}

      {zones
        .filter((z) => z.id !== 'home')
        .map((z) => {
          const pos: [number, number, number] =
            z.id === 'playground' ? [stuntPark.label[0], 0.02, stuntPark.label[1]] : [z.center[0], 0.02, z.center[1] + PLAZA_RADIUS[z.id] - 4]
          return <Paint key={z.id} text={z.label.toUpperCase()} position={pos} size={1.9} color={palette.paint} width={22} />
        })}
    </group>
  )
}
