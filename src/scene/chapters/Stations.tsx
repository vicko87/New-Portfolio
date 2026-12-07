import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import { AdditiveBlending, CanvasTexture, Group, SRGBColorSpace, type Vector3 } from 'three'
import { projects, stops } from '../../content'
import { THEME } from '../theme'
import { frameAt, stationU } from '../track'
import { Sign } from '../props/Sign'

/** La estación queda delante-izquierda del tren cuando para (el panel HTML va a la derecha). */
const AHEAD = 18
const SIDE = 9

/**
 * Coordenadas LOCALES de cada estación:
 *   x = dirección de la vía (hacia donde va el tren)
 *   z = hacia la vía (+) / alejándose de ella (−)
 *   y = arriba
 */
export function Stations() {
  const placements = useMemo(
    () =>
      stops.map((_, i) => {
        const f = frameAt(stationU[i])
        const pos = f.p.clone().addScaledVector(f.tan, AHEAD).addScaledVector(f.left, SIDE)
        const facing = pos.clone().sub(f.left) // el eje +z local mira hacia la vía
        return { pos, facing }
      }),
    [],
  )

  const scenes: ReactNode[] = [
    <Departure key="departure" />,
    <Moscow key="moscow" />,
    <Bank key="bank" />,
    <Business key="business" />,
    <Bootcamp key="bootcamp" />,
    <AiDeveloper key="ai" />,
  ]

  return (
    <group>
      {placements.map(({ pos, facing }, i) => (
        <group key={stops[i].id} position={pos} ref={(g) => g?.lookAt(facing.x, pos.y, facing.z)}>
          {/*
            UNA sola luz real por estación, y SIEMPRE en la escena (fuera de <Culled>):
            si una luz desaparece cambia el número de luces y three.js recompila todos
            los shaders a mitad del viaje (parón). Las farolas solo "parecen" luz
            (emisivas + bloom): 2 luces por estación (12 en total) hundían los FPS.
          */}
          <pointLight position={[0, 5, 3]} color={THEME.lamp} intensity={60} distance={20} />
          <Culled center={pos}>
            <Platform color={stops[i].color} title={stops[i].short} subtitle={signSubtitle(i)} />
            {scenes[i]}
          </Culled>
        </group>
      ))}
    </group>
  )
}

/** La niebla es total a 175 unidades: más lejos no se ve nada, pero la GPU lo dibujaría igual. */
const CULL_DISTANCE = 190

/**
 * Oculta sus hijos cuando la cámara está lejos (ya los tapa la niebla).
 * Ahorra decenas de draw calls por frame: desde Moscú, Barcelona y sus 3 estaciones
 * caen dentro del campo de visión a 700 unidades y se dibujaban enteras.
 * Al montar todo está visible: así Precompile (World.tsx) compila también sus shaders.
 */
function Culled({ center, children }: { center: Vector3; children: ReactNode }) {
  const group = useRef<Group>(null!)
  useFrame(({ camera }) => {
    group.current.visible = camera.position.distanceTo(center) < CULL_DISTANCE
  })
  return <group ref={group}>{children}</group>
}

function signSubtitle(i: number) {
  const s = stops[i]
  return i === 0 ? 'Moscow → Barcelona' : [s.years, s.place.split(',')[0]].filter(Boolean).join(' · ')
}

/* ------------------------------ piezas comunes ------------------------------ */

