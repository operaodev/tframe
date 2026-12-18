/** Shell del editor: frame a la izquierda, inspector de capa/efecto a la derecha. */
import { Layout, LayoutContent, LayoutPanel } from '@astryxdesign/core/Layout'
import { Theme } from '@astryxdesign/core/theme'
import { Topbar } from '@/components/editor/Topbar'
import { ProjectPanel } from '@/components/editor/ProjectPanel'
import { FrameInspector } from '@/components/editor/FrameInspector'
import { LayersPanel } from '@/components/editor/LayersPanel'
import { LayerInspector } from '@/components/editor/LayerInspector'
import { LayoutPanel as DivisionPanel } from '@/components/editor/LayoutPanel'
import { EffectInspector } from '@/components/editor/EffectInspector'
import { CanvasToolbar } from '@/components/editor/CanvasToolbar'
import { Artboard } from '@/components/editor/Artboard'
import { ExportDialog } from '@/components/editor/ExportDialog'
import { useEditorShell } from '@/components/editor/hooks/useEditorShell'
import { defaultThemeSlug, themes } from '@/astryx-themes'

export function Editor() {
  const { selectedLayer, showEffectInspector, exportOpen } = useEditorShell()

  return (
    <Theme theme={themes[defaultThemeSlug]} mode="dark">
      <div
        data-testid="editor"
        className="h-dvh overflow-hidden bg-[#080a09] text-[#f0f2ea]"
      >
        <Layout
          height="fill"
          padding={0}
          header={<Topbar />}
          start={
            <LayoutPanel
              data-testid="layout-sidebar"
              width={300}
              padding={0}
              isScrollable={false}
              hasDivider
              label="Proyecto, frame y capas"
              className="bg-[#0f1311]"
            >
              <div
                data-testid="layout-controls"
                className="sidebar-enter-left term-scroll flex h-full w-[300px] flex-col gap-5 overflow-y-auto p-4"
              >
                <ProjectPanel />
                <FrameInspector />
                <LayersPanel />
                <div className="mt-auto pt-4 text-[9px] uppercase tracking-[0.18em] text-[#525c54]">
                  TFRAMES · frame
                </div>
              </div>
            </LayoutPanel>
          }
          content={
            <LayoutContent padding={0} isScrollable={false}>
              <main
                data-testid="workspace-main"
                className="relative flex h-full min-w-0 flex-col"
              >
                <CanvasToolbar />
                <Artboard />
              </main>
            </LayoutContent>
          }
          end={
            <LayoutPanel
              data-testid="inspector-sidebar"
              width={360}
              padding={0}
              isScrollable={false}
              hasDivider
              label="Inspector de capa y efecto"
              className="bg-[#0f1311]"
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
                      <DivisionPanel />
                    </>
                  )
                )}
              </div>
            </LayoutPanel>
          }
        />

        {exportOpen && <ExportDialog />}
      </div>
    </Theme>
  )
}
