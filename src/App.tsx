import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { initialMode, is3dForced, type Mode } from './lib/capabilities'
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
  const forced3d = is3dForced()

  // Callbacks estables: si cambiaran en cada render, World se re-renderizaría (ver World.tsx).
  const onReady = useCallback(() => setReady(true), [])
  const onFallback = useCallback(() => {
    if (!forced3d) setMode('simple')
  }, [forced3d])
  // El 3D ni siquiera arranca (sin WebGL, etc.): a la versión simple, aunque se haya forzado.
  const onError = useCallback(() => setMode('simple'), [])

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
      <WorldBoundary onError={onError}>
        <Suspense fallback={null}>
          <World onFallback={onFallback} onReady={onReady} />
        </Suspense>
      </WorldBoundary>
      <Hud />
      <Loader done={ready} />
    </>
  )
}

/**
 * Si el 3D no puede ni arrancar (sin WebGL, GPU bloqueada por el navegador, chunk que no
 * carga…), React Three Fiber relanza el error en el render y este "error boundary" lo
 * recoge → avisamos a App para pasar a la versión simple.
 * Así no hace falta crear un contexto WebGL "de prueba" antes de decidir (costaba ~150 ms
 * en una GPU integrada): la prueba la hace el propio Canvas al crearse.
 * Los error boundaries solo existen como componentes de clase (también en React 19).
 */
class WorldBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('3D no disponible, pasamos a la versión simple:', error)
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
