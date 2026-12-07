import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import {
  AdditiveBlending,
  CanvasTexture,
  DoubleSide,
  Group,
  InstancedMesh,
  Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  type Vector3,
} from 'three'
import { projects, stops } from '../../content'
import { THEME } from '../theme'
import { frameAt, stationU } from '../track'
import { Sign } from '../props/Sign'
import { onionProfile } from '../props/onion'
import { frondGeometry } from '../props/palm'

/** La estación queda delante-izquierda del tren cuando para (el panel HTML va a la derecha). */
const AHEAD = 18
const SIDE = 9
/**
 * Excepciones por estación. En Barcelona (índice 3) la vía gira fuerte justo después de la
 * parada y vuelve a pasar por donde estaría la estación: con AHEAD 18 la cruzaba en diagonal
 * (el tren atravesaba la tienda). Como la vía tuerce a la izquierda, el hueco libre que se ve
 * desde la cámara queda por delante, a la DERECHA de la vía: ahí la ponemos (side negativo) y
 * la giramos para que mire al tren parado (faceTrain). Medido recorriendo toda la curva: la vía
 * queda a unas 7 unidades del andén y del edificio.
 *
 * En la última estación (AI developer, índice 5) el tren entra hasta el fondo y para cerca de
 * la topera (END_RUN, ver track.ts): el andén va junto al tren, no 18 unidades por delante.
 */
const PLACEMENT_OVERRIDE: Record<number, { ahead: number; side: number; faceTrain?: boolean }> = {
  3: { ahead: 26, side: 0, faceTrain: true },
  5: { ahead: 2, side: SIDE },
}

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
        const { ahead, side, faceTrain } = PLACEMENT_OVERRIDE[i] ?? { ahead: AHEAD, side: SIDE }
        const pos = f.p.clone().addScaledVector(f.tan, ahead).addScaledVector(f.left, side)
        // el eje +z local mira hacia la vía (o, con faceTrain, hacia donde para el tren)
        const facing = faceTrain ? f.p.clone() : pos.clone().sub(f.left)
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
 * Moscú: inspirada en la catedral de San Basilio (Plaza Roja).
 * Cada torre se construye POR PISOS, como la real:
 *   cuerpo octogonal con arcos → cornisa blanca → piso más estrecho con "kokóshniks"
 *   (arcos en forma de llama) → cuello de color → cúpula de cebolla → cruz dorada.
 * Las torres salen de un cuerpo bajo que las une (no de una bandeja vacía) y la central
 * acaba en un tejado en punta con escalones de kokóshniks en la base.
 * Todo es geometría propia y texturas dibujadas en <canvas> (0 KB de imágenes).
 * De noche la catedral está "iluminada con focos": las texturas también van en emissiveMap.
 */

const BRICK = '#b54a35' // ladrillo rojo
const BRICK_DARK = '#8f3a2a' // juntas de las hiladas
const WHITE_STONE = '#f2e8d8' // cornisas, arcos y franjas de piedra blanca
const ROOF_GREEN = '#3e5f52' // tejados de las galerías
const GOLD = '#d4a72c'

type DomePattern = { kind: 'spiral' | 'diamond'; colors: [string, string] }

/** Capillas alrededor de la torre central: 4 grandes en las esquinas + 1 pequeña delante (como en la foto). */
const CHAPELS: { x: number; z: number; h: number; r: number; dome: DomePattern }[] = [
  { x: -2.7, z: -2.4, h: 4.4, r: 0.66, dome: { kind: 'spiral', colors: ['#2f5fc4', '#f2ece0'] } }, // azul y blanca
  { x: 2.7, z: -2.4, h: 4.2, r: 0.66, dome: { kind: 'diamond', colors: ['#c83a32', '#2f8a5a'] } }, // roja y verde
  { x: -2.5, z: -5.5, h: 4.8, r: 0.6, dome: { kind: 'spiral', colors: ['#2f8a5a', '#e0b23a'] } }, // verde y amarilla
  { x: 2.5, z: -5.5, h: 4.6, r: 0.6, dome: { kind: 'spiral', colors: ['#e0b23a', '#c83a32'] } }, // amarilla y roja
  { x: 0, z: -1.6, h: 2.6, r: 0.42, dome: { kind: 'diamond', colors: ['#3d9a5e', '#f0d37a'] } }, // la pequeña de delante
]

