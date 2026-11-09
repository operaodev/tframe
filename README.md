# TFrame

Editor de fotografía que convierte una imagen en un mosaico con efectos independientes por panel, animaciones deterministas y exportación a GIF, vídeo WebM, imagen y código HTML/CSS/React.

La app es local: no hay login, backend ni subida de archivos a ningún servidor.

## Stack

- React 19 + Vite + TypeScript
- TailwindCSS 4
- Manrope + Space Grotesk + JetBrains Mono (fuentes locales)
- `@dnd-kit/core` para arrastrar y soltar paneles
- `d3-delaunay` para generar los fragmentos de vidrio
- pnpm como gestor de paquetes
- Canvas 2D para el render por efectos (texto, píxel y raster)
- `gifenc` para GIF animado en Web Worker
- `MediaRecorder` para vídeo WebM
- Vitest + jsdom + fake-indexeddb para lógica, persistencia e integración
- Playwright con tests E2E del editor
- Prettier + EditorConfig para formato consistente
- Alias `@/` para imports internos

## Uso

Requiere Node 20+ y pnpm (el proyecto fija la versión en `packageManager`).

```bash
pnpm install
pnpm dev
```

Rutas actuales:

- `/` — presentación de TFrame con demo interactiva, ejemplos y capacidades.
- `/labs` — nuevo proyecto de laboratorio.
- `/labs/:projectId` — proyecto existente.
- `/projects` — gestor local de proyectos y versiones.
- `/config` — configuración de usuario y datos exportables/importables.
- `/editor` — redirige a `/labs`.

Abre `/labs`, sube una foto o crea un fondo y empieza a editar.

```bash
pnpm build     # build de producción
pnpm test      # unitarios e integración (Vitest)
pnpm test:e2e  # tests E2E con Playwright
pnpm lint      # oxlint
pnpm format    # formatea con Prettier
pnpm format:check
```

La primera vez que se ejecuten los tests E2E hay que instalar el navegador:

```bash
pnpm exec playwright install chromium
```

## Funcionalidad

