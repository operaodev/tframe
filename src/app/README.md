# app

Punto de entrada de la aplicación.

- `init.ts`: inicializa servicios globales antes de montar React (historial).
- `App.tsx`: define las rutas principales.
- `ErrorBoundary.tsx`: captura errores de render y muestra una salida segura.

Las páginas no deben inicializar servicios globales; eso se hace aquí.
