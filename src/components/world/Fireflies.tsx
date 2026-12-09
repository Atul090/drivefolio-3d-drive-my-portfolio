import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { carState } from '@/store/useAppStore'
import { themeState } from './theme'

/**
 * Fireflies that drift over the ground at night. One Points draw call; the
 * patch wraps around the car like the grass does. Alpha follows the theme's
 * lamp value, so they fade in at dusk and are culled entirely by day.
 */

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPatch;
  uniform float uLamp;
  uniform float uPixelRatio;
  uniform vec2 uFocus;
  attribute vec3 aRandom;
  varying float vAlpha;

  void main() {
    vec2 p = uFocus + mod(position.xz - uFocus + uPatch * 0.5, uPatch) - uPatch * 0.5;
    float t = uTime * (0.35 + aRandom.z * 0.4) + aRandom.y * 6.2831;
    p += vec2(sin(t) * 1.6, cos(t * 0.8) * 1.6);
    float y = 0.6 + aRandom.x * 1.8 + sin(t * 1.7) * 0.3;
    vec4 mv = viewMatrix * vec4(p.x, y, p.y, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (5.0 + aRandom.z * 5.0) * uPixelRatio * (24.0 / max(1.0, -mv.z));
    float tw = 0.55 + 0.45 * sin(uTime * 2.6 + aRandom.y * 40.0);
    vAlpha = uLamp * tw;
    if (uLamp < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.08, d) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.45) * a, a);
  }
`

export function Fireflies({ count = 160, patch = 60 }: { count?: number; patch?: number }) {
  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const randoms = new Float32Array(count * 3)
    let seed = 99
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0xffffffff
    }
    for (let i = 0; i < count; i++) {
      positions[i * 3] = rand() * patch
      positions[i * 3 + 2] = rand() * patch
      randoms[i * 3] = rand()
      randoms[i * 3 + 1] = rand()
      randoms[i * 3 + 2] = rand()
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('aRandom', new THREE.Float32BufferAttribute(randoms, 3))
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPatch: { value: patch },
        uLamp: { value: 0 },
        uPixelRatio: { value: 1 },
        uFocus: { value: new THREE.Vector2() },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geometry, material }
  }, [count, patch])

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uFocus.value.set(carState.x, carState.z)
    material.uniforms.uLamp.value = themeState.current.lamp
    material.uniforms.uPixelRatio.value = state.gl.getPixelRatio()
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
