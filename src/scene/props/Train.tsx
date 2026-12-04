import { useCallback, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScroll } from '@react-three/drei'
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three'
import { THEME, TRAIN } from '../theme'
import { frameAt, offsetToTrack, trackLength } from '../track'
import { CAR, LAYOUT } from './trainLayout'
import { shellGeometry } from './trainShell'
import { sparkScale } from './trainSpark'

/**
 * Tren de alta velocidad procedural (estilo AVE): cabeza tractora con morro, un coche y una
 * segunda cabeza espejada como cola. Cada vagón se coloca en SU punto de la vía (un poco por
 * detrás del anterior), así en las curvas el tren se dobla como uno de verdad.
 *
 * Sistema local de cada vagón: +Z es "hacia delante" (lo orienta `lookAt`), y = 0 es el carril.
 */

const WIDTH = 1.9
const HEIGHT = 1.5
/** El casco va sobre el faldón: su suelo queda a esta altura sobre el carril. */
const SHELL_Y = 0.55
/** Coordenada z local donde termina el cuerpo recto de la cabeza y empieza el morro. */
const NOSE_Z = CAR.head.length / 2 - CAR.head.nose
const BAND_Y = 1.5
const STRIPE_Y = 1.15
const ROOF_Y = SHELL_Y + HEIGHT + 0.06

/**
 * Geometrías construidas UNA vez al cargar el módulo y compartidas: las dos cabezas (delante y
 * cola) usan el mismo casco, y todas las ventanas y ruedas la misma caja/cilindro.
 */
const HEAD_SHELL = shellGeometry({ length: CAR.head.length, width: WIDTH, height: HEIGHT, nose: CAR.head.nose })
const COACH_SHELL = shellGeometry({ length: CAR.coach.length, width: WIDTH, height: HEIGHT })
const WINDOW_GEO = new BoxGeometry(0.04, 0.34, 0.5)
const WHEEL_GEO = new CylinderGeometry(0.36, 0.36, 0.22, 14)
const ROOF_BOX_GEO = new BoxGeometry(1.0, 0.12, 1.2)

/** Color con componentes > 1: el bloom solo enciende lo que supera su umbral (ver theme.ts). */
const glow = (rgb: [number, number, number]) => new MeshBasicMaterial({ color: new Color().setRGB(...rgb), toneMapped: false })

/** Materiales compartidos por todos los vagones (menos objetos que crear y compilar). */
const bodyMat = new MeshStandardMaterial({ color: TRAIN.body, metalness: 0.35, roughness: 0.35 })
const bandMat = new MeshStandardMaterial({
  color: TRAIN.band,
  emissive: TRAIN.bandGlow,
  emissiveIntensity: 0.3,
  metalness: 0.6,
  roughness: 0.2,
})
const stripeMat = new MeshStandardMaterial({ color: TRAIN.stripe, emissive: TRAIN.stripe, emissiveIntensity: 0.3 })
const skirtMat = new MeshStandardMaterial({ color: TRAIN.skirt, metalness: 0.3, roughness: 0.7 })
const roofMat = new MeshStandardMaterial({ color: TRAIN.roof, metalness: 0.4, roughness: 0.5 })
const glassMat = new MeshStandardMaterial({
  color: '#0a1630',
  emissive: '#3a6bff',
  emissiveIntensity: 0.5,
  metalness: 0.9,
  roughness: 0.1,
})
const bellowsMat = new MeshStandardMaterial({ color: '#0a0c12', roughness: 0.9 })
/** Metal poco "metálico" a propósito: sin mapa de entorno, metalness alto se ve negro desde arriba. */
const metalMat = new MeshStandardMaterial({ color: '#b4bed6', metalness: 0.4, roughness: 0.45 })
const wheelMat = new MeshStandardMaterial({ color: '#0d111c', metalness: 0.8, roughness: 0.4 })
const windowMat = glow(TRAIN.window)
const tailMat = glow(TRAIN.tail)
const sparkMat = glow(TRAIN.spark)
const headlightMat = glow([6, 4.5, 2.5])
/** Haz de luz visible: cono aditivo y transparente, no escribe profundidad para no tapar nada. */
const beamMat = new MeshBasicMaterial({
  color: THEME.lamp,
  transparent: true,
  opacity: 0.07,
  blending: AdditiveBlending,
  depthWrite: false,
})

export function Train() {
  const scroll = useScroll()
  const cars = useRef<(Group | null)[]>([])
  const f = useMemo(() => frameAt(0), [])
  const ahead = useMemo(() => new Vector3(), [])

  useFrame(() => {
    const u = offsetToTrack(scroll.offset)
    LAYOUT.forEach(({ back }, i) => {
      const g = cars.current[i]
      if (!g) return
      frameAt(Math.max(0, u - back / trackLength), f)
      g.position.copy(f.p)
      // lookAt orienta el eje +Z del vagón hacia la dirección de avance.
      g.lookAt(ahead.copy(f.p).add(f.tan))
    })
  })

  return (
    <group>
      {LAYOUT.map(({ kind }, i) => (
        <group key={kind} ref={(g) => void (cars.current[i] = g)}>
          {kind === 'head' && <PowerCar />}
          {kind === 'coach' && <Coach />}
          {/* La cola es la misma cabeza girada 180°: el morro mira hacia atrás. */}
          {kind === 'tail' && (
            <group rotation-y={Math.PI}>
              <PowerCar tail />
            </group>
          )}
        </group>
      ))}
    </group>
  )
}

