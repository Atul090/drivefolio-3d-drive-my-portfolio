import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { blog } from '@/data/portfolio'
import { useAppStore } from '@/store/useAppStore'
import { Label } from './Label'
import { palette, zoneById } from './layout'
import { glowMaterial, lampMaterial } from './theme'

/**
 * The Blog area: a notice board with the six posts pinned to it as paper
 * cards, a parking ring in front, and a stack of journals to knock over.
 * The board is decorative; the panel (E) carries the real links to
 * blog.atuldeepsingh.com.
 */

const BOARD_W = 9.6
const BOARD_H = 4.2
const BOARD_Y = 1.3 // bottom edge height
const CARD_W = 2.8
const CARD_H = 1.65
const COLS = 3

const PAPER = ['#f7f3ec', '#fbf6e4', '#f3f0f7']
const PIN = [palette.coral, palette.teal, palette.mustard, palette.rail, palette.lavenderDark, palette.coral]

function fmtDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export function BlogStand() {
  const [cx, cz] = zoneById.blog.center
  const hot = useAppStore((s) => s.activeZone === 'blog')
  const postX = BOARD_W / 2 - 0.5
  const faceZ = 0.17

  return (
    <group position={[cx, 0, cz - 4]}>
      <RigidBody type="fixed" colliders={false}>
        {/* posts */}
        {[-postX, postX].map((x) => (
          <group key={x}>
            <CuboidCollider args={[0.2, (BOARD_Y + BOARD_H) / 2, 0.2]} position={[x, (BOARD_Y + BOARD_H) / 2, 0]} />
            <mesh position={[x, (BOARD_Y + BOARD_H) / 2, 0]} castShadow>
              <boxGeometry args={[0.4, BOARD_Y + BOARD_H, 0.4]} />
              <meshStandardMaterial color={palette.woodDark} roughness={0.9} />
            </mesh>
          </group>
        ))}
        {/* board */}
        <CuboidCollider args={[BOARD_W / 2, BOARD_H / 2, 0.16]} position={[0, BOARD_Y + BOARD_H / 2, 0]} />
        <mesh position={[0, BOARD_Y + BOARD_H / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[BOARD_W, BOARD_H, 0.32]} />
          <meshStandardMaterial color={palette.navy} roughness={0.85} />
        </mesh>
        {/* cork inset */}
        <mesh position={[0, BOARD_Y + BOARD_H / 2, 0.165]}>
          <boxGeometry args={[BOARD_W - 0.5, BOARD_H - 0.5, 0.02]} />
          <meshStandardMaterial color="#b98b5a" roughness={1} />
        </mesh>
        {/* roof */}
        <mesh position={[0, BOARD_Y + BOARD_H + 0.22, 0.1]} castShadow>
          <boxGeometry args={[BOARD_W + 0.8, 0.18, 1.1]} />
          <meshStandardMaterial color={palette.woodDark} roughness={0.9} />
        </mesh>
        {/* header strip */}
        <Label
          lines={[{ text: blog.host, size: 0.34, color: palette.cream, weight: 700, family: 'mono', letterSpacing: 0.03 }]}
          width={BOARD_W - 1}
          height={0.6}
          position={[0, BOARD_Y + BOARD_H - 0.42, faceZ + 0.01]}
          ppu={96}
        />
        {/* lamp bar and night wash, like the billboards */}
        <mesh material={lampMaterial} position={[0, BOARD_Y + BOARD_H + 0.05, 0.42]} castShadow>
          <boxGeometry args={[BOARD_W * 0.5, 0.12, 0.2]} />
        </mesh>
        <mesh material={glowMaterial} position={[0, BOARD_Y + BOARD_H / 2, faceZ]}>
          <planeGeometry args={[BOARD_W - 0.5, BOARD_H - 0.5]} />
        </mesh>

        {/* pinned post cards */}
        {blog.posts.map((p, i) => {
          const col = i % COLS
          const row = Math.floor(i / COLS)
          const x = (col - (COLS - 1) / 2) * (CARD_W + 0.25)
          const y = BOARD_Y + BOARD_H - 1.05 - CARD_H / 2 - row * (CARD_H + 0.18)
          const tilt = ((i * 37) % 7) * 0.012 - 0.036
          return (
            <group key={p.slug} position={[x, y, faceZ + 0.02]} rotation={[0, 0, tilt]}>
              <mesh castShadow>
                <boxGeometry args={[CARD_W, CARD_H, 0.03]} />
                <meshStandardMaterial color={PAPER[i % PAPER.length]} roughness={0.95} />
              </mesh>
              <Label
                lines={[
                  { text: `${fmtDate(p.date)} · ${p.readTime}`, size: 0.11, color: palette.slate, weight: 500, family: 'mono' },
                  { text: p.title, size: 0.17, color: palette.ink, weight: 700, gap: 0.04 },
                  { text: p.tags.map((t) => `#${t}`).join('  '), size: 0.1, color: palette.teal, weight: 500, family: 'mono', gap: 0.05 },
                ]}
                width={CARD_W - 0.2}
                height={CARD_H - 0.2}
                align="left"
                padding={0.08}
                position={[0, 0, 0.025]}
                ppu={128}
              />
              {/* pin */}
              <mesh position={[0, CARD_H / 2 - 0.08, 0.05]}>
                <sphereGeometry args={[0.06, 10, 10]} />
                <meshStandardMaterial color={PIN[i % PIN.length]} roughness={0.5} />
              </mesh>
            </group>
          )
        })}

        {/* parking ring */}
        <mesh position={[0, 0.01, 5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[2.2, 2.5, 40]} />
          <meshStandardMaterial color={hot ? palette.coral : palette.cream} roughness={1} />
        </mesh>
      </RigidBody>

      {/* a stack of journals beside the board: dynamic, so you can scatter them */}
      {[0, 1, 2, 3, 4].map((i) => (
        <RigidBody key={i} colliders="cuboid" density={0.35} friction={0.8} position={[-postX - 1.6 + (i % 2) * 0.08, 0.14 + i * 0.26, 1.2 - (i % 3) * 0.05]} rotation={[0, (i * 0.35) % 0.7 - 0.35, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.24, 0.9]} />
            <meshStandardMaterial color={[palette.coral, palette.teal, palette.cream, palette.mustard, palette.lavender][i]} roughness={0.85} />
          </mesh>
        </RigidBody>
      ))}
    </group>
  )
}
