/** Exportación GIF con worker. */
import { SceneRenderer } from '@/lib/effects/SceneRenderer'
import type { FrameBackground, LayerState } from '@/lib/types'

export interface GifExportOptions {
  layers: LayerState[]
  frameBackground?: FrameBackground
  projectWidth: number
  projectHeight: number
  opacity: number
  width: number
  height: number
  fps: number
  duration: number
  loop: boolean
  onProgress?: (progress: number, encodedFrames: number, totalFrames: number) => void
}

export interface GifTask {
  promise: Promise<Blob>
  cancel: () => void
}

interface WorkerMessage {
  type: 'ready' | 'frameDone' | 'done' | 'error'
  index?: number
  buffer?: ArrayBuffer
  frames?: number
  message?: string
}

export function exportGif(options: GifExportOptions): GifTask {
  const totalFrames = Math.max(1, Math.round(options.fps * options.duration))
  const scene = new SceneRenderer({
    layers: options.layers,
    frameBackground: options.frameBackground,
    projectWidth: options.projectWidth,
    projectHeight: options.projectHeight,
    opacity: options.opacity,
    width: options.width,
    height: options.height,
    fps: options.fps,
  })
  const ctx = scene.canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D no disponible')

  const worker = new Worker(new URL('./gif.worker.ts', import.meta.url), {
    type: 'module',
  })

  let cancelled = false
  let settled = false
  let nextFrame = 0
  let encodedFrames = 0
  let rejectTask: ((reason?: unknown) => void) | null = null

  const cleanup = () => {
    worker.terminate()
  }

  const fail = (error: unknown) => {
    if (settled) return
    settled = true
    cleanup()
    rejectTask?.(error)
  }

  const promise = new Promise<Blob>((resolve, reject) => {
    rejectTask = reject

    const sendNextFrame = () => {
      if (cancelled) return
      if (nextFrame >= totalFrames) {
        worker.postMessage({ type: 'finish' })
        return
      }

      scene.render(nextFrame)
      const imageData = ctx.getImageData(0, 0, options.width, options.height)
      const buffer = imageData.data.buffer as ArrayBuffer
      worker.postMessage({ type: 'frame', buffer, index: nextFrame }, [buffer])
      nextFrame += 1
    }

    worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      const message = event.data
      if (message.type === 'ready') {
        sendNextFrame()
        return
      }

      if (message.type === 'frameDone') {
        encodedFrames += 1
        options.onProgress?.(encodedFrames / totalFrames, encodedFrames, totalFrames)
        sendNextFrame()
        return
      }

      if (message.type === 'done' && message.buffer) {
        if (settled) return
        settled = true
        cleanup()
        resolve(new Blob([message.buffer], { type: 'image/gif' }))
        return
      }

      if (message.type === 'error') {
        fail(new Error(message.message ?? 'Error codificando GIF'))
      }
    }

    worker.onerror = (event) => {
      fail(new Error(event.message || 'Error en el worker de GIF'))
    }

    worker.postMessage({
      type: 'init',
      width: options.width,
      height: options.height,
      fps: options.fps,
      loop: options.loop,
      totalFrames,
    })
  })

  return {
    promise,
    cancel: () => {
      cancelled = true
      cleanup()
      if (!settled) {
        settled = true
        rejectTask?.(new DOMException('Exportación cancelada', 'AbortError'))
      }
    },
  }
}
