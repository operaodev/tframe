# pages/labs

Página del editor y su sesión.

- `LabsPage.tsx`: compone Editor, sesión, persistencia y atajos.
- `useProjectSession.ts`: carga/crea proyecto e hidrata el store.
- `useProjectPersistence.ts`: autosave, versiones y guardado final.
- `useEditorShortcuts.ts`: Ctrl/Cmd+Z e Ctrl/Cmd+Y.

Los hooks respetan `autosaveMs` y `autoVersionMinutes` de la configuración.
