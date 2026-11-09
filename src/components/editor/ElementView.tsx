import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { GripVertical } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { beginHistoryTransaction, endHistoryTransaction } from '@/lib/persistence/history'
import { TerminalEffect } from '@/components/editor/TerminalEffect'
import { clipPathFor, getPaneGeometries } from '@/lib/layout/layout'
import { createShapeFadeMask } from '@/lib/layout/shapeFade'
import type { CanvasElement, ElementStyle } from '@/lib/types'

interface ElementViewProps {
  element: CanvasElement
  isRoot?: boolean
}

type DragMode = 'move' | 'resize'

interface DragState {
  elementId: string
  mode: DragMode
  startX: number
  startY: number
  startLeft: number
  startTop: number
  startWidth: number
  startHeight: number
}

function cssStyle(style: ElementStyle): CSSProperties {
  return {
    position: style.position,
    top: style.top ?? undefined,
    right: style.right ?? undefined,
    bottom: style.bottom ?? undefined,
    left: style.left ?? undefined,
    width: style.width ?? undefined,
    height: style.height ?? undefined,
    minWidth: style.minWidth || undefined,
    minHeight: style.minHeight || undefined,
    margin: style.margin || undefined,
    padding: style.padding || undefined,
    zIndex: style.zIndex || undefined,
    overflow: style.overflow,
    borderRadius: style.borderRadius || undefined,
    display: style.display,
    flexDirection: style.display === 'flex' ? style.flexDirection : undefined,
    flexWrap: style.display === 'flex' ? style.flexWrap : undefined,
    justifyContent: style.display === 'flex' ? style.justifyContent : undefined,
    alignItems: style.display === 'flex' ? style.alignItems : undefined,
    gap: style.gap || undefined,
    gridTemplateColumns:
      style.display === 'grid'
        ? `repeat(${style.gridColumns}, minmax(0, 1fr))`
        : undefined,
    gridTemplateRows:
      style.display === 'grid' ? `repeat(${style.gridRows}, minmax(0, 1fr))` : undefined,
    fontSize: undefined,
    lineHeight: undefined,
    color: undefined,
    textAlign: undefined,
    fontWeight: undefined,
    fontFamily: undefined,
  } as CSSProperties
}

function textStyle(element: CanvasElement): CSSProperties {
  const text = element.text
  if (!text) return {}
  return {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent:
      text.align === 'left'
        ? 'flex-start'
        : text.align === 'right'
          ? 'flex-end'
          : 'center',
    padding: element.style.padding,
    boxSizing: 'border-box',
    whiteSpace: 'pre-wrap',
    overflow: 'hidden',
    lineHeight: text.lineHeight,
    color: text.color,
    fontSize: text.fontSize,
    fontWeight: text.fontWeight,
    textAlign: text.align,
    fontFamily:
      text.font === 'mono'
        ? 'var(--font-mono)'
        : text.font === 'display'
          ? 'var(--font-display)'
          : 'var(--font-sans)',
  }
}

