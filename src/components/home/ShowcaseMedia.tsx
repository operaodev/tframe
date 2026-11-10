import { Slash } from 'lucide-react'
import type { EffectId } from '@/lib/types'
import type { ShowcasePalette } from '@/components/home/showcasePalettes'
import { useShowcaseMedia } from '@/components/home/hooks/useShowcaseMedia'

interface ShowcaseMediaProps {
  src: string
  alt: string
  filter: EffectId
  palette: ShowcasePalette
  cut: number
  aspect: number
  animated?: boolean
  interactive?: boolean
  onCutChange?: (value: number) => void
  className?: string
}

export function ShowcaseMedia({
  src,
  alt,
  filter,
  palette,
  cut,
  aspect,
  animated = false,
  interactive = false,
  onCutChange,
  className = '',
}: ShowcaseMediaProps) {
  const {
    containerRef,
    canvasRef,
    effectClip,
    line,
    dragging,
    startDrag,
    moveDrag,
    endDrag,
    handleKey,
  } = useShowcaseMedia({ src, filter, palette, cut, animated, interactive, onCutChange })

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-2xl border border-[var(--tf-border-strong)] bg-[var(--tf-media-bg)] ${className}`}
      style={{ aspectRatio: String(aspect) }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="absolute inset-0 h-full w-full select-none object-cover"
      />

      <div className="absolute inset-0" style={{ clipPath: effectClip }}>
        <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
      </div>

      <svg
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line
          x1={line.start.x * 100}
          y1={line.start.y * 100}
          x2={line.end.x * 100}
          y2={line.end.y * 100}
          stroke="rgba(8,10,9,0.8)"
          strokeWidth={1.6}
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={line.start.x * 100}
          y1={line.start.y * 100}
          x2={line.end.x * 100}
          y2={line.end.y * 100}
          stroke="rgba(240,242,234,0.7)"
          strokeWidth={0.55}
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {interactive && onCutChange && (
        <button
          type="button"
          aria-label="Mover el corte diagonal"
          title="Arrastra para mover el corte"
          className={`absolute z-30 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-2 border-[var(--tf-accent)] bg-[var(--tf-handle-bg)] text-[var(--tf-handle-fg)] shadow-[0_0_0_6px_rgba(200,255,77,0.13)] transition active:cursor-grabbing ${
            dragging ? 'scale-105' : 'hover:scale-105'
          }`}
          style={{
            left: `${((line.start.x + line.end.x) / 2) * 100}%`,
            top: `${((line.start.y + line.end.y) / 2) * 100}%`,
          }}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={handleKey}
        >
          <Slash size={16} strokeWidth={2.4} />
        </button>
      )}

      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-[var(--tf-frame-ring)]" />
    </div>
  )
}
