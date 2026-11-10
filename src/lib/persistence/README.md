# lib/persistence

Persistencia local.

- `db.ts`: esquema y conexión IndexedDB (versión 2; descarta datos anteriores).
- `projects.ts`: CRUD de proyectos, versiones y configuración.
- `serialize.ts`: documento JSON (`schemaVersion: 4`) con fondo del frame, fondos de capa y máscaras.
- `history.ts`: undo/redo con transacciones por gesto; incluye el fondo del frame.
- Tests: `projects.test.ts`, `serialize.test.ts`, `history.test.ts`, `persistence.integration.test.ts`.

Los tests usan `fake-indexeddb` y `jsdom`; no necesitan navegador.
