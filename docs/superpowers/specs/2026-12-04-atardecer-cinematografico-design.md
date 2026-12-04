# Diseño: aire de cine, look "Atardecer"

Fecha: 2026-12-04 · Proyecto: portfolio 3D (tren Moscú → Barcelona) · Estado: pendiente de aprobación

## Intención y por qué

La escena actual es una noche cerrada: cielo plano `#070b16`, niebla del mismo color, luz ambiente
0.3 y una direccional azulada 0.5. Solo se ven las luces (faro, ventanas, farolas); el mapa y el
tren casi no se distinguen. Victoria lo resumió en "falta luz".

Objetivo: que el viaje parezca una película al atardecer. El sol acaba de ponerse por el oeste
(hacia donde viaja el tren), el cielo va del ámbar en el horizonte al índigo arriba, la luz es
cálida y rasante, las sombras son azuladas, el mapa se lee en tonos tierra y dorado, y las luces
encendidas (faro, ventanas, farolas, carteles, ciudades) siguen brillando con bloom. La cámara
va algo más baja y cercana y se balancea levemente como un vagón.

De las tres opciones de luz que vio en maqueta (noche clara, atardecer, día de invierno) eligió
**Atardecer**. De las tres formas de construirlo eligió, por mi recomendación, la **cúpula propia
con degradado** (ver Enfoques).

## Objetivos

- Mucha más luz: mapa, tren y estaciones claramente visibles en todo el recorrido.
- Look cinematográfico coherente: una dirección de luz clara, paleta cálido/frío (ámbar y dorado
  contra azules e índigo), horizonte que se funde en niebla cálida.
- Las luces emisivas siguen destacando con bloom (ventanas, faro, farolas, carteles, columnas de
  ciudad, borde del andén).
- Cámara más "de cine": más baja y cercana al tren, sube un poco al entrar en cada estación,
  balanceo sutil al rodar.
- Rendimiento igual que ahora: ~40 fps en Intel HD 630 a 1440×900, dpr 1–1.5 (medido con
  `D:\pw-tools\perf.mjs` con `GPU=1`), sin recompilaciones de shaders a mitad del viaje.
- Código comentado en español para que Victoria pueda defenderlo en una entrevista.

## No objetivos

- Cambio de hora durante el viaje (atardecer que se convierte en noche). Queda como posible
  ampliación futura; el diseño no debe impedirla (colores en un solo sitio).
- Grano de película y barras negras (letterbox). Se decidirán después, aparte.
- Mundo más rico (terreno, árboles, nieve de verdad) y pulido de la interfaz (tipografía,
  animaciones de entrada). Son los proyectos 2 y 3, se tratan por separado.
- Sombras proyectadas (shadow maps): caras en GPU y no hacen falta para el look.
- Tocar la versión simple (`StaticPortfolio`): solo hereda el nuevo color de fondo.

## Anti-objetivos (qué sería un fracaso aunque funcione)

- Que el bloom "incendie" el cielo: un halo blanco gigante o el horizonte entero resplandeciendo.
- Que el mapa deje de leerse (nombres de ciudades y mares) por el cambio de colores.
- Que la cámara maree: balanceo visible como tal, o saltos al entrar/salir de estaciones.
- Que los textos de los paneles pierdan contraste sobre el nuevo fondo.
- Que baje el rendimiento o aparezcan parones (recompilación de shaders) al hacer scroll.

## Restricciones (del código actual)

- `World.tsx`: `frameloop="never"` hasta que `Precompile` compila los shaders con
  `gl.compileAsync` al arrancar. Todo material nuevo (la cúpula) debe estar en la escena al montar
  para que se compile ahí.
- El número de luces no puede cambiar en tiempo de ejecución (recompilaría todos los shaders).
  Hoy hay: 1 ambiental, 1 direccional, 6 puntuales (estaciones), 1 foco (tren). Sustituir la
  ambiental por una hemisférica se hace en el código, no en runtime, y es correcto.
- Niebla: `fog(THEME.sky, 45, 175)`; el culling de estaciones usa `CULL_DISTANCE = 190`
  (`Stations.tsx`), que presupone que a 175 ya no se ve nada. Si cambia la distancia de la
  niebla hay que mover `CULL_DISTANCE` a la par.
- Postprocesado: `Bloom luminanceThreshold 0.85, intensity 1.2` + `Vignette`, búfer de 8 bits
  (`UnsignedByteType`) por un bug de NaN; no cambiar el tipo de búfer.
- Coordenadas: x = este (+) / oeste (−); z = sur (+) / norte (−). El tren sale de Moscú hacia el
  oeste (−x); en Lyon gira al sureste y el tramo final Barcelona → Vilassar va hacia el este (+x).
