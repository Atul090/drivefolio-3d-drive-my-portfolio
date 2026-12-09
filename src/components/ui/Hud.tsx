import { useEffect, useState } from 'react'
import { links, person, projects, world, zones, type ZoneId } from '@/data/portfolio'
import { input, onAction } from '@/lib/input'
import { audio } from '@/lib/audio'
import { useAppStore } from '@/store/useAppStore'
import { AboutContent, BlogContent, ContactContent, ExperienceContent, SideProjects } from './content'
import { Joystick } from './Joystick'
import { Minimap } from './Minimap'
import { ProjectDialog } from './ProjectDialog'

const zoneById = Object.fromEntries(zones.map((z) => [z.id, z])) as Record<ZoneId, (typeof zones)[number]>

/**
 * Everything HTML that floats over the world: welcome card, top bar, zone
 * prompt, content panel, minimap, touch controls, project dialog.
 */
export function Hud({ ready }: { ready: boolean }) {
  const started = useAppStore((s) => s.started)
  const start = useAppStore((s) => s.start)
  const touch = useAppStore((s) => s.touch)
  const activeZone = useAppStore((s) => s.activeZone)
  const focused = useAppStore((s) => s.focusedProject)
  const panelOpen = useAppStore((s) => s.panelOpen)
  const setPanelOpen = useAppStore((s) => s.setPanelOpen)
  const setOpenProject = useAppStore((s) => s.setOpenProject)
  const openProject = useAppStore((s) => s.openProject)
  const resetCar = useAppStore((s) => s.resetCar)
  const knocked = useAppStore((s) => s.knocked)
  const quality = useAppStore((s) => s.quality)
  const setQuality = useAppStore((s) => s.setQuality)
  const theme = useAppStore((s) => s.theme)
  const toggleTheme = useAppStore((s) => s.toggleTheme)
  const sound = useAppStore((s) => s.sound)
  const toggleSound = useAppStore((s) => s.toggleSound)
  const stunts = useAppStore((s) => s.stunts)
  const toast = useAppStore((s) => s.toast)
  const clearToast = useAppStore((s) => s.clearToast)
  const [showControls, setShowControls] = useState(false)

  const zone = zoneById[activeZone]
  const focusedProject = projects.find((p) => p.id === focused) ?? null

  // Keyboard actions: E/Enter opens what you are next to, R resets, Esc closes.
  useEffect(
    () =>
      onAction((a) => {
        const s = useAppStore.getState()
        if (a === 'reset') s.resetCar()
        if (a === 'night') s.toggleTheme()
        if (a === 'mute') s.toggleSound()
        if (a === 'escape') {
          if (s.openProject) s.setOpenProject(null)
          else if (s.panelOpen) s.setPanelOpen(false)
          else setShowControls(false)
        }
        if (a === 'interact') {
          if (!s.started) return
          if (s.focusedProject) s.setOpenProject(s.focusedProject)
          else if (s.activeZone !== 'home' && s.activeZone !== 'playground') s.setPanelOpen(!s.panelOpen)
        }
      }),
    [],
  )

  // Toasts expire after 2.2 s; a newer toast replaces the timer.
  useEffect(() => {
    if (!toast) return
    const id = toast.id
    const t = setTimeout(() => clearToast(id), 2200)
    return () => clearTimeout(t)
  }, [toast, clearToast])

  if (!ready) return null

  const hasPanel = activeZone !== 'home' && activeZone !== 'playground'
  const hasStunts = stunts.jumps + stunts.loops + stunts.hoops > 0

  return (
    <div id="hud" tabIndex={-1} className="pointer-events-none fixed inset-0 z-20 text-ink outline-none">
      {/* Welcome */}
      {!started && (
        <div className="pointer-events-auto absolute inset-0 flex items-end justify-center bg-gradient-to-t from-bg/70 via-transparent to-transparent p-5 sm:items-center">
          <section aria-labelledby="welcome-title" className="hud-card panel-enter w-full max-w-md p-6 md:p-8">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" width={36} height={36} className="rounded-md" />
              <div>
                <p className="meta text-ink-muted">{person.role}</p>
                <h1 id="welcome-title" className="font-display text-lg font-semibold tracking-tight">
                  {world.welcome.title}
                </h1>
              </div>
            </div>
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-ink-soft">{world.welcome.body}</p>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {(touch ? [{ keys: 'Joystick', action: 'Drive' }, { keys: 'Tap', action: 'Open what you are next to' }, { keys: '♪', action: 'Sound, mute in the top bar' }] : world.controls.slice(0, 4)).map((c) => (
                <div key={c.keys} className="contents">
                  <dt>
                    <span className="kbd">{c.keys}</span>
                  </dt>
                  <dd className="text-ink-muted">{c.action}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  // Browsers allow audio only after a gesture; this is the one everybody makes.
                  audio.unlock()
                  audio.click()
                  start()
                }}
                autoFocus
                className="hud-btn hud-btn-accent"
              >
                {world.welcome.start} <span aria-hidden="true">→</span>
              </button>
              <a href={person.siteUrl} className="hud-btn border border-line">
                Regular site <span aria-hidden="true">↗</span>
              </a>
            </div>
          </section>
        </div>
      )}

      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-4">
        <div className="hud-card pointer-events-auto flex items-center gap-2.5 px-2.5 py-2 sm:gap-3 sm:px-3">
          <img src="/logo.png" alt="" width={24} height={24} className="rounded-sm" />
          <div className="leading-tight">
            <p className="whitespace-nowrap font-display text-sm font-semibold tracking-tight">{person.name}</p>
            <p className="meta hidden text-ink-faint sm:block">{person.role}</p>
          </div>
        </div>
        <div className="hud-card pointer-events-auto flex items-center gap-0.5 p-1 sm:gap-1">
          {!touch && (
            <button type="button" onClick={() => setShowControls((v) => !v)} aria-expanded={showControls} className="hud-btn">
              Controls
            </button>
          )}
          {!touch && (
            <button type="button" onClick={resetCar} className="hud-btn" title="Back to start (R)">
              I'm stuck
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              audio.click()
              toggleSound()
            }}
            className="hud-btn"
            title={`Sound ${sound ? 'off' : 'on'} (M)`}
            aria-label={`Turn sound ${sound ? 'off' : 'on'}`}
            aria-pressed={sound}
          >
            <span aria-hidden="true">{sound ? '♪' : '♪̸'}</span>
            <span className="hidden sm:inline">{sound ? 'Sound' : 'Muted'}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="hud-btn"
            title={`Switch to ${theme === 'night' ? 'day' : 'night'} (N)`}
            aria-label={`Switch to ${theme === 'night' ? 'day' : 'night'}`}
            aria-pressed={theme === 'night'}
          >
            <span aria-hidden="true">{theme === 'night' ? '☀' : '☾'}</span>
            <span className="hidden sm:inline">{theme === 'night' ? 'Day' : 'Night'}</span>
          </button>
          <button type="button" onClick={() => setQuality(quality === 'high' ? 'low' : 'high')} className="hud-btn hidden sm:inline-flex" title="Toggle shadows and detail">
            Quality <span className="text-accent">{quality}</span>
          </button>
          <a href={person.siteUrl} className="hud-btn" title="The regular portfolio site">
            <span className="sm:hidden">Site</span>
            <span className="hidden sm:inline">{world.siteLabel}</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      {showControls && (
        <div className="hud-card pointer-events-auto absolute right-3 top-16 w-72 p-4 sm:right-4">
          <p className="meta text-ink-muted">Controls</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {world.controls.map((c) => (
              <div key={c.keys} className="contents">
                <dt>
                  <span className="kbd">{c.keys}</span>
                </dt>
                <dd className="text-ink-muted">{c.action}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Stunt toast */}
      {started && toast && (
        <div key={toast.id} className="pointer-events-none absolute inset-x-0 top-20 flex justify-center px-3 sm:top-24">
          <p className="hud-card panel-enter px-5 py-2.5 font-display text-lg font-semibold tracking-tight text-accent sm:text-xl" role="status">
            {toast.text}
          </p>
        </div>
      )}

      {/* Bottom-left: minimap + tallies */}
      {started && (
        <div className="absolute bottom-3 left-3 hidden flex-col gap-2 sm:flex sm:bottom-4 sm:left-4">
          <Minimap />
          {knocked > 0 && <p className="meta text-ink-faint">pins down: {knocked}/10</p>}
          {hasStunts && (
            <p className="meta text-ink-faint">
              {stunts.jumps > 0 && (
                <>
                  air <span className="text-ink-soft">{stunts.bestAir.toFixed(1)}s</span> · jump <span className="text-ink-soft">{Math.round(stunts.longest)}m</span>
                </>
              )}
              {stunts.loops > 0 && (
                <>
                  {' · '}loops <span className="text-ink-soft">{stunts.loops}</span>
                </>
              )}
              {stunts.hoops > 0 && (
                <>
                  {' · '}hoops <span className="text-ink-soft">{stunts.hoops}</span>
                </>
              )}
            </p>
          )}
        </div>
      )}

      {/* Bottom-centre: zone prompt */}
      {started && !panelOpen && !openProject && (
        <div className={`absolute inset-x-0 flex justify-center px-3 ${touch ? 'bottom-36' : 'bottom-3 sm:bottom-4'}`}>
          <div className="hud-card pointer-events-auto panel-enter flex w-full max-w-xl items-center gap-x-4 gap-y-2 px-4 py-3 sm:w-auto" key={`${activeZone}-${focused ?? ''}`}>
            <div className="min-w-0 flex-1">
              <p className="meta text-accent">{focusedProject ? `Project ${focusedProject.index}` : zone.label}</p>
              <p className="text-sm leading-snug text-ink-soft sm:truncate">{focusedProject ? focusedProject.title : zone.hint}</p>
            </div>
            {focusedProject ? (
              <button type="button" onClick={() => setOpenProject(focusedProject.id)} className="hud-btn hud-btn-accent shrink-0">
                Open {!touch && <span className="kbd ml-1 border-bg/30 bg-transparent text-bg">E</span>}
              </button>
            ) : hasPanel ? (
              <button type="button" onClick={() => setPanelOpen(true)} className="hud-btn hud-btn-accent shrink-0">
                Read {!touch && <span className="kbd ml-1 border-bg/30 bg-transparent text-bg">E</span>}
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* Right: zone content panel */}
      {started && panelOpen && hasPanel && (
        <aside
          id="hud-panel"
          aria-labelledby="panel-title"
          className={`hud-card pointer-events-auto panel-enter absolute inset-x-3 overflow-y-auto p-5 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-16 sm:max-h-none sm:w-[min(32rem,46vw)] md:p-6 ${touch ? 'bottom-36 max-h-[56vh]' : 'bottom-3 max-h-[70vh]'}`}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 id="panel-title" className="display text-2xl">
              {zone.label}
            </h2>
            <button type="button" onClick={() => setPanelOpen(false)} aria-label="Close panel" className="hud-btn border border-line">
              Esc <span aria-hidden="true">×</span>
            </button>
          </div>
          {activeZone === 'about' && <AboutContent />}
          {activeZone === 'experience' && <ExperienceContent />}
          {activeZone === 'contact' && <ContactContent />}
          {activeZone === 'blog' && <BlogContent />}
          {activeZone === 'projects' && (
            <div>
              <p className="text-[0.9375rem] leading-relaxed text-ink-soft">Drive up to a board to open its case study, or pick one here.</p>
              <ul className="mt-4 space-y-2">
                {projects.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setOpenProject(p.id)}
                      className="flex w-full items-baseline justify-between gap-4 rounded-md border border-line px-3 py-2 text-left hover:border-line-strong hover:bg-surface-2"
                    >
                      <span>
                        <span className="meta mr-2 text-accent">{p.index}</span>
                        <span className="text-sm font-medium text-ink">{p.title}</span>
                      </span>
                      <span className="meta text-ink-faint">{p.impact[0]?.value ?? p.status}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-6 border-t border-line pt-4">
                <p className="meta text-ink-muted">Smaller things</p>
                <div className="mt-3">
                  <SideProjects />
                </div>
              </div>
            </div>
          )}
          <p className="meta mt-6 border-t border-line pt-4 text-ink-faint">
            Full write-ups on{' '}
            <a href={person.siteUrl} className="underline underline-offset-2 hover:text-ink">
              {world.siteLabel} ↗
            </a>
            {' · '}
            <a href={links.github.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
              GitHub ↗
            </a>
          </p>
        </aside>
      )}

      {/* Touch controls */}
      {started && touch && (
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
          <Joystick />
          <div className="pointer-events-auto flex items-end gap-3">
            <button
              type="button"
              className="touch-btn"
              aria-label="Horn"
              onPointerDown={() => {
                input.horn = true
              }}
              onPointerUp={() => {
                input.horn = false
              }}
              onPointerCancel={() => {
                input.horn = false
              }}
              onPointerLeave={() => {
                input.horn = false
              }}
            >
              Horn
            </button>
            <button type="button" onClick={resetCar} className="touch-btn" aria-label="Back to start">
              Reset
            </button>
          </div>
        </div>
      )}

      <div className="pointer-events-auto">
        <ProjectDialog />
      </div>
    </div>
  )
}
