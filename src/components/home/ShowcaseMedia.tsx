import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { Slash } from 'lucide-react'
import { createDefaultEffect } from '@/lib/ascii/presets'
import { createEffectRenderer } from '@/lib/effects/registry'
import { clipPathFor, diagonalBandPolygon, diagonalLine } from '@/lib/layout/layout'
import type { EffectId, TerminalEffect } from '@/lib/types'
import type { ShowcasePalette } from '@/components/home/showcasePalettes'

function showcaseEffect(filter: EffectId, palette: ShowcasePalette): TerminalEffect {
  const effect = createDefaultEffect('Showcase', undefined, 7241, filter)
  return {
    ...effect,
    fg: palette.fg,
    bg: palette.bg,
    accent: palette.accent,
    columns: filter === 'pixelart' ? 200 : filter === 'matrix' ? 136 : 200,
    brightness: 1.06,
    contrast: 1.22,
    sparkle: filter === 'matrix' ? 0.058 : 0.03,
    sparkleSpeed: filter === 'matrix' ? 0.92 : 1,
    glow: filter === 'matrix' ? 0.52 : 0.36,
    scanlines: 0.16,
    randomGlyphs: false,
    customCharset: filter === 'ascii' ? '.:-=+*#%@01<>[]' : '',
  }
}

function clampCut(value: number): number {
  return Math.max(0.18, Math.min(0.82, value))
}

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
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragRef = useRef<{ startCut: number; y: number; height: number } | null>(null)
  const lastTickRef = useRef(-1)
  const rafRef = useRef(0)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [fontsReady, setFontsReady] = useState(false)
  const [dragging, setDragging] = useState(false)

  const config = useMemo(() => showcaseEffect(filter, palette), [filter, palette])
  const effectClip = useMemo(
    () => clipPathFor(diagonalBandPolygon('down', 0, clampCut(cut))),
    [cut],
  )
  const line = useMemo(() => diagonalLine('down', 2 * clampCut(cut) - 1), [cut])

  useEffect(() => {
    let alive = true
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    img
      .decode()
      .then(() => {
        if (alive) setImage(img)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [src])

  useEffect(() => {
    let alive = true
    document.fonts.ready.then(() => {
      if (alive) setFontsReady(true)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const node = containerRef.current
    if (!node) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect) return
      setSize({ width: rect.width, height: rect.height })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!image || !canvas || !fontsReady || size.width < 2 || size.height < 2) {
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const width = Math.max(2, Math.round(size.width * dpr))
    const height = Math.max(2, Math.round(size.height * dpr))
    const renderer = createEffectRenderer({
      image,
      imageWidth: image.naturalWidth,
      imageHeight: image.naturalHeight,
      region: { x: 0, y: 0, w: 1, h: 1 },
      effect: config,
      width,
      height,
      canvas,
    })

    if (!animated) {
      renderer.render(0)
      return
    }

    const start = performance.now()
    lastTickRef.current = -1
    const loop = (now: number) => {
      const tick = Math.floor(((now - start) / 1000) * 20)
      if (tick !== lastTickRef.current) {
        lastTickRef.current = tick
        renderer.render(tick)
      }
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [image, config, size.width, size.height, fontsReady, animated])

  const startDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (!interactive || !onCutChange) return
    const bounds = containerRef.current?.getBoundingClientRect()
    if (!bounds) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { startCut: cut, y: event.clientY, height: bounds.height }
    setDragging(true)
  }

  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || !onCutChange) return
    onCutChange(
      clampCut(drag.startCut + (event.clientY - drag.y) / Math.max(1, drag.height) / 2),
    )
  }

  const endDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    dragRef.current = null
    setDragging(false)
  }

  const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!onCutChange) return
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      return
    }
    event.preventDefault()
    const direction = event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1
    onCutChange(clampCut(cut + direction * 0.01))
  }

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