/**
 * Coloca N copias de una pieza en un InstancedMesh: la GPU las dibuja todas en UNA
 * llamada (draw call) en vez de una por pieza. Solo cambia la matriz (posición/giro)
 * de cada copia. Medido: el tren pasó de 45 draw calls a 18.
 */
function useInstances(ref: RefObject<InstancedMesh | null>, place: (dummy: Object3D, i: number) => void, count: number) {
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new Object3D()
    for (let i = 0; i < count; i++) {
      dummy.position.set(0, 0, 0)
      dummy.rotation.set(0, 0, 0)
      place(dummy, i)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    // El culling usa la esfera que envuelve a TODAS las copias (no solo la pieza base).
    mesh.computeBoundingSphere()
  }, [ref, place, count])
}

const WHEEL_X = [-0.75, 0.75]
const COACH_WHEEL_Z = [-1.6, 1.6]
/** En la cabeza los dos bogies van bajo el cuerpo recto: bajo el morro no cabe un eje. */
const HEAD_WHEEL_Z = [-2.0, 0.0]

/** Cuatro ruedas (dos ejes) en un draw call. Van tapadas por el faldón: no hace falta girarlas. */
function Wheels({ z }: { z: number[] }) {
  const ref = useRef<InstancedMesh>(null)
  const place = useCallback(
    (d: Object3D, i: number) => {
      d.position.set(WHEEL_X[i % 2], 0.36, z[i >> 1])
      d.rotation.z = Math.PI / 2
    },
    [z],
  )
  useInstances(ref, place, 4)
  return <instancedMesh ref={ref} args={[WHEEL_GEO, wheelMat, 4]} />
}

/** Las ventanas asoman 0.005 por fuera de la banda (la banda mide 1.94 de ancho). */
const WINDOW_X = [-0.955, 0.955]
const COACH_WINDOW_Z = [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0]
const HEAD_WINDOW_Z = [-2.5, -1.7, -0.9, -0.1]

/**
 * Banda oscura de ventanas (con un brillo azul suave) y, encima, las ventanas encendidas:
 * cajas finas con color > 1 en un InstancedMesh, un draw call por vagón.
 */
function WindowBand({ length, z = 0, windowZ }: { length: number; z?: number; windowZ: number[] }) {
  const ref = useRef<InstancedMesh>(null)
  const count = windowZ.length * 2
  const place = useCallback(
    (d: Object3D, i: number) => d.position.set(WINDOW_X[i % 2], BAND_Y, windowZ[i >> 1]),
    [windowZ],
  )
  useInstances(ref, place, count)
  return (
    <>
      <mesh position={[0, BAND_Y, z]} material={bandMat}>
        <boxGeometry args={[1.94, 0.5, length]} />
      </mesh>
      <instancedMesh ref={ref} args={[WINDOW_GEO, windowMat, count]} />
    </>
  )
}

/** Franja roja bajo la banda y faldón oscuro que tapa los bogies. */
function StripeAndSkirt({ length, z = 0 }: { length: number; z?: number }) {
  return (
    <>
      <mesh position={[0, STRIPE_Y, z]} material={stripeMat}>
        <boxGeometry args={[1.95, 0.1, length]} />
      </mesh>
      <mesh position={[0, 0.3, z]} material={skirtMat}>
        <boxGeometry args={[WIDTH, 0.5, length]} />
      </mesh>
    </>
  )
}

