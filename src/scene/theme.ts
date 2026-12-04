/**
 * Colores de la escena 3D (los del HUD están en index.css).
 *
 * TODO el look "atardecer" vive aquí, en un solo sitio: si algún día el cielo cambia
 * durante el viaje (tarde dorada → hora azul), bastará con interpolar estos valores.
 */

/** Paleta del atardecer: cielo, sol y luces. */
export const SUNSET = {
  /** Degradado del cielo, de abajo arriba. También es el color de la niebla (horizon). */
  horizon: '#ffb36b',
  mid: '#b4668f',
  zenith: '#2a2458',
  /** Halo claro alrededor del sol, pegado al horizonte. */
  glow: '#ffc98a',
  /**
   * Disco del sol: valores > 1 a propósito. El Bloom solo hace resplandecer lo que supera
   * su umbral; el resto del cielo se queda por debajo (lo comprueba theme.test.ts).
   */
  sun: [3.0, 2.2, 1.4] as [number, number, number],
  /** Radio angular del disco, en radianes (~2°; el sol real mide 0.25°, en cine se exagera). */
  sunSize: 0.035,
  /** Luz direccional del sol: cálida, rasante. */
  sunLight: '#ffc07a',
  sunIntensity: 2.2,
  /** Luz hemisférica: cielo cálido arriba, rebote azulado del suelo (las "sombras azules"). */
  hemiSky: '#ffb089',
  hemiGround: '#3b3f73',
  hemiIntensity: 0.9,
}

/**
 * Dirección unitaria desde la escena HACIA el sol: oeste (−x, hacia donde va el tren) y
 * un poco al sur (+z), unos 13° sobre el horizonte. La comparten la luz direccional y el
 * disco pintado en la cúpula, así el sol que se ve es el que ilumina.
 * No más bajo: un plano horizontal recibe sin(elevación) de la luz; a 8° el mapa apenas
 * recibiría sol.
 */
export const SUN_DIR = normalize([-1, 0.25, 0.35])

/**
 * Dirección en la que se PINTA el disco del sol en la cúpula: mismo rumbo que la luz pero a
 * ~5° sobre el horizonte. Truco de cine: a 13° el disco quedaba fuera del encuadre (la cámara
 * mira hacia abajo), y una luz a 5° apenas tocaría el mapa. Nadie nota 8° de diferencia en
 * el sombreado; sí se nota un sol que no se ve.
 */
export const SUN_DISC_DIR = normalize([-1, 0.09, 0.35])

function normalize([x, y, z]: [number, number, number]): [number, number, number] {
  const len = Math.hypot(x, y, z)
  return [x / len, y / len, z / len]
}

export const THEME = {
  /** Fondo y niebla: el color del horizonte, para que el mapa se funda en el cielo. */
  sky: SUNSET.horizon,
  ground: '#0c1222',
  grid: '#1a2440',
  rail: '#8a93a8',
  sleeper: '#3a2f2a',
  lamp: '#ffb547',
  signal: '#ff5a4e',
}
