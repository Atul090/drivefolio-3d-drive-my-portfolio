import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ISLAND, palette } from './layout'
import { themeState } from './theme'

const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const fragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uTime;
  uniform float uHalf;
  uniform float uRadius;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uFoam;
  varying vec3 vWorld;

  // Signed distance to the island outline (negative inside).
  float island(vec2 p) {
    vec2 q = abs(p) - vec2(uHalf - uRadius);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  }

  void main() {
    vec2 p = vWorld.xz;
    float d = island(p);
    float shallow = 1.0 - smoothstep(0.0, 28.0, d);
    vec3 col = mix(uDeep, uShallow, shallow);

    // Ripples rolling toward the shore.
    float wave = sin(d * 1.1 - uTime * 1.3 + sin(p.x * 0.12 + uTime * 0.4) * 1.4 + sin(p.y * 0.1 - uTime * 0.3) * 1.2);
    float rings = smoothstep(0.82, 0.96, wave) * (1.0 - smoothstep(1.5, 10.0, d));
    // Foam band hugging the cliff.
    float band = 1.0 - smoothstep(0.0, 1.8, d);
    float foam = clamp(rings * 0.8 + band, 0.0, 1.0) * step(-0.2, d);

    // Sparkle, two scales.
    float sp = sin(p.x * 0.55 + uTime * 0.7) * sin(p.y * 0.5 - uTime * 0.55 + p.x * 0.1);
    float sp2 = sin(p.x * 1.7 - uTime * 1.1 + p.y * 0.3) * sin(p.y * 1.9 + uTime * 0.9);
    col += vec3(0.07) * smoothstep(0.9, 1.0, sp) + vec3(0.05) * smoothstep(0.93, 1.0, sp2);

    col = mix(col, uFoam, foam);
    gl_FragColor = vec4(col, 1.0);
    #include <fog_fragment>
  }
`

/** Flat animated water around the island. One large plane, one draw call. */
export function Water() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          {
            uTime: { value: 0 },
            uHalf: { value: ISLAND.half },
            uRadius: { value: ISLAND.radius },
            uDeep: { value: new THREE.Color(palette.waterDeep) },
            uShallow: { value: new THREE.Color(palette.waterShallow) },
            uFoam: { value: new THREE.Color(palette.foam) },
          },
        ]),
        vertexShader,
        fragmentShader,
        fog: true,
      }),
    [],
  )
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uDeep.value.copy(themeState.current.waterDeep)
    material.uniforms.uShallow.value.copy(themeState.current.waterShallow)
    material.uniforms.uFoam.value.copy(themeState.current.foam)
  })
  return (
    <mesh ref={ref} material={material} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.1, 0]} frustumCulled={false}>
      <planeGeometry args={[900, 900]} />
    </mesh>
  )
}
