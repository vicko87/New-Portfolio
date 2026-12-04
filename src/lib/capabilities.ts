/**
 * Decide si mostramos el mundo 3D o la versión HTML ligera (StaticPortfolio).
 * Regla para reclutadores: si el dispositivo no va a ir fluido, mejor la versión simple.
 *
 * Aquí NO comprobamos si hay WebGL: hacerlo obliga a crear un contexto WebGL "de prueba"
 * que luego se tira (medido: ~150 ms en una GPU integrada, y la versión simple lo hacía
 * dos veces). Si WebGL falla, el propio Canvas lanza un error al crearse y App lo recoge
 * con un error boundary → versión simple (ver WorldBoundary en App.tsx).
 */

export type Mode = 'three' | 'simple'

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Móvil (pantalla táctil) con poca memoria o pocos núcleos: probablemente GPU débil. */
function isWeakMobile(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const touch = window.matchMedia('(pointer: coarse)').matches
  const lowMemory = nav.deviceMemory !== undefined && nav.deviceMemory < 4
  const fewCores = nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 4
  return touch && (lowMemory || fewCores)
}

/** ?view=3d: el usuario ha pedido el 3D explícitamente (p. ej. desde la versión simple). */
export function is3dForced(): boolean {
  return new URLSearchParams(window.location.search).get('view') === '3d'
}

export function initialMode(): Mode {
  const view = new URLSearchParams(window.location.search).get('view')
  if (view === 'simple') return 'simple'
  // ?view=3d fuerza el 3D (útil para probar aunque tengas reduced-motion activado).
  if (view === '3d') return 'three'
  if (prefersReducedMotion() || isWeakMobile()) return 'simple'
  return 'three'
}
