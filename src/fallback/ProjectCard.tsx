import type { Project } from '../content'

/** Tarjeta de proyecto compartida por el panel 3D y la versión estática. */
export function ProjectCard({ project, compact = false }: { project: Project; compact?: boolean }) {
  return (
    <article className={compact ? '' : 'rounded-lg border border-dim/20 p-6'}>
      {!compact && (
        <p className="hud-label mb-1">
          {[project.year, project.status].filter(Boolean).join(' · ')}
        </p>
      )}
      <h3 className={compact ? 'text-lg font-semibold' : 'text-2xl font-semibold'}>{project.name}</h3>
      <p className="mt-1 text-lamp">{project.tagline}</p>
      {!compact && <p className="mt-3 text-ink/90">{project.description}</p>}
      {!compact && project.stack.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tech stack">
          {project.stack.map((t) => (
            <li key={t} className="hud-label rounded border border-dim/30 px-2 py-0.5">
              {t}
            </li>
          ))}
        </ul>
      )}
      {compact && project.stack.length > 0 && (
        <p className="hud-label mt-1">{project.stack.join(' · ')}</p>
      )}
      {project.links.length > 0 && (
        <p className="mt-3 flex gap-4">
          {project.links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="hud-label text-ink! underline decoration-lamp underline-offset-4 hover:text-lamp!"
            >
              {l.label} ↗
            </a>
          ))}
        </p>
      )}
    </article>
  )
}
