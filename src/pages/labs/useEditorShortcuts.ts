import { useEffect } from 'react'
import { redo, undo } from '@/lib/persistence/history'

/** Registra los atajos globales de deshacer y rehacer mientras el editor está listo. */
export function useEditorShortcuts(ready: boolean): void {
  useEffect(() => {
    if (!ready) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return
      if (event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
      } else if (event.key.toLowerCase() === 'y') {
        event.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [ready])
}
