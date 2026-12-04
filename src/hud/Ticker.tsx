import { tickerText } from '../content'

/** Cinta de texto en bucle. El texto va duplicado para que la animación (-50 %) no tenga corte. */
export function Ticker() {
  const line = tickerText.join('  ·  ') + '  ·  '
  return (
    <div className="absolute inset-x-0 bottom-0 overflow-hidden border-t border-dim/20 py-2" aria-hidden>
      <div className="ticker-track hud-label flex w-max whitespace-pre">
        <span>{line.repeat(3)}</span>
        <span>{line.repeat(3)}</span>
      </div>
    </div>
  )
}
