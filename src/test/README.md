# test

Tests de TFrame.

- Unitarios/integración: Vitest en `src/**/*.test.ts`.
- E2E: Playwright en `src/test/*.spec.ts`.
- `setup.ts`: `fake-indexeddb` para tests de persistencia.
- `factories/`: documentos de proyecto para tests.
- `fixtures/`: imágenes y SVG de prueba.
- `pom/`: Page Object Model de Playwright.

La persistencia se prueba con Vitest + `fake-indexeddb`; no requiere UI.
