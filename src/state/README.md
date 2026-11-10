# state

Estado global con Zustand.

- `editorStore.ts`: estado del proyecto, fondo del frame, capas y acciones.
- `editor/helpers.ts`: factorías y helpers puros (capas, paneles, fondos y máscaras).

El store es deliberadamente centralizado: concentra la orquestación y delega los cálculos en `lib`.
