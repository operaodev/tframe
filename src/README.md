# src

Código fuente de TFrame. La aplicación es local: no hay backend ni autenticación.

## Responsabilidades

- `app/`: arranque, rutas y límites de error.
- `components/`: interfaz React, separada en editor, home y UI compartida.
- `pages/`: páginas conectadas al router.
- `state/`: estado global (Zustand) y helpers puros.
- `lib/`: dominio y utilidades sin dependencia de React.
- `i18n/`: textos ES/EN.
- `hooks/`: hooks genéricos.
- `types/`: tipos ambientales.
- `test/`: tests unitarios/integración, fixtures y Page Object Model.

## Flujo de datos

```text
UI -> store -> lib (layout/effects/export) -> persistence (IndexedDB)
```

## Reglas

- Usa el alias `@/` para imports internos.
- Los comentarios de partes clave van en español.
- La lógica de dominio vive en `lib/`; los componentes solo orquestan UI.
- Cada carpeta tiene su propio README con su responsabilidad y archivos clave.
