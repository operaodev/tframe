# AGENTS.md

Guía para agentes que trabajen en TFrame.

## Proyecto

TFrame es un editor visual local de frames y capas. El frame es un contenedor tipo `div`; cada capa es otro `div` con contenido, fondo, texto, efecto y propiedades CSS. La UI permite componer con flex, grid y posicionamiento absolute/relative/static.

- No hay backend, login ni subida de archivos.
- Persistencia en IndexedDB.
- Idioma de interfaz: español e inglés.
- Comentarios de código en español, solo en partes clave.
- README por carpeta en español.
- **La exportación está en pausa** en esta rama; el foco es el editor.

## Stack

- React 19 + Vite + TypeScript estricto.
- TailwindCSS 4.
- Zustand para el estado global.
- Canvas 2D + OffscreenCanvas/Web Workers para efectos.
- IndexedDB con `idb`.
- Prettier + EditorConfig.
- Alias `@/` para imports internos.

## Comandos

```bash
pnpm dev
pnpm build
pnpm lint
pnpm format
pnpm format:check
```

La validación de esta rama es manual. Los tests existentes apuntan al modelo anterior de capas/paneles y no se están ejecutando.

## Arquitectura

```text
src/app        bootstrap, rutas y ErrorBoundary
src/components editor, home y UI compartida
src/pages      páginas conectadas al router
src/state      store Zustand del frame y sus capas
src/lib        dominio sin React (elements, effects, persistence, i18n)
src/i18n       textos ES/EN
src/test       tests del modelo anterior (pendientes de actualizar)
```

Flujo principal:

```text
UI de editor -> store -> lib/elements -> persistencia
```

Reglas de dependencia:

- `lib` no importa componentes ni páginas.
- `components` puede leer el store y llamar a `lib`.
- La lógica de árbol de elementos vive en `lib/elements.ts`.
- Usa imports con alias `@/`.

## Modelo actual

- `Project` tiene un `frame` raíz y un `canvas`.
- `CanvasElement` representa tanto frames como capas:
  - `source`: imagen o fondo generado.
  - `text`: contenido textual opcional.
  - `effect`: efecto de canvas opcional.
  - `style`: propiedades CSS editables.
  - `children`: subcapas.
- El frame raíz ocupa el lienzo y contiene las capas.
- Cada capa puede tener su propio fondo, texto, efecto y hijos.
- Las capas se apilan; en `position: absolute` quedan fuera del flujo.
- El frame/capa puede usar `display: block | flex | grid`.
- Las capas usan `position: static | relative | absolute` y propiedades de tamaño/inset.
- El botón “Repartir capas” convierte las hijas en elementos de flujo y calcula tamaños para flex/grid.
- El historial agrupa gestos completos mediante transacciones.
- La persistencia usa `schemaVersion: 3`; los proyectos antiguos se descartan.

## Interacción

- Clic en una capa o frame: seleccionar.
- Handle superior izquierdo: mover capa (absolute/relative).
- Handle inferior derecho: redimensionar.
- Inspector izquierdo: contenido, texto, layout, posición, tamaño, opacidad y visibilidad.
- Inspector derecho: efecto de la capa seleccionada y opacidad solo si hay efecto.
- El árbol de capas permite añadir imagen, color, degradado, texto o capa vacía.
- No hay editor de vértices; el layout es CSS.

## Convenciones

- TypeScript estricto; evita `any` y casts innecesarios.
- Comentarios y JSDoc en español, breves y solo donde aportan contexto.
- Textos visibles en `src/i18n/strings.ts` (ES y EN).
- Formatea con Prettier antes de terminar.
- Mantén el comportamiento existente salvo petición explícita.

## Dónde añadir cosas

- Nuevo tipo de contenido de capa: `lib/types.ts` + `lib/elements.ts` + `ElementView`.
- Nueva propiedad CSS: `ElementStyle` + inspector + `ElementView.cssStyle`.
- Nuevo efecto: `lib/effects/` + registro + defaults/paletas + inspector.
- Nueva página: `pages/` + ruta en `app/App.tsx`.
- Nuevo helper de dominio: `lib/`.
- Nuevo campo compartido de UI: `components/ui/`.
- Si añades una carpeta nueva, crea su `README.md`.

## Notas

- No modifiques `src/components/home/` ni la página `/` salvo petición explícita.
- La exportación (GIF, WebM, PNG/WebP, código) no forma parte de esta iteración.
- Los tests y fixtures actuales reflejan el modelo anterior; no los tomes como especificación.
- La rama de trabajo es `frame-layer`.
