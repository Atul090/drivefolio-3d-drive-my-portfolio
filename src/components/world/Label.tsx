import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { themeState } from './theme'

/**
 * Text drawn to a canvas texture on a plane. Used for every in-world label:
 * no suspense, no font downloads, wraps and aligns like normal text.
 * Sizes are in world units; the canvas resolution follows `ppu`.
 */

export type LabelLine = {
  text: string
  /** Font size in world units. */
  size: number
  color?: string
  weight?: number
  family?: 'display' | 'sans' | 'mono'
  /** Extra gap before this line, in world units. */
  gap?: number
  align?: 'left' | 'center' | 'right'
  letterSpacing?: number
}

type Props = {
  lines: LabelLine[]
  /** Plane width in world units. Text wraps inside it (minus padding). */
  width: number
  /** Fixed plane height; defaults to fit the text. */
  height?: number
  padding?: number
  bg?: string
  radius?: number
  align?: 'left' | 'center' | 'right'
  /** Vertical anchor of the plane relative to `position`. */
  anchorY?: 'middle' | 'top' | 'bottom'
  position?: [number, number, number]
  rotation?: [number, number, number]
  /** Pixels per world unit. 96 is crisp for ground paint; 128 for close-up panels. */
  ppu?: number
  renderOrder?: number
  depthWrite?: boolean
}

const FAMILY = {
  display: '"Space Grotesk", Inter, ui-sans-serif, system-ui, sans-serif',
  sans: 'Inter, ui-sans-serif, system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = []
  for (const para of text.split('\n')) {
    const words = para.split(' ')
    let line = ''
    for (const w of words) {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line)
        line = w
      } else line = test
    }
    out.push(line)
  }
  return out
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function Label({
  lines,
  width,
  height,
  padding = 0.15,
  bg,
  radius = 0.12,
  align = 'center',
  anchorY = 'middle',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  ppu = 112,
  renderOrder,
  depthWrite = false,
}: Props) {
  const { texture, w, h } = useMemo(() => {
    const measure = document.createElement('canvas').getContext('2d')!
    const innerW = (width - padding * 2) * ppu

    // Layout pass.
    type Laid = { text: string; y: number; size: number; line: LabelLine }
    const laid: Laid[] = []
    let y = padding * ppu
    for (const ln of lines) {
      const px = ln.size * ppu
      measure.font = `${ln.weight ?? 600} ${px}px ${FAMILY[ln.family ?? 'display']}`
      if (ln.letterSpacing) (measure as unknown as { letterSpacing: string }).letterSpacing = `${ln.letterSpacing * ppu}px`
      else (measure as unknown as { letterSpacing: string }).letterSpacing = '0px'
      y += (ln.gap ?? 0) * ppu
      for (const t of wrap(measure, ln.text, innerW)) {
        laid.push({ text: t, y: y + px * 0.5, size: px, line: ln })
        y += px * 1.18
      }
    }
    const contentH = y + padding * ppu
    const planeH = height ?? contentH / ppu
    const cw = Math.max(2, Math.ceil(width * ppu))
    const ch = Math.max(2, Math.ceil(planeH * ppu))

    const canvas = document.createElement('canvas')
    canvas.width = cw
    canvas.height = ch
    const ctx = canvas.getContext('2d')!
    if (bg) {
      ctx.fillStyle = bg
      roundRect(ctx, 0, 0, cw, ch, radius * ppu)
      ctx.fill()
    }
    // Vertically centre content when a fixed height was given.
    const offsetY = height ? (ch - contentH) / 2 : 0
    for (const l of laid) {
      const a = l.line.align ?? align
      ctx.font = `${l.line.weight ?? 600} ${l.size}px ${FAMILY[l.line.family ?? 'display']}`
      ;(ctx as unknown as { letterSpacing: string }).letterSpacing = l.line.letterSpacing ? `${l.line.letterSpacing * ppu}px` : '0px'
      ctx.fillStyle = l.line.color ?? '#0d0f14'
      ctx.textBaseline = 'middle'
      ctx.textAlign = a
      const x = a === 'left' ? padding * ppu : a === 'right' ? cw - padding * ppu : cw / 2
      ctx.fillText(l.text, x, l.y + offsetY)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.generateMipmaps = true
    return { texture, w: width, h: planeH }
  }, [lines, width, height, padding, bg, radius, align, ppu])

  // One shared Color instance tints every label; <Atmosphere> lerps it between day and night.
  const material = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.02, depthWrite, side: THREE.DoubleSide })
    m.color = themeState.current.labelTint
    return m
  }, [texture, depthWrite])
  useEffect(
    () => () => {
      material.dispose()
      texture.dispose()
    },
    [material, texture],
  )

  const yOff = anchorY === 'middle' ? 0 : anchorY === 'top' ? -h / 2 : h / 2

  return (
    <mesh position={[position[0], position[1] + yOff, position[2]]} rotation={rotation} renderOrder={renderOrder} material={material}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}
