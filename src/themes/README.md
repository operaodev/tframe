# Temas de Astryx

Temas locales que se registran con el CLI de Astryx.

```bash
pnpm exec astryx theme build src/themes/<slug>/<slug>Theme.ts
pnpm exec astryx theme add <slug>
pnpm exec astryx theme use <slug>
```

- `tframes/` contiene el tema de la portada de TFRAMES.
- Los archivos `.css`, `.js` y `.d.ts` se generan con `theme build`; no se editan a mano.
- El módulo registrado se importa desde `src/astryx-themes.ts`.
