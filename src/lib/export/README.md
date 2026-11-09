# lib/export

Exportación del proyecto.

- `still.ts`: PNG/WebP.
- `gif.ts` + `gif.worker.ts`: GIF animado.
- `video.ts`: WebM con MediaRecorder.
- `codegen.ts`: HTML/CSS o React.
- `download.ts`: descarga y nombres seguros.

Todas las exportaciones reutilizan `SceneRenderer` para mantener la misma composición.
