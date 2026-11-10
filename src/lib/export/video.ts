/** Exportación WebM con MediaRecorder. */
import { SceneRenderer } from '@/lib/effects/SceneRenderer'
import type { FrameBackground, LayerState } from '@/lib/types'

export interface VideoExportOptions {
  layers: LayerState[]
  frameBackground?: FrameBackground
  projectWidth: number
  projectHeight: number
  opacity: number
  width: number
  height: number
  fps: number
  duration: number
  onProgress?: (progress: number) => void
}

export interface VideoTask {
  promise: Promise<Blob>
  cancel: () => void
}

function pickMimeType(): string {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder no está disponible en este navegador.')
  }
  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''
}

export function exportVideo(options: VideoExportOptions): VideoTask {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder no está disponible en este navegador.')
  }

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

  scene.render(0)
  const stream = scene.canvas.captureStream(options.fps)
  const mimeType = pickMimeType()
  const recorder = new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: Math.min(
      20_000_000,
      Math.max(2_000_000, Math.round(options.width * options.height * 4)),
    ),
  })

  const chunks: Blob[] = []
  let settled = false
  let cancelled = false
  let raf = 0
  let rejectTask: ((reason?: unknown) => void) | null = null

  const finishTracks = () => {
    for (const track of stream.getTracks()) track.stop()
  }

  const promise = new Promise<Blob>((resolve, reject) => {
    rejectTask = reject

    const fail = (error: unknown) => {
      if (settled) return
      settled = true
      cancelAnimationFrame(raf)
      try {
        if (recorder.state !== 'inactive') recorder.stop()
      } catch {
        // ignore
      }
      finishTracks()
      reject(error)
    }

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data)
    }

    recorder.onerror = () => {
      fail(new Error('Error grabando el vídeo.'))
    }

    recorder.onstop = () => {
      finishTracks()
      if (cancelled) {
        if (!settled) {
          settled = true
          reject(new DOMException('Exportación cancelada', 'AbortError'))
        }
        return
      }
      if (settled) return
      settled = true
      resolve(new Blob(chunks, { type: mimeType || 'video/webm' }))
    }

    const durationMs = Math.max(250, options.duration * 1000)
    const start = performance.now()
    let lastFrame = 0

    const loop = (now: number) => {
      if (cancelled) return
      const elapsed = now - start
      const frame = Math.floor((elapsed / 1000) * options.fps)
      if (frame !== lastFrame) {
        lastFrame = frame
        scene.render(frame)
        options.onProgress?.(Math.min(1, elapsed / durationMs))
      }
      if (elapsed >= durationMs) {
        options.onProgress?.(1)
        try {
          recorder.stop()
        } catch {
          fail(new Error('No se pudo detener la grabación.'))
        }
        return
      }
      raf = requestAnimationFrame(loop)
    }

    recorder.start(200)
    raf = requestAnimationFrame(loop)
  })

  return {
    promise,
    cancel: () => {
      cancelled = true
      cancelAnimationFrame(raf)
      try {
        if (recorder.state !== 'inactive') recorder.stop()
      } catch {
        // ignore
      }
      finishTracks()
      if (!settled) {
        settled = true
        rejectTask?.(new DOMException('Exportación cancelada', 'AbortError'))
      }
    },
  }
}
