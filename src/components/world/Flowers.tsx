import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { carState } from '@/store/useAppStore'
import { HALF } from './layout'
import type { GroundMap } from './groundMap'
import { themeState } from './theme'

/**
 * Wildflowers: small camera-facing discs on stems, one instanced draw, the
 * same wrap-around patch trick as the grass. Four petal colours, hidden
 * where the mask is not grass, nodding in the same wind.
 */

const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  uniform float uTime;
  uniform vec2 uFocus;
  uniform float uPatch;
  uniform float uHalf;
  uniform sampler2D uMask;
  attribute vec2 aOffset;
  attribute vec3 aRandom; // x: scale, y: colour pick, z: phase
  varying vec2 vUv;
  varying float vPick;

  void main() {
    vec2 p = uFocus + mod(aOffset - uFocus + uPatch * 0.5, uPatch) - uPatch * 0.5;
    float grass = texture2D(uMask, vec2((p.x + uHalf) / (uHalf * 2.0), (uHalf - p.y) / (uHalf * 2.0))).g;
    float on = step(0.5, grass);
    float sc = (0.14 + aRandom.x * 0.1) * on;
    float h = 0.35 + aRandom.x * 0.3;
    float sway = sin(uTime * 1.6 + p.x * 0.35 + p.y * 0.2 + aRandom.z * 6.2831) * 0.08;
    // Billboard: expand along the camera's right/up.
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 centre = vec3(p.x + sway, h * on, p.y + sway * 0.5);
    vec3 wp = centre + (right * position.x + up * position.y) * sc;
    vUv = uv;
    vPick = aRandom.y;
    vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const fragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uNight;
  varying vec2 vUv;
  varying float vPick;
  void main() {
    vec2 c = vUv - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    vec3 petal = vPick < 0.3 ? vec3(1.0, 0.97, 0.92) : vPick < 0.55 ? vec3(1.0, 0.72, 0.82) : vPick < 0.8 ? vec3(1.0, 0.9, 0.45) : vec3(0.78, 0.7, 1.0);
    vec3 heart = vec3(1.0, 0.82, 0.3);
    vec3 col = mix(heart, petal, smoothstep(0.12, 0.2, r));
    col *= 1.0 - uNight * 0.6;
    gl_FragColor = vec4(col, 1.0);
    #include <fog_fragment>
  }
`

export function Flowers({ ground, count, patch }: { ground: GroundMap; count: number; patch: number }) {
  const { geometry, material } = useMemo(() => {
    const geometry = new THREE.InstancedBufferGeometry()
    const plane = new THREE.PlaneGeometry(1, 1)
    geometry.setAttribute('position', plane.getAttribute('position'))
    geometry.setAttribute('uv', plane.getAttribute('uv'))
    geometry.setIndex(plane.getIndex())
    let seed = 1234
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0xffffffff
    }
    const offsets = new Float32Array(count * 2)
    const randoms = new Float32Array(count * 3)
    // Flowers grow in drifts: pick cluster centres, scatter around them.
    const clusters = Math.max(1, Math.floor(count / 18))
    const centres = Array.from({ length: clusters }, () => [rand() * patch, rand() * patch])
    for (let i = 0; i < count; i++) {
      const c = centres[i % clusters]
      const a = rand() * Math.PI * 2
      const d = rand() * rand() * 4
      offsets[i * 2] = ((c[0] + Math.cos(a) * d) % patch + patch) % patch
      offsets[i * 2 + 1] = ((c[1] + Math.sin(a) * d) % patch + patch) % patch
      randoms[i * 3] = rand()
      randoms[i * 3 + 1] = (i % clusters) / clusters + rand() * 0.1
      randoms[i * 3 + 2] = rand()
    }
    geometry.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 2))
    geometry.setAttribute('aRandom', new THREE.InstancedBufferAttribute(randoms, 3))
    geometry.instanceCount = count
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
          uNight: { value: 0 },
        },
      ]),
      vertexShader,
      fragmentShader,
      fog: true,
    })
    return { geometry, material }
  }, [ground, count, patch])

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uFocus.value.set(carState.x, carState.z)
    material.uniforms.uNight.value = themeState.current.lamp
  })

  return <mesh geometry={geometry} material={material} frustumCulled={false} />
}
