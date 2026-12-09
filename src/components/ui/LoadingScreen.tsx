import { useEffect, useRef, useState } from 'react'
import { useAppStore, type LoadStage } from '@/store/useAppStore'
import { person } from '@/data/portfolio'

const STAGE_LABEL: Record<LoadStage, string> = {
  idle: 'Starting the engine',
  fonts: 'Loading type',
  world: 'Loading the world',
  physics: 'Warming up physics',
  ready: 'Ready',
}

/** If the world has not rendered a frame by then, show the fallback card. */
const FAIL_SAFE_MS = 15000

export function LoadingScreen() {
  const loadProgress = useAppStore((s) => s.loadProgress)
  const loadStage = useAppStore((s) => s.loadStage)
  const worldReady = useAppStore((s) => s.worldReady)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const mode = useAppStore((s) => s.mode)
  const setMode = useAppStore((s) => s.setMode)

  const [display, setDisplay] = useState(0)
  const [gone, setGone] = useState(worldReady)
  const [fading, setFading] = useState(false)
  const displayRef = useRef(0)

  useEffect(() => {
    if (mode !== 'play' || worldReady) return
    const t = setTimeout(() => {
      if (!useAppStore.getState().worldReady) setMode('fallback', 'world timeout')
    }, FAIL_SAFE_MS)
    return () => clearTimeout(t)
  }, [mode, worldReady, setMode])

  useEffect(() => {
    if (gone) return
    let raf = 0
    const tick = () => {
      const target = worldReady ? 1 : loadProgress
      const cur = displayRef.current
      const next = reducedMotion ? target : cur + (target - cur) * 0.1
      displayRef.current = Math.abs(target - next) < 0.002 ? target : next
      setDisplay(displayRef.current)
      if (!(worldReady && displayRef.current >= 1)) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [loadProgress, worldReady, reducedMotion, gone])

  useEffect(() => {
    if (!worldReady || display < 1 || gone) return
    setFading(true)
    const t = setTimeout(() => setGone(true), reducedMotion ? 0 : 450)
    return () => clearTimeout(t)
  }, [worldReady, display, gone, reducedMotion])

  if (gone) return null
  const pct = Math.round(display * 100)

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading ${person.name}'s portfolio, ${pct}%`}
      className={`fixed inset-0 z-[90] flex flex-col items-center justify-center bg-bg transition-opacity duration-500 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <img src="/logo.png" alt="" width={56} height={56} className="mb-8 rounded-md opacity-90" />
      <div className="w-[min(320px,70vw)]">
        <div className="h-px w-full overflow-hidden bg-line">
          <div className="h-full bg-accent transition-[width] duration-100 ease-linear" style={{ width: `${pct}%` }} />
        </div>
        <div className="meta mt-3 flex items-baseline justify-between text-ink-muted">
          <span>{STAGE_LABEL[loadStage]}</span>
          <span className="tabular-nums text-ink">{pct}%</span>
        </div>
      </div>
    </div>
  )
}
