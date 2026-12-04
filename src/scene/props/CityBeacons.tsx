import { useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, InstancedMesh, Object3D } from 'three'
import { ROUTE } from '../../lib/route'
import { THEME } from '../theme'
import { frameAt, nodeU } from '../track'

/**
 * Columnas de luz en cada ciudad del mapa, como chinchetas luminosas.
 * Se ven de lejos (antes que el nombre pintado en el suelo) y anuncian la próxima ciudad.
 *
 * Instancing: las 10 columnas se dibujan en UNA llamada a la GPU y las 10 bases en otra
 * (antes eran 20 draw calls). Cada copia solo tiene su propia matriz de posición.
 */
export function CityBeacons() {
  const positions = useMemo(
    () =>
      ROUTE.flatMap((n, k) => {
        if (!n.city) return []
        const f = frameAt(nodeU(k))
        // a la derecha de la vía, junto al nombre de la ciudad
        return [f.p.clone().addScaledVector(f.left, -16)]
      }),
    [],
  )
  const columns = useRef<InstancedMesh>(null)
  const bases = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!columns.current || !bases.current) return
    const dummy = new Object3D()
    positions.forEach((p, i) => {
      dummy.position.set(p.x, 18, p.z)
      dummy.updateMatrix()
      columns.current!.setMatrixAt(i, dummy.matrix)
      dummy.position.set(p.x, 0.3, p.z)
      dummy.updateMatrix()
      bases.current!.setMatrixAt(i, dummy.matrix)
    })
    for (const mesh of [columns.current, bases.current]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere() // esfera que envuelve a todas las copias (para el culling)
    }
  }, [positions])

  return (
    <group>
      <instancedMesh ref={columns} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.18, 0.55, 36, 16, 1, true]} />
        <meshBasicMaterial color={THEME.lamp} transparent opacity={0.12} blending={AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={bases} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.6, 0.6, 0.3, 24]} />
        <meshBasicMaterial color={[4, 2.6, 0.9]} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