function Platform({ color, title, subtitle }: { color: string; title: string; subtitle: string }) {
  return (
    <group>
      <mesh position={[0, 0.3, 2]}>
        <boxGeometry args={[14, 0.6, 3.4]} />
        {/* Gris azulado y no azul noche: más oscuro, el andén se fundía con el mapa y salía negro. */}
        <meshStandardMaterial color="#2a3049" roughness={0.9} />
      </mesh>
      {/* Borde del andén con luz del color de la etapa */}
      <mesh position={[0, 0.62, 3.6]}>
        <boxGeometry args={[14, 0.05, 0.18]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {/*
        Farolas en los extremos del andén (x ±6.2), lejos de los postes del cartel (x ≈ ±2.1).
        Antes estaban a ±5.5 y desde algunos ángulos la farola quedaba pegada al poste.
      */}
      <Lamp position={[-6.2, 0, 3.0]} />
      <Lamp position={[6.2, 0, 3.0]} />
      {/* Cartel colgado, girado hacia el tren que llega */}
      <group position={[0, 0, 2.4]} rotation-y={-0.55}>
        <mesh position={[-2.4, 2.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 4.2]} />
          <meshStandardMaterial color="#3a4360" />
        </mesh>
        <mesh position={[2.4, 2.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 4.2]} />
          <meshStandardMaterial color="#3a4360" />
        </mesh>
        <Sign lines={[title, subtitle]} width={5.4} height={1.5} color={color} position={[0, 3.6, 0.02]} />
      </group>
    </group>
  )
}

/**
 * Farola de andén: poste, brazo hacia la vía (+z) y farol con pantalla oscura y bombilla
 * pequeña debajo. Antes era una bola de luz encima de un palo: con el bloom se veía como
 * una mancha blanca. Ahora el brillo es un punto pequeño, tapado por arriba por la pantalla.
 */
function Lamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 2.15, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 4.3]} />
        <meshStandardMaterial color="#3a4360" />
      </mesh>
      {/* Brazo */}
      <mesh position={[0, 4.25, 0.32]}>
        <boxGeometry args={[0.06, 0.06, 0.7]} />
        <meshStandardMaterial color="#3a4360" />
      </mesh>
      {/* Pantalla del farol (cono abierto hacia abajo) */}
      <mesh position={[0, 4.17, 0.65]}>
        <cylinderGeometry args={[0.07, 0.26, 0.2, 16]} />
        <meshStandardMaterial color="#1c2236" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* Bombilla: color > 1 para que el bloom le dé un halo, pero pequeña */}
      <mesh position={[0, 4.05, 0.65]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshBasicMaterial color={[4, 2.8, 1.2]} toneMapped={false} />
      </mesh>
    </group>
  )
}

const mat = (color: string, extra: Record<string, unknown> = {}) => (
  <meshStandardMaterial color={color} roughness={0.7} {...extra} />
)

/* ------------------------------ 00 · salida ------------------------------ */

