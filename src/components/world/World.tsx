import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { PerformanceMonitor } from '@react-three/drei'
import { useAppStore } from '@/store/useAppStore'
import { audio } from '@/lib/audio'
import { CameraRig } from './CameraRig'
import { Car } from './Car'
import { Island } from './Island'
import { Water } from './Water'
import { Grass } from './Grass'
import { Nature } from './Nature'
import { Props } from './Props'
import { Letters } from './Letters'
import { Signs } from './Signs'
import { StackCrates } from './StackCrates'
import { ExperiencePillars } from './ExperiencePillars'
import { Billboards } from './Billboards'
import { ContactBlocks } from './ContactBlocks'
import { BlogStand } from './BlogStand'
import { Playground } from './Playground'
import { Fireflies } from './Fireflies'
import { Flowers } from './Flowers'
import { Sky } from './Sky'
import { Zones } from './Zones'
import { getGroundMap } from './groundMap'
import { applySharedMaterials, lerpTheme, sceneFog, setThemeTarget, themeState } from './theme'

/** Any render error inside the world shows the fallback card instead of a blank screen. */
class WorldErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error('[world] render error', error)
    useAppStore.getState().setMode('fallback', 'world error')
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** Marks the world ready after physics has stepped and a few frames rendered. */
function ReadyProbe() {
  const { gl, scene, camera } = useThree()
  const setLoad = useAppStore((s) => s.setLoad)
  const markWorldReady = useAppStore((s) => s.markWorldReady)
  const frames = useRef(0)
  const compiled = useRef(false)
  useEffect(() => {
    console.info('[world] physics ready')
    setLoad('physics', 0.75)
  }, [setLoad])
  useFrame(() => {
    if (!compiled.current) {
      compiled.current = true
      gl.compile(scene, camera)
      setLoad('physics', 0.92)
      return
    }
    if (++frames.current === 4) markWorldReady()
  })
  return null
}

/**
 * Sky, fog and the two lights, driven by the day/night theme. Each frame the
 * live theme is eased toward its target and written straight onto the scene;
 * nothing here goes through React state.
 */
function Atmosphere({ lightRef, shadows }: { lightRef: React.RefObject<THREE.DirectionalLight | null>; shadows: boolean }) {
  const { gl } = useThree()
  const theme = useAppStore((s) => s.theme)
  const hemi = useRef<THREE.HemisphereLight>(null)

  useEffect(() => setThemeTarget(theme), [theme])

  useFrame((_, rawDt) => {
    lerpTheme(Math.min(rawDt, 1 / 30))
    const t = themeState.current
    gl.setClearColor(t.skyHorizon, 1)
    sceneFog.color.copy(t.skyHorizon)
    sceneFog.near = t.fogNear
    sceneFog.far = t.fogFar
    const h = hemi.current
    if (h) {
      h.color.copy(t.hemiSky)
      h.groundColor.copy(t.hemiGround)
      h.intensity = t.hemiIntensity
    }
    const sun = lightRef.current
    if (sun) {
      sun.color.copy(t.sun)
      sun.intensity = t.sunIntensity
    }
    applySharedMaterials()
    audio.ambient(t.lamp)
  }, -10)

  return (
    <>
      <hemisphereLight ref={hemi} args={['#fff6e6', '#9fb27a', 1.75]} />
      <directionalLight
        ref={lightRef}
        position={[12, 24, 8]}
        intensity={2.1}
        color="#fff1d6"
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  )
}

/** Darkens the screen edges; heavier at night. Plain HTML over the canvas. */
function Vignette() {
  const theme = useAppStore((s) => s.theme)
  const night = theme === 'night'
  // Gradients can't be animated in CSS, so two layers cross-fade on the same two-second curve as the scene.
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-[2000ms]"
        style={{ opacity: night ? 0 : 1, background: 'radial-gradient(ellipse at center, transparent 52%, rgba(30, 20, 40, 0.22) 100%)' }}
      />
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-[2000ms]"
        style={{ opacity: night ? 1 : 0, background: 'radial-gradient(ellipse at center, transparent 40%, rgba(4, 8, 22, 0.6) 100%)' }}
      />
    </>
  )
}

const PARAMS = new URLSearchParams(window.location.search)
const DEBUG_PARTS = PARAMS.get('world')?.split(',') ?? null
const want = (name: string) => DEBUG_PARTS === null || DEBUG_PARTS.includes(name)
/** `?grass=N` overrides the blade count (handy for slow machines and headless runs). */
const GRASS_OVERRIDE = Number(PARAMS.get('grass')) || 0

export default function World() {
  const maxDpr = useAppStore((s) => s.dpr)
  const quality = useAppStore((s) => s.quality)
  const setQuality = useAppStore((s) => s.setQuality)
  const setLoad = useAppStore((s) => s.setLoad)
  const [dpr, setDpr] = useState(Math.min(maxDpr, quality === 'low' ? 1.25 : maxDpr))
  const light = useRef<THREE.DirectionalLight>(null)
  const high = quality === 'high'

  // The ground is painted once per quality level (2048 px on high, 1024 on low).
  const ground = useMemo(() => getGroundMap(high ? 2048 : 1024), [high])

  useEffect(() => setLoad('world', 0.5), [setLoad])

  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        dpr={dpr}
        flat
        shadows={high ? 'soft' : false}
        camera={{ fov: 34, near: 0.5, far: 320, position: [-13, 19, 24] }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }}
        onCreated={({ scene }) => {
          // Colour, near and far are driven by <Atmosphere>; only the far edges of the island melt into haze.
          scene.fog = sceneFog
        }}
      >
        <PerformanceMonitor
          bounds={() => [45, 60]}
          flipflops={3}
          onDecline={() => setDpr(1)}
          onIncline={() => setDpr(maxDpr)}
          onFallback={() => {
            setDpr(1)
            setQuality('low')
          }}
        >
          <Atmosphere lightRef={light} shadows={high} />
          <CameraRig light={light} />
          <Sky />
          <Water />
          <Grass ground={ground} count={GRASS_OVERRIDE || (high ? 70000 : 30000)} patch={high ? 64 : 50} />
          <Flowers ground={ground} count={high ? 1400 : 600} patch={high ? 64 : 50} />
          <Fireflies count={high ? 160 : 80} />
          <WorldErrorBoundary>
            <Suspense fallback={null}>
              <Physics gravity={[0, -22, 0]} timeStep={1 / 60} interpolate>
                <Island ground={ground} />
                <Car />
                {want('nature') && <Nature ground={ground} low={!high} />}
                {want('props') && <Props />}
                {want('letters') && <Letters />}
                {want('signs') && <Signs />}
                {want('crates') && <StackCrates />}
                {want('pillars') && <ExperiencePillars />}
                {want('billboards') && <Billboards />}
                {want('contact') && <ContactBlocks />}
                {want('blog') && <BlogStand />}
                {want('playground') && <Playground low={!high} />}
                <Zones />
                <ReadyProbe />
              </Physics>
            </Suspense>
          </WorldErrorBoundary>
        </PerformanceMonitor>
      </Canvas>
      <Vignette />
    </div>
  )
}
