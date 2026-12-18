# AGENTS.md

Guía para agentes que trabajen en TFrame.

## Proyecto

TFrame es un editor de fotografía local que convierte una imagen en un mosaico con efectos por panel, capas, recortes de forma y exportación a GIF, WebM, PNG/WebP y código HTML/CSS o React.

- No hay backend, login ni subida de archivos.
- Persistencia en IndexedDB.
- Idioma de interfaz: español e inglés.
- Comentarios de código en español, solo en partes clave.
- README por carpeta en español.

## Stack

- React 19 + Vite + TypeScript estricto.
- TailwindCSS 4.
- Zustand para el estado global.
- `@dnd-kit/core` para drag & drop.
- Canvas 2D + OffscreenCanvas/Web Workers para efectos.
- IndexedDB con `idb`.
- Vitest + jsdom + fake-indexeddb para unitarios e integración.
- Playwright para E2E.

## Comandos

```bash
pnpm dev
pnpm build
pnpm test
pnpm test:e2e
pnpm lint
pnpm format
pnpm format:check
```

La primera vez:

```bash
pnpm install
pnpm exec playwright install chromium
```

## Arquitectura

```text
src/app        bootstrap, rutas y ErrorBoundary
src/components editor, home y UI compartida
src/pages      páginas conectadas al router
src/state      store Zustand + helpers puros
src/lib        dominio sin React (effects, layout, ascii, export, persistence)
src/i18n       textos ES/EN
src/test       tests, fixtures y POM
```

Flujo principal:

```text
UI -> store -> lib -> persistence
```

Reglas de dependencia:

- `lib` no importa componentes ni páginas.
- `components` puede leer el store y llamar a `lib`.
- La lógica reutilizable no vive en componentes.
- Usa imports con alias `@/`.

## Convenciones

- TypeScript estricto; evita `any` y casts innecesarios.
- Comentarios y JSDoc en español, breves y solo donde aportan contexto.
- No comentes setters triviales ni código evidente.
- Textos visibles en `src/i18n/strings.ts` (ES y EN).
- No añadas textos de usuario hardcodeados en páginas o componentes.
- Formatea con Prettier antes de terminar.
- Mantén el comportamiento existente salvo petición explícita.

## Dominio

- Cada capa tiene fuente propia (imagen, color, degradado o vacía), paneles y transformación.
- Los paneles (1 - 4) pueden usar efectos independientes.
- El frame tiene un fondo propio, separado del canvas: imagen, color o degradado con `background-size`, `repeat` y `position`.
- Cada capa puede tener su propio fondo con las mismas opciones CSS.
- La máscara es de capa: forma, PNG personalizado o degradado `from`/`via`/`to`. Afecta al fondo y a todos los paneles combinados.
- El inspector izquierdo contiene reproducción, proyecto, fondo del frame y capas.
- El inspector derecho alterna entre opciones de capa/división y opciones del efecto del panel.
- El historial agrupa gestos completos mediante transacciones; no guardes cada `pointermove`.
- Los sliders y colores agrupan su recorrido en un único paso de undo.
- La persistencia serializa imágenes como data URLs, regenera fondos desde configuración y usa `schemaVersion: 4` sin compatibilidad con proyectos anteriores.

## Dónde añadir cosas

- Nuevo efecto: `lib/effects/` + registro + defaults/paletas + controles del inspector.
- Nueva página: `pages/` + ruta en `app/App.tsx`.
- Nuevo hook de página: junto a la página (`pages/labs/`).
- Nuevo helper de dominio: `lib/`.
- Nuevo helper del store: `state/editor/helpers.ts`.
- Nuevo campo compartido de UI: `components/ui/`.
- Nuevo test unitario/integración: junto al módulo (`*.test.ts`).
- Nuevo E2E: `src/test/*.spec.ts` + POM en `src/test/pom/`.

## Tests

- `pnpm test`: Vitest con jsdom y fake-indexeddb.
- La persistencia se prueba sin navegador: DB, CRUD, serialización, historial e integración.
- `pnpm test:e2e`: Playwright con Vite.
- Antes de cerrar un cambio: `pnpm build`, `pnpm test`, `pnpm lint` y `pnpm test:e2e` si afecta a UI.

## Notas

- No modifiques `src/components/home/` ni la página `/` salvo petición explícita.
- No reordenes carpetas ni renombres APIs públicas sin actualizar READMEs e imports.
- Si añades una carpeta nueva, crea su `README.md`.

<!-- ASTRYX:START -->

Astryx v0.7.11 · 174 components
CLI: run every command as `pnpm exec astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:

1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx template <Block>` for parts it lacks; `astryx component <Name>` to read props before using one.
   Changing an existing page? Keep it: skip step 2 and add blocks/components inside its sections.
   Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.

RULES:

- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then Tailwind utilities backed by tokens. No raw hex/px.
- Palettes and custom colors go through the theme, never :root overrides. Run `astryx theme add <slug>` to import; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded/arbitrary value (bg-[#fff], p-[13px]) with the component or a token-backed utility.

`astryx help` lists every command. Key ones beyond the workflow:
search "<query>" find any component / hook / doc / template
discover <words> integrations you could add
docs <topic> getting-started, principles, tokens, theme … (`astryx docs` lists all)
docs cli commands and API reference
docs authoring build an integration package, and every field it holds
upgrade --from <old version> --apply run after a dependency bump
<!-- ASTRYX:END -->
