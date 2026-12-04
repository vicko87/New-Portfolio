import { is3dForced, type Mode } from '../lib/capabilities'

/**
 * Botón fijo para reclutadores, visible desde el primer segundo (incluso mientras
 * carga el 3D, porque no depende del Canvas). Lleva a la versión HTML, sección proyectos.
 */
export function RecruiterCta({ mode }: { mode: Mode }) {
  return (
    <div className="fixed right-4 top-4 z-50 flex flex-col items-end gap-2 sm:right-6 sm:top-6">
      <a
        href={mode === 'three' ? '?view=simple#projects' : '#projects'}
        className="hud-value rounded-full bg-lamp px-4 py-2 text-xs font-semibold text-night shadow-lg shadow-lamp/20 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        View projects / CV
      </a>
      {mode === 'three' && (
        <a href="?view=simple" className="hud-label hover:text-ink focus-visible:outline focus-visible:outline-lamp">
          Simple version
        </a>
      )}
      {/*
        En la versión de texto: botón fijo para volver al tren (siempre visible, aunque
        hayas bajado hasta los proyectos). ?view=3d = el usuario lo pide explícitamente,
        así que el 3D no se cambia solo a texto aunque vaya algo lento.
        Si ya se pidió el 3D y aun así estamos en la simple, es que no funciona: no lo ofrecemos.
      */}
      {mode === 'simple' && !is3dForced() && (
        <a
          href="?view=3d"
          className="hud-label rounded-full border border-dim/40 bg-night/80 px-4 py-2 text-ink! backdrop-blur-sm transition-colors hover:border-lamp hover:text-lamp! focus-visible:outline focus-visible:outline-lamp"
        >
          ← Back to the train
        </a>
      )}
    </div>
  )
}
