import { useState } from 'react'

/** Sonido apagado por defecto. TODO paso 4: conectar el audio ambiente (traqueteo del tren). */
export function SoundToggle() {
  const [on, setOn] = useState(false)
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setOn((v) => !v)}
      className="hud-label pointer-events-auto hover:text-ink focus-visible:outline focus-visible:outline-lamp"
    >
      Sound {on ? 'on' : 'off'}
    </button>
  )
}