function Departure() {
  const hand = useRef<Group>(null!)
  useFrame((_, d) => void (hand.current.rotation.z -= d * 0.6))
  return (
    <group position={[0, 0, -1.5]}>
      {/*
        Andén trasero: continúa el andén común (que empieza en z 0.3 de la estación = 1.8 aquí)
        hacia atrás hasta la pared. Antes los postes de la marquesina se apoyaban en el suelo
        vacío, detrás del andén, y la estación parecía flotar en la niebla.
        Termina justo donde empieza el otro (sin solaparse): dos caras superiores a la misma
        altura una encima de otra parpadearían (z-fighting).
      */}
      <mesh position={[0, 0.3, 0.15]}>
        <boxGeometry args={[14, 0.6, 3.3]} />
        <meshStandardMaterial color="#2a3049" roughness={0.9} />
      </mesh>
      {/* Pared del edificio de la estación, bajo el borde trasero de la marquesina */}
      <mesh position={[0, 3.03, -1.3]}>
        <boxGeometry args={[10, 4.85, 0.3]} />
        {mat('#262d45')}
      </mesh>
      {/* Ventanas iluminadas (cálidas, como una sala de espera abierta de noche) */}
      {[-1.6, 0.6, 2.8].map((x) => (
        <mesh key={x} position={[x, 2.1, -1.13]}>
          <planeGeometry args={[1.3, 1.7]} />
          {/* Ámbar por debajo del umbral del bloom: luz cálida, no un rectángulo blanco */}
          <meshBasicMaterial color={[1.0, 0.68, 0.32]} toneMapped={false} />
        </mesh>
      ))}
      {/* Marquesina: postes sobre el andén trasero (desde y 0.6) y techo inclinado hacia la vía */}
      {[-4, 4].map((x) => (
        <mesh key={x} position={[x, 2.95, 0]}>
          <boxGeometry args={[0.25, 4.7, 0.25]} />
          {mat('#2b344f')}
        </mesh>
      ))}
      <mesh position={[0, 5.3, 1]} rotation-x={0.12}>
        <boxGeometry args={[10, 0.2, 5]} />
        {mat('#232c45', { metalness: 0.4 })}
      </mesh>
      {/*
        Reloj de estación colgado en la pared, a la izquierda de las ventanas (a la derecha lo
        tapaba el cartel del andén visto de frente).
        Antes flotaba encima del techo sin nada que lo sujetara, y con el blanco a 2.2 el bloom
        lo convertía en una mancha. Ahora: marco oscuro, esfera más suave (1.0) y agujas.
      */}
      <group position={[-2.6, 4.25, -1.1]}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.85, 0.85, 0.08, 40]} />
          <meshStandardMaterial color="#141a2b" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position={[0, 0, 0.03]}>
          <cylinderGeometry args={[0.72, 0.72, 0.04, 40]} />
          <meshBasicMaterial color={[1.0, 0.95, 0.84]} toneMapped={false} />
        </mesh>
        {/* Aguja: el grupo gira en el centro del reloj y la aguja sale de él (no gira por su mitad) */}
        <group ref={hand} position={[0, 0, 0.07]}>
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[0.05, 0.62, 0.02]} />
            <meshBasicMaterial color="#0b1020" />
          </mesh>
        </group>
        <mesh position={[0, 0.2, 0.07]}>
          <boxGeometry args={[0.07, 0.48, 0.02]} />
          <meshBasicMaterial color="#0b1020" />
        </mesh>
      </group>
      {/*
        Rótulo en el borde delantero de la marquesina (borde a y≈5.0, z≈3.5 por la inclinación).
        Antes era un cartel suelto a y 3.65–4.95 y se metía DENTRO del cartel del andén
        (Platform, y 2.85–4.35, girado hacia la vía): se leía "DEPA…" cortado y "Platform 0" dos
        veces. Ahora va de 5.03 a 5.68, por encima, y no repite "Platform 0".
      */}
      <Sign lines={['VK Express · Departure']} width={7} height={0.65} position={[0, 5.35, 3.55]} />
    </group>
  )
}

/* ------------------------------ 01 · Moscú ------------------------------ */

