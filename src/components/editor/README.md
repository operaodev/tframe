# components/editor

Interfaz del editor.

- `Editor.tsx`: shell del editor con `Layout` de Astryx: barra superior, panel de proyecto/frame/capas, lienzo y panel de inspector.
- `Topbar.tsx`: historial, proyecto, idioma y exportación.
- `Artboard.tsx`: lienzo interactivo (fondo del frame, capas, handles, DnD, menú contextual).
- `DiagramPane.tsx`: panel individual del lienzo.
- `TerminalEffect.tsx`: host del canvas de un efecto.
- `ProjectPanel.tsx`: tamaño, aspecto y opacidad global.
- `FrameInspector.tsx`: fondo del frame y opciones CSS.
- `LayersPanel.tsx`: lista y orden de capas.
- `LayerInspector.tsx`: fuente, fondo CSS, transformación y máscara de la capa.
- `LayerMaskPanel.tsx`: forma, PNG y degradado `from`/`via`/`to`.
- `LayoutPanel.tsx`: división en 1-4 paneles, orientación y cortes.
- `EffectInspector.tsx`: inspector del panel activo y vuelta a la capa.
- `ExportDialog.tsx`: exportación a GIF, WebM, imagen y código.
- `CanvasToolbar.tsx`: zoom.
- `PlaybackPanel.tsx`: reproducción y FPS.
- `BackgroundEditor.tsx`: selector de tipo (ninguno, imagen, color o degradado) y opciones del fondo para frame o capa.
- `inspector/`: subcomponentes del inspector.
- `hooks/`: hooks de lógica de los componentes del editor.
