# lib/layout

Geometría, paneles y máscaras de capa.

- `layout.ts`: paneles, cortes, diagonales, formas y etiquetas.
- `shapeFade.ts`: máscaras alfa de capa (forma, PNG y degradado `from`/`via`/`to`).
- `maskShape.ts`: carga y caché de máscaras PNG.
- `layout.test.ts`: tests de geometría.

Los polígonos y rectángulos están normalizados (0 - 1) respecto al lienzo. La división mínima es 1 panel y la máxima 4.
