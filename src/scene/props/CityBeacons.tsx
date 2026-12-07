import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, CanvasTexture, InstancedMesh, Object3D } from 'three'
import { ROUTE } from '../../lib/route'
import { THEME } from '../theme'
import { frameAt, nodeU } from '../track'
import { BEACON_GLOW_RADIUS, BEACON_OFFSET } from './cityLabelLayout'

/**
 * Columnas de luz en cada ciudad del mapa, como chinchetas luminosas.
 * Se ven de lejos (antes que el nombre del suelo) y anuncian la próxima ciudad.
 *
 * Aspecto (antes era una franja de opacidad uniforme con un disco blanco macizo abajo):
 *  - la columna brilla en la base y se desvanece hacia arriba (degradado en una textura);
 *  - en el suelo, un halo suave en vez del disco, y una base pequeña que da el punto de luz.
 * Todo con mezcla ADITIVA: el negro de las texturas no suma nada = transparente.
 *
 * Instancing: las 10 copias de cada pieza se dibujan en UNA llamada a la GPU (3 en total).
 */

/** Textura 1×64 de abajo (claro) a arriba (negro = invisible con mezcla aditiva). */
function columnFade() {
  const c = document.createElement('canvas')
  c.width = 1
  c.height = 64
  const ctx = c.getContext('2d')!
  // flipY: lo de arriba del canvas queda arriba de la columna.
  const g = ctx.createLinearGradient(0, 64, 0, 0)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.25, '#8a8a8a')
  g.addColorStop(1, '#000000')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1, 64)
  return new CanvasTexture(c)
}

/** Textura de halo: un círculo que se apaga del centro al borde. */
function groundGlow() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.35, '#6a6a6a')
  g.addColorStop(1, '#000000')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new CanvasTexture(c)
}

const COLUMN_HEIGHT = 36

export function CityBeacons() {
  const positions = useMemo(
    () =>
      ROUTE.flatMap((n, k) => {
        if (!n.city) return []
        const f = frameAt(nodeU(k))
        // a la derecha de la vía, ANTES del nombre de la ciudad (ver cityLabelLayout.ts)
        return [f.p.clone().addScaledVector(f.left, -BEACON_OFFSET)]
      }),
    [],
  )
  const textures = useMemo(() => ({ fade: columnFade(), glow: groundGlow() }), [])
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures])

  const columns = useRef<InstancedMesh>(null)
  const halos = useRef<InstancedMesh>(null)
  const bases = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!columns.current || !halos.current || !bases.current) return
    const dummy = new Object3D()
    const place = (mesh: InstancedMesh, i: number, y: number, rotX = 0) => {
      dummy.rotation.set(rotX, 0, 0)
      dummy.position.set(positions[i].x, y, positions[i].z)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    positions.forEach((_, i) => {
      place(columns.current!, i, COLUMN_HEIGHT / 2)
      place(halos.current!, i, 0.04, -Math.PI / 2) // tumbado en el suelo
      place(bases.current!, i, 0.08)
    })
    for (const mesh of [columns.current, halos.current, bases.current]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere() // esfera que envuelve a todas las copias (para el culling)
    }
  }, [positions])

  return (
    <group>
      <instancedMesh ref={columns} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.15, 0.45, COLUMN_HEIGHT, 16, 1, true]} />
        <meshBasicMaterial
          color={THEME.lamp}
          map={textures.fade}
          transparent
          opacity={0.35}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh ref={halos} args={[undefined, undefined, positions.length]}>
        <planeGeometry args={[BEACON_GLOW_RADIUS * 2, BEACON_GLOW_RADIUS * 2]} />
        <meshBasicMaterial
          color={THEME.lamp}
          map={textures.glow}
          transparent
          opacity={0.55}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
      {/* Base: pequeña y con color > 1 para que el bloom le dé un punto de brillo (antes 0.6 de radio y blanca). */}
      <instancedMesh ref={bases} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.3, 0.3, 0.12, 16]} />
        <meshBasicMaterial color={[3, 1.9, 0.7]} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
