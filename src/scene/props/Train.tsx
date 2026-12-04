import { useCallback, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScroll } from '@react-three/drei'
import { AdditiveBlending, Group, InstancedMesh, Object3D, Vector3 } from 'three'
import { THEME } from '../theme'
import { frameAt, offsetToTrack, trackLength } from '../track'

/** Distancia (en unidades) desde el morro de la locomotora al centro de cada vagón. */
const CARS = [0, 5.4, 10.6]

/**
 * Tren nocturno procedural: locomotora + 2 coches de pasajeros con ventanas iluminadas.
 * Cada vagón se coloca en SU punto de la vía (un poco por detrás del anterior),
 * así en las curvas el tren se dobla como uno de verdad en vez de ser un bloque rígido.
 */
export function Train() {
  const scroll = useScroll()
  const cars = useRef<(Group | null)[]>([])
  const f = useMemo(() => frameAt(0), [])
  const ahead = useMemo(() => new Vector3(), [])

  useFrame(() => {
    const u = offsetToTrack(scroll.offset)
    CARS.forEach((back, i) => {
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
      <group ref={(g) => void (cars.current[0] = g)}>
        <Locomotive />
      </group>
      {[1, 2].map((i) => (
        <group key={i} ref={(g) => void (cars.current[i] = g)}>
          <Coach />
        </group>
      ))}
    </group>
  )
}

/** Azul noche medio: el lado en sombra del tren (el que ve la cámara, a contraluz) debe seguir leyéndose. */
const BODY = '#2a3758'
const ROOF = '#2a3556'
const STRIPE = THEME.signal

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

function Wheels({ length }: { length: number }) {
  const ref = useRef<InstancedMesh>(null)
  const place = useCallback(
    (d: Object3D, i: number) => {
      const z = i < 2 ? -length / 2 + 0.8 : length / 2 - 0.8
      d.position.set(WHEEL_X[i % 2], 0.42, z)
      d.rotation.z = Math.PI / 2
    },
    [length],
  )
  useInstances(ref, place, 4)
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 4]}>
      <cylinderGeometry args={[0.42, 0.42, 0.22, 16]} />
      <meshStandardMaterial color="#0d111c" metalness={0.8} roughness={0.4} />
    </instancedMesh>
  )
}

const WINDOW_Z = [-1.6, -0.8, 0, 0.8, 1.6]
const WINDOW_X = [-0.96, 0.96]
const placeWindow = (d: Object3D, i: number) => d.position.set(WINDOW_X[i % 2], 1.6, WINDOW_Z[Math.floor(i / 2)])

/** Las 10 ventanas iluminadas de un coche, en un solo draw call. */
function Windows() {
  const ref = useRef<InstancedMesh>(null)
  useInstances(ref, placeWindow, WINDOW_Z.length * WINDOW_X.length)
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, WINDOW_Z.length * WINDOW_X.length]}>
      <boxGeometry args={[0.04, 0.5, 0.55]} />
      <meshBasicMaterial color={[3, 1.9, 0.8]} toneMapped={false} />
    </instancedMesh>
  )
}

function Locomotive() {
  const target = useMemo(() => {
    const o = new Object3D()
    o.position.set(0, 0, 26)
    return o
  }, [])
  return (
    <group>
      {/* Cuerpo */}
      <mesh position={[0, 1.35, -0.3]}>
        <boxGeometry args={[1.9, 1.6, 4]} />
        <meshStandardMaterial color={BODY} metalness={0.5} roughness={0.35} />
      </mesh>
      {/* Morro inclinado */}
      <mesh position={[0, 1.05, 2.05]} rotation-x={-0.5}>
        <boxGeometry args={[1.88, 0.9, 1.3]} />
        <meshStandardMaterial color={BODY} metalness={0.5} roughness={0.35} />
      </mesh>
      {/* Parabrisas (cristal oscuro con brillo frío) */}
      <mesh position={[0, 1.75, 1.72]} rotation-x={-0.35}>
        <boxGeometry args={[1.6, 0.55, 0.05]} />
        <meshStandardMaterial color="#0a1630" emissive="#3a6bff" emissiveIntensity={0.6} metalness={0.9} roughness={0.1} />
      </mesh>
      {/* Techo */}
      <mesh position={[0, 2.2, -0.3]}>
        <boxGeometry args={[1.7, 0.12, 3.8]} />
        <meshStandardMaterial color={ROOF} metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Franja roja */}
      <mesh position={[0, 1.0, -0.3]}>
        <boxGeometry args={[1.94, 0.18, 4.02]} />
        <meshStandardMaterial color={STRIPE} emissive={STRIPE} emissiveIntensity={0.4} />
      </mesh>
      {/* Faro: color > 1 sin tone mapping → el bloom lo hace brillar */}
      <mesh position={[0, 1.25, 2.62]}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshBasicMaterial color={[6, 4.5, 2.5]} toneMapped={false} />
      </mesh>
      {/* Haz de luz visible (cono aditivo, transparente) */}
      <mesh position={[0, 1.2, 9.6]} rotation-x={-Math.PI / 2}>
        <coneGeometry args={[3.2, 14, 24, 1, true]} />
        <meshBasicMaterial color={THEME.lamp} transparent opacity={0.07} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Luz real que ilumina la vía por delante */}
      <primitive object={target} />
      <spotLight position={[0, 1.4, 3.4]} target={target} angle={0.42} penumbra={0.6} intensity={140} distance={40} color={THEME.lamp} />
      <Wheels length={4.6} />
    </group>
  )
}

function Coach() {
  return (
    <group>
      <mesh position={[0, 1.35, 0]}>
        <boxGeometry args={[1.9, 1.7, 4.6]} />
        <meshStandardMaterial color={BODY} metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <boxGeometry args={[1.6, 0.18, 4.4]} />
        <meshStandardMaterial color={ROOF} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[1.94, 0.12, 4.62]} />
        <meshStandardMaterial color={STRIPE} emissive={STRIPE} emissiveIntensity={0.4} />
      </mesh>
      {/* Ventanas iluminadas a ambos lados */}
      <Windows />
      <Wheels length={4.6} />
    </group>
  )
}
