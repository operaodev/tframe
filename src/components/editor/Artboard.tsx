/** Lienzo interactivo: fondo del frame, capas, paneles, handles y drag & drop. */
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { GripVertical, ImagePlus, Opacity, Palette } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { svgPointsFor } from '@/lib/layout/layout'
import { useToast } from '@/hooks/useToast'
import { DiagramPane } from '@/components/editor/DiagramPane'
import { useArtboardWorkspace } from '@/components/editor/hooks/useArtboardWorkspace'
import { useArtboardData } from '@/components/editor/hooks/useArtboardData'
import { useLayerDrag } from '@/components/editor/hooks/useLayerDrag'
import { useCutDrag } from '@/components/editor/hooks/useCutDrag'
import { usePaneInteractions } from '@/components/editor/hooks/usePaneInteractions'
import { useArtboardFiles } from '@/components/editor/hooks/useArtboardFiles'

function percent(value: number): string {
  return `${value * 100}%`
}

function clampMenu(value: number, max: number): number {
  return Math.max(8, Math.min(value, Math.max(8, max)))
}

export function Artboard() {
  const { t } = useI18n()
  const canvas = useEditorStore((state) => state.canvas)
  const frameBackground = useEditorStore((state) => state.frameBackground)
  const layers = useEditorStore((state) => state.layers)
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId)
  const selectedPaneId = useEditorStore((state) => state.selectedPaneId)
  const selection = useEditorStore((state) => state.selection)
  const zoom = useEditorStore((state) => state.zoom)
  const playing = useEditorStore((state) => state.playing)
  const fps = useEditorStore((state) => state.fps)
  const selectLayer = useEditorStore((state) => state.selectLayer)

  const selectedLayer = layers.find((layer) => layer.id === selectedLayerId) ?? layers[0]
  const hasContent =
    frameBackground.source !== null || layers.some((layer) => layer.source)

  const { workspaceRef, artboardRef, displayWidth, displayHeight } = useArtboardWorkspace(
    canvas.width,
    canvas.height,
  )
  const {
    dpr,
    layerGeometries,
    compositeSources,
    maskStyles,
    selectedGeometries,
    selectedDiagonalLines,
  } = useArtboardData(layers, canvas.width, canvas.height, fps, selectedLayer)
  const { toast, showToast } = useToast()
  const {
    layerRefs,
    draggingLayer,
    startLayerDrag,
    moveLayerDrag,
    endLayerDrag,
    layerTransformHandles,
  } = useLayerDrag(layers, zoom)
  const {
    draggingCut,
    startCutDrag,
    moveCutDrag,
    endCutDrag,
    startDiagonalDrag,
    moveDiagonal,
  } = useCutDrag(layers, layerRefs)
  const pane = usePaneInteractions({
    layers,
    canvasWidth: canvas.width,
    artboardRef,
    layerGeometries,
    compositeSources,
    showToast,
  })
  const {
    fileInputRef,
    fileHover,
    setFileHover,
    handleFile,
    handleFrameBackground,
    handleDragOverFiles,
    handleDrop,
  } = useArtboardFiles(selectedLayer?.id)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={workspaceRef}
        className="term-workspace relative flex min-h-0 flex-1 overflow-auto"
        onDragOver={handleDragOverFiles}
        onDragLeave={(event) => {
          const next = event.relatedTarget
          if (next instanceof Node && event.currentTarget.contains(next)) return
          setFileHover(false)
        }}
        onDrop={handleDrop}
      >
        {hasContent ? (
          <div className="relative min-h-full min-w-full p-[22px]">
            <div
              ref={artboardRef}
              data-testid="artboard"
              className="relative m-auto overflow-hidden rounded-md border border-[#2b322d] bg-black shadow-[0_0_60px_rgba(200,255,77,0.08)]"
              style={{
                width: displayWidth,
                height: displayHeight,
                opacity: canvas.opacity,
              }}
              onClick={() => selectLayer(selectedLayerId)}
            >
              {frameBackground.source && (
                <div
                  data-testid="frame-background"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundImage: `url("${frameBackground.source.url}")`,
                    backgroundSize: frameBackground.size,
                    backgroundRepeat: frameBackground.repeat,
                    backgroundPosition: frameBackground.position,
                    opacity: frameBackground.opacity,
                    pointerEvents: 'none',
                  }}
                />
              )}

              <DndContext
                sensors={pane.sensors}
                collisionDetection={pane.collisionDetection}
                onDragStart={pane.handleDndStart}
                onDragOver={pane.handleDndOver}
                onDragEnd={pane.handleDndEnd}
                onDragCancel={pane.handleDndCancel}
              >
                {layers.map((layer, layerIndex) => {
                  if (!layer.visible) return null
                  const geometries = layerGeometries.get(layer.id) ?? []
                  const visiblePanes = layer.panes.slice(0, layer.layout.count)
                  const isSelectedLayer = layer.id === selectedLayerId
                  const composite = compositeSources.get(layer.id) ?? null
                  const sourceImage = layer.source?.image ?? composite
                  const sourceWidth = layer.source?.width ?? composite?.width ?? 0
                  const sourceHeight = layer.source?.height ?? composite?.height ?? 0
                  const contentMaskStyle = maskStyles.get(layer.id)
                  return (
                    <div
                      key={layer.id}
                      ref={(node) => {
                        layerRefs.current[layer.id] = node
                      }}
                      className="absolute"
                      style={{
                        left: layer.x * zoom,
                        top: layer.y * zoom,
                        width: layer.width * zoom,
                        height: layer.height * zoom,
                        opacity: layer.opacity,
                      }}
                      onClick={(event) => {
                        event.stopPropagation()
                        selectLayer(layer.id)
                      }}
                    >
                      {layer.source && (
                        <div
                          data-testid={`layer-background-${layerIndex}`}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundImage: `url("${layer.source.url}")`,
                            backgroundSize: layer.backgroundSize,
                            backgroundRepeat: layer.backgroundRepeat,
                            backgroundPosition: layer.backgroundPosition,
                            opacity: layer.backgroundOpacity,
                            pointerEvents: 'none',
                            ...contentMaskStyle,
                          }}
                        />
                      )}

                      {sourceImage &&
                        visiblePanes.map((visiblePane, index) => {
                          const geometry = geometries[index]
                          if (!geometry) return null
                          return (
                            <DiagramPane
                              key={visiblePane.id}
                              pane={visiblePane}
                              index={index}
                              geometry={geometry}
                              effect={visiblePane.effect}
                              maskStyle={contentMaskStyle}
                              image={sourceImage}
                              imageWidth={sourceWidth}
                              imageHeight={sourceHeight}
                              playing={playing}
                              fps={fps}
                              artboardWidth={layer.width * zoom}
                              artboardHeight={layer.height * zoom}
                              dpr={dpr}
                              selected={
                                selection === 'pane' && visiblePane.id === selectedPaneId
                              }
                              dropTarget={visiblePane.id === pane.dropTargetId}
                              onSelect={pane.handleSelectPane}
                              onContextMenu={pane.openContextMenu}
                              onClear={pane.handleClear}
                              onHover={pane.setHoveredPaneId}
                            />
                          )
                        })}

                      {isSelectedLayer && selectedGeometries.length > 0 && (
                        <svg
                          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          {selectedGeometries.map((geometry) => {
                            const selected = geometry.paneId === selectedPaneId
                            const hovered = geometry.paneId === pane.hoveredPaneId
                            const target = geometry.paneId === pane.dropTargetId
                            return (
                              <polygon
                                key={geometry.paneId}
                                points={svgPointsFor(geometry.polygon)}
                                fill={target ? 'rgba(200,255,77,0.07)' : 'none'}
                                stroke={
                                  target
                                    ? '#c8ff4d'
                                    : selected
                                      ? '#c8ff4d'
                                      : hovered
                                        ? 'rgba(200,255,77,0.5)'
                                        : 'rgba(200,255,77,0.14)'
                                }
                                strokeWidth={
                                  target ? 2 : selected ? 1.4 : hovered ? 1.1 : 0.6
                                }
                                vectorEffect="non-scaling-stroke"
                                strokeLinejoin="round"
                              />
                            )
                          })}
                        </svg>
                      )}

                      {isSelectedLayer &&
                        layer.layout.orientation !== 'diagonal' &&
                        layer.layout.cuts.map((cut, index) => (
                          <div
                            key={index}
                            data-testid={`cut-handle-${index}`}
                            role="separator"
                            aria-orientation={
                              layer.layout.orientation === 'vertical'
                                ? 'vertical'
                                : 'horizontal'
                            }
                            className={`absolute z-30 touch-none ${
                              layer.layout.orientation === 'vertical'
                                ? 'cursor-col-resize'
                                : 'cursor-row-resize'
                            }`}
                            style={
                              layer.layout.orientation === 'vertical'
                                ? {
                                    left: percent(cut),
                                    top: 0,
                                    width: 14,
                                    height: '100%',
                                    transform: 'translateX(-50%)',
                                  }
                                : {
                                    left: 0,
                                    top: percent(cut),
                                    width: '100%',
                                    height: 14,
                                    transform: 'translateY(-50%)',
                                  }
                            }
                            onPointerDown={(event) => startCutDrag(event, layer, index)}
                            onPointerMove={moveCutDrag}
                            onPointerUp={endCutDrag}
                            onPointerCancel={endCutDrag}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <div
                              className={`absolute bg-[#c8ff4d]/30 transition-colors hover:bg-[#c8ff4d]/70 ${
                                draggingCut === index ? 'bg-[#c8ff4d]/80' : ''
                              } ${
                                layer.layout.orientation === 'vertical'
                                  ? 'inset-y-0 left-1/2 w-px'
                                  : 'inset-x-0 top-1/2 h-px'
                              }`}
                            />
                            <div
                              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#c8ff4d]/55 shadow-[0_0_8px_rgba(200,255,77,0.35)] transition-colors hover:bg-[#c8ff4d]/90 ${
                                draggingCut === index ? 'bg-[#c8ff4d]' : ''
                              } ${
                                layer.layout.orientation === 'vertical'
                                  ? 'h-8 w-1'
                                  : 'h-1 w-8'
                              }`}
                            />
                          </div>
                        ))}

                      {isSelectedLayer &&
                        selectedDiagonalLines.map(({ index, line }) => (
                          <div
                            key={`diagonal-handle-${index}`}
                            data-testid={`diagonal-handle-${index}`}
                            className="absolute z-30 touch-none"
                            style={{
                              left: percent((line.start.x + line.end.x) / 2),
                              top: percent((line.start.y + line.end.y) / 2),
                              transform: 'translate(-50%, -50%)',
                            }}
                            onPointerDown={(event) =>
                              startDiagonalDrag(event, layer, index)
                            }
                            onPointerMove={moveDiagonal}
                            onPointerUp={endCutDrag}
                            onPointerCancel={endCutDrag}
                          >
                            <div
                              className={`flex h-6 w-9 cursor-ns-resize items-center justify-center rounded border border-[#c8ff4d]/45 bg-black/80 text-[#dcff9a] backdrop-blur-sm transition ${
                                draggingCut === index
                                  ? 'border-[#c8ff4d] bg-[#c8ff4d]/20'
                                  : ''
                              }`}
                            >
                              <span className="text-[10px] leading-none">◢◤</span>
                            </div>
                          </div>
                        ))}

                      <div
                        data-testid={
                          isSelectedLayer
                            ? 'layer-move-handle'
                            : `layer-drag-${layerIndex}`
                        }
                        onPointerDown={(event) => startLayerDrag(event, layer, 'move')}
                        onPointerMove={moveLayerDrag}
                        onPointerUp={endLayerDrag}
                        onPointerCancel={endLayerDrag}
                        className={`absolute left-2 top-2 z-40 flex max-w-[70%] cursor-grab touch-none items-center gap-1 rounded border border-[#c8ff4d]/45 bg-black/80 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-[#e9f5cf] backdrop-blur-sm active:cursor-grabbing ${
                          draggingLayer ? 'border-[#c8ff4d]' : ''
                        }`}
                        title={layer.name}
                      >
                        <GripVertical size={10} />
                        <span className="truncate">{layer.name}</span>
                      </div>
                    </div>
                  )
                })}

                {selection === 'layer' && selectedLayer && (
                  <div
                    data-testid="layer-transform-box"
                    className="pointer-events-none absolute z-40 border border-[#c8ff4d]"
                    style={{
                      left: selectedLayer.x * zoom,
                      top: selectedLayer.y * zoom,
                      width: selectedLayer.width * zoom,
                      height: selectedLayer.height * zoom,
                    }}
                  >
                    {layerTransformHandles.map((handle) => (
                      <div
                        key={handle.mode}
                        data-testid={`layer-resize-${handle.mode}`}
                        onPointerDown={(event) =>
                          startLayerDrag(event, selectedLayer, handle.mode)
                        }
                        onPointerMove={moveLayerDrag}
                        onPointerUp={endLayerDrag}
                        onPointerCancel={endLayerDrag}
                        className={`pointer-events-auto absolute h-2.5 w-2.5 rounded-sm border border-[#080a09] bg-[#c8ff4d] ${handle.className}`}
                      />
                    ))}
                  </div>
                )}

                <DragOverlay
                  zIndex={9999}
                  dropAnimation={{
                    duration: 220,
                    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {pane.activePaneInfo ? (
                    <div
                      data-testid="pane-drag-overlay"
                      className="pointer-events-none w-[232px] rounded-lg border border-[#c8ff4d]/60 bg-[#111412]/95 p-3 shadow-[0_18px_50px_rgba(0,0,0,0.7),0_0_28px_rgba(200,255,77,0.16)] backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[#e9f5cf]">
                          <GripVertical size={12} />
                          {t('panel')} {pane.activePaneInfo.index + 1}
                        </span>
                        <span className="h-2 w-2 rounded-full bg-[#c8ff4d]" />
                      </div>
                      <div className="mt-2 h-16 overflow-hidden rounded border border-[#242b26] bg-[#080a09] p-2">
                        <div className="font-mono text-[10px] leading-[1.3] text-[#f0f2ea]">
                          ｱｲｳｴｵ 01001
                          <br />
                          {pane.activePaneInfo.pane.effect
                            ? `${pane.activePaneInfo.pane.effect.filter.toUpperCase()} · ${pane.activePaneInfo.pane.effect.preset}`
                            : `> ${t('emptyPanel')}`}
                          <br />
                          {pane.activePaneInfo.pane.effect
                            ? `${pane.activePaneInfo.pane.effect.columns} col`
                            : '> _'}
                        </div>
                      </div>
                      <p className="mt-2 text-[9px] uppercase tracking-[0.12em] text-[#8d978f]">
                        {t('dragToSwap')}
                      </p>
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </div>
          </div>
        ) : (
          <div
            data-testid="empty-state"
            className="flex min-h-full w-full items-center justify-center p-6"
          >
            <div className="flex max-w-md flex-col items-center gap-4 text-center">
              <div className="font-mono text-3xl text-[#c8ff4d] [text-shadow:0_0_20px_rgba(200,255,77,0.65)]">
                &gt;_
              </div>
              <h2 className="text-xl font-medium text-[#f5f7ee]">{t('noImageTitle')}</h2>
              <p className="max-w-sm text-sm leading-relaxed text-[#9cc4ad]">
                {t('noImageBody')}
              </p>
              <button
                type="button"
                data-testid="empty-upload-button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 inline-flex items-center gap-2 rounded border border-[#c8ff4d]/60 bg-[#c8ff4d]/10 px-4 py-2 text-sm text-[#e9f5cf] transition hover:bg-[#c8ff4d]/20"
              >
                <ImagePlus size={16} />
                {t('browse')}
              </button>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-testid="empty-background-color"
                  onClick={() => handleFrameBackground('color')}
                  className="inline-flex items-center gap-2 rounded border border-[#2b322d] bg-[#151917] px-3 py-1.5 text-[11px] text-[#b7c0b7] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
                >
                  <Palette size={14} />
                  {t('useColorBackground')}
                </button>
                <button
                  type="button"
                  data-testid="empty-background-gradient"
                  onClick={() => handleFrameBackground('gradient')}
                  className="inline-flex items-center gap-2 rounded border border-[#2b322d] bg-[#151917] px-3 py-1.5 text-[11px] text-[#b7c0b7] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
                >
                  <Opacity size={14} />
                  {t('useGradientBackground')}
                </button>
              </div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7f8a81]">
                {t('supportedFormats')}
              </p>
            </div>
          </div>
        )}

        {fileHover && (
          <div
            data-testid="image-drop-overlay"
            className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center border-2 border-dashed border-[#c8ff4d] bg-black/60 backdrop-blur-sm"
          >
            <div className="rounded border border-[#c8ff4d]/50 bg-black/80 px-4 py-3 text-sm text-[#e9f5cf]">
              {t('dropImage')}
            </div>
          </div>
        )}
      </div>

      {pane.contextMenu && pane.contextInfo && (
        <>
          <div
            className="fixed inset-0 z-40"
            onMouseDown={() => pane.setContextMenu(null)}
            onContextMenu={(event) => {
              event.preventDefault()
              pane.setContextMenu(null)
            }}
          />
          <div
            data-testid="pane-context-menu"
            className="fixed z-50 min-w-[190px] overflow-hidden rounded border border-[#353d37] bg-[#111412] py-1 shadow-[0_10px_40px_rgba(0,0,0,0.6)]"
            style={{
              left: clampMenu(pane.contextMenu.x, window.innerWidth - 220),
              top: clampMenu(pane.contextMenu.y, window.innerHeight - 150),
            }}
          >
            <div className="px-3 py-1 text-[9px] uppercase tracking-[0.14em] text-[#7f8a81]">
              {t('panel')} {pane.contextInfo.index + 1}
            </div>
            <button
              type="button"
              data-testid="context-copy"
              onClick={() => pane.handleCopy(pane.contextMenu!.paneId)}
              className="block w-full px-3 py-1.5 text-left text-[11px] text-[#d7ddd5] transition hover:bg-[#c8ff4d]/10 hover:text-[#f5f7ee]"
            >
              {t('copyPanel')} {pane.contextInfo.index + 1}
            </button>
            {pane.clipboard && (
              <button
                type="button"
                data-testid="context-paste"
                onClick={() => pane.handlePaste(pane.contextMenu!.paneId)}
                className="block w-full px-3 py-1.5 text-left text-[11px] text-[#d7ddd5] transition hover:bg-[#c8ff4d]/10 hover:text-[#f5f7ee]"
              >
                {t('pastePanel')} {pane.contextInfo.index + 1}
              </button>
            )}
            <button
              type="button"
              data-testid="context-clear"
              onClick={() => {
                pane.handleClear(pane.contextInfo!.pane, pane.contextInfo!.index)
                pane.setContextMenu(null)
              }}
              className="block w-full px-3 py-1.5 text-left text-[11px] text-[#e18b8b] transition hover:bg-[#e18b8b]/10 hover:text-[#ffc0c0]"
            >
              {t('clearPanel')}
            </button>
          </div>
        </>
      )}

      {toast && (
        <div
          data-testid="toast"
          className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded border border-[#c8ff4d]/40 bg-black/90 px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-[#e9f5cf] shadow-[0_0_30px_rgba(200,255,77,0.15)]"
        >
          {toast}
        </div>
      )}

      <input
        ref={fileInputRef}
        data-testid="artboard-image-input"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          handleFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </div>
  )
}
