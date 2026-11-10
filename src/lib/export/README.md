# lib/export

Exportación del proyecto.

- `still.ts`: PNG/WebP.
- `gif.ts` + `gif.worker.ts`: GIF animado.
- `video.ts`: WebM con MediaRecorder.
- `codegen.ts`: HTML/CSS o React.
- `download.ts`: descarga y nombres seguros.

Todas las exportaciones reutilizan `SceneRenderer` para mantener la misma composición, incluido el fondo del frame, las opciones CSS de fondo y las máscaras de capa.
