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
    </group>
  )
}
