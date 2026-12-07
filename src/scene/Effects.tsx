import { Bloom, EffectComposer, SMAA, Vignette } from '@react-three/postprocessing'
import { UnsignedByteType } from 'three'

/**
 * Postprocesado (se aplica a la imagen ya renderizada):
 *  - Bloom: hace resplandecer lo más brillante (faros, neones, ventanas, farolas).
 *  - Vignette: oscurece las esquinas y centra la mirada.
 *
 * frameBufferType = UnsignedByteType (8 bits por canal, no HDR) a propósito:
 * con el búfer HDR por defecto, algunos píxeles del tren llegaban a valores infinitos/NaN
 * y el desenfoque del bloom los esparcía por TODA la pantalla → pantalla negra
 * intermitente. En 8 bits esos valores no pueden existir. Lo encontramos probando
 * efecto a efecto y ocultando objetos de la escena uno a uno.
 *
 * Cuesta GPU: si al arrancar el 3D va muy lento, se pasa a la versión simple (PerfGuard en World.tsx).
 */
/** ?fx=0 desactiva el postprocesado (útil para depurar o comparar rendimiento). */
export const postprocessingEnabled = () => new URLSearchParams(window.location.search).get('fx') !== '0'

export function Effects() {
  if (!postprocessingEnabled()) return null
  return (
    <EffectComposer multisampling={0} frameBufferType={UnsignedByteType}>
      <Bloom luminanceThreshold={0.85} luminanceSmoothing={0.15} intensity={1.2} />
      {/* Viñeta más suave que antes (0.7): la noche clara gana luz y no queremos robársela. */}
      <Vignette offset={0.25} darkness={0.55} />
      {/*
        SMAA = suavizado de bordes ("antialiasing") como filtro de imagen: busca bordes en la
        imagen final y los difumina un poco. Sin él, las aristas (andén, verja, cornisas) salen
        en "dientes de sierra", porque el canvas va con antialias: false y multisampling 0.
        Es mucho más barato que MSAA (que renderiza varias muestras por píxel): importa en
        portátiles con gráfica integrada.
      */}
      <SMAA />
    </EffectComposer>
  )
}