/** Canvas cuadrado → textura en sRGB que se repite (para dar la vuelta a torres y cúpulas). */
function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 4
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

/** Rombos (tablero girado 45°), como las cúpulas "de piña" y el tejado de la torre central. */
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

/** Fondo de ladrillo: color base + hiladas horizontales oscuras (para que no parezca plástico). */
function bricks(ctx: CanvasRenderingContext2D, size: number) {
  ctx.fillStyle = BRICK
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = BRICK_DARK
  for (let y = 0; y < size; y += 8) ctx.fillRect(0, y, size, 1)
}

/**
 * Cuerpo de torre: ladrillo, franja blanca arriba y abajo y UN arco alto por cara.
 * Se usa con repeat.x = 8 en un cilindro de 8 lados: un arco por cara, sin estirarse.
 */
function arcadeTexture() {
  return canvasTexture(128, (ctx) => {
    bricks(ctx, 128)
    ctx.fillStyle = WHITE_STONE
    ctx.fillRect(0, 0, 128, 8)
    ctx.fillRect(0, 120, 128, 8)
    ctx.strokeStyle = WHITE_STONE
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(36, 112)
    ctx.lineTo(36, 46)
    ctx.arc(64, 46, 28, Math.PI, 0)
    ctx.lineTo(92, 112)
    ctx.stroke()
  })
}

/** Kokóshnik: arco en forma de llama (punta arriba), blanco sobre ladrillo, uno por cara. */
function kokoshnikTexture() {
  return canvasTexture(128, (ctx) => {
    bricks(ctx, 128)
    ctx.fillStyle = WHITE_STONE
    ctx.beginPath()
    ctx.moveTo(10, 128)
    ctx.quadraticCurveTo(10, 50, 64, 12) // sube curvándose hasta la punta
    ctx.quadraticCurveTo(118, 50, 118, 128)
    ctx.closePath()
    ctx.fill()
    // interior de ladrillo: queda un arco blanco grueso con forma de llama
    ctx.fillStyle = BRICK
    ctx.beginPath()
    ctx.moveTo(28, 128)
    ctx.quadraticCurveTo(28, 64, 64, 36)
    ctx.quadraticCurveTo(100, 64, 100, 128)
    ctx.closePath()
    ctx.fill()
  })
}

const domeTexture = (d: DomePattern) => (d.kind === 'spiral' ? spiralTexture(d.colors) : diamondTexture(d.colors))

/** Material "iluminado con focos": la textura también brilla un poco (emissiveMap) para leerse de noche. */
function Lit({ map, glow = 0.25, metal = 0.05 }: { map: CanvasTexture; glow?: number; metal?: number }) {
  return <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={glow} roughness={0.6} metalness={metal} />
}

/** Oro que brilla de noche (sin mapa de entorno, un oro "metálico" se vería negro). */
const goldMat = <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.45} metalness={0.3} roughness={0.4} />

/** Cruz dorada (dos barras). */
function GoldCross({ y, s = 1 }: { y: number; s?: number }) {
  return (
    <group position={[0, y, 0]} scale={s}>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.05, 0.6, 0.05]} />
        {goldMat}
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[0.28, 0.045, 0.045]} />
        {goldMat}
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
        <Lit map={map} glow={0.4} metal={0.15} />
      </mesh>
      <GoldCross y={h - 0.05} s={Math.max(0.6, r / 0.55)} />
    </group>
  )
}

/** Cornisa blanca: un disco octogonal un poco más ancho que la torre. */
function Cornice({ y, r }: { y: number; r: number }) {
  return (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[r, r, 0.1, 8]} />
      {mat(WHITE_STONE)}
    </mesh>
  )
}

