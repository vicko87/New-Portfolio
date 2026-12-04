import { useState } from 'react'
import { projects } from '../content'

/**
 * Los proyectos como un panel de salidas de estación.
 * Cada fila es un botón que despliega los detalles (accesible: aria-expanded).
 * `animate` = las filas "voltean" una tras otra como un panel de paletas (split-flap).
 */
export function DeparturesBoard({ animate }: { animate: boolean }) {
  const [open, setOpen] = useState<number | null>(null)

  return (
    // La rueda y el dedo los gestiona el panel que lo contiene (StationPanel.tsx):
    // primero baja el panel y, al llegar al final, avanza el tren.
    <div className="pointer-events-auto">
      <div className="hud-label grid grid-cols-[3.5rem_1fr_4.5rem] gap-3 border-b border-dim/30 pb-2">
        <span>Year</span>
        <span>Destination</span>
        <span className="text-right">Status</span>
      </div>
      <ul>
        {projects.map((p, i) => {
          const expanded = open === i
          return (
            <li
              key={p.name}
              className={`border-b border-dim/15 ${animate ? 'flap-in' : ''}`}
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : i)}
                className="grid w-full grid-cols-[3.5rem_1fr_4.5rem] items-baseline gap-3 py-2 text-left transition-colors hover:bg-lamp/5 focus-visible:outline focus-visible:outline-lamp"
              >
                <span className="hud-value text-xs text-lamp">{p.year || '—'}</span>
                <span>
                  <span className="hud-value block text-sm text-ink">{p.name}</span>
                  <span className="block text-xs text-dim">{p.tagline}</span>
                </span>
                <span className={`hud-value text-right text-[10px] ${STATUS_COLOR[p.status]}`}>{p.status}</span>
              </button>
              {expanded && (
                <div className="pb-4 pl-[4.25rem] pr-2">
                  <p className="text-sm text-ink/90">{p.description}</p>
                  <p className="hud-label mt-2">{p.stack.join(' · ')}</p>
                  {p.links.length > 0 && (
                    <p className="mt-3 flex gap-4">
                      {p.links.map((l) => (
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
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const STATUS_COLOR: Record<string, string> = {
  Live: 'text-[#4fd1a5]',
  'In dev': 'text-lamp',
  Code: 'text-[#6f8cff]',
  Private: 'text-dim',
}
