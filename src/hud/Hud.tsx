import { Gauges } from './Gauges'
import { LocalClock } from './LocalClock'
import { MiniMap } from './MiniMap'
import { Nav } from './Nav'
import { SoundToggle } from './SoundToggle'
import { StationPanel } from './StationPanel'
import { Ticker } from './Ticker'

/**
 * Capa HTML por encima del canvas.
 * Truco importante: el contenedor tiene pointer-events: none para que la rueda del ratón
 * y el touch "atraviesen" el HUD y lleguen al div de scroll de ScrollControls.
 * Solo los botones y enlaces reactivan pointer-events.
 */
export function Hud() {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 text-ink">
      {/*
        Degradado oscuro abajo: los instrumentos se leen aunque pase un nombre del mapa por
        detrás. Antes cubría el 45 % inferior al 90 %: tapaba el tren y el mapa cercano, y era
        buena parte del "falta luz". Ahora es bajo y ligero.
      */}
      <div className="absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-t from-night/60 via-night/25 to-transparent" />
      {/* Y uno ligero arriba: el menú y el reloj quedan sobre lo más claro del cielo (el horizonte). */}
      <div className="absolute inset-x-0 top-0 h-[18%] bg-gradient-to-b from-night/55 to-transparent" />
      <header className="absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="hud-value rounded border border-lamp/60 px-1.5 py-0.5 text-xs text-lamp">VK</span>
          <LocalClock />
        </div>
        <Nav />
        {/* hueco para el botón fijo de reclutadores (RecruiterCta) */}
        <div className="w-44 shrink-0" aria-hidden />
      </header>

      <StationPanel />
      <Gauges />

      {/*
        En teléfono (< 640 px, "sm" de Tailwind) ocultamos el minimapa y el botón de sonido:
        no caben y tapaban el panel de texto. `hidden sm:block` = oculto por defecto,
        visible desde sm hacia arriba (Tailwind es "mobile first").
      */}
      <div className="absolute bottom-40 left-4 hidden sm:left-6 sm:block">
        <MiniMap />
      </div>
      <div className="absolute bottom-10 left-4 hidden sm:left-6 sm:block">
        <SoundToggle />
      </div>
      <Ticker />
    </div>
  )
}
