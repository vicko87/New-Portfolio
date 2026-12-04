import { useMemo } from 'react'
import { AdditiveBlending } from 'three'
import { ROUTE } from '../../lib/route'
import { THEME } from '../theme'
import { frameAt, nodeU } from '../track'

/**
 * Columnas de luz en cada ciudad del mapa, como chinchetas luminosas.
 * Se ven de lejos (antes que el nombre pintado en el suelo) y anuncian la próxima ciudad.
 */
export function CityBeacons() {
  const beacons = useMemo(
    () =>
      ROUTE.flatMap((n, k) => {
        if (!n.city) return []
        const f = frameAt(nodeU(k))
        // a la derecha de la vía, junto al nombre de la ciudad
        const p = f.p.clone().addScaledVector(f.left, -16)
        return [{ key: n.city, pos: [p.x, 0, p.z] as [number, number, number] }]
      }),
    [],
  )

  return (
    <group>
      {beacons.map((b) => (
        <group key={b.key} position={b.pos}>
          <mesh position={[0, 18, 0]}>
            <cylinderGeometry args={[0.18, 0.55, 36, 16, 1, true]} />
            <meshBasicMaterial color={THEME.lamp} transparent opacity={0.12} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.6, 0.6, 0.3, 24]} />
            <meshBasicMaterial color={[4, 2.6, 0.9]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
