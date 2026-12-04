import { useEffect } from 'react'
import { profile, projects, skills, stops } from '../content'
import { is3dForced } from '../lib/capabilities'
import { ProjectCard } from './ProjectCard'

/**
 * Versión HTML ligera con el MISMO contenido (content.ts).
 * Se muestra si: ?view=simple, prefers-reduced-motion, sin WebGL, móvil con GPU débil,
 * o si al arrancar el 3D va muy lento (PerfGuard en World.tsx). No carga three.js.
 */
export function StaticPortfolio() {
  // El navegador salta solo a #projects cuando carga la página, pero aquí las secciones
  // las pinta React DESPUÉS, así que en ese momento todavía no existen.
  // Por eso, cuando ya están en la página, hacemos ese salto nosotros.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [])

  const journeyStops = stops.slice(1) // todas las etapas (sin el andén de salida)
  return (
    <div className="mx-auto max-w-3xl px-6 py-24">
      <header>
        <p className="hud-label">{profile.location}</p>
        <h1 className="mt-4 text-5xl font-semibold tracking-tight sm:text-6xl">{profile.name}</h1>
        <p className="hud-value mt-4">
          {profile.role} · {profile.stack.join(' · ')}
        </p>
        <p className="mt-2 text-dim">{profile.status}</p>
        <p className="mt-6 max-w-2xl text-ink/90">{profile.summary}</p>
        {/* Si ya se pidió el 3D (?view=3d) y aun así estamos aquí, es que no funciona: no lo ofrecemos. */}
        {!is3dForced() && (
          <a href="?view=3d" className="hud-label mt-6 inline-block hover:text-lamp">
            → Take the 3D train journey
          </a>
        )}
      </header>

      <main>
        <section id="about" aria-labelledby="about-title" className="mt-20">
          <h2 id="about-title" className="hud-label text-lamp!">
            The journey
          </h2>
          <ol className="mt-6 space-y-8 border-l border-dim/30 pl-6">
            {journeyStops.map((s) => (
              <li key={s.id}>
                <p className="hud-label" style={{ color: s.color }}>
                  {s.chapter}
                </p>
                <h3 className="mt-1 text-xl font-semibold">{s.title}</h3>
                <p className="hud-label mt-1">
                  {s.place}
                  {s.years && ` · ${s.years}`}
                </p>
                {s.body.map((p) => (
                  <p key={p} className="mt-2 text-ink/90">
                    {p}
                  </p>
                ))}
              </li>
            ))}
          </ol>
          <p className="mt-8 text-dim">Languages: {profile.languages.join(' · ')}</p>
        </section>

        <section id="projects" aria-labelledby="projects-title" className="mt-20">
          <h2 id="projects-title" className="hud-label text-lamp!">
            Projects
          </h2>
          <div className="mt-6 space-y-6">
            {projects.map((p) => (
              <ProjectCard key={p.name} project={p} />
            ))}
          </div>
        </section>

        <section id="skills" aria-labelledby="skills-title" className="mt-20">
          <h2 id="skills-title" className="hud-label text-lamp!">
            Skills
          </h2>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {skills.map((s) => (
              <div key={s.group}>
                <dt className="hud-label">{s.group}</dt>
                <dd className="mt-1 text-ink/90">{s.items.join(' · ')}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="contact" aria-labelledby="contact-title" className="mt-20">
          <h2 id="contact-title" className="hud-label text-lamp!">
            Contact
          </h2>
          <ul className="mt-6 flex flex-wrap gap-6">
            {profile.links.email && (
              <li>
                <a className="underline decoration-lamp underline-offset-4" href={`mailto:${profile.links.email}`}>
                  {profile.links.email}
                </a>
              </li>
            )}
            <li>
              <a className="underline decoration-lamp underline-offset-4" href={profile.links.linkedin}>
                LinkedIn
              </a>
            </li>
            <li>
              <a className="underline decoration-lamp underline-offset-4" href={profile.links.github}>
                GitHub
              </a>
            </li>
            {profile.links.cv && (
              <li>
                <a className="underline decoration-lamp underline-offset-4" href={profile.links.cv}>
                  CV (PDF)
                </a>
              </li>
            )}
          </ul>
        </section>
      </main>
    </div>
  )
}