export function ElementView({ element, isRoot = false }: ElementViewProps) {
  const selectedElementId = useEditorStore((state) => state.selectedElementId)
  const selectElement = useEditorStore((state) => state.selectElement)
  const updateElementStyle = useEditorStore((state) => state.updateElementStyle)
  const playing = useEditorStore((state) => state.playing)
  const fps = useEditorStore((state) => state.fps)
  const zoom = useEditorStore((state) => state.zoom)
  const rootRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const [box, setBox] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect) return
      setBox({ width: rect.width, height: rect.height })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const selected = element.id === selectedElementId
  const style = cssStyle(element.style)

  const paneGeometries = useMemo(() => {
    if (element.layout.count <= 1) return []
    return getPaneGeometries(
      {
        count: element.layout.count,
        orientation: element.layout.orientation,
        cuts: element.layout.cuts,
        diagonalDirection: element.layout.diagonalDirection,
      },
      Array.from({ length: element.layout.count }, (_, index) => `pane-${index}`),
    )
  }, [element.layout])

  const maskImage = useMemo(() => {
    const mask = element.mask
    if (!mask?.enabled || box.width < 2 || box.height < 2) return null
    return createShapeFadeMask({
      layerWidth: box.width,
      layerHeight: box.height,
      shape: mask.shape,
      shapeRect: mask.rect,
      mode: mask.mode === 'inside' ? 'inside-out' : 'outside-in',
      fade: mask.fade,
      customMask: mask.customMask,
      maxWidth: 512,
    })
  }, [element.mask, box.width, box.height])

  const contentMaskStyle: CSSProperties | undefined = maskImage
    ? {
        maskImage: `url("${maskImage.dataUrl}")`,
        WebkitMaskImage: `url("${maskImage.dataUrl}")`,
        maskSize: '100% 100%',
        WebkitMaskSize: '100% 100%',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }
    : undefined

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>, mode: DragMode) => {
    if (element.kind === 'frame') return
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    beginHistoryTransaction()
    dragRef.current = {
      elementId: element.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: element.style.left ?? 0,
      startTop: element.style.top ?? 0,
      startWidth: element.style.width ?? box.width / Math.max(0.1, zoom),
      startHeight: element.style.height ?? box.height / Math.max(0.1, zoom),
    }
  }

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = (event.clientX - drag.startX) / Math.max(0.1, zoom)
    const dy = (event.clientY - drag.startY) / Math.max(0.1, zoom)
    if (drag.mode === 'move') {
      updateElementStyle(drag.elementId, {
        position:
          element.style.position === 'static' ? 'relative' : element.style.position,
        left: Math.round(drag.startLeft + dx),
        top: Math.round(drag.startTop + dy),
      })
    } else {
      updateElementStyle(drag.elementId, {
        width: Math.max(1, Math.round(drag.startWidth + dx)),
        height: Math.max(1, Math.round(drag.startHeight + dy)),
        right: null,
        bottom: null,
      })
    }
  }

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    dragRef.current = null
    endHistoryTransaction()
  }

  return (
    <div
      ref={rootRef}
      data-testid={isRoot ? 'frame-root' : `element-${element.id}`}
      style={{
        ...style,
        opacity: element.visible ? element.opacity : 0,
        pointerEvents: element.visible ? 'auto' : 'none',
      }}
      onClick={(event) => {
        event.stopPropagation()
        selectElement(element.id)
      }}
    >
      <div style={{ position: 'absolute', inset: 0, ...contentMaskStyle }}>
        {element.source && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url("${element.source.url}")`,
              backgroundSize: element.style.backgroundSize,
              backgroundRepeat: element.style.backgroundRepeat,
              backgroundPosition: element.style.backgroundPosition,
              opacity: element.backgroundOpacity,
              pointerEvents: 'none',
            }}
          />
        )}

        {element.effect &&
          element.source &&
          box.width > 1 &&
          box.height > 1 &&
          (paneGeometries.length > 1 ? (
            paneGeometries.map((geometry, index) => (
              <div
                key={`pane-${index}`}
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  clipPath: clipPathFor(geometry.polygon),
                }}
              >
                <TerminalEffect
                  image={element.source!.image}
                  imageWidth={element.source!.width}
                  imageHeight={element.source!.height}
                  effect={element.effect!}
                  playing={playing}
                  fps={fps}
                  cssWidth={box.width * zoom}
                  cssHeight={box.height * zoom}
                  dpr={Math.min(window.devicePixelRatio || 1, 1.5)}
                  opacity={1}
                />
              </div>
            ))
          ) : (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
              }}
            >
              <TerminalEffect
                image={element.source.image}
                imageWidth={element.source.width}
                imageHeight={element.source.height}
                effect={element.effect}
                playing={playing}
                fps={fps}
                cssWidth={box.width * zoom}
                cssHeight={box.height * zoom}
                dpr={Math.min(window.devicePixelRatio || 1, 1.5)}
                opacity={1}
              />
            </div>
          ))}

        {element.text && <div style={textStyle(element)}>{element.text.value}</div>}
      </div>

      {element.children.map((child) => (
        <ElementView key={child.id} element={child} />
      ))}

      {selected && !isRoot && (
        <>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              border: '1px solid #c8ff4d',
              pointerEvents: 'none',
              zIndex: 20,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 4,
              top: 4,
              zIndex: 21,
              display: 'flex',
              cursor: 'move',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 3,
              border: '1px solid #080a09',
              background: '#c8ff4d',
              color: '#080a09',
              width: 18,
              height: 18,
              touchAction: 'none',
            }}
            onPointerDown={(event) => startDrag(event, 'move')}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <GripVertical size={10} />
          </div>
          <div
            style={{
              position: 'absolute',
              right: 4,
              bottom: 4,
              zIndex: 21,
              width: 12,
              height: 12,
              cursor: 'nwse-resize',
              border: '1px solid #080a09',
              background: '#c8ff4d',
              borderRadius: 2,
              touchAction: 'none',
            }}
            onPointerDown={(event) => startDrag(event, 'resize')}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          />
        </>
      )}
    </div>
  )
}
