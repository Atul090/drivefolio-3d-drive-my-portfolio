import { useEffect, useRef } from 'react'
import { person, projects, world } from '@/data/portfolio'
import { useAppStore } from '@/store/useAppStore'
import { ProjectDetail } from './content'

/** Native <dialog> for the focused project: Esc / backdrop closes, focus is trapped and returned. */
export function ProjectDialog() {
  const openId = useAppStore((s) => s.openProject)
  const setOpen = useAppStore((s) => s.setOpenProject)
  const ref = useRef<HTMLDialogElement>(null)
  const project = projects.find((p) => p.id === openId) ?? null

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (project && !d.open) {
      d.showModal()
      // showModal() focuses the first focusable element (the site link); start on Close instead.
      d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    if (!project && d.open) d.close()
  }, [project])

  const idx = project ? projects.findIndex((p) => p.id === project.id) : -1
  const prev = idx > 0 ? projects[idx - 1] : null
  const next = idx >= 0 && idx < projects.length - 1 ? projects[idx + 1] : null

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={project ? `dlg-${project.id}` : undefined}
      onClose={() => setOpen(null)}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(null)
      }}
    >
      {project && (
        <div className="p-6 md:p-9">
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="meta text-ink-faint">
              Project {idx + 1} of {projects.length}
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <a href={`${person.siteUrl}/#work`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                {world.siteLabel} ↗
              </a>
            </p>
            <button type="button" onClick={() => setOpen(null)} data-autofocus aria-label="Close" className="hud-btn border border-line">
              Esc <span aria-hidden="true">×</span>
            </button>
          </div>
          <div id={`dlg-${project.id}`}>
            <ProjectDetail project={project} />
          </div>
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-line pt-5">
            <button type="button" disabled={!prev} onClick={() => prev && setOpen(prev.id)} className="hud-btn border border-line disabled:opacity-30">
              ← {prev?.title ?? 'First'}
            </button>
            <button type="button" disabled={!next} onClick={() => next && setOpen(next.id)} className="hud-btn border border-line disabled:opacity-30">
              {next?.title ?? 'Last'} →
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
