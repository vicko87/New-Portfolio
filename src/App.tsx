import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { initialMode, type Mode } from './lib/capabilities'
import { Hud } from './hud/Hud'
import { Loader } from './hud/Loader'
import { StaticPortfolio } from './fallback/StaticPortfolio'
import { RecruiterCta } from './hud/RecruiterCta'

/**
 * El mundo 3D (three + R3F + drei + postprocessing, cientos de KB) se carga con lazy():
 * Vite lo separa en otro chunk, así el HTML, el loader y el botón para reclutadores
 * aparecen al instante y el 3D llega después.
 */
const World = lazy(() => import('./scene/World'))

export default function App() {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [ready, setReady] = useState(false)
  // Con ?view=3d el usuario ha pedido el 3D explícitamente: no lo quitamos aunque vaya lento.
  const forced3d = new URLSearchParams(window.location.search).get('view') === '3d'

  // Callbacks estables: si cambiaran en cada render, World se re-renderizaría (ver World.tsx).
  const onReady = useCallback(() => setReady(true), [])
  const onFallback = useCallback(() => {
    if (!forced3d) setMode('simple')
  }, [forced3d])

  useEffect(() => {
    document.documentElement.classList.toggle('mode-three', mode === 'three')
  }, [mode])

  if (mode === 'simple') {
    return (
      <>
        <RecruiterCta mode="simple" />
        <StaticPortfolio />
      </>
    )
  }

  return (
    <>
      {/* Primer elemento enfocable: atajo para teclado / lectores de pantalla. */}
      <a
        href="?view=simple"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-lamp focus:px-3 focus:py-2 focus:text-night"
      >
        Skip to simple version
      </a>
      <RecruiterCta mode="three" />
      <Suspense fallback={null}>
        <World onFallback={onFallback} onReady={onReady} />
      </Suspense>
      <Hud />
      <Loader done={ready} />
    </>
  )
}
