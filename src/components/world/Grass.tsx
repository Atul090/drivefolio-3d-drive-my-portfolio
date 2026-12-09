import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { carState } from '@/store/useAppStore'
import { HALF } from './layout'
import type { GroundMap } from './groundMap'
import { SUN_DIR, themeState } from './theme'

/**
 * Grass as one instanced geometry. Each blade is a tapered strip of seven
 * vertices (three quads and a tip) that bends along a quadratic curve, so it
 * reads as a leaf rather than a triangle. Blades are placed in clumps, vary
 * in height, width and dryness, lean a little, and sway in a wind field made
 * of two travelling waves plus a gust band. Shading is a half-Lambert from
 * the sun with a darker base (ambient occlusion between blades) and a thin
 * rim toward the light. The patch wraps around the car with a modulo, so the
 * ground always looks covered while the blade count stays fixed; blades on
 * tile, sand or water collapse through the ground mask.
 */

const SEGMENTS = 3
const WHITE = new THREE.Color(1, 1, 1)

const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  uniform float uTime;
  uniform vec2 uFocus;
  uniform float uPatch;
  uniform float uHalf;
  uniform sampler2D uMask;
  attribute vec2 aOffset;
  attribute vec4 aRandom;   // x: height, y: rotation, z: phase, w: dryness
  attribute float aT;       // 0 at the root, 1 at the tip
  attribute float aSide;    // -1 / 1 across the blade
  varying float vT;
  varying float vDry;
  varying vec3 vNormal;
  varying float vShade;

  void main() {
    vec2 p = uFocus + mod(aOffset - uFocus + uPatch * 0.5, uPatch) - uPatch * 0.5;
    float grass = texture2D(uMask, vec2((p.x + uHalf) / (uHalf * 2.0), (uHalf - p.y) / (uHalf * 2.0))).g;
    float on = step(0.5, grass);

    float height = (0.45 + aRandom.x * 0.75) * on;
    float width = 0.065 + aRandom.x * 0.03;
    float t = aT;

    // Wind: two travelling waves plus a slow gust band moving across the field.
    float w1 = sin(uTime * 1.6 + p.x * 0.35 + p.y * 0.2 + aRandom.z * 6.2831);
    float w2 = sin(uTime * 2.7 - p.x * 0.6 + p.y * 0.5 + aRandom.z * 3.0) * 0.4;
    float gust = smoothstep(0.2, 0.9, sin(uTime * 0.45 + p.x * 0.08 - p.y * 0.05)) * 0.9;
    float wind = (w1 + w2) * 0.35 + gust;
    // Lean: a per-blade static tilt plus the wind, applied as a quadratic bend so the root stays put.
    vec2 leanDir = normalize(vec2(0.8, 0.45) + vec2(aRandom.y - 0.5, aRandom.z - 0.5) * 0.6);
    float bend = (0.12 + aRandom.y * 0.18 + wind * 0.55) * height;
    float tt = t * t;

    // Blade in its local frame: x across, y up, z toward the lean.
    float c = cos(aRandom.y * 6.2831);
    float s = sin(aRandom.y * 6.2831);
    vec3 local = vec3(aSide * width * (1.0 - t * 0.8), t * height, 0.0);
    vec3 pos = vec3(local.x * c - local.z * s, local.y, local.x * s + local.z * c);
    pos.xz += leanDir * bend * tt;
    pos.y -= bend * tt * 0.35; // bending shortens the vertical reach

    // Normal: perpendicular to the blade surface, tipped by the bend; flipped toward the viewer in the fragment stage.
    vec3 tangentUp = normalize(vec3(leanDir.x * bend * 2.0 * t, height - bend * t * 0.7, leanDir.y * bend * 2.0 * t));
    vec3 across = vec3(c, 0.0, s);
    vNormal = normalize(cross(across, tangentUp));

    vec4 wp = vec4(p.x + pos.x, pos.y, p.y + pos.z, 1.0);
    vT = t;
    vDry = aRandom.w;
    vShade = 0.85 + aRandom.x * 0.25;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const fragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform vec3 uBase;
  uniform vec3 uTip;
  uniform vec3 uDry;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunStrength;
  varying float vT;
  varying float vDry;
  varying vec3 vNormal;
  varying float vShade;

  void main() {
    vec3 n = gl_FrontFacing ? vNormal : -vNormal;
    // Colour: root to tip, some blades yellowed.
    vec3 fresh = mix(uBase, uTip, smoothstep(0.0, 1.0, vT));
    vec3 col = mix(fresh, uDry, smoothstep(0.55, 0.95, vDry) * 0.8) * vShade;
    // Mild occlusion between blades at the root.
    col *= 0.72 + 0.28 * smoothstep(0.0, 0.6, vT);
    // Half-Lambert from the sun with a wide wrap, plus translucency when lit from behind.
    float ndl = dot(n, uSunDir);
    float wrap = ndl * 0.5 + 0.5;
    float back = max(0.0, -ndl) * 0.35 * vT;
    float light = (0.62 + 0.38 * wrap + back) * uSunStrength + (1.0 - uSunStrength) * 0.6;
    col *= light * uSunColor;
    gl_FragColor = vec4(col, 1.0);
    #include <fog_fragment>
  }
`

export function Grass({ ground, count, patch }: { ground: GroundMap; count: number; patch: number }) {
  const { geometry, material } = useMemo(() => {
    const geometry = new THREE.InstancedBufferGeometry()

    // Blade mesh: SEGMENTS quads up the blade plus a tip vertex.
    const verts: number[] = []
    const tAttr: number[] = []
    const side: number[] = []
    const index: number[] = []
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / (SEGMENTS + 1)
      for (const sd of [-1, 1]) {
        verts.push(0, t, 0)
        tAttr.push(t)
        side.push(sd)
      }
    }
    verts.push(0, 1, 0)
    tAttr.push(1)
    side.push(0)
    const tip = (SEGMENTS + 1) * 2
    for (let i = 0; i < SEGMENTS; i++) {
      const a = i * 2
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    index.push(tip - 2, tip - 1, tip)
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    geometry.setAttribute('aT', new THREE.Float32BufferAttribute(tAttr, 1))
    geometry.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1))
    geometry.setIndex(index)

    // Instances: clumps of 3–7 blades around jittered cell centres.
    let seed = 7
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0xffffffff
    }
    const offsets: number[] = []
    const randoms: number[] = []
    const clumps = Math.ceil(count / 5)
    const cols = Math.ceil(Math.sqrt(clumps))
    const cell = patch / cols
    for (let i = 0; i < clumps; i++) {
      const cx = ((i % cols) + rand()) * cell
      const cz = (Math.floor(i / cols) + rand()) * cell
      const clumpH = rand()
      const clumpDry = rand()
      const n = 3 + Math.floor(rand() * 5)
      for (let k = 0; k < n; k++) {
        const a = rand() * Math.PI * 2
        const r = rand() * 0.35
        offsets.push(cx + Math.cos(a) * r, cz + Math.sin(a) * r)
        randoms.push(Math.min(1, Math.max(0, clumpH * 0.7 + rand() * 0.3)), rand(), rand(), Math.min(1, clumpDry * 0.75 + rand() * 0.25))
      }
    }
    const instances = offsets.length / 2
    geometry.setAttribute('aOffset', new THREE.InstancedBufferAttribute(new Float32Array(offsets), 2))
    geometry.setAttribute('aRandom', new THREE.InstancedBufferAttribute(new Float32Array(randoms), 4))
    geometry.instanceCount = instances
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)

    const material = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uFocus: { value: new THREE.Vector2() },
          uPatch: { value: patch },
          uHalf: { value: HALF },
          uMask: { value: ground.mask },
          uBase: { value: new THREE.Color() },
          uTip: { value: new THREE.Color() },
          uDry: { value: new THREE.Color() },
          uSunDir: { value: SUN_DIR.clone() },
          uSunColor: { value: new THREE.Color(1, 1, 1) },
          uSunStrength: { value: 1 },
        },
      ]),
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
      fog: true,
    })
    return { geometry, material }
  }, [ground, count, patch])

  useFrame((state) => {
    const t = themeState.current
    const u = material.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uFocus.value.set(carState.x, carState.z)
    u.uBase.value.copy(t.grassBase)
    u.uTip.value.copy(t.grassTip)
    u.uDry.value.copy(t.grassDry)
    // Night: cool, dim moonlight; day: warm sun.
    u.uSunColor.value.copy(t.sun).lerp(WHITE, 0.5)
    u.uSunStrength.value = 1 - t.lamp * 0.45
  })

  return <mesh geometry={geometry} material={material} frustumCulled={false} />
}
