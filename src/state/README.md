# state

Estado global del editor con Zustand.

- `editorStore.ts`: frame raíz, capas, selección, canvas y acciones.

## Acciones principales

- `addElement`: crea una capa (imagen, fondo, texto o vacía).
- `updateElementStyle`: aplica propiedades CSS.
- `distributeChildren`: reparte las hijas en flex/grid.
- `duplicateElement`, `removeElement`, `moveElement`.
- `loadImage`, `setBackground`, `clearElementSource`.
- `updateEffect`, `setElementFilter`, `applyPresetToElement`.

El store es centralizado; la lógica de árbol y defaults vive en `lib/elements.ts`.
