/**
 * Decide si mostramos el mundo 3D o la versión HTML ligera (StaticPortfolio).
 * Regla para reclutadores: si el dispositivo no va a ir fluido, mejor la versión simple.
 */

export type Mode = 'three' | 'simple'

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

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

export function initialMode(): Mode {
  const view = new URLSearchParams(window.location.search).get('view')
  if (view === 'simple') return 'simple'
  if (!hasWebGL()) return 'simple'
  // ?view=3d fuerza el 3D (útil para probar aunque tengas reduced-motion activado).
  if (view === '3d') return 'three'
  if (prefersReducedMotion() || isWeakMobile()) return 'simple'
  return 'three'
}
