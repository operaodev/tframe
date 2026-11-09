/** Lienzo interactivo: frame raíz y capas DOM. */
import { useEffect, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { ImagePlus, Layers, Palette } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { elementHasContent } from '@/lib/elements'
import { ElementView } from '@/components/editor/ElementView'

interface WorkspaceSize {
  width: number
  height: number
}

const EMPTY_SIZE: WorkspaceSize = { width: 0, height: 0 }

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function Artboard() {
  const { t } = useI18n()
  const canvas = useEditorStore((state) => state.canvas)
  const frame = useEditorStore((state) => state.frame)
  const zoom = useEditorStore((state) => state.zoom)
  const autoFit = useEditorStore((state) => state.autoFit)
  const setZoom = useEditorStore((state) => state.setZoom)
  const setAutoFit = useEditorStore((state) => state.setAutoFit)
  const addElement = useEditorStore((state) => state.addElement)
  const loadImage = useEditorStore((state) => state.loadImage)
  const selectElement = useEditorStore((state) => state.selectElement)

  const workspaceRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [workspace, setWorkspace] = useState<WorkspaceSize>(EMPTY_SIZE)
  const [fileHover, setFileHover] = useState(false)

  const displayWidth = Math.max(1, Math.round(canvas.width * zoom))
  const displayHeight = Math.max(1, Math.round(canvas.height * zoom))
  const hasContent = elementHasContent(frame)

  useEffect(() => {
    const node = workspaceRef.current
    if (!node) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect) return
      setWorkspace({ width: rect.width, height: rect.height })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!autoFit || workspace.width < 10 || workspace.height < 10) return
    const margin = 48
    const fit = Math.min(
      (workspace.width - margin) / canvas.width,
      (workspace.height - margin) / canvas.height,
    )
    setZoom(clamp(fit, 0.1, 4), true)
  }, [autoFit, workspace, canvas.width, canvas.height, setZoom])

  useEffect(() => {
    const node = workspaceRef.current
    if (!node) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      setZoom(clamp(zoom * Math.exp(-event.deltaY * 0.0015), 0.1, 4))
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [zoom, setZoom])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      if (event.key === '+' || event.key === '=') {
        event.preventDefault()
        setZoom(clamp(zoom * 1.15, 0.1, 4))
      } else if (event.key === '-') {
        event.preventDefault()
        setZoom(clamp(zoom / 1.15, 0.1, 4))
      } else if (event.key === '0') {
        event.preventDefault()
        setAutoFit(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [zoom, setZoom, setAutoFit])

  const handleFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return
    void loadImage(file).catch(() => undefined)
  }

  const handleDragOverFiles = (event: DragEvent<HTMLDivElement>) => {
    if (event.dataTransfer.types.includes('Files')) {
      event.preventDefault()
      setFileHover(true)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    event.stopPropagation()
    setFileHover(false)
    const file = Array.from(event.dataTransfer.files).find((item) =>
      item.type.startsWith('image/'),
    )
    if (file) handleFile(file)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={workspaceRef}
        className="term-workspace relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-6"
        onDragOver={handleDragOverFiles}
        onDragLeave={(event) => {
          const next = event.relatedTarget
          if (next instanceof Node && event.currentTarget.contains(next)) return
          setFileHover(false)
        }}
        onDrop={handleDrop}
      >
        <div
          data-testid="artboard"
          className="relative shrink-0 overflow-hidden rounded-md border border-[#2b322d] bg-black shadow-[0_0_60px_rgba(200,255,77,0.08)]"
          style={{ width: displayWidth, height: displayHeight }}
          onClick={() => selectElement(frame.id)}
        >
          <div
            style={{
              width: canvas.width,
              height: canvas.height,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              opacity: canvas.opacity,
            }}
          >
            <ElementView element={frame} isRoot />
          </div>
        </div>

        {!hasContent && (
          <div
            data-testid="empty-state"
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
          >
            <div className="pointer-events-auto flex max-w-md flex-col items-center gap-4 rounded-xl border border-[#2b2527] bg-[#0b0e0c]/90 p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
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
                  onClick={() => void addElement('color')}
                  className="inline-flex items-center gap-2 rounded border border-[#2b322d] bg-[#151917] px-3 py-1.5 text-[11px] text-[#b7c0b7] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
                >
                  <Palette size={14} />
                  {t('useColorBackground')}
                </button>
                <button
                  type="button"
                  data-testid="empty-background-gradient"
                  onClick={() => void addElement('gradient')}
                  className="inline-flex items-center gap-2 rounded border border-[#2b322d] bg-[#151917] px-3 py-1.5 text-[11px] text-[#b7c0b7] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
                >
                  <Layers size={14} />
                  {t('useGradientBackground')}
                </button>
              </div>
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
