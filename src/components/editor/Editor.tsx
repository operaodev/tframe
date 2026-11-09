/** Shell del editor: barra superior, laterales y lienzo. */
import { useEffect } from 'react'
import { useEditorStore } from '@/state/editorStore'
import { findElement } from '@/lib/elements'
import { Topbar } from '@/components/editor/Topbar'
import { ProjectPanel } from '@/components/editor/ProjectPanel'
import { FrameInspector } from '@/components/editor/FrameInspector'
import { ElementsPanel } from '@/components/editor/ElementsPanel'
import { ElementInspector } from '@/components/editor/ElementInspector'
import { PlaybackPanel } from '@/components/editor/PlaybackPanel'
import { EffectInspector } from '@/components/editor/EffectInspector'
import { CanvasToolbar } from '@/components/editor/CanvasToolbar'
import { Artboard } from '@/components/editor/Artboard'

export function Editor() {
  const loadImage = useEditorStore((state) => state.loadImage)
  const frame = useEditorStore((state) => state.frame)
  const selectedElementId = useEditorStore((state) => state.selectedElementId)
  const selectedElement = findElement(frame, selectedElementId)
  const isLayer = selectedElement?.kind === 'layer'

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items
      if (!items) return
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            event.preventDefault()
            void loadImage(file).catch(() => undefined)
            return
          }
        }
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [loadImage])

  return (
    <div
      data-testid="editor"
      className="flex h-dvh flex-col overflow-hidden bg-[#080a09] text-[#f0f2ea]"
    >
      <Topbar />

      <div className="flex min-h-0 flex-1">
        <aside
          data-testid="layout-sidebar"
          className="sidebar-shell shrink-0 overflow-hidden border-r border-[#252b27] bg-[#0f1311]"
          style={{ width: 300 }}
        >
          <div
            data-testid="layout-controls"
            className="term-scroll flex h-full w-[300px] flex-col gap-5 overflow-y-auto p-4"
          >
            <PlaybackPanel />
            <ProjectPanel />
            <FrameInspector />
            <ElementsPanel />
            <div className="mt-auto pt-4 text-[9px] uppercase tracking-[0.18em] text-[#525c54]">
              TFrame · frame-layer
            </div>
          </div>
        </aside>

        <main
          data-testid="workspace-main"
          className="relative flex min-w-0 flex-1 flex-col"
        >
          <CanvasToolbar />
          <Artboard />
        </main>

        <aside
          data-testid="inspector-sidebar"
          className="sidebar-shell shrink-0 overflow-hidden border-l border-[#252b27] bg-[#0f1311]"
          style={{ width: 360 }}
        >
          <div
            data-testid="inspector-controls"
            className="term-scroll flex h-full w-[360px] flex-col gap-5 overflow-y-auto p-4"
          >
            <ElementInspector />
            {isLayer && <EffectInspector />}
          </div>
        </aside>
      </div>
    </div>
  )
}