- Cámara (`CameraRig.tsx`): `CAM_BACK 18, CAM_HEIGHT 10, CAM_RIGHT 3, LOOK_AHEAD 22`, FOV 50→62
  con la velocidad, suavizado con `easing.damp3`. `nearestStop()` ya da `stop` y `atStation`.
- Mapa (`MapGround.tsx`): textura canvas 2048 px pintada con la paleta `C`, material con
  `emissiveMap` = el propio mapa y `emissiveIntensity 0.6` (para que se lea de noche).
- Interfaz: Tailwind 4 con `--color-night #070b16`, `--color-ink #ece6d8`, `--color-dim #8d93a6`,
  `--color-lamp`, `--color-signal` en `index.css`; los paneles usan `bg-night/70`, el loader
  `bg-night`, el botón fijo `bg-night/80`.
- dpr 1–1.5, sin antialias, reglas para reclutadores intactas (botón fijo, fallback, sonido off).

## Enfoques considerados

1. **Cielo físico de drei (`<Sky>`)**: simulación atmosférica (Preetham) a la que se le da la
   posición del sol. Rápido de montar y realista. En contra: paleta "fotográfica" difícil de
   llevar al ámbar-violeta elegido, shader por píxel de los pesados para la Intel, y la niebla hay
   que casarla a mano igualmente.
2. **Cúpula propia con degradado** — **elegido**. Esfera grande vista desde dentro con un shader
   corto: tres colores por altura (ámbar en el horizonte, rosa-violeta a media altura, índigo
   arriba), más claro hacia el sol, y un disco de sol que hace bloom. La niebla toma el color del
   horizonte. Control total del color, un solo draw call, lo más barato, y reproduce la maqueta.
3. **Atardecer que avanza**: como 2 pero los colores cambian con el progreso del viaje. Más
   narrativo, pero el final vuelve a quedar oscuro (lo contrario de "falta luz") y exige mucho
   ajuste. Descartado por ahora; posible ampliación.

## Lo decidido

### 1. Cielo: cúpula con degradado (componente nuevo `src/scene/props/SkyDome.tsx`)

- `sphereGeometry` de radio ~1200 (la cámara tiene `far 1500`), `side: BackSide`,
  `depthWrite: false`, `fog: false`, `renderOrder -1` para que se pinte antes que estrellas y
  luna. Sigue a la cámara cada frame (copia `camera.position`) para que el horizonte no se mueva
  al viajar.
- `ShaderMaterial` con uniforms: `horizon` (ámbar), `mid` (rosa-violeta), `zenith` (índigo),
  `sunDir` (vector unitario), `sunColor`, `sunSize`. Fragment: mezcla por `dir.y` (horizonte →
  medio → cénit), aclara hacia el sol (`pow(max(dot(dir, sunDir),0), k)`), y pinta el disco de sol
  con borde suave. Los colores del degradado deben quedar **por debajo del umbral de bloom**
  (luminancia < ~0.8); solo el disco de sol supera 1.0 (el bloom lo hace resplandecer).
- Colores iniciales (el builder los afina mirando el render): horizonte `#ffb36b`, medio
  `#b4668f`, cénit `#2a2458`; sol `[3.0, 2.2, 1.4]`.
- Por debajo del horizonte la cúpula es exactamente del color `horizon` (igual que la niebla).
- Todos los colores del look viven en `theme.ts` (ampliado), en un solo sitio, para que una
  futura versión "que avanza" solo tenga que interpolarlos.
- Color real en pantalla: `EffectComposer` desactiva el tone mapping del renderer mientras
  está activo, y three aplica la niebla con su color sin tonemapear ni iluminar. Por eso el
  shader de la cúpula **no** tonemapea y termina con `#include <colorspace_fragment>`: así el
  hex del horizonte sale igual en el cielo y en la niebla, y también con `?fx=0`.

### 1b. Suelo base bajo el mapa

Hoy mar, niebla y vacío son el mismo azul noche y el borde del mapa es invisible. Con niebla
ámbar, el borde del plano se vería donde está a menos de 175 unidades (al salir de Moscú la
cámara arranca a ~14 unidades del borde este; en Perpiñán → Barcelona a ~96 del oeste). Se añade
un plano grande (6000 × 6000, `y = -0.06`) del color de la tierra del mapa (`C.land`), con el
mismo material estándar, debajo del mapa: la niebla lo funde en el horizonte y el mapa parece
continuar. Es un draw call más (presupuesto total: +2 incluyendo la cúpula). No es "terreno"
(sin relieve); eso sigue siendo del proyecto 2.

### 2. Luz

