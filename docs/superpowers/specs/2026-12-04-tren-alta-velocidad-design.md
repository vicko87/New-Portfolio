# Diseño: tren moderno de alta velocidad

Fecha: 2026-12-04. Rama: `atardecer` (encima de la noche clara). Decidido en conversación con
Victoria: pidió "haz más chulo el tren", quiso ver opciones, y eligió la **3 · moderno tipo AVE**
entre tres pruebas desechables fotografiadas con la cámara real (`trenes.html` del companion),
y pidió expresamente **luz en las ventanas** (la prueba solo tenía la banda azul brillante).

## Intención y por qué

El tren es el protagonista del viaje y hoy son tres cajas azules que, vistas desde atrás y
desde arriba (la cámara va siempre ahí), parecen bloques oscuros con ventanas. Victoria quiere
un tren que se vea bonito y moderno. El look elegido pega con el final del viaje ("AI developer")
y, sobre el azul de la noche, el blanco destaca sin tocar la luz ni la paleta.

## Objetivos

- Un tren blanco, largo y bajo, con banda azul de ventanas iluminada, franja roja, faldones
  oscuros, morro afilado y suave, pantógrafo con chispa.
- Que luzca **desde atrás**, que es donde está la cámara: el último coche es una cabeza tractora
  espejada (morro hacia atrás) con luces rojas de cola. Así la silueta más visible es la bonita.
- Mismo rendimiento de siempre: luces fijas (8), sin recompilar shaders, fps dentro del ±10 %.
- Código que Victoria pueda explicar: la geometría del morro sale de una función pequeña y
  comentada, con tests.

## No objetivos

- Catenaria, ruedas que giran (van tapadas por los faldones), vagones de más de tres.
- Cambiar la cámara. La cámara "de catálogo" de la prueba se retira con la prueba.
- Modelos externos (.glb): todo sigue siendo procedural, 0 KB de descarga.

## Anti-objetivos

- Un morro que sea un cono pegado a una caja (lo que se vio en la prueba).
- Un tren tan claro que el bloom lo encienda entero. El cuerpo NO es emisivo: lo que llega al
  bloom es albedo × luz, y con la luna y la hemisférica actuales un blanco `#dde2ec` (luminancia
  sRGB ≈ 0.88) queda en ≈ 0.6 en el techo, lejos del umbral 0.85; la prueba con `#dfe4ee` lo
  confirmó en pantalla. Regla: luminancia del cuerpo ≤ 0.9 y sin `emissive`. Solo brillan
  ventanas, faro, chispa y cola (colores > 1). Cerca de las farolas de las estaciones el techo
  puede encenderse un poco: aceptable, se comprueba en la captura de Barcelona.

## Restricciones (del código actual)

- `Train.tsx` coloca cada vagón en su punto de la vía (`frameAt`) y lo orienta con `lookAt`:
  +Z es "hacia delante" en el sistema local de cada vagón. Se mantiene.
- Vía: ruedas a x = ±0.75, carril en y ≈ 0. Ancho máximo del cuerpo 1.9.
- 8 luces fijas en la escena. El tren aporta ya el foco del faro (spotLight) y no puede añadir
  más: la chispa del pantógrafo y las colas son esferas con color > 1 (bloom), no luces.
- Precompile compila todo al arrancar: materiales nuevos sí, pero sin cambiar luces en caliente.
- `useInstances` (InstancedMesh) para piezas repetidas: ventanas, ruedas.

## Enfoques considerados

1. **Cajas + cono (la prueba).** Rápido, pero el morro se ve tosco. Descartado.
2. **`RoundedBox` de drei + morro torneado (`LatheGeometry`) escalado.** Fácil, pero la sección
   de la caja redondeada y la del morro (elipse) no casan: se nota un escalón en la unión.
3. **Un generador propio de "casco": sección superelíptica extruida con estrechamiento.** Una
   función devuelve un `BufferGeometry` a partir de una malla paramétrica: la sección es una
   superelipse (rectángulo redondeado), constante en los coches y que se estrecha hacia la punta
   en el morro. Misma sección en todo el tren = unión perfecta, y es el único trozo "no obvio",
   aislado y testeable. **Elegido.**

## Lo decidido

### 1. Geometría: `src/scene/props/trainShell.ts` (nuevo, puro)

- `superellipse(theta, w, h, n = 4)` → `[x, y]`: punto de la sección (rectángulo redondeado de
  semiancho `w` y semialto `h`).
- `shellGeometry({ length, width, height, nose = 0, tip = 0.12, rings = 24, around = 32 })` →
  `BufferGeometry` centrada en el origen a lo largo de Z, suelo del casco en y = 0 (el que la usa
  la sube con `position`). Si `nose > 0`, los últimos `nose` de longitud (hacia +Z) se estrechan
  con un perfil suave (seno) desde la sección completa hasta `tip` (semiancho de la punta);
  además baja el "techo" del morro para que la punta quede a media altura. Normales calculadas
  (`computeVertexNormals`). Cerrada por detrás con una tapa plana; la punta se cierra sola.
