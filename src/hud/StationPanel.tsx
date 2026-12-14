import { useEffect, useState, type TouchEvent, type WheelEvent } from 'react'
import { profile, projects, stops, type Stop } from '../content'
import { journey, useStop } from '../store'
import { DeparturesBoard } from './DeparturesBoard'

/**
 * Texto de cada estación como HTML real (seleccionable, indexable, legible por lectores
 * de pantalla), NO dentro del canvas.
 * Todos los paneles están siempre en el DOM; solo el de la estación actual es visible.
 * Los demás llevan `inert` (no se pueden enfocar ni los lee un lector de pantalla).
 */
export function StationPanel() {
  const { stop, atStation } = useStop()
  return (
    <>
      {stops.map((s, i) => {
        const visible = atStation && stop === i
        return (
          <section
            key={s.id}
            inert={!visible}
            aria-label={s.chapter}
            // Paneles de estación: reciben el ratón para poder bajar su propio scroll
            // (ver onPanelWheel). La intro no: ahí la rueda debe mover el tren.
            onWheel={i === 0 ? undefined : onPanelWheel}
            onTouchStart={i === 0 ? undefined : onPanelTouchStart}
            onTouchMove={i === 0 ? undefined : onPanelTouchMove}
            // Teléfono (por defecto): panel abajo, de lado a lado y como mucho el 42 % de la
            // altura, con su propio scroll → la mitad de arriba queda libre para ver la estación.
            // Desde sm (≥ 640 px, ordenador/tablet): como siempre, a la derecha y arriba.
            className={`absolute transition-all duration-700 ease-out ${
              visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            } ${
              i === 0
                ? 'inset-x-3 bottom-24 sm:inset-x-auto sm:bottom-auto sm:left-10 sm:top-[28%] sm:max-w-2xl'
                : `panel-scroll inset-x-3 bottom-24 max-h-[42vh] overflow-y-auto overscroll-contain sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-24 sm:max-h-[calc(100vh-17rem)] ${
                    visible ? 'pointer-events-auto' : 'pointer-events-none'
                  } ${
                    i === stops.length - 1 ? 'sm:w-[min(38rem,calc(100vw-2rem))]' : 'sm:w-[min(32rem,calc(100vw-2rem))]'
                  }`
            }`}
          >
            {i === 0 ? <Intro /> : <StationText stop={s} isLast={i === stops.length - 1} visible={visible} />}
          </section>
        )
      })}
    </>
  )
}

/**
 * ¿Le queda recorrido al panel en esa dirección? (dy > 0 = hacia abajo)
 * El -1 evita fallos por medio píxel de redondeo.
 */
function canScroll(el: HTMLElement, dy: number) {
  return dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0
}

/**
 * Rueda encima de un panel: si al panel le queda texto por bajar (o subir), se mueve
 * el panel (scroll normal del navegador). Si ya está al final, reenviamos la rueda al
 * scroll del viaje para que el tren siga avanzando.
 */
function onPanelWheel(e: WheelEvent<HTMLElement>) {
  if (!canScroll(e.currentTarget, e.deltaY)) journey.scrollBy(e.deltaY)
}

// Lo mismo con el dedo en móvil: guardamos dónde estaba el dedo en el último evento.
let touchY = 0
function onPanelTouchStart(e: TouchEvent<HTMLElement>) {
  touchY = e.touches[0].clientY
}
function onPanelTouchMove(e: TouchEvent<HTMLElement>) {
  const y = e.touches[0].clientY
  const dy = touchY - y
  touchY = y
  if (!canScroll(e.currentTarget, dy)) journey.scrollBy(dy)
}

function Intro() {
  return (
    // Mismo fondo translúcido que los paneles de estación: la intro cae justo sobre la
    // franja ámbar del cielo y sin fondo el texto no se leía (es la primera pantalla).
    <div className="rounded-lg bg-night/85 p-5 backdrop-blur-sm sm:p-6">
      <p className="hud-label text-lamp!">{stops[0].chapter}</p>
      <h1 className="mt-4 text-4xl font-semibold leading-none tracking-tight sm:text-7xl">{profile.name}</h1>
      <p className="hud-value mt-4 text-sm sm:text-base">
        {profile.role} · {profile.stack.join(' · ')}
      </p>
      <p className="mt-2 text-dim">{profile.status}</p>
      <p className="hud-label mt-10 animate-pulse">Scroll to explore ↓</p>
    </div>
  )
}

