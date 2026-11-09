/** Panel individual del lienzo: efecto, etiqueta y acciones. */
import { memo } from 'react'
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { Eraser, GripVertical } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { clipPathFor } from '@/lib/layout/layout'
import type {
  PaneGeometry,
  PaneRect,
  PaneState,
  ShapeMask,
  TerminalEffect as TerminalEffectConfig,
} from '@/lib/types'
import { TerminalEffect } from '@/components/editor/TerminalEffect'

interface DiagramPaneProps {
  pane: PaneState
  index: number
  geometry: PaneGeometry
  effect: TerminalEffectConfig | null
  renderGeometry?: PaneGeometry
  mask?: ShapeMask
  maskRect?: PaneRect
  label?: string
  image: CanvasImageSource
  imageWidth: number
  imageHeight: number
  playing: boolean
  fps: number
  artboardWidth: number
  artboardHeight: number
  dpr: number
  selected: boolean
  dropTarget: boolean
  onSelect: (paneId: string) => void
  onContextMenu: (event: ReactMouseEvent<HTMLDivElement>, paneId: string) => void
  onClear: (pane: PaneState, index: number) => void
  onHover: (paneId: string | null) => void
}

function labelStyle(geometry: PaneGeometry): CSSProperties {
  const transforms: Record<PaneGeometry['labelCorner'], string> = {
    'top-left': 'translate(0, 0)',
    'top-right': 'translate(-100%, 0)',
    'bottom-left': 'translate(0, -100%)',
    'bottom-right': 'translate(-100%, -100%)',
  }
  return {
    left: `${geometry.labelPoint.x * 100}%`,
    top: `${geometry.labelPoint.y * 100}%`,
    transform: transforms[geometry.labelCorner],
  }
}

export const DiagramPane = memo(function DiagramPane({
  pane,
  index,
  geometry,
  effect,
  renderGeometry,
  mask,
  maskRect,
  label,
  image,
  imageWidth,
  imageHeight,
  playing,
  fps,
  artboardWidth,
  artboardHeight,
  dpr,
  selected,
  dropTarget,
  onSelect,
  onContextMenu,
  onClear,
  onHover,
}: DiagramPaneProps) {
  const { t } = useI18n()
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({ id: pane.id })
  const { setNodeRef: setDropRef } = useDroppable({ id: pane.id })

  const stopPointer = (event: ReactPointerEvent) => {
    event.stopPropagation()
  }

  const maskStyle =
    mask && maskRect
      ? {
          maskImage: `url(${mask.dataUrl})`,
          WebkitMaskImage: `url(${mask.dataUrl})`,
          maskSize: `${maskRect.w * artboardWidth}px ${maskRect.h * artboardHeight}px`,
          WebkitMaskSize: `${maskRect.w * artboardWidth}px ${maskRect.h * artboardHeight}px`,
          maskPosition: `${maskRect.x * artboardWidth}px ${maskRect.y * artboardHeight}px`,
          WebkitMaskPosition: `${maskRect.x * artboardWidth}px ${maskRect.y * artboardHeight}px`,
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
        }
      : undefined

  return (
    <div
      ref={setDropRef}
      data-testid={`pane-${index}`}
      className="absolute inset-0"
      style={{
        clipPath: clipPathFor(geometry.polygon),
        opacity: isDragging ? 0.3 : 1,
      }}
      onClick={(event) => {
        event.stopPropagation()
        onSelect(pane.id)
      }}
      onContextMenu={(event) => onContextMenu(event, pane.id)}
      onMouseEnter={() => onHover(pane.id)}
      onMouseLeave={() => onHover(null)}
    >
      {effect && (
        <div className="absolute inset-0" style={maskStyle}>
          <TerminalEffect
            image={image}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            effect={effect}
            playing={playing}
            fps={fps}
            cssWidth={artboardWidth}
            cssHeight={artboardHeight}
            dpr={dpr}
            opacity={pane.opacity ?? 1}
            bounds={(renderGeometry ?? geometry).bounds}
            clip={(renderGeometry ?? geometry).polygon}
          />
        </div>
      )}

      {selected && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'rgba(200, 255, 77, 0.025)' }}
        />
      )}

      {dropTarget && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(200,255,77,0.16), rgba(200,255,77,0.05) 65%)',
          }}
        />
      )}

      <div
        data-testid={`pane-label-${index}`}
        className="absolute z-10 flex items-center gap-1.5"
        style={labelStyle(geometry)}
      >
        <span
          ref={setDragRef}
          {...attributes}
          {...listeners}
          data-testid={`pane-drag-handle-${index}`}
          className="inline-flex max-w-[165px] cursor-grab touch-none items-center gap-1.5 truncate rounded-sm border border-[#c8ff4d]/30 bg-black/75 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.12em] text-[#e9f5cf] backdrop-blur-sm active:cursor-grabbing"
          title={t('dragPanelHint')}
        >
          <GripVertical size={10} className="shrink-0 text-[#8d978f]" />
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: effect?.fg ?? '#41604f' }}
          />
          {label ?? `${t('panel')} ${index + 1}`}
        </span>
        <button
          type="button"
          data-testid={`pane-clear-${index}`}
          onPointerDown={stopPointer}
          onClick={(event) => {
            event.stopPropagation()
            onClear(pane, index)
          }}
          disabled={!effect}
          className="inline-flex h-5 w-5 items-center justify-center rounded-sm border border-[#c8ff4d]/25 bg-black/75 text-[#9aa59c] backdrop-blur-sm transition hover:border-[#c8ff4d]/60 hover:text-[#eef7db] disabled:cursor-not-allowed disabled:opacity-30"
          title={t('clearPanel')}
          aria-label={t('clearPanel')}
        >
          <Eraser size={11} />
        </button>
      </div>
    </div>
  )
})
