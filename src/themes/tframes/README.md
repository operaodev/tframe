# Tema TFRAMES

Extiende el tema neutral de Astryx con el acento azul, la escala editorial y las tipografías del editor.

- Fuente editable: `tframesTheme.ts`.
- Descriptor del CLI: `tframesTheme.doc.mjs`.
- Artefactos generados: `tframes.css`, `tframes.js`, `tframes.d.ts` y `tframes.variants.d.ts`.
- Fuentes del tema: `tframes.fonts.css` (las carga también `src/main.tsx`).

Para regenerarlo tras cambiar los tokens:

```bash
pnpm exec astryx theme build src/themes/tframes/tframesTheme.ts
```