- Sol: `directionalLight` cálida (`#ffc07a`, intensidad ~2.2) baja por el oeste-suroeste,
  elevación 12–15°. Dirección desde la escena hacia el sol: `(-1, 0.25, 0.35)` normalizada
  (~13°). No más bajo: un plano horizontal recibe `sin(elevación)` de la luz; a 8° el mapa
  recibiría menos sol que la direccional actual, a 13° recibe ~0.5, como hoy, y además la
  hemisférica. El disco del sol en la cúpula usa la **misma** dirección (una constante
  compartida en `theme.ts`). Resultado: en el tramo Moscú → Berlín el sol está delante-izquierda
  del tren (contraluz que lo recorta); en el tramo final va detrás (estaciones de Barcelona y
  Vilassar iluminadas de frente, el panel final luce).
- Luz de cielo: `hemisphereLight` (cielo `#ffb089` cálido, suelo `#3b3f73` azulado, intensidad
  ~0.9) **en lugar de** la `ambientLight`. Da las "sombras azules" sin coste extra.
- Se mantienen las 6 luces puntuales de estación y el foco del tren (mismo número total de
  luces: 8). Si al verlo sobran (de día las farolas no iluminan nada apreciable), bajar su
  intensidad, no quitarlas.
- Niebla: mismo color que `horizon`, distancias **45 / 175 sin cambiar** (culling intacto).

### 3. Estrellas, luna, partículas

- `Stars`: bajar a ~1500 y dejar que se vean solo arriba (sobre el índigo); el builder decide si
  conservarlas o quitarlas si no aportan.
- Luna: conservarla pálida y pequeña al este (opuesta al sol), color ~`[1.4, 1.35, 1.2]`
  (menos brillo que ahora). Opcional: quitarla si compite con el sol.
- `Sparkles` ámbar sobre el mapa: conservar, opacidad 0.5 → ~0.35 (polvo en luz dorada).

### 4. Mapa (`MapGround.tsx`)

- Paleta `C` repintada en tonos tierra/dorado, por ejemplo: tierra `#6a5438`, mar `#1b3344`,
  costa `#d4b27a`, ondas `#2a4a5e`, cuadrícula `#7a6245` (muy tenue), fronteras `#9a7f58`,
  regiones `#a98a5c`, mares (texto) `#5f8aa0`, ciudades `#f6e9cc`, punto/ruta `#ffb547`.
- `emissiveIntensity 0.6 → ~0.4`: que la forma la dé el sol y la hemisférica, no el autobrillo
  (0.4 y no menos porque el sol bajo apenas toca un plano horizontal; ver §2).
- Comprobar legibilidad de nombres a la distancia habitual (captura desde Minsk).

### 5. Materiales existentes

- Sin cambios obligatorios. Los andenes `#1a2136` y postes `#3a4360` quedan como sombra azulada,
  coherente con el look. Si los andenes se ven negros, aclararlos a ~`#2a3049`.
- `Vignette`: `darkness 0.7 → ~0.55`, para no robar la luz ganada. `Bloom` se mantiene
  (umbral 0.85) salvo que el cielo lo dispare; entonces subir el umbral a 0.9, no bajar el sol.

### 6. Cámara (`CameraRig.tsx`)

- Más baja y cercana: `CAM_HEIGHT 10 → 7.5`, `CAM_BACK 18 → 15`, `CAM_RIGHT 3 → 3.5`,
  `LOOK_AHEAD` igual (22).
- Al llegar a una estación (`atStation` de `nearestStop`), el objetivo de cámara sube ~+3 en
  altura y se retrasa ~+3 para que entren andén y escena; `easing.damp3` ya suaviza la
  transición (sin saltos). `atStation` es verdadero a menos de 22 unidades de la estación (o
  el 35 % de un tramo corto), es decir, casi todo el tiempo en los tramos cortos de Moscú y
  Barcelona: es intencionado, porque es exactamente cuando el panel de texto está abierto y
  conviene ver la estación entera. La cámara baja y cercana es la del viaje largo.
- Balanceo de vagón, proporcional a la velocidad (0 parado, máximo a ~80 km/h del HUD):
  oscilación vertical ±0.06, lateral ±0.10 y giro (roll) ±0.3°, con dos frecuencias distintas
  (p. ej. 1.7 Hz y 0.9 Hz) para que no sea un vaivén mecánico. Debe sentirse, no verse.
- FOV 50 → 62 con la velocidad: se mantiene.

### 7. Interfaz (`index.css`)

- `--color-night: #070b16 → #14101f` (índigo-ciruela oscuro, a juego con el cénit).
- `--color-dim: #8d93a6 → #9d95a9` (gris cálido).
- `ink`, `lamp`, `signal` sin cambios. Contraste de texto sobre `bg-night/70` ≥ 4.5:1.
- El velo oscuro del HUD (`Hud.tsx`: degradado `from-night/90 via-night/50` que cubre el 45 %
  inferior de la pantalla, justo donde están el tren y el mapa cercano) se reduce a un 28 %
  inferior con `from-night/60 via-night/25`. Parte del "falta luz" era este velo, no la
  escena. Si los instrumentos de abajo dejan de leerse, se les añade `text-shadow`.
