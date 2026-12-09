import { create } from 'zustand'
import type { ZoneId } from '@/data/portfolio'
import { detectCapabilities, writeModeOverride, type ViewMode } from '@/lib/capabilities'
import { readInitialTheme, writeTheme, type ThemeName } from '@/lib/theme'
import { audio } from '@/lib/audio'

/**
 * Per-frame car state. Mutated by the physics loop, read by the camera,
 * minimap and zone detection. No React re-renders.
 */
export const carState = {
  x: 0,
  y: 0,
  z: 6,
  /** Heading in radians around +Y. 0 = facing -Z. */
  heading: 0,
  speed: 0,
  grounded: true,
  /** Body up vector's Y: 1 upright, -1 on the loop ceiling. */
  upY: 1,
}

export type Stunts = { jumps: number; bestAir: number; longest: number; loops: number; hoops: number }

export type LoadStage = 'idle' | 'fonts' | 'world' | 'physics' | 'ready'

type AppState = {
  mode: ViewMode
  reducedMotion: boolean
  touch: boolean
  lowPower: boolean
  capabilityReasons: string[]
  dpr: number
  setMode: (mode: ViewMode, reason?: string) => void

  /** Welcome card shown over the world until the visitor starts driving. */
  started: boolean
  start: () => void

  loadStage: LoadStage
  loadProgress: number
  worldReady: boolean
  setLoad: (stage: LoadStage, progress: number) => void
  markWorldReady: () => void

  quality: 'high' | 'low'
  setQuality: (q: 'high' | 'low') => void

  /** Synthesised sound. Starts on the first Start click; persisted. */
  sound: boolean
  setSound: (on: boolean) => void
  toggleSound: () => void

  /** Day or night in the world. Follows the OS colour scheme until toggled. */
  theme: ThemeName
  setTheme: (t: ThemeName) => void
  toggleTheme: () => void

  activeZone: ZoneId
  setActiveZone: (z: ZoneId) => void
  /** Project billboard the car is parked next to. */
  focusedProject: string | null
  setFocusedProject: (id: string | null) => void
  /** Project open in the dialog. */
  openProject: string | null
  setOpenProject: (id: string | null) => void
  /** Zone content panel toggled by the visitor. */
  panelOpen: boolean
  setPanelOpen: (open: boolean) => void

  /** Increment to teleport the car back to the start. */
  resetCount: number
  resetCar: () => void
  /** Knocked-over counter. Purely for fun. */
  knocked: number
  addKnocked: () => void

  /** Stunt park tallies, written by the car on landing / loop / hoop events. */
  stunts: Stunts
  recordStunt: (patch: Partial<Stunts>) => void
  /** Short HUD message ("LOOP!"). `id` lets the HUD expire the right one. */
  toast: { text: string; id: number } | null
  showToast: (text: string) => void
  clearToast: (id: number) => void
}

const caps = detectCapabilities()
const qualityParam = new URLSearchParams(window.location.search).get('quality')

export const useAppStore = create<AppState>((set) => ({
  mode: caps.mode,
  reducedMotion: caps.reducedMotion,
  touch: caps.touch,
  lowPower: caps.lowPower,
  capabilityReasons: caps.reasons,
  dpr: caps.dpr,
  setMode: (mode, reason) => {
    writeModeOverride(mode)
    set((s) => ({
      mode,
      capabilityReasons: reason ? [...s.capabilityReasons, reason] : s.capabilityReasons,
      // Entering play always goes through the loader; the World remounts and reports ready again.
      worldReady: mode === 'fallback',
      loadStage: mode === 'fallback' ? 'ready' : 'idle',
      loadProgress: mode === 'fallback' ? 1 : 0,
      panelOpen: false,
      openProject: null,
    }))
  },

  started: false,
  start: () => set({ started: true }),

  loadStage: caps.mode === 'fallback' ? 'ready' : 'idle',
  loadProgress: caps.mode === 'fallback' ? 1 : 0,
  worldReady: caps.mode === 'fallback',
  setLoad: (stage, progress) => set((s) => ({ loadStage: stage, loadProgress: Math.max(s.loadProgress, progress) })),
  markWorldReady: () => set({ worldReady: true, loadStage: 'ready', loadProgress: 1 }),

  quality: qualityParam === 'low' || qualityParam === 'high' ? qualityParam : caps.lowPower ? 'low' : 'high',
  setQuality: (quality) => set({ quality }),

  sound: audio.isEnabled,
  setSound: (sound) => {
    audio.setEnabled(sound)
    set({ sound })
  },
  toggleSound: () =>
    set((s) => {
      audio.setEnabled(!s.sound)
      return { sound: !s.sound }
    }),

  theme: readInitialTheme(),
  setTheme: (theme) => {
    writeTheme(theme)
    set({ theme })
  },
  toggleTheme: () =>
    set((s) => {
      const theme: ThemeName = s.theme === 'night' ? 'day' : 'night'
      writeTheme(theme)
      return { theme }
    }),

  activeZone: 'home',
  setActiveZone: (activeZone) => set((s) => (s.activeZone === activeZone ? s : { activeZone, panelOpen: false })),
  focusedProject: null,
  setFocusedProject: (focusedProject) => set((s) => (s.focusedProject === focusedProject ? s : { focusedProject })),
  openProject: null,
  setOpenProject: (openProject) => set({ openProject }),
  panelOpen: false,
  setPanelOpen: (panelOpen) => set({ panelOpen }),

  resetCount: 0,
  resetCar: () => set((s) => ({ resetCount: s.resetCount + 1 })),
  knocked: 0,
  addKnocked: () => set((s) => ({ knocked: s.knocked + 1 })),

  stunts: { jumps: 0, bestAir: 0, longest: 0, loops: 0, hoops: 0 },
  recordStunt: (patch) => set((s) => ({ stunts: { ...s.stunts, ...patch } })),
  toast: null,
  showToast: (text) => set({ toast: { text, id: Date.now() } }),
  clearToast: (id) => set((s) => (s.toast?.id === id ? { toast: null } : s)),
}))

if (typeof window !== 'undefined') {
  if (import.meta.env.DEV) Object.assign(window, { __car: carState, __store: useAppStore })
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  mq.addEventListener?.('change', (e) => useAppStore.setState({ reducedMotion: e.matches }))
}