- **Home de producto con demo en vivo**: comparación diagonal entre la fotografía original y el efecto, con filtro, paleta y slash arrastrables.
- **Tema claro y oscuro en la home**: toggle en la cabecera, persistencia en `localStorage` y tokens semánticos (`--tf-*`) definidos en `src/index.css`.
- **Fuente de imagen o fondo**: puedes cargar una fotografía o empezar con un color sólido o un degradado. Los efectos se aplican igual sobre el fondo generado.
- **Editor de fondo**: cuando la fuente no es una imagen, aparece un botón encima del lienzo para cambiar color, tipo de degradado (lineal o radial), múltiples paradas de color, posiciones y ángulo.
- **Proyecto con capas**: cada capa tiene su propia fuente (imagen, color o degradado), su distribución de paneles y sus efectos. El orden de capas es libre y se apilan de abajo hacia arriba.
- **Transformación por capa**: posición y tamaño en píxeles; las capas pueden quedar parcialmente fuera del lienzo. Se mueven y redimensionan con handles sobre el lienzo o desde el inspector.
- **Inspector de capa en la barra izquierda**: fuente, opacidad, visibilidad y transformación de la capa seleccionada, situado encima de “Distribución”. El contenido se edita ahí mismo, sin modales.
- **Imagen de capa**: opciones para conservar la proporción original y cambiar entre imagen y fondo. El fondo se edita inline como color o degradado.
- **Ancho/alto en px o %**: cada dimensión de la capa puede usar píxeles o porcentaje del lienzo de forma independiente.
- **Reset individual**: X, Y, ancho y alto tienen su propio botón de restablecer.
- **Efectos sobre efectos**: una capa vacía con paneles usa como fuente la composición de las capas inferiores; permite aplicar distorsión, glass, etc. sobre un resultado anterior.
- **Capa con fondo vacío**: cualquier capa puede quedarse sin imagen ni fondo y seguir existiendo en la pila.
- **Opacidad de fondo**: los fondos de color y degradado tienen su propia opacidad, independiente de la opacidad de capa.
- **Aspecto del proyecto**: cambia el tamaño del lienzo sin redimensionar ni deformar las capas existentes.
- **Persistencia local con IndexedDB**: proyectos, versiones y configuración se guardan en el navegador.
- **Autosave y versiones**: guardado automático, versión manual y auto-versiones configurables.
- **Deshacer/rehacer agrupado**: cada gesto completo (mover o redimensionar una capa, arrastrar un corte o ajustar un slider) cuenta como un único paso. Atajos `Ctrl/Cmd+Z` y `Ctrl/Cmd+Y`.
- **Exportar/importar proyectos JSON**: proyecto individual, bundle de proyectos, con imágenes embebidas.
- **Exportar/importar configuración**: la importación combina claves nuevas y reemplaza solo las presentes.
- **Tipo de proyecto LAB** preparado para futuros tipos.
- **Handle de capa siempre visible**: cada capa muestra un control de arrastre dentro de sus límites; al seleccionarla aparecen además los handles de redimensionado.
- **Controles globales**: ancho, alto, aspecto, opacidad global y reset del proyecto.
- **Zoom del lienzo**: botones `−` / `+`, porcentaje editable, ajustar al espacio, `Ctrl/Cmd + rueda` y atajos `Ctrl/Cmd + +`, `-`, `0`. El zoom solo afecta a la vista.
- **Capas reordenables con drag & drop**: arrastra una capa en la lista para cambiar su orden de apilado.
- **De 0 a 4 paneles por capa**: una capa en distribución puede quedarse sin paneles; las opciones de orientación y diagonal solo aparecen con 2 o más paneles.
- **Controles de reproducción en la barra izquierda**: botón de play/pausa, estado y FPS encima de “Distribución”, sin barra sobre el lienzo.
- **Un panel al iniciar**: la orientación solo aparece cuando hay más de un panel.
- **Layouts preset de 1 a 4 paneles**: vertical (columnas), horizontal (filas) o diagonal.
- **Diagonales para cualquier cantidad de paneles**: los paneles se reparten en bandas diagonales paralelas. Se puede invertir la dirección y mover cada corte.
- **Distribución ajustable**: arrastra los divisores en el lienzo o usa los controles de la izquierda. Al ampliar un panel, el vecino se reduce.
- **Cada corte tiene su propio botón de restablecer**, además del botón general.
- **Intercambiar paneles con drag & drop**: arrastra un panel por su etiqueta y suéltalo sobre otro para intercambiar sus configuraciones, con overlay animado y resaltado del panel destino.
- **Recortes de forma**: el selector de paneles incluye **X** (sin paneles), `1`-`4` y los iconos de **círculo**, **estrella**, **triángulo** y **corazón**. Al elegir una forma se crean dos paneles (forma y área restante) y la forma empieza como un cuadrado 1:1.
- **Forma personalizada**: importa un PNG con transparencia con el botón de carga del selector. Se usa como `mask-image`; las zonas transparentes se convierten en huecos y las opacas muestran el efecto del panel. Al importarla adopta la proporción de la imagen.
- **Forma móvil y redimensionable**: arrastra el handle central para moverla o los handles de borde y esquina para cambiar su tamaño. La estrella y el corazón se ajustan a los extremos de su recuadro. Mantén `Ctrl`/`Cmd` al redimensionar para conservar la proporción actual de la forma (por ejemplo, si la convertiste en cuadrado, sigue cuadrada).
- **Composición de forma**: tres modos. **Independiente**: la forma y el resto usan efectos separados. **Fuera → dentro**: un único efecto entra desde fuera y se desvanece dentro de la forma. **Dentro → fuera**: un único efecto se concentra en la forma y se esparce por el lienzo. Los dos modos de origen comparten un slider de desvanecimiento/esparcimiento.
- **Efecto máscara**: disponible en el modo **Independiente** de los recortes de forma. El panel de la forma copia el efecto del otro panel, de modo que el filtro se extiende sin costura por todo el recorte. Cada panel también puede usar un efecto propio distinto.
- **Interfaz bloqueada sin imagen**: hasta subir una foto no aparecen el layout, el inspector ni la barra de reproducción. Al cargarla, los laterales entran deslizándose desde la izquierda y la derecha, y la barra superior cae desde debajo del header sin taparlo.
- **Cada panel ocupa todo el artboard**: el efecto se renderiza a tamaño completo y se recorta a su región visible. Cambiar la distribución no redimensiona los canvas ni reinicia la animación.
- **Inspector a la derecha**: cada panel tiene su propia configuración independiente.
- **Efecto por panel**: selector entre “No aplicar efecto”, **PixelArt** (bloques de píxel reales), **Matrix** (lluvia de caracteres), **ASCII** (caracteres personalizados), **Distorsión de píxeles** (glitch y bandas desplazadas), **Ladrillos** (mosaico voxel con juntas y bisel), **Matriz LED** (focos circulares), **Vidrio prismático** (fragmentos geométricos), **Cámara térmica** (mapa de calor) y **CRT** (monitor con aberración y máscara).
- **Opacidad por panel**: mezcla el efecto con la fotografía original sin afectar a los controles del panel.
- **Matrix**: la semilla y la intensidad siguen aplicando; las luces ahora son estelas de caracteres que caen.
- **ASCII**: campo editable de caracteres; si está vacío se usa la rampa ASCII clásica.
- **Distorsión de píxeles**: dirección, umbral, longitud, bandas, desplazamiento y separación RGB, con animación determinista. Sin paleta ni colores: conserva la imagen original.
- **Ladrillos**: forma (ladrillo, cuadrado, octágono, hexágono o círculo), separación entre bloques, densidad, relieve, variación, redondeo y filas alternas. Solo expone el color de fondo/junta. Animación opcional que cambia la semilla con el tiempo, con intensidad y velocidad; la reconstrucción animada corre en un worker con OffscreenCanvas.
- **Matriz LED**: focos circulares que se encienden según la luminancia, con tamaño de LED, corte de luz y bloom.
- **Vidrio prismático**: fragmentos Voronoi deterministas generados por la semilla, con tamaño, irregularidad, borde, refracción, blur máximo, variación de blur por fragmento y color/tinte. Cada panel tiene su propio vidrio, y cada fragmento recibe un borde oscuro con un brillo blanco.
- **Cámara térmica**: mapa de calor azul-verde-amarillo-rojo-blanco según la luminancia, con sensibilidad central, suavizado y animación opcional de la sensibilidad mediante variación y duración.
- **CRT**: píxeles nítidos con aberración cromática RGB, máscara de píxeles, bloom y viñeta.
- **Paletas por efecto**: PixelArt (Lima, Game Boy, Ámbar, Hielo, Mono), Matrix (Matrix, Amber CRT, Ice, Mono, Blood), ASCII (Mono, Papel, Fósforo, Ámbar, Cian) y Matriz LED (LED Ámbar, Verde, Hielo, Rojo, Mono).
- **Campos editables**: cada valor tiene slider, input de texto y botón de restablecer individual, salvo la semilla, que conserva el dado aleatorio.
- **Restablecer por defecto**: botón general antes de “Limpiar panel”; conserva la semilla y devuelve el resto del efecto y la opacidad a sus valores iniciales.
- **Ajustes comunes**: densidad, brillo, contraste, inversión, velocidad, glow y scanlines.
- **Copiar y pegar panel**: clic derecho sobre un panel para copiar su configuración y pegarla en otro panel.
- **Limpiar panel**: icono de goma en la esquina superior de cada panel. El panel queda vacío y se ve la fotografía original debajo.
- **Semilla determinista** por panel: preview, GIF y vídeo reproducen el mismo patrón de chispas.
- **Exportación**:
  - GIF animado con duración, FPS, ancho y bucle.
  - Vídeo WebM en tiempo real.
  - PNG y WebP estático.
  - HTML/CSS autocontenido y componente React (`.tsx`), con opción de animación CSS de chispas. Los efectos de texto se reconstruyen con celdas; los de píxel se incrustan como imagen raster. El código incluye la imagen original embebida.
