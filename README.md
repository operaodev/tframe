# TFrame

Editor visual local de frames y capas. El **frame** es un contenedor tipo `div`; cada **capa** es otro `div` con su propio fondo, texto, efecto y propiedades CSS. La composición se hace con flex, grid y posicionamiento absolute/relative/static.

La app es local: no hay login, backend ni subida de archivos a ningún servidor.

> Rama `frame-layer`: la exportación está en pausa. El foco actual es el editor.

## Stack

- React 19 + Vite + TypeScript estricto.
- TailwindCSS 4.
- Zustand para el estado global.
- Canvas 2D + OffscreenCanvas/Web Workers para efectos.
- IndexedDB con `idb`.
- Prettier + EditorConfig.
- Alias `@/` para imports internos.
- pnpm como gestor de paquetes.

## Uso

Requiere Node 20+ y pnpm.

```bash
pnpm install
pnpm dev
```

Rutas:

- `/` — presentación de TFrame.
- `/labs` — nuevo frame/proyecto.
- `/labs/:projectId` — proyecto existente.
- `/projects` — gestor local de proyectos y versiones.
- `/config` — configuración de usuario.
- `/editor` — redirige a `/labs`.

```bash
pnpm build
pnpm lint
pnpm format
pnpm format:check
```

## Editor

- **Frame raíz único**: contenedor a tamaño de lienzo; el usuario define aspecto y píxeles.
- **Fondo del frame**: imagen, color o degradado con `background-size`, `repeat` y `position`; opacidad propia.
- **Capas**: cada efecto es una capa `div` con su propio fondo, texto, efecto, división y máscara.
- **Contenido por capa**: imagen, color sólido, degradado, texto o vacío.
- **Fondo propio por capa**: cada capa puede tener su imagen o fondo con opciones CSS.
- **División por capa**: 0-4 paneles, vertical/horizontal/diagonal, cortes ajustables.
- **Máscara por capa**: círculo, estrella, triángulo, corazón o PNG; modo dentro/fuera y desvanecimiento.
- **Texto**: capas de texto con tamaño, color, peso, alineación, interlineado y tipografía.
- **Efectos por capa**: PixelArt, Matrix, ASCII, distorsión de píxeles, ladrillos, LED, vidrio, térmica y CRT.
- **Layout CSS de capas**:
  - `display`: block, flex o grid.
  - Flex: dirección, wrap, justify, align, gap.
  - Grid: columnas, filas y gap.
  - Posición: static, relative o absolute.
  - Inset, width/height, min, margin, padding, z-index, overflow y radio.
- **Repartir capas**: convierte las hijas en elementos de flujo y calcula tamaños para flex/grid.
- **Manipulación directa**: handle para mover y handle para redimensionar la capa seleccionada.
- **Árbol de capas**: seleccionar, renombrar, duplicar, reordenar, ocultar y eliminar.
- **Inspectores**:
  - Izquierda: frame (fondo, opacidad y layout base).
  - Derecha: capa (contenido, texto, CSS, división, máscara y efecto).
- **Opacidad de capa** en el inspector derecho.
- **Zoom**: botones, porcentaje, `Ctrl/Cmd + rueda` y atajos.
- **Historial**: undo/redo agrupado por gestos.
- **Persistencia**: autosave, versiones y configuración en IndexedDB.
- **i18n**: español e inglés.

## Arquitectura

```text
src/
├─ app/                    # bootstrap, rutas y ErrorBoundary
├─ components/
│  ├─ editor/
│  │  ├─ Artboard.tsx      # lienzo DOM del frame
│  │  ├─ ElementView.tsx   # render recursivo de frame/capas
│  │  ├─ ElementsPanel.tsx # árbol de capas
│  │  ├─ ElementInspector.tsx # contenido, texto y CSS
│  │  ├─ EffectInspector.tsx  # efecto de la capa
│  │  ├─ BackgroundEditor.tsx # color/degradado
│  │  └─ ...
│  ├─ home/                # presentación
│  └─ ui/                  # campos compartidos
├─ pages/                  # home, labs, projects, config
├─ state/editorStore.ts    # frame, capas y acciones
├─ lib/
│  ├─ elements.ts          # árbol, defaults, helpers
│  ├─ effects/             # motor de efectos
│  ├─ persistence/         # IndexedDB, serialización e historial
│  ├─ ascii/               # paletas y rejillas
│  ├─ export/              # exportación (en pausa)
│  └─ layout/              # geometría del modelo anterior
├─ app/init.ts             # init del historial
├─ i18n/                   # textos ES/EN
└─ test/                   # tests del modelo anterior
```

## Persistencia

- `schemaVersion: 3`.
- El documento guarda un `frame` con capas anidadas.
- Las imágenes se serializan como data URLs.
- Los fondos se regeneran desde su configuración.
- Los proyectos y versiones anteriores se descartan al abrir la base de datos.

## Documentación

Cada carpeta de `src/` tiene su propio `README.md`. Empieza por [`src/README.md`](src/README.md).

Las convenciones para agentes están en [`AGENTS.md`](AGENTS.md).

## Notas

- La exportación GIF/WebM/PNG/WebP/código no está disponible en esta rama.
- Los tests actuales corresponden al modelo anterior y están pendientes de actualizar.
- El editor prioriza CSS real sobre un motor de layout propio.
