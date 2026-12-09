import { person, world } from '@/data/portfolio'
import { useAppStore } from '@/store/useAppStore'

/**
 * Shown instead of the world when WebGL is missing, the device looks too
 * weak, the visitor prefers reduced motion, or the world failed to load.
 * The regular portfolio lives at atuldeepsingh.com, so this just points there
 * and offers to try the 3D version anyway.
 */
export function Fallback() {
  const reasons = useAppStore((s) => s.capabilityReasons)
  const setMode = useAppStore((s) => s.setMode)
  const host = person.siteUrl.replace(/^https?:\/\//, '')

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg p-5 text-ink">
      <section aria-labelledby="fallback-title" className="hud-card w-full max-w-md p-6 md:p-8">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" width={36} height={36} className="rounded-md" />
          <div>
            <p className="meta text-ink-muted">{person.role}</p>
            <h1 id="fallback-title" className="font-display text-lg font-semibold tracking-tight">
              {world.welcome.title}
            </h1>
          </div>
        </div>
        <p className="mt-5 text-[0.9375rem] leading-relaxed text-ink-soft">{world.fallback.body}</p>
        {reasons.length > 0 && (
          <p className="meta mt-3 text-ink-faint">
            This browser reported: {reasons.join(', ')}.
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a href={person.siteUrl} className="hud-btn hud-btn-accent">
            {world.fallback.main} <span aria-hidden="true">→</span>
          </a>
          <button type="button" onClick={() => setMode('play')} className="hud-btn border border-line">
            {world.fallback.tryAnyway}
          </button>
        </div>
        <p className="meta mt-6 text-ink-faint">{host}</p>
      </section>
    </main>
  )
}
