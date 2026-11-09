# components/editor

Interfaz del editor de frames y capas.

- `Editor.tsx`: shell con barra superior, laterales y lienzo.
- `Topbar.tsx`: historial, proyecto, idioma y cambio de imagen.
- `Artboard.tsx`: lienzo DOM con zoom, drop de archivos y estado vacío.
- `ElementView.tsx`: render recursivo de frame/capas, fondos, texto, efectos y handles.
- `ElementsPanel.tsx`: árbol de capas y acciones de creación/orden/duplicado.
- `FrameInspector.tsx`: fondo, opacidad y layout base del frame (izquierda).
- `ElementInspector.tsx`: contenido, texto, CSS, división y máscara de la capa (derecha).
- `EffectInspector.tsx`: efecto de la capa seleccionada (derecha).
- `BackgroundEditor.tsx`: color/degradado del elemento.
- `ProjectPanel.tsx`: tamaño del lienzo, aspecto y opacidad global.
- `PlaybackPanel.tsx`: reproducción y FPS.
- `CanvasToolbar.tsx`: zoom.
- `inspector/`: subcomponentes del inspector de efectos.
- `TerminalEffect.tsx`: host del canvas de un efecto.

Componentes obsoletos del modelo anterior (`DiagramPane`, etc.) pueden permanecer sin uso.
