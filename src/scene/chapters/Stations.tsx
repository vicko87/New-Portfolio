import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import { AdditiveBlending, CanvasTexture, Group, RepeatWrapping, SRGBColorSpace, type Vector3 } from 'three'
import { projects, stops } from '../../content'
import { THEME } from '../theme'
import { frameAt, stationU } from '../track'
import { Sign } from '../props/Sign'
import { onionProfile } from '../props/onion'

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

/*
 * Moscú: inspirada en la catedral de San Basilio (Plaza Roja): torres octogonales de ladrillo
 * rojo con franjas y arcos blancos, una torre central con tejado en punta, y cúpulas de cebolla
 * de colores con rayas en espiral o rombos, cada una con su cruz dorada.
 * Todo es geometría propia y texturas dibujadas en <canvas> (0 KB de imágenes).
 * De noche la catedral está "iluminada con focos": las texturas también van en emissiveMap.
 */

const BRICK = '#c4513a' // ladrillo rojo-anaranjado
const WHITE_STONE = '#f2e8d8' // franjas y arcos de piedra blanca
const GOLD = '#d4a72c'

type DomePattern = { kind: 'spiral' | 'diamond'; colors: [string, string] }

/** Las capillas que rodean la torre central (como en la foto: 4 grandes en las esquinas + 1 pequeña delante). */
const CHAPELS: { x: number; z: number; h: number; r: number; dome: DomePattern }[] = [
  { x: -2.8, z: -2.3, h: 3.4, r: 0.78, dome: { kind: 'spiral', colors: ['#2f5fc4', '#f2ece0'] } }, // azul y blanca
  { x: 2.8, z: -2.3, h: 3.2, r: 0.78, dome: { kind: 'diamond', colors: ['#c83a32', '#2f8a5a'] } }, // roja y verde
  { x: -2.6, z: -5.6, h: 3.8, r: 0.7, dome: { kind: 'spiral', colors: ['#2f8a5a', '#e0b23a'] } }, // verde y amarilla
  { x: 2.6, z: -5.6, h: 3.6, r: 0.7, dome: { kind: 'spiral', colors: ['#e0b23a', '#c83a32'] } }, // amarilla y roja
  { x: 0, z: -1.7, h: 2.0, r: 0.5, dome: { kind: 'diamond', colors: ['#3d9a5e', '#f0d37a'] } }, // la pequeña de delante
]

/** Canvas cuadrado → textura en sRGB que se repite (para poder dar vueltas a torres y cúpulas). */
function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  return tex
}

/**
 * Rayas inclinadas. Las UV de LatheGeometry dan la vuelta a la cúpula (u) y suben por ella (v):
 * rayas diagonales en la textura = ESPIRAL en la cúpula. El desplazamiento por fila hace que al
 * llegar arriba las rayas hayan avanzado dos periodos: encaja consigo misma, sin costura.
 */
function spiralTexture([a, b]: [string, string]) {
  return canvasTexture(256, (ctx) => {
    const pairs = 6
    const period = 256 / pairs
    ctx.fillStyle = a
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = b
    for (let y = 0; y < 256; y++) {
      const shift = (y / 256) * period * 2
      for (let k = -1; k <= pairs; k++) {
        const x = (k * period + shift) % 256
        ctx.fillRect(x, y, period / 2, 1)
        ctx.fillRect(x - 256, y, period / 2, 1) // lo que sale por un lado entra por el otro
      }
    }
  })
}

/** Rombos (tablero girado 45°), como las cúpulas "de piña" de la catedral. */
function diamondTexture([a, b]: [string, string], cells = 8) {
  return canvasTexture(256, (ctx) => {
    const p = 256 / cells
    for (let y = 0; y < 256; y += 2) {
      for (let x = 0; x < 256; x += 2) {
        // dos familias de diagonales (x+y y x−y): su paridad combinada dibuja rombos
        const odd = (Math.floor((x + y) / p) + Math.floor((x - y + 256) / p)) % 2
        ctx.fillStyle = odd ? b : a
        ctx.fillRect(x, y, 2, 2)
      }
    }
  })
}

/** Ladrillo con franjas blancas arriba y abajo y una fila de arcos blancos (para torres y base). */
function brickTexture() {
  return canvasTexture(256, (ctx) => {
    ctx.fillStyle = BRICK
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = WHITE_STONE
    ctx.fillRect(0, 0, 256, 18)
    ctx.fillRect(0, 238, 256, 18)
    ctx.fillRect(0, 120, 256, 8)
    // dos arcos (ventanas ciegas) por textura: con repeat ×4 salen 8, uno por cara de la torre
    ctx.strokeStyle = WHITE_STONE
    ctx.lineWidth = 9
    for (const cx of [64, 192]) {
      ctx.beginPath()
      ctx.moveTo(cx - 34, 220)
      ctx.lineTo(cx - 34, 175)
      ctx.arc(cx, 175, 34, Math.PI, 0)
      ctx.lineTo(cx + 34, 220)
      ctx.stroke()
      // arco "kokoshnik" (en forma de llama) en la parte de arriba
      ctx.beginPath()
      ctx.moveTo(cx - 40, 110)
      ctx.quadraticCurveTo(cx - 40, 50, cx, 34)
      ctx.quadraticCurveTo(cx + 40, 50, cx + 40, 110)
      ctx.stroke()
    }
  })
}