/** Torres con cúpulas de cebolla, inspiradas (no copiadas) en la arquitectura rusa. */
function Moscow() {
  const towers: { x: number; z: number; h: number; r: number; dome: string }[] = [
    { x: 0, z: -3, h: 6, r: 1.1, dome: '#d4a72c' },
    { x: -3.2, z: -2.2, h: 4.2, r: 0.8, dome: '#e0483e' },
    { x: 3.2, z: -2.2, h: 4.6, r: 0.8, dome: '#2f9e6e' },
    { x: -1.8, z: -4.6, h: 3.6, r: 0.7, dome: '#3a6bff' },
    { x: 1.9, z: -4.6, h: 3.8, r: 0.7, dome: '#e0483e' },
  ]
  return (
    <group>
      <mesh position={[0, 0.6, -3.4]}>
        <boxGeometry args={[9, 1.2, 4.6]} />
        {mat('#d9cfc0')}
      </mesh>
      {towers.map((t, i) => (
        <group key={i} position={[t.x, 1.2, t.z]}>
          <mesh position={[0, t.h / 2, 0]}>
            <cylinderGeometry args={[t.r * 0.8, t.r, t.h, 16]} />
            {mat('#e9e1d3')}
          </mesh>
          {/* cúpula de cebolla = esfera estirada + punta */}
          <mesh position={[0, t.h + t.r * 0.9, 0]} scale={[1, 1.35, 1]}>
            <sphereGeometry args={[t.r * 1.05, 20, 16]} />
            <meshStandardMaterial color={t.dome} emissive={t.dome} emissiveIntensity={0.35} roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh position={[0, t.h + t.r * 2.6, 0]}>
            <coneGeometry args={[t.r * 0.35, t.r * 1.4, 12]} />
            <meshStandardMaterial color="#d4a72c" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* nieve */}
      <Sparkles count={120} scale={[18, 10, 12]} position={[0, 5, -1]} size={3} speed={0.35} color="#ffffff" opacity={0.8} />
    </group>
  )
}

/* ------------------------------ 02 · Banco ------------------------------ */

function Bank() {
  return (
    <group position={[0, 0, -4]}>
      {/* escalinata */}
      {[0, 1, 2].map((s) => (
        <mesh key={s} position={[0, 0.25 + s * 0.3, 1.6 - s * 0.45]}>
          <boxGeometry args={[10 - s * 0.6, 0.3, 3]} />
          {mat('#cfc6b4')}
        </mesh>
      ))}
      {/* columnas */}
      {[-3.6, -2.16, -0.72, 0.72, 2.16, 3.6].map((x) => (
        <mesh key={x} position={[x, 3.4, 1.4]}>
          <cylinderGeometry args={[0.3, 0.34, 4.6, 16]} />
          {mat('#e8e1d2')}
        </mesh>
      ))}
      <mesh position={[0, 3.2, -0.6]}>
        <boxGeometry args={[8.6, 5, 3]} />
        {mat('#bfb6a3')}
      </mesh>
      {/* entablamento + frontón triangular */}
      <mesh position={[0, 5.95, 0.6]}>
        <boxGeometry args={[9, 0.6, 4.2]} />
        {mat('#ddd5c4')}
      </mesh>
      <mesh position={[0, 7.0, 0.6]} rotation={[Math.PI / 2, 0, 0]} scale={[4.9, 1, 1.4]}>
        <cylinderGeometry args={[1, 1, 4.2, 3]} />
        {mat('#ddd5c4')}
      </mesh>
      {/* balanza de la justicia flotando */}
      <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.8}>
        <Scales position={[0, 10, 1]} />
      </Float>
    </group>
  )
}

function Scales({ position }: { position: [number, number, number] }) {
  const gold = <meshStandardMaterial color="#d4a72c" emissive="#d4a72c" emissiveIntensity={0.6} metalness={0.9} roughness={0.25} />
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.07, 0.07, 2.4]} />
        {gold}
      </mesh>
      <mesh position={[0, 1.1, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.05, 0.05, 3]} />
        {gold}
      </mesh>
      {[-1.5, 1.5].map((x) => (
        <group key={x} position={[x, 0.2, 0]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.9]} />
            {gold}
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.5, 0.3, 0.12, 24]} />
            {gold}
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ------------------------------ 03 · V&K Barcelona ------------------------------ */

function Business() {
  return (
    <group position={[0, 0, -3.5]}>
      <mesh position={[0, 2.6, -0.5]}>
        <boxGeometry args={[8, 5.2, 3.4]} />
        {mat('#e7d9cf')}
      </mesh>
      {/* escaparate iluminado */}
      <mesh position={[0, 1.9, 1.22]}>
        <boxGeometry args={[5.4, 2.6, 0.05]} />
        <meshBasicMaterial color={[2.2, 1.1, 1.6]} toneMapped={false} />
      </mesh>
      {/* toldo */}
      <mesh position={[0, 3.55, 1.9]} rotation-x={0.45}>
        <boxGeometry args={[6.2, 0.08, 1.6]} />
        {mat('#ff7eb6', { emissive: '#ff7eb6', emissiveIntensity: 0.3 })}
      </mesh>
      {/* neón V&K */}
      <Sign lines={['V&K']} width={3.4} height={1.2} color="#ff7eb6" background="#1a0d18" glow={2.4} position={[0, 4.6, 1.25]} />
      <Palm position={[-5.6, 0, 1]} />
      <Palm position={[5.6, 0, 0.4]} lean={-0.12} />
    </group>
  )
}

