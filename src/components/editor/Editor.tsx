/** Shell del editor: barra superior, laterales y lienzo. */
import { useEffect } from 'react'
import { useEditorStore } from '@/state/editorStore'
import { Topbar } from '@/components/editor/Topbar'
import { ProjectPanel } from '@/components/editor/ProjectPanel'
import { LayersPanel } from '@/components/editor/LayersPanel'
import { LayerInspector } from '@/components/editor/LayerInspector'
import { LayoutPanel } from '@/components/editor/LayoutPanel'
import { PlaybackPanel } from '@/components/editor/PlaybackPanel'
import { EffectInspector } from '@/components/editor/EffectInspector'
import { CanvasToolbar } from '@/components/editor/CanvasToolbar'
import { Artboard } from '@/components/editor/Artboard'
import { ExportDialog } from '@/components/editor/ExportDialog'

export function Editor() {
  const hasSource = useEditorStore((state) => state.layers.some((layer) => layer.source))
  const selectedLayer = useEditorStore((state) =>
    state.layers.find((layer) => layer.id === state.selectedLayerId),
  )
  const exportOpen = useEditorStore((state) => state.exportOpen)
  const loadImage = useEditorStore((state) => state.loadImage)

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
          className={`sidebar-shell shrink-0 overflow-hidden border-r bg-[#0f1311] ${
            hasSource ? 'border-[#252b27]' : 'border-transparent'
          }`}
          style={{ width: hasSource ? 288 : 0 }}
        >
          {hasSource && (
            <div
              data-testid="layout-controls"
              className="sidebar-enter-left term-scroll flex h-full w-[288px] flex-col gap-5 overflow-y-auto p-4"
            >
              <PlaybackPanel />
              <ProjectPanel />
              <LayersPanel />
              {selectedLayer && <LayerInspector layer={selectedLayer} />}
              <LayoutPanel />
              <div className="mt-auto pt-4 text-[9px] uppercase tracking-[0.18em] text-[#525c54]">
                TFrame · v0.2
              </div>
            </div>
          )}
        </aside>

        <main
          data-testid="workspace-main"
          className="relative flex min-w-0 flex-1 flex-col"
        >
          {hasSource && <CanvasToolbar />}
          <Artboard />
        </main>

        <aside
          data-testid="inspector-sidebar"
          className={`sidebar-shell shrink-0 overflow-hidden border-l bg-[#0f1311] ${
            hasSource ? 'border-[#252b27]' : 'border-transparent'
          }`}
          style={{ width: hasSource ? 322 : 0 }}
        >
          {hasSource && selectedLayer && (
            <div
              data-testid="inspector-controls"
              className="sidebar-enter-right term-scroll h-full w-[322px] overflow-y-auto p-4"
            >
              <EffectInspector />
            </div>
          )}
        </aside>
      </div>

      {exportOpen && <ExportDialog />}
    </div>
  )
}
