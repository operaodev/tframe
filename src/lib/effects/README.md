# lib/effects

Motor de efectos por panel.

- `registry.ts`: id de efecto, metadatos y fábrica.
- `types.ts`: contrato `EffectRenderer`.
- `CanvasEffect.ts`: ciclo de vida común del canvas.
- Un archivo por efecto: `PixelArt`, `Matrix`, `Ascii`, `PixelSort`, `Brick`, `Led`, `Glass`, `Thermal`, `Crt`, `Mask`.
- `SceneRenderer.ts`: composición de fondo del frame, capas, paneles y máscaras de capa.
- `brickPainter.ts` / `brick.worker.ts`: pintado y animación de ladrillos.

## Añadir un efecto

1. Añade el id en `lib/types.ts`.
2. Crea la clase (normalmente extendiendo `CanvasEffect`).
3. Regístrala en `registry.ts`.
4. Añade defaults/paletas en `lib/ascii/presets.ts`.
5. Añade sus controles en el inspector.
6. Cubre el render con tests si la lógica es pura.