- Tests (`trainShell.test.ts`): la superelipse pasa por (w,0) y (0,h) y es simétrica; la
  geometría tiene `(rings+1)·(around+1)` vértices más la tapa; la caja envolvente respeta ancho,
  alto y largo; con `nose` la sección en la punta es ≤ `tip` y sin `nose` es constante.

### 2. Composición del tren (`Train.tsx`)

Tres vagones, pivote en el centro de cada uno, distancias desde el pivote de cabeza:

| vagón | componente | largo | `back` |
|---|---|---|---|
| cabeza tractora | `PowerCar` (morro hacia +Z) | 6.0 (3.6 cuerpo + 2.4 morro) | 0 |
| coche | `Coach` | 5.2 | 5.95 |
| cola tractora | `PowerCar` espejada (`rotation-y = π`) | 6.0 | 11.9 |

Sección: ancho 1.9, alto 1.5, suelo del casco en y = 0.55 (faldón debajo). Techo plano gris claro
con dos "cajas de equipos" bajas. Fuelle negro de 0.3 entre vagones (en los extremos de `Coach`).

### 3. Piezas de cada vagón

- **Casco** blanco (`TRAIN.body`), `metalness 0.35`, `roughness 0.35`.
- **Banda de ventanas**: caja oscura `TRAIN.band` a lo largo del casco (y 1.25–1.75), con
  `emissive` azul suave (0.3) como en la prueba, y DENTRO ventanas instanciadas encendidas
  (cálidas, color > 1) cada 0.8; en la cabeza, dos ventanas y el parabrisas.
- **Franja roja** `THEME.signal` bajo la banda (emissive 0.3) y **faldón** `TRAIN.skirt` que
  tapa los bogies (ruedas instanciadas por debajo, sin girar).
- **Parabrisas** oscuro inclinado con brillo frío, igual que ahora.
- **Faro** (esfera > 1 + cono aditivo + spotLight actual) en la punta de la cabeza. En la cola,
  en su lugar, **dos luces rojas** (esferas `[5, 0.6, 0.5]`) y sin cono ni spotLight.
- **Pantógrafo** en el techo de la cabeza: dos brazos finos en zigzag y una barra, grises
  metálicos; **chispa**: esfera `[2, 3.5, 9]` que parpadea (escala y visibilidad según
  `sparkScale(t)`, función pura testeable, entre 0.3 y 1.3, apagada ~20 % del tiempo).
- Nada de luces nuevas.

### 4. Colores (`theme.ts`, `TRAIN`)

`body '#dde2ec'`, `roof '#c6cdd9'`, `band '#101a33'`, `bandGlow '#5f8dff'`, `skirt '#242a39'`,
`stripe: THEME.signal`, `window [2.6, 2.2, 1.6]`, `tail [5, 0.6, 0.5]`, `spark [2, 3.5, 9]`.
Test: `luminance(body) ≤ 0.9`, banda fría (b > r), cuerpo más claro que el cielo del horizonte.

### 5. Rendimiento

Objetivo ≤ 40 draw calls para el tren (hoy 18). Se mide con `perf.mjs`: fps dentro del ±10 % de
49 / 54 / 48 (noche clara), programas estables tras el scroll, consola sin errores nuevos.

### 6. Limpieza de la prueba

Se borran `TrainVariants.tsx`, el selector `?train=` de `Train.tsx` y los presets `?cam=` de
`CameraRig.tsx`. El `Locomotive`/`Coach` antiguos se sustituyen por los nuevos.

### 7. Verificación

`npm test`, `tsc`, `build`; capturas con GPU real en 0.15, 0.295, 0.76 y 1 (cola a la vista) y
dos de catálogo tomadas con una cámara temporal **solo en el script de capturas**, no en el
código; comparativa antes/después en el companion para Victoria.

## Lo que queda al builder

- Medidas exactas de cada pieza (alturas, grosores), exponente de la superelipse, perfil del
  morro: parten de lo de arriba y se afinan mirando capturas.
- Si el fuelle va en el coche o en las tractoras.
- Cómo recortar la banda en el morro (termina donde empieza el estrechamiento).

## Resultado (medido el 2026-12-04, rama `atardecer`)

Con `perf.mjs` sobre `vite preview`, GPU real (Intel), 1440×900; "antes" = noche clara con el tren de cajas:

| escena | draw calls antes → ahora | fps antes → ahora |
|---|---|---|
| andén de salida | 112 → 121 | 49 → 49 |
| en tránsito (París) | 43 → 53 | 54 → 54 |
| última parada | 58 → 67 | 48 → 49 |

Programas compilados: 15 antes y después (sin recompilaciones al hacer scroll). Consola: solo el
aviso de `THREE.Clock` que ya existía. El tren completo son 36 draw calls, pero la cola queda
fuera del encuadre durante el viaje (la cámara va 15 unidades por detrás de la cabeza y el tren
mide 15) y el *frustum culling* no la dibuja: por eso en pantalla cuesta solo 10 más que antes.

Capturas en `D:\pw-tools\shots\tren-04*` (viaje, móvil, catálogo de frente y de cerca).

## Nota sobre el proceso

Es un cambio de un archivo y un ayudante de geometría; no he pasado el documento por un revisor
"constructor" como en el proyecto del cielo. Si al implementar aparece una duda que cambie lo
que se ve, se pregunta.
