/** Shell del editor: frame a la izquierda, inspector de capa/efecto a la derecha. */
import { Topbar } from '@/components/editor/Topbar'
import { ProjectPanel } from '@/components/editor/ProjectPanel'
import { FrameInspector } from '@/components/editor/FrameInspector'
import { LayersPanel } from '@/components/editor/LayersPanel'
import { LayerInspector } from '@/components/editor/LayerInspector'
import { LayoutPanel } from '@/components/editor/LayoutPanel'
import { PlaybackPanel } from '@/components/editor/PlaybackPanel'
import { EffectInspector } from '@/components/editor/EffectInspector'
import { CanvasToolbar } from '@/components/editor/CanvasToolbar'
import { Artboard } from '@/components/editor/Artboard'
import { ExportDialog } from '@/components/editor/ExportDialog'
import { useEditorShell } from '@/components/editor/hooks/useEditorShell'

export function Editor() {
  const { selectedLayer, showEffectInspector, exportOpen } = useEditorShell()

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
            className="sidebar-enter-left term-scroll flex h-full w-[300px] flex-col gap-5 overflow-y-auto p-4"
          >
            <PlaybackPanel />
            <ProjectPanel />
            <FrameInspector />
            <LayersPanel />
            <div className="mt-auto pt-4 text-[9px] uppercase tracking-[0.18em] text-[#525c54]">
              TFrame · frame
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
            className="sidebar-enter-right term-scroll flex h-full w-[360px] flex-col gap-5 overflow-y-auto p-4"
          >
            {showEffectInspector ? (
              <EffectInspector />
            ) : (
              selectedLayer && (
                <>
                  <LayerInspector layer={selectedLayer} />
                  <LayoutPanel />
                </>
              )
            )}
          </div>
        </aside>
      </div>

      {exportOpen && <ExportDialog />}
    </div>
  )
}