type ChapelTex = { arcade: CanvasTexture; kokoshnik: CanvasTexture; dome: CanvasTexture; neck: string }

/** Torre por pisos: cuerpo con arcos → cornisa → kokóshniks → cuello de color → cebolla. */
function Chapel({ h, r, tex }: { h: number; r: number; tex: ChapelTex }) {
  const body = h * 0.6
  const tier = h * 0.22
  const neck = h * 0.18
  return (
    <group>
      <mesh position={[0, body / 2, 0]}>
        <cylinderGeometry args={[r, r * 1.04, body, 8]} />
        <Lit map={tex.arcade} />
      </mesh>
      <Cornice y={body} r={r * 1.1} />
      <mesh position={[0, body + tier / 2, 0]}>
        <cylinderGeometry args={[r * 0.82, r * 0.88, tier, 8]} />
        <Lit map={tex.kokoshnik} />
      </mesh>
      <Cornice y={body + tier} r={r * 0.9} />
      {/* cuello: del color de la cúpula, más estrecho; la cebolla (1,4 × cuello) sobresale */}
      <mesh position={[0, body + tier + neck / 2, 0]}>
        <cylinderGeometry args={[r * 0.68, r * 0.72, neck, 16]} />
        <meshStandardMaterial color={tex.neck} emissive={tex.neck} emissiveIntensity={0.25} roughness={0.6} />
      </mesh>
      <OnionDome r={r * 0.72} y={body + tier + neck} map={tex.dome} />
    </group>
  )
}

function Moscow() {
  const tex = useMemo(() => {
    const arcade = arcadeTexture()
    arcade.repeat.set(8, 1) // 8 caras = 8 arcos
    const kokoshnik = kokoshnikTexture()
    kokoshnik.repeat.set(8, 1)
    const base = arcadeTexture()
    base.repeat.set(14, 1) // base larga: 14 arcos por lado
    const tent = diamondTexture([BRICK, WHITE_STONE], 8)
    tent.repeat.set(8, 4) // rombos pequeños en el tejado central
    return {
      arcade,
      kokoshnik,
      base,
      tent,
      gold: spiralTexture([GOLD, '#f0d37a']),
      domes: CHAPELS.map((c) => domeTexture(c.dome)),
    }
  }, [])
  useEffect(
    () => () => [tex.arcade, tex.kokoshnik, tex.base, tex.tent, tex.gold, ...tex.domes].forEach((t) => t.dispose()),
    [tex],
  )

  return (
    <group>
      {/* Base: galería con arcos, más pequeña que antes, con tejado verde oscuro (no una bandeja blanca) */}
      <mesh position={[0, 0.6, -3.9]}>
        <boxGeometry args={[8.2, 1.2, 5.2]} />
        <Lit map={tex.base} glow={0.18} />
      </mesh>
      <mesh position={[0, 1.25, -3.9]}>
        <boxGeometry args={[8.4, 0.1, 5.4]} />
        {mat(WHITE_STONE)}
      </mesh>
      <mesh position={[0, 1.42, -3.9]}>
        <boxGeometry args={[8.0, 0.24, 5.0]} />
        {mat(ROOF_GREEN)}
      </mesh>
      {/* Cuerpo central que une las torres: octógono ancho y bajo con kokóshniks */}
      <mesh position={[0, 1.54 + 0.6, -3.9]}>
        <cylinderGeometry args={[1.9, 2.0, 1.2, 8]} />
        <Lit map={tex.kokoshnik} glow={0.2} />
      </mesh>

      {/* Torre central: cuerpo con arcos + 3 escalones de kokóshniks + tejado en punta + remate dorado */}
      <group position={[0, 1.54, -3.9]}>
        <mesh position={[0, 1.2 + 1.4, 0]}>
          <cylinderGeometry args={[1.0, 1.05, 2.8, 8]} />
          <Lit map={tex.arcade} />
        </mesh>
        <Cornice y={4.0} r={1.12} />
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 4.2 + i * 0.4, 0]}>
            <cylinderGeometry args={[0.95 - i * 0.1, 1.0 - i * 0.1, 0.4, 8]} />
            <Lit map={tex.kokoshnik} />
          </mesh>
        ))}
        <mesh position={[0, 5.2 + 2.0, 0]}>
          <coneGeometry args={[0.78, 4.0, 8]} />
          <Lit map={tex.tent} glow={0.22} />
        </mesh>
        {/* pequeño tambor dorado + cebollita: el remate más alto de la catedral */}
        <mesh position={[0, 9.15, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 0.35, 8]} />
          {goldMat}
        </mesh>
        <OnionDome r={0.2} y={9.3} map={tex.gold} />
      </group>

      {/* Capillas alrededor, también sobre el tejado de la galería */}
      {CHAPELS.map((c, i) => (
        <group key={i} position={[c.x, 1.54, c.z]}>
          <Chapel
            h={c.h}
            r={c.r}
            tex={{ arcade: tex.arcade, kokoshnik: tex.kokoshnik, dome: tex.domes[i], neck: c.dome.colors[0] }}
          />
        </group>
      ))}

      {/* nieve */}
      <Sparkles count={120} scale={[18, 10, 12]} position={[0, 5, -1]} size={3} speed={0.35} color="#ffffff" opacity={0.8} />
    </group>
  )
}

