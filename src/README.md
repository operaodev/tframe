# src

Código fuente de TFrame. La aplicación es local: no hay backend ni autenticación.

## Responsabilidades

- `app/`: arranque, rutas y límite de errores.
- `components/`: interfaz React, separada en editor, home y UI compartida.
- `pages/`: páginas conectadas al router.
- `state/`: frame raíz y capas con Zustand.
- `lib/`: dominio y utilidades sin dependencia de React.
- `i18n/`: textos ES/EN.
- `hooks/`: hooks genéricos.
- `types/`: tipos ambientales.
- `test/`: tests del modelo anterior, pendientes de actualizar.

## Flujo de datos

```text
UI -> store -> lib/elements -> persistence (IndexedDB)
```

## Modelo

- `frame`: contenedor raíz a tamaño del lienzo.
- `CanvasElement`: frame o capa; ambas comparten estructura.
- Cada capa puede tener imagen, fondo, texto, efecto, estilo CSS e hijos.
- El layout se resuelve con CSS (`block`, `flex`, `grid`, `static`, `relative`, `absolute`).

## Reglas

- Usa el alias `@/` para imports internos.
- Los comentarios de partes clave van en español.
- La lógica del árbol vive en `lib/elements.ts`.
- Cada carpeta tiene su propio README.
