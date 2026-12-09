import { Suspense, lazy, useEffect } from 'react'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { Fallback } from '@/components/ui/Fallback'
import { Hud } from '@/components/ui/Hud'
import { installKeyboard } from '@/lib/input'
import { useAppStore } from '@/store/useAppStore'

// three + fiber + drei + rapier only load in play mode.
const World = lazy(() => import('@/components/world/World'))

export default function App() {
  const mode = useAppStore((s) => s.mode)
  const worldReady = useAppStore((s) => s.worldReady)
  const setLoad = useAppStore((s) => s.setLoad)

  useEffect(() => {
    document.documentElement.classList.toggle('play', mode === 'play')
    if (mode !== 'play') return
    installKeyboard()
    setLoad('fonts', 0.1)
    document.fonts?.ready.then(() => setLoad('world', 0.25)).catch(() => setLoad('world', 0.25))
  }, [mode, setLoad])

  if (mode === 'fallback') return <Fallback />

  return (
    <>
      <a href="#hud" className="skip-link">
        Skip to controls
      </a>
      <Suspense fallback={null}>
        <World />
      </Suspense>
      <LoadingScreen />
      <Hud ready={worldReady} />
    </>
  )
}
