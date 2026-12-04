import { useSyncExternalStore } from 'react'
import { STOP_OFFSETS } from './lib/route'
import { glideAt, glideDuration } from './lib/glide'

/**
 * Puente entre el mundo 3D (dentro del <Canvas>) y el HUD (HTML normal, fuera del Canvas).
 *
 * Por qué no usamos estado de React para todo: el scroll cambia en CADA frame (60 veces
 * por segundo). Si guardáramos el offset en useState, React re-renderizaría el HUD 60 veces
 * por segundo. En lugar de eso hay dos canales:
 *  - `onFrame`: los instrumentos (KM, SPEED…) se suscriben y escriben el texto directamente
 *    en el DOM con refs. Cero re-renders.
 *  - `useStop`: un hook de React que solo cambia cuando llegamos/salimos de una estación
 *    (unas pocas veces en todo el recorrido). Lo usan el panel de texto y el menú.
 */

export type Frame = {
  /** Scroll de 0 a 1 (ya suavizado por ScrollControls). */
  offset: number
  /** Progreso del viaje, de 0 (andén de salida) a 1 (última parada), con "frenadas". */
  u: number
  /** Velocidad del tren en km/h para el HUD. */
  speed: number
  /** Posición del tren en el mapa (para el minimapa). */
  x: number
  z: number
  /** Parada más cercana. */
  stop: number
  /** true si el tren está detenido en esa parada (se muestra su panel). */
  atStation: boolean
}

type Coarse = { stop: number; atStation: boolean }

const frame: Frame = { offset: 0, u: 0, speed: 0, x: 0, z: 0, stop: 0, atStation: true }
let coarse: Coarse = { stop: 0, atStation: true }
const frameListeners = new Set<(f: Frame) => void>()
const coarseListeners = new Set<() => void>()
let scrollEl: HTMLElement | null = null

export const journey = {
  publish(next: Frame) {
    Object.assign(frame, next)
    frameListeners.forEach((l) => l(frame))
    if (next.stop !== coarse.stop || next.atStation !== coarse.atStation) {
      coarse = { stop: next.stop, atStation: next.atStation }
      coarseListeners.forEach((l) => l())
    }
  },
  onFrame(cb: (f: Frame) => void) {
    frameListeners.add(cb)
    cb(frame)
    return () => {
      frameListeners.delete(cb)
    }
  },
  /** ScrollControls crea su propio <div> con scroll; lo guardamos para poder saltar desde el menú. */
  setScrollEl(el: HTMLElement | null) {
    scrollEl = el
  },
  /** Reenvía una rueda/arrastre hecho encima del HUD al scroll del viaje. */
  scrollBy(dy: number) {
    if (scrollEl) scrollEl.scrollTop += dy
  },
  /**
   * Viaja (sin saltos) hasta la parada `i`: movemos scrollTop nosotros en cada frame con
   * la curva de lib/glide.ts. Si la persona usa la rueda, el dedo o el teclado durante el
   * viaje, lo cancelamos: manda ella.
   */
  goToStop(i: number) {
    const el = scrollEl
    if (!el) return
    cancelGlide()
    const max = el.scrollHeight - el.clientHeight
    const from = el.scrollTop
    const to = STOP_OFFSETS[i] * max
    const duration = glideDuration(from / max, STOP_OFFSETS[i])
    const start = performance.now()
    const step = (now: number) => {
      el.scrollTop = glideAt(from, to, now - start, duration)
      if (now - start < duration) glide.raf = requestAnimationFrame(step)
      else cancelGlide()
    }
    glide.raf = requestAnimationFrame(step)
    for (const type of USER_INPUT) window.addEventListener(type, cancelGlide, { capture: true, passive: true })
  },
}

/** Viaje del menú en curso (id de requestAnimationFrame; 0 = ninguno). */
const glide = { raf: 0 }
/** Eventos con los que la persona "toma el mando" y cancela el viaje del menú. */
const USER_INPUT = ['wheel', 'touchstart', 'keydown'] as const

function cancelGlide() {
  cancelAnimationFrame(glide.raf)
  glide.raf = 0
  for (const type of USER_INPUT) window.removeEventListener(type, cancelGlide, { capture: true })
}

function subscribeCoarse(cb: () => void) {
  coarseListeners.add(cb)
  return () => {
    coarseListeners.delete(cb)
  }
}

export function useStop(): Coarse {
  return useSyncExternalStore(subscribeCoarse, () => coarse)
}