function StationText({ stop, isLast, visible }: { stop: Stop; isLast: boolean; visible: boolean }) {
  /*
   * En el teléfono el panel empieza PLEGADO: solo etapa, título y lugar/años, y un botón
   * "Read more" para ver el resto. Así se ve la estación y el viaje, no solo texto.
   * En el ordenador (sm, ≥ 640 px) siempre está abierto: `hidden sm:block` muestra el cuerpo
   * aunque `open` sea false, y el botón lleva `sm:hidden`.
   * Al irse de la estación se vuelve a plegar (useEffect con `visible`).
   */
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!visible) setOpen(false)
  }, [visible])
  const bodyId = `station-body-${stop.id}`

  return (
    // 85 % y no 70 %: sobre lo más claro del cielo (el halo de la luna), el texto gris (dim)
    // solo llega al contraste AA (4.5:1) a partir de ~85 %. Lo comprueba palette.test.ts.
    <div className="rounded-lg border border-dim/20 bg-night/85 p-4 backdrop-blur-sm sm:p-6">
      <p className="hud-label" style={{ color: stop.color }}>
        {stop.chapter}
      </p>
      <h2 className="mt-2 text-xl font-semibold sm:mt-3 sm:text-3xl">{stop.title}</h2>
      <p className="hud-label mt-2">
        {stop.place}
        {stop.years && ` · ${stop.years}`}
      </p>
      <button
        type="button"
        className="hud-label mt-3 text-lamp! sm:hidden"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Show less ▴' : isLast ? 'Read more · projects · contact ▾' : 'Read more ▾'}
      </button>
      <div id={bodyId} className={`${open ? 'block' : 'hidden'} sm:block`}>
        {stop.body.map((p) => (
          <p key={p} className={isLast ? 'mt-2 text-sm text-ink/90' : 'mt-3 text-ink/90'}>
            {p}
          </p>
        ))}
        {isLast && (
          <div className="mt-4 border-t border-dim/20 pt-3">
            <h3 className="hud-label mb-3 text-lamp!">Departures — selected work · {projects.length} projects</h3>
            {/* key: al volver a ser visible se monta de nuevo y repite la animación de paletas */}
            <DeparturesBoard key={String(visible)} animate={visible} />
            <ContactLinks />
          </div>
        )}
      </div>
    </div>
  )
}

function ContactLinks() {
  const { links } = profile
  // Estilo de botón pequeño: borde + hover dorado. text-ink! gana a .hud-label (que es gris).
  const btn =
    'hud-label text-ink! rounded border border-dim/40 px-3 py-1.5 transition-colors hover:border-lamp hover:text-lamp! focus-visible:outline focus-visible:outline-lamp'
  return (
    <div id="contact" className="pointer-events-auto mt-5 scroll-mb-4 rounded-md border-t border-dim/20 pt-4">
      <h3 className="hud-label mb-3 text-lamp!">Contact · let's talk</h3>
      <div className="flex flex-wrap gap-2">
        {links.email && <CopyEmail email={links.email} className={btn} />}
        <a className={btn} href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
        <a className={btn} href={links.github} target="_blank" rel="noreferrer">GitHub ↗</a>
        {links.cv && <a className={btn} href={links.cv} target="_blank" rel="noreferrer">CV (PDF) ↗</a>}
      </div>
    </div>
  )
}

/**
 * Botón de email que COPIA la dirección en vez de abrir un programa de correo.
 * Un enlace mailto: abre el programa de correo por defecto del ordenador (en Windows suele ser
 * Correo/Outlook de Microsoft aunque la persona use Gmail en el navegador), y mucha gente lo
 * cierra sin escribir. Copiando, cada uno lo pega en el correo que usa.
 * Si el navegador no deja copiar (página sin HTTPS, permisos), abrimos mailto: como plan B.
 */
function CopyEmail({ email, className }: { email: string; className: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
    } catch {
      window.location.href = `mailto:${email}`
    }
  }

  return (
    <button type="button" className={className} onClick={copy} title={email} aria-label={`Copy email ${email}`}>
      {/* aria-live: el lector de pantalla anuncia "Email copied" al pulsar */}
      <span aria-live="polite">{copied ? 'Email copied ✓' : 'Copy email'}</span>
    </button>
  )
}