function Coach() {
  const L = CAR.coach.length
  return (
    <group>
      <mesh geometry={COACH_SHELL} material={bodyMat} position-y={SHELL_Y} />
      <WindowBand length={L - 0.3} windowZ={COACH_WINDOW_Z} />
      <StripeAndSkirt length={L - 0.3} />
      {/* Cajas de equipos en el techo. */}
      {[-1.2, 1.2].map((z) => (
        <mesh key={z} geometry={ROOF_BOX_GEO} material={roofMat} position={[0, ROOF_Y, z]} />
      ))}
      {/* Fuelles: rellenan el hueco con el vagón de delante y el de detrás. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, 1.3, side * (L / 2 + CAR.gap / 2)]} material={bellowsMat}>
          <boxGeometry args={[1.5, 1.4, CAR.gap]} />
        </mesh>
      ))}
      <Wheels z={COACH_WHEEL_Z} />
    </group>
  )
}

/**
 * Cabeza tractora: casco con morro, ventanas solo en el cuerpo recto, parabrisas sobre el morro,
 * faro y pantógrafo. Con `tail` es la cola: sin faro ni pantógrafo, con dos luces rojas.
 */
function PowerCar({ tail = false }: { tail?: boolean }) {
  const L = CAR.head.length
  const bodyL = CAR.head.body
  const bodyZ = -L / 2 + bodyL / 2 // centro del cuerpo recto
  return (
    <group>
      <mesh geometry={HEAD_SHELL} material={bodyMat} position-y={SHELL_Y} />
      <WindowBand length={bodyL - 0.2} z={bodyZ} windowZ={HEAD_WINDOW_Z} />
      {/* El faldón llega hasta donde empieza el morro; bajo el morro, un "mentón" más estrecho. */}
      <StripeAndSkirt length={bodyL - 0.15} z={bodyZ + 0.075} />
      <mesh position={[0, 0.38, NOSE_Z + 0.65]} material={skirtMat}>
        <boxGeometry args={[1.2, 0.35, 1.3]} />
      </mesh>
      <mesh geometry={ROOF_BOX_GEO} material={roofMat} position={[0, ROOF_Y, -2.2]} />
      {/*
       * Parabrisas: una lámina apoyada sobre el morro, inclinada como la superficie en ese punto
       * (el techo del morro baja ~15° ahí). Si fuera vertical quedaría enterrada en el casco.
       */}
      <mesh position={[0, 1.955, 1.31]} rotation-x={0.27} material={glassMat}>
        <boxGeometry args={[1.1, 0.04, 0.65]} />
      </mesh>
      <Wheels z={HEAD_WHEEL_Z} />
      {tail ? (
        <TailLights />
      ) : (
        <>
          <Headlight />
          <Pantograph />
        </>
      )}
    </group>
  )
}

/** Faro en la punta del morro: esfera brillante + haz visible + la única luz real del tren. */
function Headlight() {
  const target = useMemo(() => {
    const o = new Object3D()
    o.position.set(0, 0, 26)
    return o
  }, [])
  return (
    <>
      <mesh position={[0, 1.1, 2.95]} material={headlightMat}>
        <sphereGeometry args={[0.14, 16, 16]} />
      </mesh>
      {/* El cono mide 14 de alto: centrado 7 por delante de la punta, su vértice queda en el faro. */}
      <mesh position={[0, 1.1, 9.95]} rotation-x={-Math.PI / 2} material={beamMat}>
        <coneGeometry args={[3.2, 14, 24, 1, true]} />
      </mesh>
      <primitive object={target} />
      <spotLight position={[0, 1.3, 3.2]} target={target} angle={0.42} penumbra={0.6} intensity={140} distance={40} color={THEME.lamp} />
    </>
  )
}

/** Dos luces rojas de cola, medio hundidas en los lados del morro, cerca de la punta. */
function TailLights() {
  return (
    <>
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, 1.1, 2.6]} material={tailMat}>
          <sphereGeometry args={[0.08, 12, 12]} />
        </mesh>
      ))}
    </>
  )
}

/** Puntos (y, z) del pantógrafo en el plano del vagón: pie en el techo, codo y barra de contacto. */
const PANTO = {
  foot: { y: ROOF_Y + 0.05, z: -2.3 },
  elbow: { y: 2.85, z: -1.4 },
  top: { y: 3.5, z: -2.0 },
}

/** Brazo fino entre dos puntos del plano (y, z): se centra, se mide y se gira en X para unirlos. */
function Arm({ from, to }: { from: { y: number; z: number }; to: { y: number; z: number } }) {
  const dy = to.y - from.y
  const dz = to.z - from.z
  return (
    <mesh position={[0, (from.y + to.y) / 2, (from.z + to.z) / 2]} rotation-x={Math.atan2(dz, dy)} material={metalMat}>
      <boxGeometry args={[0.05, 0.05, Math.hypot(dy, dz)]} />
    </mesh>
  )
}

/** Pantógrafo de brazo único (forma de "<") con la barra de contacto y la chispa encima. */
function Pantograph() {
  return (
    <>
      <Arm from={PANTO.foot} to={PANTO.elbow} />
      <Arm from={PANTO.elbow} to={PANTO.top} />
      <mesh position={[0, PANTO.top.y, PANTO.top.z]} material={metalMat}>
        <boxGeometry args={[1.0, 0.05, 0.1]} />
      </mesh>
      <Spark />
    </>
  )
}

/**
 * Chispa del pantógrafo: parpadea con `sparkScale` (función pura, ver trainSpark.ts). Cuando la
 * escala es 0 se oculta en vez de escalar a 0 (una malla de tamaño 0 sigue costando un draw call).
 */
function Spark() {
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    const s = sparkScale(clock.elapsedTime)
    m.visible = s > 0
    m.scale.setScalar(s || 1)
  })
  return (
    <mesh ref={ref} position={[0, PANTO.top.y + 0.05, PANTO.top.z]} material={sparkMat}>
      <sphereGeometry args={[0.07, 10, 10]} />
    </mesh>
  )
}