/* ------------------------------ 02 · Banco ------------------------------ */

/*
 * Banco: inspirado en los edificios de banca neoclásicos de Moscú (fachada crema, planta baja
 * de piedra almohadillada, dos pisos de ventanas altas en arco, pórtico de columnas blancas y
 * verja de hierro). Sin letreros ni símbolos de ninguna institución real: solo la arquitectura.
 *
 * La fachada es UNA textura dibujada en <canvas> sobre un plano (ventanas, pilastras, cornisas):
 * muchísimo más detalle que modelarlo con cajas y con un solo draw call. Una segunda textura
 * (emissiveMap) es negra salvo las ventanas: de noche solo brillan ellas.
 */

const BANK_CREAM = '#e6d3a0'
const BANK_WHITE = '#f4efe4'
const BANK_WIN_DAY = '#3a3326' // cristal (mapa de color)
const BANK_WIN_LIT = '#ffcf85' // luz cálida de las ventanas (mapa emisivo)

/**
 * Dibuja una fachada de `bays` vanos en dos canvas: color y emisivo.
 * Proporciones en fracciones de la altura: planta baja 0–32 %, pisos altos 32–90 %, friso arriba.
 */
function facadeTextures(bays: number) {
  const W = 128 * bays
  const H = 360
  const color = document.createElement('canvas')
  const glow = document.createElement('canvas')
  color.width = glow.width = W
  color.height = glow.height = H
  const c = color.getContext('2d')!
  const g = glow.getContext('2d')!

  // Pared crema; en el mapa emisivo, casi negra (un poco de "foco" para que se lea de noche).
  c.fillStyle = BANK_CREAM
  c.fillRect(0, 0, W, H)
  g.fillStyle = '#1c170d'
  g.fillRect(0, 0, W, H)

  const groundTop = H * 0.68 // y donde acaba la planta baja (el canvas cuenta desde arriba)
  // Planta baja almohadillada: ranuras horizontales.
  c.fillStyle = '#c9b582'
  for (let y = groundTop + 14; y < H; y += 16) c.fillRect(0, y, W, 3)
  // Impostas y friso blancos.
  c.fillStyle = BANK_WHITE
  c.fillRect(0, groundTop - 8, W, 10)
  c.fillRect(0, 0, W, 26)

  // Ventana con su luz: rectángulo (planta baja) o arco (pisos altos).
  const windowPath = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, arched: boolean) => {
    ctx.beginPath()
    if (arched) {
      ctx.moveTo(x, y + h)
      ctx.lineTo(x, y + w / 2)
      ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0)
      ctx.lineTo(x + w, y + h)
    } else ctx.rect(x, y, w, h)
    ctx.closePath()
  }

  for (let b = 0; b < bays; b++) {
    const x0 = b * 128
    // Pilastras blancas entre vanos (pisos altos).
    c.fillStyle = BANK_WHITE
    c.fillRect(x0, 26, 12, groundTop - 34)
    c.fillRect(x0 + 116, 26, 12, groundTop - 34)
    // Pisos altos: ventana alta en arco con marco blanco.
    const wx = x0 + 40
    c.fillStyle = BANK_WHITE
    windowPath(c, wx - 6, 52, 60, 170, true)
    c.fill()
    c.fillStyle = BANK_WIN_DAY
    windowPath(c, wx, 58, 48, 160, true)
    c.fill()
    g.fillStyle = BANK_WIN_LIT
    windowPath(g, wx, 58, 48, 160, true)
    g.fill()
    // Travesaño y parteluz del cristal (líneas finas de carpintería).
    c.fillStyle = BANK_WHITE
    c.fillRect(wx + 22, 58, 4, 160)
    c.fillRect(wx, 150, 48, 4)
    g.fillStyle = '#000000'
    g.fillRect(wx + 22, 58, 4, 160)
    g.fillRect(wx, 150, 48, 4)
    // Planta baja: ventana rectangular.
    c.fillStyle = BANK_WIN_DAY
    windowPath(c, x0 + 44, groundTop + 26, 40, 60, false)
    c.fill()
    g.fillStyle = BANK_WIN_LIT
    windowPath(g, x0 + 44, groundTop + 26, 40, 60, false)
    g.fill()
  }

  const toTex = (cv: HTMLCanvasElement) => {
    const t = new CanvasTexture(cv)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  return { map: toTex(color), glow: toTex(glow) }
}

