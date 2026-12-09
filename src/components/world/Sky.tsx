import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { SUN_DIR, themeState } from './theme'
import { cloudTexture } from './textures'

/**
 * Sky dome (gradient from horizon to zenith with a sun / moon disc and
 * glow), a field of stars that fades in at night, and a ring of billboard
 * clouds drifting slowly. Everything follows the live theme.
 */

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 mv = viewMatrix * vec4(position + cameraPosition, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w * 0.9999; // always behind everything
  }
`

const skyFragment = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uNight;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uZenith, pow(h, 0.55));
    // Sun / moon: tight disc plus a wide warm glow near the horizon.
    float d = max(0.0, dot(normalize(vDir), uSunDir));
    float disc = smoothstep(0.9985, 0.9993, d);
    float glow = pow(d, 18.0) * (1.0 - uNight * 0.6);
    col += uSunColor * (disc * 1.6 + glow * 0.35);
    // Stars: hashed cells on the upper dome, visible at night only.
    vec3 cell = floor(normalize(vDir) * 90.0);
    float star = step(0.9965, hash(cell)) * smoothstep(0.05, 0.3, vDir.y);
    col += vec3(0.9, 0.93, 1.0) * star * uNight * (0.6 + 0.4 * hash(cell + 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`

const CLOUDS = 16

export function Sky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uZenith: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uSunDir: { value: SUN_DIR.clone() },
          uSunColor: { value: new THREE.Color() },
          uNight: { value: 0 },
        },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  )

  const clouds = useMemo(() => {
    let seed = 31
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0xffffffff
    }
    return Array.from({ length: CLOUDS }, (_, i) => {
      const angle = (i / CLOUDS) * Math.PI * 2 + rand() * 0.3
      const dist = 150 + rand() * 60
      return {
        angle,
        dist,
        y: 38 + rand() * 30,
        w: 60 + rand() * 50,
        h: 24 + rand() * 18,
        speed: 0.004 + rand() * 0.004,
        material: new THREE.MeshBasicMaterial({ map: cloudTexture(100 + i), transparent: true, depthWrite: false, fog: false, color: new THREE.Color() }),
      }
    })
  }, [])

  const group = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = themeState.current
    material.uniforms.uZenith.value.copy(t.skyZenith)
    material.uniforms.uHorizon.value.copy(t.skyHorizon)
    material.uniforms.uSunColor.value.copy(t.sun)
    material.uniforms.uNight.value = t.lamp
    const g = group.current
    if (g) {
      // Clouds drift with the camera's x/z so the ring never ends, and rotate slowly.
      g.position.set(state.camera.position.x, 0, state.camera.position.z)
      g.children.forEach((c, i) => {
        const cl = clouds[i]
        const a = cl.angle + state.clock.elapsedTime * cl.speed
        c.position.set(Math.cos(a) * cl.dist, cl.y, Math.sin(a) * cl.dist)
        c.lookAt(state.camera.position.x, cl.y * 0.6, state.camera.position.z)
        cl.material.color.copy(t.cloud)
        cl.material.opacity = 0.9 - t.lamp * 0.25
      })
    }
  })

  return (
    <>
      <mesh material={material} frustumCulled={false} renderOrder={-100}>
        <sphereGeometry args={[1, 24, 12]} />
      </mesh>
      <group ref={group}>
        {clouds.map((c, i) => (
          <mesh key={i} material={c.material} renderOrder={-50}>
            <planeGeometry args={[c.w, c.h]} />
          </mesh>
        ))}
      </group>
    </>
  )
}
