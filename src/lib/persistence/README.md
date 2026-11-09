# lib/persistence

Persistencia local.

- `db.ts`: esquema y conexión IndexedDB.
- `projects.ts`: CRUD de proyectos, versiones y configuración.
- `serialize.ts`: documento JSON e hidratación.
- `history.ts`: undo/redo con transacciones por gesto.
- Tests: `projects.test.ts`, `serialize.test.ts`, `history.test.ts`, `persistence.integration.test.ts`.

Los tests usan `fake-indexeddb` y `jsdom`; no necesitan navegador.