/** Fachada: plano con la textura de color y la emisiva (solo brillan las ventanas). */
function Facade({ tex, children, ...props }: { tex: { map: CanvasTexture; glow: CanvasTexture } } & ThreeElements['mesh']) {
  return (
    <mesh {...props}>
      {children}
      <meshStandardMaterial map={tex.map} emissiveMap={tex.glow} emissive="#ffffff" emissiveIntensity={1} roughness={0.85} />
    </mesh>
  )
}

/** Columnas del pórtico (x) y verja (barrotes cada 0.32 a lo largo del frente). */
const BANK_COLUMNS = [-1.65, -0.55, 0.55, 1.65]
const FENCE_X = Array.from({ length: 33 }, (_, i) => -5.2 + i * 0.325)

function Bank() {
  const tex = useMemo(() => ({ front: facadeTextures(9), side: facadeTextures(3) }), [])
  useEffect(
    () => () => [tex.front.map, tex.front.glow, tex.side.map, tex.side.glow].forEach((t) => t.dispose()),
    [tex],
  )
  const bars = useRef<InstancedMesh>(null)
  const tips = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!bars.current || !tips.current) return
    const dummy = new Object3D()
    FENCE_X.forEach((x, i) => {
      dummy.position.set(x, 0.75, 3.3)
      dummy.updateMatrix()
      bars.current!.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, 1.47, 3.3)
      dummy.updateMatrix()
      tips.current!.setMatrixAt(i, dummy.matrix)
    })
    for (const m of [bars.current, tips.current]) {
      m.instanceMatrix.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [])

  const white = mat(BANK_WHITE)
  return (
    <group position={[0, 0, -4]}>
      {/* Acera delante del banco */}
      <mesh position={[0, 0.05, 2.3]}>
        <boxGeometry args={[11, 0.1, 2.6]} />
        {mat('#5a5f70', { roughness: 0.95 })}
      </mesh>

      {/* Cuerpo principal (caja crema) + fachadas pintadas delante y en el lateral visible */}
      <mesh position={[0, 2.8, -1.2]}>
        <boxGeometry args={[9.9, 5.6, 3.9]} />
        {mat(BANK_CREAM)}
      </mesh>
      <Facade tex={tex.front} position={[0, 2.8, 0.91]}>
        <planeGeometry args={[10, 5.6]} />
      </Facade>
      <Facade tex={tex.side} position={[-5.01, 2.8, -1.1]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[4, 5.6]} />
      </Facade>
      {/* Cornisa blanca que vuela por encima de la fachada + tejado */}
      <mesh position={[0, 5.75, -1.1]}>
        <boxGeometry args={[10.4, 0.3, 4.4]} />
        {white}
      </mesh>
      <mesh position={[0, 6.05, -1.1]}>
        <boxGeometry args={[9.8, 0.3, 3.8]} />
        {mat('#7c8190')}
      </mesh>

      {/* Pórtico central: planta baja de piedra con puerta en arco iluminada */}
      <mesh position={[0, 0.95, 1.6]}>
        <boxGeometry args={[4.6, 1.9, 1.4]} />
        {mat('#d9c48c')}
      </mesh>
      <mesh position={[0, 0.85, 2.31]}>
        <planeGeometry args={[1.0, 1.4]} />
        <meshBasicMaterial color={[1.2, 0.85, 0.45]} toneMapped={false} />
      </mesh>
      {/* Escalones hacia la puerta */}
      {[0, 1].map((s) => (
        <mesh key={s} position={[0, 0.1 + s * 0.15, 2.65 - s * 0.25]}>
          <boxGeometry args={[2.2 - s * 0.3, 0.15, 0.5]} />
          {white}
        </mesh>
      ))}
      {/* Cuatro columnas blancas de dos pisos, con basa y capitel */}
      {BANK_COLUMNS.map((x) => (
        <group key={x} position={[x, 1.9, 2.0]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.5, 0.16, 0.5]} />
            {white}
          </mesh>
          <mesh position={[0, 1.7, 0]}>
            <cylinderGeometry args={[0.17, 0.2, 3.2, 16]} />
            {white}
          </mesh>
          <mesh position={[0, 3.36, 0]}>
            <boxGeometry args={[0.52, 0.18, 0.52]} />
            {white}
          </mesh>
        </group>
      ))}
      {/* Entablamento sobre las columnas y ático con un panel blanco liso */}
      <mesh position={[0, 5.55, 1.75]}>
        <boxGeometry args={[4.8, 0.45, 1.5]} />
        {white}
      </mesh>
      <mesh position={[0, 6.3, 1.55]}>
        <boxGeometry args={[4.2, 1.05, 1.1]} />
        {mat(BANK_CREAM)}
      </mesh>
      <mesh position={[0, 6.3, 2.11]}>
        <planeGeometry args={[3.2, 0.6]} />
        {white}
      </mesh>

      {/* Verja de hierro: barrotes negros con punta dorada (33 + 33 instancias = 2 draw calls) y 2 travesaños */}
      <instancedMesh ref={bars} args={[undefined, undefined, FENCE_X.length]}>
        <cylinderGeometry args={[0.025, 0.025, 1.4, 6]} />
        <meshStandardMaterial color="#14161d" metalness={0.6} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={tips} args={[undefined, undefined, FENCE_X.length]}>
        <coneGeometry args={[0.05, 0.16, 6]} />
        <meshStandardMaterial color="#d4a72c" emissive="#d4a72c" emissiveIntensity={0.4} />
      </instancedMesh>
      {[0.3, 1.25].map((y) => (
        <mesh key={y} position={[0, y, 3.3]}>
          <boxGeometry args={[10.5, 0.05, 0.05]} />
          <meshStandardMaterial color="#14161d" metalness={0.6} roughness={0.5} />
        </mesh>
      ))}

      {/* Balanza de la justicia (abogada en un banco): fija, apoyada en un pedestal sobre el ático.
          El ático acaba en y = 6.83; pedestal 6.83–7.13; el poste de la balanza mide 2.4 × 0.55 de
          escala = 1.32, así que su centro va a 7.13 + 0.66 = 7.79 para que toque el pedestal. */}
      <mesh position={[0, 6.98, 1.55]}>
        <boxGeometry args={[0.9, 0.3, 0.7]} />
        {white}
      </mesh>
      <group position={[0, 7.79, 1.55]} scale={0.55}>
        <Scales position={[0, 0, 0]} />
      </group>
    </group>
  )
}

