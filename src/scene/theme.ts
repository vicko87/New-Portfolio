/**
 * Colores de la escena 3D (los del HUD están en index.css).
 *
 * TODO el look "noche clara" vive aquí, en un solo sitio: si algún día el cielo cambia
 * durante el viaje (anochecer → noche cerrada), bastará con interpolar estos valores.
 * Por qué una noche y no el atardecer que se construyó primero: Victoria lo vio en pantalla
 * y prefirió la opción "noche clara" de las maquetas (spec, "Cambio de dirección").
 */

/** Vector de longitud 1: así una dirección no arrastra ninguna "intensidad" escondida. */
function normalize([x, y, z]: [number, number, number]): [number, number, number] {
  const len = Math.hypot(x, y, z)
  return [x / len, y / len, z / len]
}

/** Paleta de la noche clara (luna llena): cielo, luna y luces. */
export const MOONLIT = {
  /** Degradado del cielo, de abajo arriba. También es el color de la niebla (horizon). */
  horizon: '#34436f',
  mid: '#1c2650',
  zenith: '#080c22',
  /** Halo azulado alrededor de la luna. */
  glow: '#8b9ccc',
  /**
   * Disco de la luna: valores > 1 a propósito. El Bloom solo hace resplandecer lo que supera
   * su umbral; el resto del cielo se queda por debajo (lo comprueba theme.test.ts).
   */
  moon: [1.7, 1.75, 1.9] as [number, number, number],
  /** Radio angular del disco, en radianes (~1.7°; la luna real mide 0.25°, en cine se exagera). */
  moonSize: 0.03,
  /**
   * Luz direccional de la luna: fría pero poco saturada. Un azul fuerte aquí se multiplica
   * por el azul del mapa y todo salía azul eléctrico (primera ronda de capturas).
   */
  moonLight: '#d6dcf2',
  moonIntensity: 1.5,
  /** Luz hemisférica: azul grisáceo del cielo arriba, azul noche del suelo abajo. */
  hemiSky: '#8a95c0',
  hemiGround: '#151a33',
  hemiIntensity: 0.9,
}

/**
 * Dirección unitaria desde la escena HACIA la luna (la luz): hacia el oeste (−x, adonde va el
 * tren) y 45° hacia la derecha del viajero (−z), a unos 28° sobre el horizonte.
 * Lateral y alta a propósito: una luz de frente deja el tren a contraluz (plano y oscuro);
 * de lado, cada cara recibe una luz distinta y el tren tiene volumen.
 */
export const MOON_DIR = normalize([-0.71, 0.53, -0.71])

/**
 * Dirección en la que se PINTA el disco de la luna en la cúpula: mismo lado que la luz, pero
 * más baja (~5°) y más cerca del rumbo (~11° a la derecha). Truco de cine, por dos motivos:
 *  - la cámara mira hacia abajo: una luna a 28° queda por encima del borde de la pantalla;
 *  - la cámara abarca ±37° en horizontal y de Moscú a París la vía va al oeste con ~11° de
 *    deriva a la izquierda: a 45° la luna nunca entraba en plano (medido con el rumbo real).
 *    A 15° entraba, pero en la salida (cámara más alta) quedaba bajo la esquina del HUD.
 * Nadie nota que el sombreado "viene" de más arriba y más de lado; sí se nota una luna que
 * no se ve. theme.test.ts fija los dos márgenes.
 */
export const MOON_DISC_DIR = normalize([-0.98, 0.0875, -0.19])

/**
 * Paleta del mapa pintado en el suelo: pizarra y azul noche, más claros que la noche original
 * para que se lea. Ciudades, puntos y ruta en cálido (crema y ámbar) para destacar sobre el azul.
 * theme.test.ts comprueba la regla "sin marrón": en tierra, mar y líneas el azul manda sobre el rojo.
 */
export const MAP = {
  land: '#2e3857',
  sea: '#0d1430',
  coast: '#7288c4',
  ripple: '#1c2749',
  grid: '#3b4770',
  border: '#5a6a9c',
  region: '#5b6a9a',
  seaLabel: '#3f5588',
  city: '#f1ecdc',
  dot: '#ffb547',
  route: '#ffb547',
}

export const THEME = {
  /** Fondo y niebla: el color del horizonte, para que el mapa se funda en el cielo. */
  sky: MOONLIT.horizon,
  ground: '#0c1222',
  grid: '#1a2440',
  rail: '#8a93a8',
  sleeper: '#3a2f2a',
  lamp: '#ffb547',
  signal: '#ff5a4e',
}

/**
 * Paleta del tren de alta velocidad. El cuerpo es blanco pero NO emisivo: lo que ve el bloom es
 * albedo × luz, y con la luna y la hemisférica actuales se queda lejos del umbral (0.85). Solo
 * brillan de verdad (color > 1, sin tone mapping) las ventanas, las luces de cola y la chispa.
 */
export const TRAIN = {
  body: '#dde2ec',
  roof: '#c6cdd9',
  /** Banda oscura de ventanas, con un brillo azul suave (emissive) como en la maqueta. */
  band: '#101a33',
  bandGlow: '#5f8dff',
  skirt: '#242a39',
  stripe: THEME.signal,
  window: [2.6, 2.2, 1.6] as [number, number, number],
  tail: [5, 0.6, 0.5] as [number, number, number],
  spark: [2, 3.5, 9] as [number, number, number],
}
