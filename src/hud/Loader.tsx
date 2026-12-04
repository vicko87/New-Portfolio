import { useEffect, useRef, useState } from 'react'

const CHAPTERS = [
  'Chapter 00 · Boarding',
  'Chapter 01 · Leaving Moscow',
  'Chapter 02 · Crossing Europe',
  'Chapter 03 · Arriving in Barcelona',
]

/**
 * Pantalla de carga con contador 00 → 100.
 * No usamos useProgress de drei a propósito: importarlo metería drei en el bundle inicial.
 * El contador avanza solo hasta 90 mientras carga el chunk 3D, y salta a 100 cuando el
 * mundo avisa de que ya ha pintado (`done`). Luego se desvanece y se desmonta.
 */
export function Loader({ done }: { done: boolean }) {
  const [count, setCount] = useState(0)
  const [gone, setGone] = useState(false)
  const value = useRef(0)

  useEffect(() => {
    let raf = 0
    const tick = () => {
      const target = done ? 100 : 90
      // se acerca al objetivo un % cada frame: rápido al principio, lento al final
      value.current += (target - value.current) * (done ? 0.12 : 0.025)
      if (done && target - value.current < 0.5) value.current = 100
      setCount(Math.floor(value.current))
      if (value.current < 100) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [done])

  const finished = count >= 100
  useEffect(() => {
    if (!finished) return
    const t = setTimeout(() => setGone(true), 900)
    return () => clearTimeout(t)
  }, [finished])

  if (gone) return null
  const chapter = CHAPTERS[Math.min(CHAPTERS.length - 1, Math.floor((count / 100) * CHAPTERS.length))]

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={finished ? 'Loaded' : `Loading ${count}%`}
      className={`fixed inset-0 z-45 flex flex-col justify-between bg-night p-6 transition-opacity duration-700 sm:p-10 ${
        finished ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <p className="hud-label">Victoria Kolomytseva · Full Stack Developer</p>
      <div>
        <p className="hud-label text-lamp!">{chapter}</p>
        <p className="hud-value mt-2 text-[22vw] font-semibold leading-none tracking-tighter text-ink sm:text-[16vw]">
          {String(count).padStart(2, '0')}
        </p>
        <div className="mt-4 h-px w-full bg-dim/30">
          <div className="h-px origin-left bg-lamp" style={{ transform: `scaleX(${count / 100})` }} />
        </div>
        <p className="hud-label mt-3">Moscow → Barcelona · 3,000 km</p>
      </div>
    </div>
  )
}
