import { useEffect, useMemo } from 'react'

// Nota: `lines` llega como array nuevo en cada render; usamos lines.join como clave
// del useMemo para no regenerar la textura si el texto no cambia.
import { CanvasTexture, SRGBColorSpace } from 'three'

type SignProps = {
  lines: string[]
  width?: number
  height?: number
  color?: string
  background?: string
  /** Multiplica el brillo: >1 hace que el bloom lo haga resplandecer. */
  glow?: number
  position?: [number, number, number]
  rotation?: [number, number, number]
}

/**
 * Cartel luminoso: el texto se dibuja en un <canvas> y se usa como textura.
 * Así no hace falta descargar ninguna fuente para texto 3D.
 * toneMapped={false} + color > 1 = el postprocesado Bloom lo hace brillar.
 */
export function Sign({
  lines,
  width = 6,
  height = 1.4,
  color = '#ffb547',
  background = '#0b1020',
  glow = 1.6,
  position,
  rotation,
}: SignProps) {
  const key = lines.join('\n')
  const texture = useMemo(() => {
    const lines = key.split('\n')
    const px = 128 // píxeles por unidad del mundo
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * px)
    canvas.height = Math.round(height * px)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.5
    ctx.lineWidth = 6
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20)
    ctx.globalAlpha = 1
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const lineH = canvas.height / (lines.length + 0.6)
    lines.forEach((line, i) => {
      const size = i === 0 ? lineH * 0.62 : lineH * 0.42
      ctx.font = `700 ${size}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`
      ctx.letterSpacing = `${size * 0.18}px`
      ctx.fillText(line.toUpperCase(), canvas.width / 2, lineH * (i + 0.8), canvas.width * 0.9)
    })
    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }, [key, width, height, color, background])

  useEffect(() => () => texture.dispose(), [texture])

  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} color={[glow, glow, glow]} toneMapped={false} />
    </mesh>
  )
}