function Scales({ position }: { position: [number, number, number] }) {
  const gold = <meshStandardMaterial color="#d4a72c" emissive="#d4a72c" emissiveIntensity={0.5} metalness={0.3} roughness={0.35} />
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

/*
 * PALMERA
 *  - Tronco: 9 tramos apilados a lo largo de una curva suave (x = curva · s²), cada uno algo
 *    más estrecho arriba que abajo y alternando dos marrones → los "anillos" del tronco.
 *  - Copa: hojas de verdad (ver props/palm.ts): 7 largas que caen y 4 cortas más erguidas,
 *    con un pequeño giro irregular para que no parezca un ventilador perfecto.
 *  - Cocos: 3 esferas bajo la copa.
 * Las hojas llevan un poco de emisivo verde: de noche, sin él, se veían casi negras.
 */
const PALM_H = 6.5
const PALM_SEGMENTS = 9
const FROND_GREENS = ['#3f9a63', '#2f7f52']
const LOWER_FRONDS = 7
const UPPER_FRONDS = 4

function Palm({ position, lean = 0.12 }: { position: [number, number, number]; lean?: number }) {
  const fronds = useMemo(() => ({ long: frondGeometry(3.2), short: frondGeometry(2.2) }), [])
  useEffect(() => () => (fronds.long.dispose(), fronds.short.dispose()), [fronds])

  // La curva del tronco va hacia el mismo lado que la inclinación (lean > 0 → hacia −x).
  const curve = -lean * 1.6 * PALM_H
  const trunk = Array.from({ length: PALM_SEGMENTS }, (_, k) => {
    const s = (k + 0.5) / PALM_SEGMENTS
    return {
      x: curve * s * s,
      y: s * PALM_H,
      tilt: -Math.atan((2 * curve * s) / PALM_H), // inclinación = pendiente de la curva
      r: 0.24 - 0.09 * s,
    }
  })
  const top: [number, number, number] = [curve, PALM_H, 0]

  return (
    <group position={position} rotation-z={lean * 0.4}>
      {trunk.map((t, k) => (
        <mesh key={k} position={[t.x, t.y, 0]} rotation-z={t.tilt}>
          <cylinderGeometry args={[t.r * 0.86, t.r, (PALM_H / PALM_SEGMENTS) * 1.08, 10]} />
          {mat(k % 2 ? '#6e5038' : '#5a412e', { roughness: 0.95 })}
        </mesh>
      ))}
      <group position={top}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos(i * 2.1) * 0.2, -0.25, Math.sin(i * 2.1) * 0.2]}>
            <sphereGeometry args={[0.15, 10, 8]} />
            {mat('#4a3424')}
          </mesh>
        ))}
        {Array.from({ length: LOWER_FRONDS + UPPER_FRONDS }, (_, i) => {
          const upper = i >= LOWER_FRONDS
          const n = upper ? UPPER_FRONDS : LOWER_FRONDS
          const k = upper ? i - LOWER_FRONDS : i
          // ángulo alrededor del tronco + un desorden fijo (seno) para que no sea simétrica
          const yaw = (k / n) * Math.PI * 2 + (upper ? 0.45 : 0) + Math.sin(i * 7.3) * 0.18
          const pitch = upper ? 0.45 : -0.05 + Math.sin(i * 3.1) * 0.1
          return (
            <group key={i} rotation={[0, yaw, pitch]}>
              <mesh geometry={upper ? fronds.short : fronds.long}>
                <meshStandardMaterial
                  color={FROND_GREENS[i % 2]}
                  emissive={FROND_GREENS[i % 2]}
                  emissiveIntensity={0.18}
                  roughness={0.8}
                  side={DoubleSide}
                />
              </mesh>
            </group>
          )
        })}
      </group>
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

