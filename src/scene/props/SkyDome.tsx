import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Color, Mesh, Vector3 } from 'three'
import { MOON_DISC_DIR, MOONLIT } from '../theme'

/**
 * EL CIELO: una esfera enorme vista desde dentro, pintada con un shader de pocas líneas.
 *
 * Por qué no una imagen: así el color sale de theme.ts (mismo hex en cielo y niebla) y
 * cuesta un solo draw call sin texturas. Por qué no el <Sky> de drei: su shader simula la
 * atmósfera física (pesado para una GPU integrada) y da colores "de foto", no el
 * azul claro → azul → azul noche que buscamos. La luna también va pintada aquí (disco con
 * halo): un objeto menos en la escena.
 *
 * La cúpula SIGUE a la cámara cada frame (misma posición): el horizonte queda siempre a
 * la misma altura aunque el tren recorra 700 unidades de mapa.
 */

/** Más grande que la distancia máxima de la cámara (far = 1500) para que nunca se corte. */
const RADIUS = 1200

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    // La esfera está centrada en la cámara: la posición del vértice ES la dirección de mirada.
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 horizon, mid, zenith, glow, moon, moonDir;
  uniform float moonSize;
  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);                       // 0 = horizonte, 1 = cénit
    // Degradado vertical en dos tramos: azul grisáceo claro → azul → azul noche.
    vec3 c = mix(horizon, mid, smoothstep(0.0, 0.25, h));
    c = mix(c, zenith, smoothstep(0.2, 0.7, h));
    // Halo de la luna: cuanto más alineada va la mirada con moonDir, más halo. El exponente
    // afina el ancho (40 → unos 15° de radio) y el 0.85 deja ver el cielo a través.
    float toMoon = max(dot(d, moonDir), 0.0);
    c = mix(c, glow, 0.85 * pow(toMoon, 40.0));
    // Disco de la luna con borde suave: compara cosenos (ángulo con moonDir) en vez de ángulos.
    // moonDir es MOON_DISC_DIR (más bajo que la luz real; ver theme.ts).
    float disc = smoothstep(cos(moonSize * 1.3), cos(moonSize), dot(d, moonDir));
    c = mix(c, moon, disc);                                 // moon > 1 → el bloom la enciende
    // Bajo el horizonte: color de la niebla, igual que el mapa a lo lejos.
    c = mix(c, horizon, smoothstep(0.0, 0.05, -d.y));
    gl_FragColor = vec4(c, 1.0);
    // Sin tone mapping (el composer lo desactiva y la niebla tampoco lo lleva). Esta línea
    // convierte al espacio de color del destino: lineal dentro del composer, sRGB sin él (?fx=0).
    #include <colorspace_fragment>
  }
`

export function SkyDome() {
  const mesh = useRef<Mesh>(null!)
  const uniforms = useMemo(
    () => ({
      horizon: { value: new Color(MOONLIT.horizon) },
      mid: { value: new Color(MOONLIT.mid) },
      zenith: { value: new Color(MOONLIT.zenith) },
      glow: { value: new Color(MOONLIT.glow) },
      moon: { value: new Color(...MOONLIT.moon) },
      moonDir: { value: new Vector3(...MOON_DISC_DIR) },
      moonSize: { value: MOONLIT.moonSize },
    }),
    [],
  )

  useFrame(({ camera }) => mesh.current.position.copy(camera.position))

  return (
    // renderOrder -1: se pinta antes que las estrellas; depthWrite false: no tapa nada.
    <mesh ref={mesh} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[RADIUS, 32, 16]} />
      <shaderMaterial
        args={[{ uniforms, vertexShader, fragmentShader }]}
        side={BackSide}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}
