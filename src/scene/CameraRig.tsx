import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScroll } from '@react-three/drei'
import { PerspectiveCamera, Vector3 } from 'three'
import { easing } from 'maath'
import { journey } from '../store'
import { nearestStop } from '../lib/route'
import { frameAt, offsetToTrack, stationU, trackLength } from './track'
import { baseFov, speedFactor, sway, type Sway } from './cameraMath'
import { stationPlacements } from './stationPlacement'

/**
 * Cámara detrás, por encima y un poco a la derecha del tren, mirando por delante.
 * Desplazada a la derecha: el tren queda abajo-derecha y las estaciones (a la izquierda
 * de la vía) quedan despejadas en la mitad izquierda de la pantalla.
 * Baja y cercana (plano "de cine") durante el viaje; al parar en una estación sube y se
 * retrasa un poco (STATION_*) para que entren el andén y la escena enteros.
 */
const CAM_BACK = 15
const CAM_HEIGHT = 7.5
const CAM_RIGHT = 3.5
const LOOK_AHEAD = 22
const STATION_LIFT = 3
const STATION_BACK = 3
/** Solo en pantallas verticales y parados en estación: cuánto se gira la mirada hacia ella. */
const PORTRAIT_LOOK_AT = 0.85
const PORTRAIT_LOOK_DOWN = 4
/** Convierte "unidades de vía por segundo" en km/h para el HUD (valor decorativo). */
const KMH_PER_UNIT = 1.5
const MAX_KMH = 320

/**
 * CAMERA RIG
 * En cada frame:
 *  1. Leemos scroll.offset (0..1).
 *  2. Lo convertimos en posición del tren en la vía (u), con frenadas en las estaciones.
 *  3. Calculamos dónde DEBERÍA estar la cámara y hacia dónde debería mirar.
 *  4. No la teletransportamos: usamos easing.damp3, que la acerca un poco cada frame
 *     (como un muelle amortiguado). El resultado es un movimiento suave aunque el scroll
 *     del usuario sea brusco, y es independiente de los FPS porque usa `delta`.
 *  5. Publicamos los datos para el HUD (sin pasar por estado de React).
 */
export function CameraRig() {
  const scroll = useScroll()
  const f = useMemo(() => frameAt(0), [])
  const desired = useMemo(() => new Vector3(), [])
  const lookTarget = useMemo(() => new Vector3(), [])
  const look = useRef(new Vector3())
  /** Posición amortiguada de la cámara, SIN el balanceo (ver useFrame). */
  const basePos = useRef(new Vector3(110, 14, -24))
  const swayOut = useMemo<Sway>(() => ({ y: 0, x: 0, roll: 0 }), [])
  const lastU = useRef(0)
  const speed = useRef(0)

  useEffect(() => {
    const el = scroll.el
    journey.setScrollEl(el)

    /*
     * Parche de compatibilidad drei 10.7 + R3F 9.8:
     * ScrollControls solo escucha el scroll mientras los eventos de R3F están "conectados"
     * a su div. Pero cada vez que <Canvas> se re-renderiza (p. ej. al medir su tamaño o al
     * redimensionar la ventana) R3F los reconecta a su contenedor y drei deja de escuchar:
     * haces scroll y la cámara no se mueve.
     * Solución: escuchamos el scroll nosotros y escribimos el valor objetivo (0..1) en la
     * ref interna `scroll` de drei. drei sigue haciendo el damping de `offset` cada frame.
     */
    const target = (scroll as unknown as { scroll: { current: number } }).scroll
    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight
      target.current = max > 0 ? el.scrollTop / max : 0
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      journey.setScrollEl(null)
    }
  }, [scroll])

  useFrame((state, delta) => {
    const offset = scroll.offset
    const u = offsetToTrack(offset)
    frameAt(u, f)
    const near = nearestStop(offset)
    // En estación (= panel de texto abierto) la cámara sube y se retrasa; damp3 suaviza el cambio.
    const lift = near.atStation ? 1 : 0

    desired
      .copy(f.p)
      .addScaledVector(f.tan, -(CAM_BACK + STATION_BACK * lift))
      .addScaledVector(f.left, -CAM_RIGHT)
    desired.y += CAM_HEIGHT + STATION_LIFT * lift
    lookTarget.copy(f.p).addScaledVector(f.tan, LOOK_AHEAD)
    lookTarget.y += 1.2
    // Teléfono en vertical y parados: la pantalla es tan estrecha que la estación (a un lado
    // de la vía) se salía del encuadre. Movemos la mirada PORTRAIT_LOOK_AT del camino hacia la
    // estación (lerp = mezcla: 0 = sin cambio, 1 = mirar justo a la estación) y algo más abajo:
    // así la escena sube en la pantalla y queda por encima del panel de texto, que en móvil va
    // en la mitad inferior (ver StationPanel). En el ordenador no cambia nada.
    if (lift && state.size.width < state.size.height) {
      lookTarget.lerp(stationPlacements[near.stop].pos, PORTRAIT_LOOK_AT)
      lookTarget.y = 1.2 - PORTRAIT_LOOK_DOWN
    }

    // Velocidad = cuánto avanzó el tren desde el frame anterior, suavizada.
    const raw = (Math.abs(u - lastU.current) / Math.max(delta, 1e-3)) * trackLength * KMH_PER_UNIT
    lastU.current = u
    speed.current += (Math.min(raw, MAX_KMH) - speed.current) * Math.min(1, delta * 4)

    // 1) Posición y mirada amortiguadas (basePos, no la cámara directamente).
    easing.damp3(basePos.current, desired, 0.35, delta)
    easing.damp3(look.current, lookTarget, 0.25, delta)
    state.camera.position.copy(basePos.current)
    state.camera.lookAt(look.current)

    // 2) Balanceo de vagón ENCIMA de la posición amortiguada. Va después del damping a
    //    propósito: si se sumara a `desired`, el muelle (0.35 s) aplastaría una oscilación
    //    de 1.7 Hz y no quedaría nada. Proporcional a la velocidad: parado, quieto.
    const s = sway(state.clock.elapsedTime, speedFactor(speed.current), swayOut)
    state.camera.position.y += s.y
    state.camera.position.addScaledVector(f.left, s.x)
    state.camera.rotateZ(s.roll)

    // "Efecto velocidad": el campo de visión se abre un poco cuando el tren acelera.
    // La base depende de la forma de la pantalla (más abierta en un teléfono vertical, ver baseFov).
    const cam = state.camera as PerspectiveCamera
    const fov = baseFov(state.size.width / state.size.height) + Math.min(speed.current / MAX_KMH, 1) * 12
    easing.damp(cam, 'fov', fov, 0.4, delta)
    cam.updateProjectionMatrix()

    // Progreso del viaje para el HUD: 0 en el andén de salida, 1 en la última parada
    // (la vía empieza un poco antes del andén para que quepan los vagones).
    const progress = (u - stationU[0]) / (stationU[stationU.length - 1] - stationU[0])

    journey.publish({ offset, u: progress, speed: speed.current, x: f.p.x, z: f.p.z, ...near })
  })

  return null
}