const domeTexture = (d: DomePattern) => (d.kind === 'spiral' ? spiralTexture(d.colors) : diamondTexture(d.colors))

/** Material "iluminado con focos": la textura también brilla un poco (emissiveMap) para leerse de noche. */
function Lit({ map, glow = 0.3, metal = 0.1 }: { map: CanvasTexture; glow?: number; metal?: number }) {
  return <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={glow} roughness={0.55} metalness={metal} />
}

/** Cruz dorada (dos barras). */
function GoldCross({ y }: { y: number }) {
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.06, 0.6, 0.06]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} emissive={GOLD} emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[0.3, 0.05, 0.05]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} emissive={GOLD} emissiveIntensity={0.3} />
      </mesh>
    </group>
  )
}

/** Cúpula de cebolla (perfil de onion.ts girado con LatheGeometry) + cruz. `y` = altura del cuello. */
function OnionDome({ r, y, map }: { r: number; y: number; map: CanvasTexture }) {
  const h = r * 2.5
  const profile = useMemo(() => onionProfile(r, h), [r, h])
  return (
    <group position={[0, y, 0]}>
      <mesh>
        <latheGeometry args={[profile, 32]} />
        <Lit map={map} glow={0.35} metal={0.25} />
      </mesh>
      <GoldCross y={h - 0.05} />
    </group>
  )
}

/** Torre octogonal de ladrillo con remate blanco y su cúpula. */
function Chapel({ h, r, dome, brick }: { h: number; r: number; dome: CanvasTexture; brick: CanvasTexture }) {
  return (
    <group>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[r * 0.92, r, h, 8]} />
        <Lit map={brick} glow={0.22} />
      </mesh>
      {/* cornisa blanca donde arranca la cúpula */}
      <mesh position={[0, h + 0.06, 0]}>
        <cylinderGeometry args={[r * 1.0, r * 1.0, 0.12, 8]} />
        {mat(WHITE_STONE)}
      </mesh>
      {/* la cúpula es más ancha que la torre (bulbo 1,4 × 0,85 ≈ 1,2 r): así se ve "cebolla" */}
      <OnionDome r={r * 0.85} y={h + 0.12} map={dome} />
    </group>
  )
}

function Moscow() {
  const tex = useMemo(() => {
    const brick = brickTexture()
    brick.repeat.set(4, 1) // 2 arcos por textura × 4 = 8 caras
    const wall = brickTexture()
    wall.repeat.set(5, 0.6) // base larga y baja: más arcos, menos altos
    const tent = diamondTexture([BRICK, WHITE_STONE], 6)
    tent.repeat.set(4, 3)
    return { brick, wall, tent, gold: spiralTexture([GOLD, '#f0d37a']), domes: CHAPELS.map((c) => domeTexture(c.dome)) }
  }, [])
  useEffect(
    () => () => [tex.brick, tex.wall, tex.tent, tex.gold, ...tex.domes].forEach((t) => t.dispose()),
    [tex],
  )

  return (
    <group>
      {/* Base: galería de ladrillo con arcos blancos y cornisa */}
      <mesh position={[0, 0.7, -3.9]}>
        <boxGeometry args={[9.4, 1.4, 5.6]} />
        <Lit map={tex.wall} glow={0.2} />
      </mesh>
      <mesh position={[0, 1.44, -3.9]}>
        <boxGeometry args={[9.6, 0.1, 5.8]} />
        {mat(WHITE_STONE)}
      </mesh>

      {/* Torre central: dos cuerpos octogonales + tejado en punta a rombos + cebollita dorada */}
      <group position={[0, 1.5, -3.9]}>
        <mesh position={[0, 1.7, 0]}>
          <cylinderGeometry args={[1.05, 1.15, 3.4, 8]} />
          <Lit map={tex.brick} glow={0.22} />
        </mesh>
        <mesh position={[0, 3.45, 0]}>
          <cylinderGeometry args={[1.14, 1.14, 0.12, 8]} />
          {mat(WHITE_STONE)}
        </mesh>
        <mesh position={[0, 4.0, 0]}>
          <cylinderGeometry args={[0.92, 0.98, 1.0, 8]} />
          <Lit map={tex.brick} glow={0.22} />
        </mesh>
        <mesh position={[0, 4.5 + 1.9, 0]}>
          <coneGeometry args={[0.95, 3.8, 8]} />
          <Lit map={tex.tent} glow={0.25} />
        </mesh>
        <mesh position={[0, 8.45, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.4, 8]} />
          {mat(GOLD, { metalness: 0.7 })}
        </mesh>
        <OnionDome r={0.24} y={8.6} map={tex.gold} />
      </group>

      {/* Capillas alrededor */}
      {CHAPELS.map((c, i) => (
        <group key={i} position={[c.x, 1.5, c.z]}>
          <Chapel h={c.h} r={c.r} dome={tex.domes[i]} brick={tex.brick} />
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
