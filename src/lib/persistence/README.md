# lib/persistence

Persistencia local del editor.

- `db.ts`: esquema IndexedDB v2; los proyectos/versiones antiguos se descartan.
- `projects.ts`: CRUD de proyectos, versiones y configuración.
- `serialize.ts`: documento `schemaVersion: 3` con un frame y capas anidadas, incluyendo layout de paneles y máscara.
- `history.ts`: undo/redo agrupado por transacciones.

La fuente de imagen se guarda como data URL. Los fondos se regeneran desde su configuración.

Los tests de persistencia actuales corresponden al modelo anterior; están pendientes de actualizar.