- **Interfaz bilingüe** español/inglés; el idioma se guarda en `localStorage`.

## Arquitectura

```
src/
├─ app/
│  ├─ init.ts              # bootstrap de servicios globales
│  ├─ App.tsx              # rutas
│  └─ ErrorBoundary.tsx    # límite de errores de render
├─ components/
│  ├─ editor/              # shell, lienzo, paneles, inspectores y exportación
│  │  ├─ Artboard.tsx
│  │  ├─ DiagramPane.tsx
│  │  ├─ TerminalEffect.tsx
│  │  ├─ ProjectPanel.tsx
│  │  ├─ LayersPanel.tsx
│  │  ├─ LayerInspector.tsx
│  │  ├─ CanvasToolbar.tsx
│  │  ├─ LayoutPanel.tsx
│  │  ├─ EffectInspector.tsx
│  │  ├─ ExportDialog.tsx
│  │  ├─ Editor.tsx
│  │  └─ inspector/        # subcomponentes del inspector
│  ├─ home/                # presentación y demo
│  └─ ui/                  # campos reutilizables del inspector
├─ hooks/                  # hooks genéricos
├─ i18n/                   # textos ES/EN
├─ lib/
│  ├─ layout/              # geometría, formas y máscaras
│  ├─ effects/             # motor de efectos y composición
│  ├─ ascii/               # rejillas, paletas y chispas
│  ├─ export/              # GIF, WebM, imagen y código
│  └─ persistence/         # IndexedDB, serialización e historial
├─ pages/
│  ├─ labs/                # editor + hooks de sesión/persistencia
│  ├─ HomePage.tsx
│  ├─ ProjectsPage.tsx
│  └─ ConfigPage.tsx
├─ state/
│  ├─ editorStore.ts       # estado global con Zustand
│  └─ editor/helpers.ts    # helpers puros del store
├─ test/                   # tests, fixtures y POM de Playwright
├─ types/                  # tipos ambientales
├─ main.tsx                # entrada de Vite
└─ index.css               # Tailwind y tokens
```

Cada panel es un componente `TerminalEffect` con su propio canvas y renderer. El canvas mide lo mismo que el artboard para todos los paneles; la región visible se define con `clip-path` o `mask-image`. La exportación reutiliza el mismo motor (`SceneRenderer`) a la resolución de salida, dibuja la fotografía original como capa base y compone cada panel recortado encima.

## Documentación por carpeta

Cada carpeta de `src/` tiene su propio `README.md` con responsabilidades, archivos clave y reglas. Empieza por [`src/README.md`](src/README.md).

Las convenciones para agentes y colaboradores están en [`AGENTS.md`](AGENTS.md).

## Notas

- WebM requiere un navegador moderno basado en Chromium o Firefox. El formato MP4 no está incluido en esta versión.
- El WebP de esta versión es estático; la animación se exporta como GIF o WebM.
- La exportación de código genera una instantánea del mosaico actual. La opción de animación usa una aproximación CSS de las chispas, no el motor completo.
- El máximo actual es de 4 paneles para mantener el coste de memoria y render bajo control.
- Los paneles ocultos al reducir el número de paneles conservan su configuración y reaparecen al volver a aumentar el layout.
