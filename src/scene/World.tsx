import { memo, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree, type CanvasProps } from '@react-three/fiber'
import { PerformanceMonitor, ScrollControls, Sparkles, Stars } from '@react-three/drei'
import { WebGLRenderTarget } from 'three'
import { MAP_BOUNDS } from '../lib/route'
import { MOON_DIR, MOONLIT, THEME } from './theme'
import { CameraRig } from './CameraRig'
import { fpsBounds, stepDown } from './quality'
import { Track } from './props/Track'
import { Train } from './props/Train'
import { MapGround } from './props/MapGround'
import { CityLabels } from './props/CityLabels'
import { SkyDome } from './props/SkyDome'
import { CityBeacons } from './props/CityBeacons'
import { Stations } from './chapters/Stations'
import { Effects, postprocessingEnabled } from './Effects'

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

/**
 * Se ejecuta una vez, al crear el renderer.
 * checkShaderErrors: three.js pide a la GPU el "informe de errores" de cada shader la
 * primera vez que lo usa (getProgramInfoLog). En Windows (ANGLE/Direct3D) esa llamada
 * espera a que el shader esté compilado del todo: medido, 797 ms repartidos en 15
 * llamadas de hasta 203 ms, y las que faltan saltan a mitad del viaje al estrenar un
 * material. En producción la desactivamos (lo recomienda la documentación de three.js);
 * en desarrollo la dejamos para ver los errores de shaders.
 * Definido fuera del componente para que la prop no cambie entre renders.
 */
const onCreated: CanvasProps['onCreated'] = ({ gl }) => {
  gl.debug.checkShaderErrors = import.meta.env.DEV
}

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
        // "never": no se dibuja ningún frame hasta que Precompile termina de compilar
        // los shaders en segundo plano (entonces lo pone en "always").
        frameloop="never"
        onCreated={onCreated}
        camera={{ fov: 50, near: 0.1, far: 1500, position: [110, 14, -24] }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[THEME.sky]} />
        {/* La niebla del color del horizonte esconde el final del mundo y da profundidad. */}
        <fog attach="fog" args={[THEME.sky, 45, 175]} />
        <SkyDome />

        <PerfGuard onFallback={onFallback} />
        <ReadySignal onReady={onReady} />
        <Precompile />

        {/*
          LUZ DE LUNA LLENA (mismo número de luces que antes: cambiar luces en caliente
          obliga a three a recompilar todos los shaders, así que esto se decide aquí, una vez).
          - hemisphereLight: azul del cielo arriba, azul noche desde el suelo. Sustituye a
            la ambiental: da color según la orientación de cada cara gratis.
          - directionalLight: la luna, lateral y alta. Su posición es MOON_DIR alejada
            100 unidades (el disco de la cúpula se pinta mucho más bajo: ver theme.ts).
        */}
        <hemisphereLight args={[MOONLIT.hemiSky, MOONLIT.hemiGround, MOONLIT.hemiIntensity]} />
        <directionalLight
          position={[MOON_DIR[0] * 100, MOON_DIR[1] * 100, MOON_DIR[2] * 100]}
          intensity={MOONLIT.moonIntensity}
          color={MOONLIT.moonLight}
        />

        {/* Estrellas (un solo draw call sean 1500 o 2500). La luna la pinta SkyDome. */}
        <Stars radius={500} depth={80} count={2500} factor={7} saturation={0} fade speed={0.4} />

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
        <CityLabels />
        <Sparkles
          count={500}
          scale={[MAP_BOUNDS.maxX - MAP_BOUNDS.minX, 16, MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ]}
          position={center}
          size={2}
          speed={0.2}
          opacity={0.35}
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
 * 1. Calidad (durante todo el viaje): PerformanceMonitor mide los FPS. Si no llegan a ~55,
 *    bajamos un escalón de dpr (1.5 → 1.25 → 1 → 0.75; ver quality.ts). Nunca cambia de versión.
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

  // Resolución adaptativa (ver quality.ts): si no llega a ~55 fps, un escalón menos de dpr.
  // Leemos el dpr actual con getState() en el momento del aviso, no al renderizar.
  const getState = useThree((s) => s.get)
  return (
    <PerformanceMonitor
      bounds={fpsBounds}
      onDecline={() => setDpr(stepDown(getState().viewport.dpr))}
    />
  )
}

/** Si la GPU no avisa de que ha terminado de compilar, arrancamos igual pasado este tiempo. */
const COMPILE_TIMEOUT_MS = 8000

/**
 * Compila TODOS los shaders (los programas de la GPU de cada material) al arrancar.
 * Sin esto, Three.js compila cada material la primera vez que entra en pantalla:
 * al llegar a una estación nueva el navegador se congelaba un instante y el viaje
 * daba un salto.
 *
 * compileAsync y no compile: compile() bloqueaba el hilo principal ~2 s (medido con el
 * profiler: 23 programas) y el contador del loader se quedaba congelado. compileAsync
 * usa la extensión KHR_parallel_shader_compile: la GPU compila en segundo plano y
 * three.js solo pregunta "¿has terminado?" sin esperar. Mientras tanto NO dibujamos
 * ningún frame (frameloop="never" en el Canvas): si dibujáramos, el primer frame tendría
 * que esperar a los shaders y volveríamos a congelar la página.
 */
function Precompile() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const setFrameloop = useThree((s) => s.setFrameloop)
  useEffect(() => {
    let started = false
    const start = () => {
      if (started) return
      started = true
      setFrameloop('always')
    }
    const timeout = setTimeout(start, COMPILE_TIMEOUT_MS)
    // Con postprocesado la escena NO se dibuja en pantalla sino en un render target, y
    // three.js usa para ello una VARIANTE distinta de cada shader (otro espacio de color
    // de salida). Si compilamos "a pantalla", el primer frame recompila todo en bloque
    // (medido: 15 programas, 830 ms). Por eso compilamos con un render target de 1×1
    // puesto: compileAsync crea los programas en el acto (con esa variante) y luego solo
    // espera en segundo plano, así que podemos quitar el render target justo después.
    const dummyTarget = postprocessingEnabled() ? new WebGLRenderTarget(1, 1) : null
    if (dummyTarget) gl.setRenderTarget(dummyTarget)
    const compiling = gl.compileAsync(scene, camera)
    gl.setRenderTarget(null)
    dummyTarget?.dispose()
    compiling.then(start, start)
    return () => clearTimeout(timeout)
  }, [gl, scene, camera, setFrameloop])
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
