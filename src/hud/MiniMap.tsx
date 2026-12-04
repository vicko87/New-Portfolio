import { useEffect, useRef } from 'react'
import { stops } from '../content'
import { MAP_BOUNDS, ROUTE, SEAS, smoothPath, STOP_NODE } from '../lib/route'
import { journey } from '../store'

/**
 * Minimapa del HUD: el mismo mapa que el suelo 3D, visto desde arriba (norte arriba),
 * con la ruta, las paradas y un punto que marca dónde va el tren.
 * El SVG usa directamente las coordenadas del mundo (viewBox = límites del mapa).
 */
export function MiniMap() {
  const marker = useRef<SVGGElement>(null)
  const { minX, minZ, maxX, maxZ } = MAP_BOUNDS

  useEffect(
    () =>
      journey.onFrame((f) => {
        marker.current?.setAttribute('transform', `translate(${f.x.toFixed(1)} ${f.z.toFixed(1)})`)
      }),
    [],
  )

  const routeD = smoothPath(ROUTE.map((n) => n.pos))

  return (
    <figure className="w-36 sm:w-56" aria-hidden>
      <svg
        viewBox={`${minX} ${minZ} ${maxX - minX} ${maxZ - minZ}`}
        className="block w-full rounded border border-dim/25 bg-[#141b30]/80 backdrop-blur-sm"
      >
        {SEAS.map((s) => (
          <path key={s.name} d={smoothPath(s.poly, true)} fill="#070b16" stroke="#3d4f80" strokeWidth={2} />
        ))}
        <path d={routeD} fill="none" stroke="#ffb547" strokeOpacity={0.85} strokeWidth={3} strokeDasharray="8 6" />
        {STOP_NODE.map((k, i) => (
          <circle key={stops[i].id} cx={ROUTE[k].pos[0]} cy={ROUTE[k].pos[1]} r={6} fill={stops[i].color} />
        ))}
        {[ROUTE[STOP_NODE[1]], ROUTE[STOP_NODE[3]]].map((n) => (
          <text
            key={n.city}
            x={n.pos[0]}
            y={n.pos[1] - 16}
            textAnchor="middle"
            fill="#ece6d8"
            fontSize={22}
            fontFamily="ui-monospace, Menlo, Consolas, monospace"
            letterSpacing={3}
          >
            {n.city?.toUpperCase()}
          </text>
        ))}
        <g ref={marker}>
          <circle r={18} fill="#ffb547" opacity={0.25} />
          <circle r={8} fill="#ffb547" stroke="#070b16" strokeWidth={3} />
        </g>
      </svg>
      <figcaption className="hud-label mt-1">Route · not to scale</figcaption>
    </figure>
  )
}