/**
 * Código que se ve en la pantalla del bootcamp (texto real, no barras de colores).
 * Habla de la propia etapa: el stack que aprendió y la siguiente parada del viaje.
 */
const BOOTCAMP_CODE = [
  '// bootcamp.ts · ISDI Coders',
  "import { practice, build } from './coding'",
  '',
  "const stack = ['React', 'Node.js', 'TypeScript']",
  '',
  'async function learn(skill: string) {',
  '  const project = await practice(skill)',
  '  return build(project)',
  '}',
  '',
  'for (const skill of stack) {',
  '  await learn(skill)',
  '}',
  '',
  "export const nextStop = 'AI developer'",
]

/** Colores del editor (resaltado de sintaxis), con la paleta del portfolio. */
const SYNTAX = {
  text: '#d7dcef',
  keyword: '#ff7eb6',
  string: '#ffb547',
  func: '#6f8cff',
  comment: '#6b7390',
  punct: '#8d93a6',
  type: '#4fd1a5',
}
const KEYWORDS = new Set(['import', 'from', 'const', 'async', 'function', 'await', 'return', 'for', 'of', 'export'])
const TYPES = new Set(['string'])

/**
 * Resaltado de sintaxis mínimo: parte la línea en trozos (comentario, cadena, palabra,
 * espacio o símbolo) con una expresión regular y da a cada trozo su color.
 * Una palabra seguida de "(" es una llamada a función.
 */
