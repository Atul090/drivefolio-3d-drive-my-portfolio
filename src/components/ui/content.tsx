import type { Project } from '@/data/portfolio'
import { about, blog, contact, education, experience, links, person, primaryStack, sideProjects, stackGroups } from '@/data/portfolio'

/**
 * Content blocks for the in-world panels and the project dialog.
 * Everything here is plain HTML built from the data file.
 */

export function Chips({ items, className = '' }: { items: string[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {items.map((item) => (
        <li key={item} className="rounded-sm border border-line bg-surface px-2 py-0.5 font-mono text-[0.6875rem] text-ink-muted">
          {item}
        </li>
      ))}
    </ul>
  )
}

export function Block({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="meta text-ink-muted">{label}</p>
      <div className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">{children}</div>
    </div>
  )
}

export function AboutContent() {
  return (
    <div className="space-y-6">
      <p className="font-display text-xl font-semibold leading-snug tracking-tight text-ink md:text-2xl">{about.statement}</p>
      <div className="space-y-3 text-[0.9375rem] leading-relaxed text-ink-soft">
        {about.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
        <dt className="meta pt-0.5 text-ink-faint">Now</dt>
        <dd className="text-ink-soft">
          {person.role} at {person.company} <span className="text-ink-faint">({person.companyNote})</span>
        </dd>
        <dt className="meta pt-0.5 text-ink-faint">Years</dt>
        <dd className="text-ink-soft">{person.yearsOfExperience}</dd>
        <dt className="meta pt-0.5 text-ink-faint">Edu</dt>
        <dd className="text-ink-soft">
          {education.degree}, {education.institution}
        </dd>
      </dl>
      <div>
        <p className="meta text-ink-muted">Stack, most days</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {primaryStack.map((s) => (
            <li key={s.name} className="rounded-md border border-line bg-surface px-2.5 py-1 text-[0.8125rem] font-medium text-ink-soft" title={s.note}>
              {s.name}
            </li>
          ))}
        </ul>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2">
        {about.principles.map((p) => (
          <li key={p.index} className="border-t border-line pt-3">
            <p className="meta text-ink-faint">
              <span className="text-accent">{p.index}</span> {p.title}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{p.detail}</p>
          </li>
        ))}
      </ol>
      <details className="group border-t border-line pt-3">
        <summary className="meta cursor-pointer text-ink-muted hover:text-ink">Full stack by area</summary>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {stackGroups.map((g) => (
            <div key={g.name}>
              <p className="font-display text-sm font-semibold text-ink">{g.name}</p>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-muted">{g.context}</p>
              <p className="mt-1.5 font-mono text-[0.6875rem] leading-relaxed text-ink-faint">{g.items.join(' · ')}</p>
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}

export function ExperienceContent() {
  return (
    <ol className="space-y-8">
      {experience.map((e) => (
        <li key={e.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
          <p className="meta text-ink-faint">
            <time dateTime={e.start}>{e.period}</time> · {e.kind}
          </p>
          <h3 className="mt-2 font-display text-lg font-semibold tracking-tight text-ink md:text-xl">{e.role}</h3>
          <p className="mt-0.5 text-sm text-ink-muted">
            {e.company} <span className="text-ink-faint">· {e.location}</span>
          </p>
          <ul className="mt-4 space-y-2.5">
            {e.points.map((p) => (
              <li key={p.lead} className="grid grid-cols-[0.75rem_1fr] gap-x-3 text-[0.9375rem] leading-relaxed">
                <span className="mt-[0.7rem] h-0.5 w-3 bg-accent" aria-hidden="true" />
                <span className="text-ink-soft">
                  <span className="font-medium text-ink">{p.lead}.</span> {p.text}
                </span>
              </li>
            ))}
          </ul>
          <Chips items={e.stack} className="mt-4" />
        </li>
      ))}
      <li className="border-t border-line pt-4">
        <p className="meta text-ink-faint">{education.detail}</p>
        <h3 className="mt-2 font-display text-base font-semibold tracking-tight text-ink">{education.degree}</h3>
        <p className="mt-0.5 text-sm text-ink-muted">{education.institution}</p>
      </li>
    </ol>
  )
}

export function ProjectDetail({ project }: { project: Project }) {
  return (
    <article>
      <p className="meta text-ink-muted">
        <span className="text-accent">{project.index}</span> — {project.kicker}
      </p>
      <p className="meta mt-1.5 text-ink-faint">
        {project.org} · {project.status}
      </p>
      <h3 className="display mt-4 text-[clamp(1.5rem,1.2rem+1.4vw,2.25rem)] text-ink">{project.title}</h3>
      <p className="mt-3 max-w-[60ch] text-[1rem] leading-relaxed text-ink-muted">{project.summary}</p>

      {project.impact.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-5 border-y border-line py-5 sm:grid-cols-3">
          {project.impact.map((m) => (
            <div key={m.label}>
              <dd className="font-display text-2xl font-semibold tracking-tight text-ink md:text-3xl">{m.value}</dd>
              <dt className="meta mt-1.5 text-ink-muted">{m.label}</dt>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-6">
          <Block label="Problem">{project.problem}</Block>
          <Block label="My contribution">{project.contribution}</Block>
        </div>
        <Block label="Engineering decisions">
          <ul className="space-y-2.5">
            {project.decisions.map((d) => (
              <li key={d} className="grid grid-cols-[0.75rem_1fr] gap-x-3">
                <span className="mt-[0.7rem] h-0.5 w-3 bg-accent" aria-hidden="true" />
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </Block>
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-5 border-t border-line pt-5">
        <div>
          <p className="meta text-ink-muted">Stack</p>
          <Chips items={project.stack} className="mt-2" />
        </div>
        {project.links.length > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {project.links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target={l.external ? '_blank' : undefined}
                  rel={l.external ? 'noopener noreferrer' : undefined}
                  className="text-sm font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-accent"
                >
                  {l.label} {l.external && <span className="text-ink-faint">↗</span>}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}

export function SideProjects() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2">
      {sideProjects.map((s) => (
        <li key={s.title}>
          <p className="font-display text-base font-semibold text-ink">
            {s.href ? (
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-accent">
                {s.title} <span className="text-ink-faint">↗</span>
              </a>
            ) : (
              s.title
            )}
            <span className="ml-2 font-mono text-[0.6875rem] font-normal text-ink-faint">{s.period}</span>
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">{s.description}</p>
          <Chips items={s.stack} className="mt-2" />
        </li>
      ))}
    </ul>
  )
}

export const SOCIAL = [links.github, links.x, links.leetcode, links.linkedin, links.blog]

export function ContactContent() {
  return (
    <div>
      <p className="font-display text-xl font-semibold leading-snug tracking-tight text-ink md:text-2xl">{contact.headline}</p>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-soft">{contact.body}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a href={links.email.href} className="hud-btn hud-btn-accent">
          {contact.cta} <span aria-hidden="true">→</span>
        </a>
        <a href={links.email.href} className="font-mono text-sm text-ink-muted underline decoration-line underline-offset-4 hover:text-ink">
          {person.email}
        </a>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        {SOCIAL.map((l) => (
          <li key={l.href}>
            <a href={l.href} target="_blank" rel="noopener noreferrer" className="group inline-flex flex-col text-sm text-ink-soft hover:text-ink">
              <span className="font-medium">
                {l.label} <span className="text-ink-faint">↗</span>
              </span>
              <span className="font-mono text-xs text-ink-faint group-hover:text-accent">{l.handle}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

function fmtDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export function BlogContent() {
  return (
    <div>
      <p className="text-[0.9375rem] leading-relaxed text-ink-soft">{blog.intro}</p>
      <ol className="mt-5 space-y-4">
        {blog.posts.map((p) => (
          <li key={p.slug} className="border-t border-line pt-3">
            <p className="meta text-ink-faint">
              <time dateTime={p.date}>{fmtDate(p.date)}</time> · {p.readTime} read
              {p.featured && <span className="ml-2 text-accent">featured</span>}
            </p>
            <h3 className="mt-1.5 font-display text-base font-semibold leading-snug tracking-tight text-ink">
              <a href={blog.postUrl(p.slug)} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-accent">
                {p.title} <span className="text-ink-faint">↗</span>
              </a>
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{p.description}</p>
            <p className="mt-1.5 font-mono text-[0.6875rem] text-ink-faint">{p.tags.map((t) => `#${t}`).join('  ')}</p>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <a href={blog.indexUrl} target="_blank" rel="noopener noreferrer" className="hud-btn hud-btn-accent">
          All posts on {blog.host} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  )
}
