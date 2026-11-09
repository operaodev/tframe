# state

Estado global del editor con Zustand.

- `editorStore.ts`: frame raíz, capas, selección, canvas y acciones.
- Acciones de capa: `addElement`, `updateElementStyle`, `distributeChildren`, `setLayerPaneCount`, `setLayerOrientation`, `setLayerCut`, `setLayerMask`, `loadLayerMask`.
- Acciones de contenido: `loadImage`, `setBackground`, `clearElementSource`.
- Acciones de efecto: `updateEffect`, `setElementFilter`, `applyPresetToElement`.

## Acciones principales

- `addElement`: crea una capa (imagen, fondo, texto o vacía).
- `updateElementStyle`: aplica propiedades CSS.
- `distributeChildren`: reparte las hijas en flex/grid.
- `duplicateElement`, `removeElement`, `moveElement`.
- `loadImage`, `setBackground`, `clearElementSource`.
- `updateEffect`, `setElementFilter`, `applyPresetToElement`.

El store es centralizado; la lógica de árbol y defaults vive en `lib/elements.ts`.