function highlight(line: string): { text: string; color: string }[] {
  if (line.trimStart().startsWith('//')) return [{ text: line, color: SYNTAX.comment }]
  const tokens = line.match(/'[^']*'|\w+|\s+|[^\w\s]/g) ?? []
  return tokens.map((t, i) => {
    let color = SYNTAX.text
    if (t.startsWith("'")) color = SYNTAX.string
    else if (KEYWORDS.has(t)) color = SYNTAX.keyword
    else if (TYPES.has(t)) color = SYNTAX.type
    else if (/^\w+$/.test(t) && tokens[i + 1] === '(') color = SYNTAX.func
    else if (/^[^\w\s]$/.test(t)) color = SYNTAX.punct
    return { text: t, color }
  })
}

function codeTexture() {
  // Doble resolución que antes (1520×880) para que las letras se lean nítidas.
  const c = document.createElement('canvas')
  c.width = 1520
  c.height = 880
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#0a0f1c'
  ctx.fillRect(0, 0, c.width, c.height)

  // Barra superior del editor: tres puntos de ventana y la pestaña con el nombre del archivo.
  ctx.fillStyle = '#121a2e'
  ctx.fillRect(0, 0, c.width, 64)
  ;['#ff7eb6', '#ffb547', '#4fd1a5'].forEach((col, i) => {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(36 + i * 34, 32, 10, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = '#0a0f1c'
  ctx.fillRect(150, 12, 230, 52)
  ctx.font = '500 26px "JetBrains Mono", Consolas, monospace'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = SYNTAX.text
  ctx.fillText('bootcamp.ts', 172, 39)

  // Código con números de línea.
  const lineH = 50
  const top = 110
  ctx.font = '500 42px "JetBrains Mono", Consolas, monospace'
  BOOTCAMP_CODE.forEach((line, n) => {
    const y = top + n * lineH
    ctx.fillStyle = '#3a4360'
    ctx.textAlign = 'right'
    ctx.fillText(String(n + 1), 80, y)
    ctx.textAlign = 'left'
    let x = 120
    for (const { text, color } of highlight(line)) {
      ctx.fillStyle = color
      ctx.fillText(text, x, y)
      x += ctx.measureText(text).width
    }
  })
  // Cursor parpadeante "congelado" al final de la última línea.
  const last = BOOTCAMP_CODE[BOOTCAMP_CODE.length - 1]
  ctx.fillStyle = SYNTAX.type
  ctx.fillRect(120 + ctx.measureText(last).width + 6, top + (BOOTCAMP_CODE.length - 1) * lineH - 18, 16, 36)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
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
