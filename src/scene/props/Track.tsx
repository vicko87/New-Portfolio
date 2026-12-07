import { useLayoutEffect, useMemo, useRef } from 'react'
import { CatmullRomCurve3, InstancedMesh, Object3D, TubeGeometry, Vector3 } from 'three'
import { THEME } from '../theme'
import { curve, frameAt, trackLength } from '../track'

const RAIL_GAUGE = 0.75
const SLEEPER_GAP = 1.3

/**
 * Raíles (dos tubos finos que siguen la curva) + traviesas.
 * Usamos tubos y no líneas porque las líneas de drei no reciben niebla: a lo lejos se
 * veían raíles blancos "flotando" en el horizonte.
 */
export function Track() {
  const rails = useMemo(() => {
    const samples = 1500
    const left: Vector3[] = []
    const right: Vector3[] = []
    const f = frameAt(0)
    for (let i = 0; i <= samples; i++) {
      frameAt(i / samples, f)
      left.push(f.p.clone().addScaledVector(f.left, RAIL_GAUGE).setY(0.18))
      right.push(f.p.clone().addScaledVector(f.left, -RAIL_GAUGE).setY(0.18))
    }
    const tube = (pts: Vector3[]) => new TubeGeometry(new CatmullRomCurve3(pts), samples * 2, 0.07, 4)
    return [tube(left), tube(right)]
  }, [])

  // Cientos de traviesas iguales: InstancedMesh las dibuja en UNA sola llamada a la GPU
  // (draw call) en vez de una por traviesa.
  const count = Math.floor(trackLength / SLEEPER_GAP)
  const sleepers = useRef<InstancedMesh>(null!)

  useLayoutEffect(() => {
    const dummy = new Object3D()
    const p = new Vector3()
    const tan = new Vector3()
    for (let i = 0; i < count; i++) {
      // getPointAt (con "At") usa distancia real, así las traviesas quedan equiespaciadas.
      const u = i / (count - 1)
      curve.getPointAt(u, p)
      curve.getTangentAt(u, tan)
      dummy.position.copy(p).setY(0.05)
      dummy.lookAt(p.clone().add(tan).setY(0.05))
      dummy.updateMatrix()
      sleepers.current.setMatrixAt(i, dummy.matrix)
    }
    sleepers.current.instanceMatrix.needsUpdate = true
  }, [count])

  return (
    <group>
      {rails.map((geometry, i) => (
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial color={THEME.rail} metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <instancedMesh ref={sleepers} args={[undefined, undefined, count]}>
        <boxGeometry args={[2.2, 0.1, 0.35]} />
        <meshStandardMaterial color={THEME.sleeper} roughness={1} />
      </instancedMesh>
      <TrackEnd />
    </group>
  )
}

/**
 * FIN DE LÍNEA
 * La curva acaba justo donde para el tren en la última estación, pero el andén está 18
 * unidades más adelante (las estaciones van "por delante" del tren para que la cámara las vea).
 * Sin esto la vía se cortaba antes de llegar al andén. La prolongamos en línea recta, en la
 * dirección final de la curva, y la cerramos con una topera (el tope de las estaciones
 * terminales) con su luz roja.
 */
const END_EXTENSION = 30

function TrackEnd() {
  const { p, tan } = useMemo(() => frameAt(1), [])
  const target = useMemo(() => p.clone().add(tan), [p, tan])
  const sleeperCount = Math.floor(END_EXTENSION / SLEEPER_GAP)
  const sleepers = useRef<InstancedMesh>(null!)

  useLayoutEffect(() => {
    const dummy = new Object3D()
    for (let i = 0; i < sleeperCount; i++) {
      dummy.position.set(0, 0.05, (i + 1) * SLEEPER_GAP)
      dummy.updateMatrix()
      sleepers.current.setMatrixAt(i, dummy.matrix)
    }
    sleepers.current.instanceMatrix.needsUpdate = true
    sleepers.current.computeBoundingSphere()
  }, [sleeperCount])

  return (
    // Grupo en el final de la vía mirando hacia delante: dentro, +z = dirección del tren
    // (igual que cada traviesa de la vía principal, que también "mira" por la tangente).
    <group position={[p.x, 0, p.z]} ref={(g) => g?.lookAt(target.x, 0, target.z)}>
      {[RAIL_GAUGE, -RAIL_GAUGE].map((x) => (
        <mesh key={x} position={[x, 0.18, END_EXTENSION / 2]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.07, END_EXTENSION, 4]} />
          <meshStandardMaterial color={THEME.rail} metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <instancedMesh ref={sleepers} args={[undefined, undefined, sleeperCount]}>
        <boxGeometry args={[2.2, 0.1, 0.35]} />
        <meshStandardMaterial color={THEME.sleeper} roughness={1} />
      </instancedMesh>
      {/* Topera: dos postes, viga roja con franjas blancas y una luz roja encima */}
      <group position={[0, 0, END_EXTENSION + 0.4]}>
        {[-0.9, 0.9].map((x) => (
          <mesh key={x} position={[x, 0.45, 0]}>
            <boxGeometry args={[0.2, 0.9, 0.2]} />
            <meshStandardMaterial color="#3a4360" />
          </mesh>
        ))}
        <mesh position={[0, 0.75, -0.05]}>
          <boxGeometry args={[2.4, 0.35, 0.3]} />
          <meshStandardMaterial color="#c8323c" emissive="#c8323c" emissiveIntensity={0.35} />
        </mesh>
        {[-0.6, 0, 0.6].map((x) => (
          <mesh key={x} position={[x, 0.75, -0.21]} rotation-y={Math.PI}>
            <planeGeometry args={[0.25, 0.3]} />
            <meshStandardMaterial color="#f2efe6" />
          </mesh>
        ))}
        <mesh position={[0, 1.15, -0.05]}>
          <sphereGeometry args={[0.12, 12, 8]} />
          <meshBasicMaterial color={[3, 0.4, 0.4]} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