function Palm({ position, lean = 0.12 }: { position: [number, number, number]; lean?: number }) {
  return (
    <group position={position} rotation-z={lean}>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.16, 0.26, 6, 8]} />
        {mat('#6b4f3a')}
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[0, 6, 0]} rotation={[0.9, (i / 7) * Math.PI * 2, 0]}>
          <coneGeometry args={[0.5, 3.4, 4]} />
          {mat('#2f7d55')}
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------ 04 · Bootcamp ------------------------------ */

function Bootcamp() {
  const screen = useMemo(() => codeTexture(), [])
  return (
    <group position={[0, 0, -4]}>
      <mesh position={[0, 3.2, -0.8]}>
        <boxGeometry args={[9, 6.4, 3]} />
        {mat('#232b44', { metalness: 0.3 })}
      </mesh>
      {/* pantalla gigante con código */}
      <mesh position={[0, 3.6, 0.72]}>
        <planeGeometry args={[7.6, 4.4]} />
        <meshBasicMaterial map={screen} color={[1.6, 1.6, 1.6]} toneMapped={false} />
      </mesh>
      <Sign lines={['</>']} width={2.4} height={1.1} color="#4fd1a5" background="#08140f" glow={2.6} position={[0, 7.2, 0.72]} />
    </group>
  )
}

function codeTexture() {
  const c = document.createElement('canvas')
  c.width = 760
  c.height = 440
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#0a0f1c'
  ctx.fillRect(0, 0, c.width, c.height)
  const colors = ['#4fd1a5', '#6f8cff', '#ffb547', '#ff7eb6', '#8d93a6']
  let seed = 3
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let line = 0; line < 16; line++) {
    let x = 30 + Math.floor(rand() * 4) * 28
    const y = 30 + line * 25
    for (let w = 0; w < 1 + rand() * 4; w++) {
      const len = 30 + rand() * 120
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)]
      ctx.fillRect(x, y, len, 10)
      x += len + 14
    }
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

/* ------------------------------ 05 · AI developer ------------------------------ */

function AiDeveloper() {
  const core = useRef<Group>(null!)
  useFrame((state, d) => {
    core.current.rotation.y += d * 0.4
    core.current.rotation.x += d * 0.15
    const s = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.05
    core.current.scale.setScalar(s)
  })
  const board = projects.map((p) => `${p.name.padEnd(24, ' ')}${p.status.toUpperCase()}`)
  return (
    <group position={[0, 0, -3]}>
      {/* panel de salidas: los proyectos */}
      <Sign
        lines={['Departures', ...board]}
        width={8.4}
        height={4.6}
        color={THEME.lamp}
        background="#05070d"
        glow={1.5}
        position={[0, 4.4, 0.3]}
      />
      {[-4, 4].map((x) => (
        <mesh key={x} position={[x, 3, 0]}>
          <boxGeometry args={[0.2, 6.6, 0.2]} />
          {mat('#2b344f')}
        </mesh>
      ))}
      {/* núcleo de IA: icosaedro de alambre que gira y "respira" */}
      <group ref={core} position={[0, 10, -1]}>
        <mesh>
          <icosahedronGeometry args={[1.8, 1]} />
          <meshBasicMaterial color={[1.6, 1.1, 3]} wireframe toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.8, 24, 24]} />
          <meshBasicMaterial color={[2.4, 1.6, 4]} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 5, -1]}>
        <cylinderGeometry args={[0.6, 0.6, 10, 20, 1, true]} />
        <meshBasicMaterial color="#b78cff" transparent opacity={0.08} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  )
}
