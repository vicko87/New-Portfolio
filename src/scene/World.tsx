import { memo, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor, ScrollControls, Sparkles, Stars } from '@react-three/drei'
import { MAP_BOUNDS } from '../lib/route'
import { THEME } from './theme'
import { CameraRig } from './CameraRig'
import { Track } from './props/Track'
import { Train } from './props/Train'
import { MapGround } from './props/MapGround'
import { CityBeacons } from './props/CityBeacons'
import { Stations } from './chapters/Stations'
import { Effects } from './Effects'

const center: [number, number, number] = [
  (MAP_BOUNDS.minX + MAP_BOUNDS.maxX) / 2,
  8,
  (MAP_BOUNDS.minZ + MAP_BOUNDS.maxZ) / 2,
]

/**
 * Velocidad del tren respecto al scroll:
 *  - JOURNEY_PAGES: altura total del scroll en pantallas. Más páginas = cada giro de
 *    la rueda avanza menos vía = tren más lento y da tiempo a ver las escenas.
 *  - SCROLL_DAMPING: segundos (aprox.) que tarda el tren en "alcanzar" el scroll.
 *    Más alto = se desliza más suave y no da tirones con cada golpe de rueda.
 */
const JOURNEY_PAGES = 20
const SCROLL_DAMPING = 0.5

type WorldProps ={ onFallback: () => void; onReady: () => void }

/**
 * El mundo 3D. Se carga con lazy() desde App, así que todo lo que importa
 * (three, R3F, drei, postprocessing) va en un chunk aparte.
 *
 * ⚠️ IMPORTANTE: este componente NO debe tener estado de React ni re-renderizarse.
 * Cada vez que <Canvas> se re-renderiza, R3F 9 vuelve a conectar sus eventos al
 * contenedor y "le quita" el div de scroll a ScrollControls (ver CameraRig.tsx).
 * Por eso la calidad (dpr) se cambia desde dentro con useThree().setDpr.
 */
// memo: aunque App se re-renderice (p. ej. cuando el loader termina), World no lo hace.
export default memo(World)

function World({ onFallback, onReady }: WorldProps) {
  return (
    <div className="fixed inset-0">
      <Canvas
        // dpr = píxeles por píxel CSS. Lo limitamos a 1–1.5: en pantallas retina (2–3)
        // renderizar a resolución completa cuesta 2–4 veces más y apenas se nota.
        dpr={[1, 1.5]}
        camera={{ fov: 50, near: 0.1, far: 1500, position: [110, 14, -24] }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[THEME.sky]} />
        {/* La niebla del color del cielo esconde el final del mundo y da profundidad. */}
        <fog attach="fog" args={[THEME.sky, 45, 175]} />

        <PerfGuard onFallback={onFallback} />
        <ReadySignal onReady={onReady} />
        <Precompile />

        <ambientLight intensity={0.3} />
        <directionalLight position={[-20, 30, 10]} intensity={0.5} color="#9fb4ff" />

        {/* Cielo: estrellas + luna (sin niebla para que se vean al fondo) */}
        <Stars radius={500} depth={80} count={5000} factor={7} saturation={0} fade speed={0.4} />
        <mesh position={[-700, 180, -320]}>
          <sphereGeometry args={[18, 32, 32]} />
          <meshBasicMaterial color={[2.2, 2.1, 1.8]} toneMapped={false} fog={false} />
        </mesh>

        {/*
          ScrollControls crea un <div> con scroll encima del canvas. `pages` es la altura
          de ese scroll en pantallas: más páginas = recorrido más lento.
          `damping` suaviza el valor de scroll.offset que leemos en useFrame.
        */}
        <ScrollControls pages={JOURNEY_PAGES} damping={SCROLL_DAMPING}>
          <CameraRig />
          <Train />
        </ScrollControls>

        <Track />
        <Stations />
        <CityBeacons />
        <MapGround />
        <Sparkles
          count={500}
          scale={[MAP_BOUNDS.maxX - MAP_BOUNDS.minX, 16, MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ]}
          position={center}
          size={2}
          speed={0.2}
          opacity={0.5}
          color={THEME.lamp}
        />

        <Effects />
      </Canvas>
    </div>
  )
}

/** Por debajo de estos FPS (frame típico) al arrancar, el 3D no es usable → versión simple. */
const MIN_FPS = 20
/** Ignoramos los primeros segundos (subida de texturas a la GPU, compilación de shaders). */
const WARMUP_S = 2
/** Medimos durante estos segundos y ya no volvemos a decidir. */
const MEASURE_S = 5

/**
 * Dos cosas distintas:
 *
 * 1. Calidad (durante todo el viaje): PerformanceMonitor mide los FPS. Si bajan, ponemos
 *    dpr 1 (menos píxeles); si suben, volvemos a 1.5. Nunca cambia de versión.
 *
 * 2. Versión simple (solo al arrancar): medimos los FPS unos segundos. Si son
 *    muy bajos, el ordenador no puede con el 3D → pasamos al portfolio en HTML.
 *    Después NO volvemos a comprobarlo: cambiar de golpe a texto en mitad del viaje
 *    (lo que hacía antes con `flipflops`) es peor que un 3D algo más lento.
 */
function PerfGuard({ onFallback }: { onFallback: () => void }) {
  const setDpr = useThree((s) => s.setDpr)
  const firstFrame = useRef(0) // momento (ms) del primer frame
  const frames = useRef(0) // frames contados durante la medición
  const decided = useRef(false)

  useFrame(() => {
    if (decided.current) return
    // Usamos el reloj real (performance.now), no la suma de `delta` de R3F: el primer
    // delta incluye toda la carga de la página (varios segundos de golpe).
    const now = performance.now()
    if (!firstFrame.current) firstFrame.current = now
    const elapsed = (now - firstFrame.current) / 1000
    if (elapsed < WARMUP_S) return
    frames.current++
    const measured = elapsed - WARMUP_S
    if (measured < MEASURE_S) return

    decided.current = true
    if (frames.current / measured < MIN_FPS) onFallback()
  })

  return <PerformanceMonitor onIncline={() => setDpr(1.5)} onDecline={() => setDpr(1)} />
}

/**
 * Compila TODOS los shaders (los programas de la GPU de cada material) al arrancar.
 * Sin esto, Three.js compila cada material la primera vez que entra en pantalla:
 * al llegar a una estación nueva el navegador se congelaba un instante y el viaje
 * daba un salto. Así el coste se paga una sola vez, tapado por el loader.
 */
function Precompile() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    gl.compile(scene, camera)
  }, [gl, scene, camera])
  return null
}

/** Avisa al loader cuando ya se han pintado unos frames (texturas subidas a la GPU, etc.). */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  const done = useRef(false)
  const cb = useRef(onReady)
  useEffect(() => void (cb.current = onReady), [onReady])
  useFrame(() => {
    if (done.current) return
    if (++frames.current >= 3) {
      done.current = true
      cb.current()
    }
  })
  return null
}
