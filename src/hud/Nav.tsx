import { navItems, stops } from '../content'
import { journey, useStop } from '../store'

/**
 * "Contact": los enlaces están al final del panel de la última parada, debajo de los
 * proyectos. Así que:
 *  1. llevamos el tren a la última parada,
 *  2. esperamos a que su panel sea visible (deja de tener `inert`),
 *  3. bajamos el panel hasta los enlaces, los resaltamos y enfocamos el primero
 *     (así también funciona con teclado: Enter abre el email).
 * Usamos requestAnimationFrame para comprobarlo en cada frame, con un límite de 8 s.
 */
function showContact() {
  journey.goToStop(stops.length - 1)
  const start = performance.now()
  const tick = () => {
    const box = document.getElementById('contact')
    const panel = box?.closest('section')
    if (box && panel && !panel.inert) {
      box.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      // Quitar y volver a poner la clase reinicia la animación si se pulsa dos veces.
      box.classList.remove('contact-flash')
      void box.offsetWidth
      box.classList.add('contact-flash')
      box.querySelector('a')?.focus({ preventScroll: true })
      return
    }
    if (performance.now() - start < 8000) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

/** Menú: cada botón hace scroll (suave) hasta su parada. */
export function Nav() {
  const { stop } = useStop()
  return (
    <nav aria-label="Sections" className="hidden md:block">
      <ul className="flex gap-1">
        {navItems.map((item) => {
          const active = item.stop === stop && item.label !== 'Contact'
          return (
            <li key={item.label}>
              <button
                type="button"
                onClick={() => (item.anchor === 'contact' ? showContact() : journey.goToStop(item.stop))}
                aria-current={active ? 'step' : undefined}
                className={`hud-label pointer-events-auto rounded px-3 py-1.5 transition-colors hover:text-ink focus-visible:outline focus-visible:outline-lamp ${
                  active ? 'text-lamp!' : ''
                }`}
              >
                {item.label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