- Nada más de la interfaz se toca en este proyecto.

### 8. Verificación

- Capturas antes/después en Moscú, Minsk y final con `D:\pw-tools\shots.mjs` (GPU real):
  mapa, tren y estaciones visibles; luces con bloom; sol visible delante en el tramo inicial.
- `perf.mjs` con `GPU=1`: fps medio dentro de ±10 % del actual (~40), draw calls +2 (cúpula y suelo base),
  texturas sin aumento, sin recompilaciones de shaders tras el arranque (`shader-test.mjs`).
- `console-check.mjs` sin errores. `npm run build` y `tsc` limpios.
- Revisión visual de Victoria en su navegador antes de dar por cerrado.

## Decisiones tras la revisión del builder (mis llamadas, 2026-12-04)

Un revisor leyó el documento como si tuviera que construirlo sin preguntar. Sus cinco dudas y
lo que decidí:

1. **Velo del HUD** que oscurece el 45 % inferior: se reduce (§7). Era causa directa del
   "falta luz".
2. **La maqueta aprobada** eran filtros CSS sobre capturas reales, en la pestaña del visual
   companion, no un render. Los hex del documento son entradas al shader que se afinan a ojo
   con capturas en GPU real; Victoria da el visto bueno final. Como el composer desactiva el
   tone mapping, los hex salen casi tal cual en pantalla (§1).
3. **Elevación del sol** 8° → 13° para que el mapa reciba sol, y emisivo del mapa a 0.4 (§2, §4).
4. **Subida de cámara ligada a `atStation`**: intencionado, coincide con el panel abierto (§6).
5. **Borde del mapa visible con niebla ámbar**: suelo base del color de la tierra (§1b).

## Lo que queda al builder

- Valores exactos de colores, intensidades, exponente del halo del sol, tamaño del disco,
  amplitudes del balanceo: parten de los propuestos y se afinan mirando capturas con GPU real.
- Si conservar o no estrellas y luna.
- Estructura interna del shader de la cúpula y dónde viven las constantes compartidas
  (`theme.ts` es la propuesta).
- Orden de los pasos y cómo medir cada uno.

## Cambio de dirección (2026-12-04, tras ver el resultado en pantalla)

Victoria vio la comparativa antes/después del atardecer y no le gustó: ni el color general ni
el mapa marrón ("no de color este marrón"). Pidió pasar a la opción **1 · Noche clara** de la
maqueta de luz ("cambiar por 1 no por 2"): la misma noche de antes pero con luna llena, el
doble de luz, niebla azul clara en vez de negra. Se mantiene TODO lo construido (cúpula, luces
fijas, cámara, velos del HUD, tests) y cambia solo la paleta y la fuente de luz:

- **Cielo (§1):** azul grisáceo claro en el horizonte → azul → azul noche en el cénit. El disco
  pintado en la cúpula pasa a ser la **luna** (grande, baja, con halo) y desaparece la esfera
  "luna" suelta de `World.tsx`: la cúpula la pinta (un draw call menos). Las estrellas suben a
  2500 (ahora sí se ven; siguen siendo un solo draw call).
- **Luz (§2):** la direccional es luz de luna, fría, **lateral** (unos 45° a la derecha del rumbo)
  y más alta (~28°) para dar volumen al tren; el disco se pinta a ~6° con el mismo truco de cine
  que tenía el sol (`MOON_DISC_DIR`, mismo rumbo que `MOON_DIR`). Hemisférica azul arriba y azul
  noche abajo, algo más intensa. Niebla = color del horizonte, azul claro, nunca negra.
- **Mapa (§4):** paleta fría (pizarra y azul noche), más clara que la original para que se lea;
  los nombres de ciudad, los puntos y la ruta siguen cálidos (crema y ámbar) para destacar sobre
  el azul. La paleta se muda a `theme.ts` (`MAP`) para poder testearla: un test exige que en
  tierra, mar y líneas el canal azul sea ≥ el rojo. Esa es la regla "sin marrón".
- **Interfaz (§7):** paneles de vuelta al azul noche (`--color-night #0b0f1e`, `--color-dim
  #97a0b8`), al 85 % y con los dos velos. Los textos ya funcionaban sobre fondo oscuro (lo decía
  la maqueta de la opción 1); el test de contraste se recalcula sobre el nuevo horizonte y halo.
- **Sin cambios:** cámara (§6), viñeta 0.55, partículas, número de luces, niebla 45/175, cuerpo
  del tren y andén aclarados.
- **Verificación:** los criterios de §8; capturas en Moscú, Minsk, Barcelona y final; comparativa
  antes (main) / después para que Victoria la revise.
