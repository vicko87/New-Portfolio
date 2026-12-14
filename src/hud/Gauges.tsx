import { useEffect, useRef } from 'react'
import { stops, TOTAL_KM } from '../content'
import { journey } from '../store'
// Ojo: importamos lib/route (números puros) y NO scene/track.ts, que arrastraría
// three.js al bundle inicial.
import { locate, ROUTE, SEGMENTS } from '../lib/route'

/**
 * Instrumentos del tren: KM, SPEED, STATION, NEXT STOP y progreso "00.0".
 * Se actualizan 60 veces por segundo escribiendo textContent directamente
 * (sin setState): ver la explicación en store.ts.
 */
export function Gauges() {
  const km = useRef<HTMLSpanElement>(null)
  const speed = useRef<HTMLSpanElement>(null)
  const station = useRef<HTMLSpanElement>(null)
  const next = useRef<HTMLSpanElement>(null)
  const progress = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)

  useEffect(
    () =>
      journey.onFrame((f) => {
        setText(km.current, Math.round(f.u * TOTAL_KM).toLocaleString('en-US').padStart(5, '0'))
        setText(speed.current, String(Math.round(f.speed)).padStart(3, '0'))
        setText(station.current, f.atStation ? stops[f.stop].short : passing(f.x, f.z))
        const nextIdx = f.atStation ? f.stop + 1 : locate(f.offset).seg + 1
        setText(next.current, nextIdx > SEGMENTS ? 'End of line' : stops[nextIdx].short)
        setText(progress.current, (f.offset * 100).toFixed(1).padStart(4, '0'))
        if (bar.current) bar.current.style.transform = `scaleX(${f.offset})`
      }),
    [],
  )

  return (
    <>
      {/* Abajo izquierda: KM y velocidad */}
      <div className="absolute bottom-11 left-4 flex gap-5 sm:bottom-20 sm:left-6 sm:gap-8" aria-hidden>
        <Gauge label="KM">
          <span ref={km} className="text-xl sm:text-3xl" />
        </Gauge>
        <Gauge label="Speed · km/h">
          <span ref={speed} className="text-xl sm:text-3xl" />
        </Gauge>
      </div>

      {/* Abajo derecha: estación, próxima parada y progreso (en móvil solo el progreso) */}
      <div className="absolute bottom-11 right-4 flex flex-col items-end gap-3 text-right sm:bottom-20 sm:right-6" aria-hidden>
        <div className="hidden gap-8 sm:flex">
          <Gauge label="Station">
            <span ref={station} className="text-sm text-lamp" />
          </Gauge>
          <Gauge label="Next stop">
            <span ref={next} className="text-sm" />
          </Gauge>
        </div>
        <div className="w-28 sm:w-56">
          <div className="flex items-baseline justify-between">
            <span className="hud-label">Journey</span>
            <span className="hud-value text-sm">
              <span ref={progress} />%
            </span>
          </div>
          <div className="mt-1 h-px w-full bg-dim/30">
            <div ref={bar} className="h-px origin-left bg-lamp" style={{ transform: 'scaleX(0)' }} />
          </div>
        </div>
      </div>
    </>
  )
}

function Gauge({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="hud-label">{label}</span>
      <span className="hud-value">{children}</span>
    </div>
  )
}

const cities = ROUTE.filter((n) => n.city)

/** Entre estaciones: "Passing Berlin" si el tren está cerca de una ciudad del mapa. */
function passing(x: number, z: number) {
  for (const c of cities) {
    if (Math.hypot(c.pos[0] - x, c.pos[1] - z) < 30) return `Passing ${c.city}`
  }
  return 'In transit'
}

/** Solo toca el DOM si el texto cambia (evita trabajo inútil del navegador). */
function setText(el: HTMLElement | null, text: string) {
  if (el && el.textContent !== text) el.textContent = text
}
