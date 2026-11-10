/** Estado, tareas y acciones del diálogo de exportación. */
import { useEffect, useRef, useState } from 'react'
import type { GifTask } from '@/lib/export/gif'
import type { VideoTask } from '@/lib/export/video'
import type { StillFormat } from '@/lib/export/still'
import type { CodeFormat, CodeResult } from '@/lib/export/codegen'
import { exportGif } from '@/lib/export/gif'
import { exportVideo } from '@/lib/export/video'
import { exportStill } from '@/lib/export/still'
import { generateCode } from '@/lib/export/codegen'
import {
  downloadBlob,
  downloadText,
  safeFilename,
  timestamp,
} from '@/lib/export/download'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'

export type ExportTab = 'gif' | 'video' | 'image' | 'code'
type Status = 'idle' | 'working' | 'done' | 'error'

const WIDTH_OPTIONS = [480, 640, 800, 960, 1280, 1920]

function formatSize(width: number, aspect: number): { width: number; height: number } {
  return {
    width,
    height: Math.max(2, Math.round(width / Math.max(0.05, aspect))),
  }
}

export function useExportDialog() {
  const { t } = useI18n()
  const layers = useEditorStore((state) => state.layers)
  const canvas = useEditorStore((state) => state.canvas)
  const frameBackground = useEditorStore((state) => state.frameBackground)
  const setExportOpen = useEditorStore((state) => state.setExportOpen)
  const imageAspect = canvas.width / Math.max(1, canvas.height)
  const hasSource =
    frameBackground.source !== null || layers.some((layer) => layer.source)
  const imageName =
    frameBackground.source?.name ??
    layers.find((layer) => layer.source?.name)?.source?.name ??
    'tframe'

  const [tab, setTab] = useState<ExportTab>('gif')
  const [status, setStatus] = useState<Status>('idle')
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')

  const [gifWidth, setGifWidth] = useState(800)
  const [gifFps, setGifFps] = useState(15)
  const [gifDuration, setGifDuration] = useState(3)
  const [gifLoop, setGifLoop] = useState(true)

  const [videoWidth, setVideoWidth] = useState(1280)
  const [videoFps, setVideoFps] = useState(24)
  const [videoDuration, setVideoDuration] = useState(4)

  const [stillFormat, setStillFormat] = useState<StillFormat>('png')
  const [stillWidth, setStillWidth] = useState(1280)
  const [stillQuality, setStillQuality] = useState(0.92)

  const [codeFormat, setCodeFormat] = useState<CodeFormat>('html')
  const [codeWidth, setCodeWidth] = useState(960)
  const [codeAnimate, setCodeAnimate] = useState(false)
  const [codeResult, setCodeResult] = useState<CodeResult | null>(null)
  const [copied, setCopied] = useState(false)

  const taskRef = useRef<GifTask | VideoTask | null>(null)
  const mountedRef = useRef(true)
  const copyTimerRef = useRef(0)

  const baseName = safeFilename((imageName ?? 'tframe').replace(/\.[^.]+$/, ''))

  const cancelTask = () => {
    taskRef.current?.cancel()
    taskRef.current = null
  }

  useEffect(() => {
    mountedRef.current = true
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        cancelTask()
        setExportOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      mountedRef.current = false
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      taskRef.current?.cancel()
      taskRef.current = null
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    }
  }, [setExportOpen])

  const close = () => {
    cancelTask()
    setExportOpen(false)
  }

  const setWorking = (label: string) => {
    setStatus('working')
    setProgress(0)
    setMessage(label)
  }

  const setError = (error: unknown) => {
    if (!mountedRef.current) return
    setStatus('error')
    setProgress(0)
    setMessage(
      error instanceof Error && error.name !== 'AbortError'
        ? `${t('exportError')} ${error.message}`
        : t('exportError'),
    )
  }

  const runGif = () => {
    if (!hasSource) return
    const size = formatSize(gifWidth, imageAspect)
    setWorking(t('encoding'))
    const task = exportGif({
      layers,
      frameBackground,
      projectWidth: canvas.width,
      projectHeight: canvas.height,
      opacity: canvas.opacity,
      width: size.width,
      height: size.height,
      fps: gifFps,
      duration: gifDuration,
      loop: gifLoop,
      onProgress: (value) => {
        if (mountedRef.current) {
          setProgress(value)
          setMessage(t('encoding'))
        }
      },
    })
    taskRef.current = task
    task.promise
      .then((blob) => {
        if (!mountedRef.current) return
        taskRef.current = null
        downloadBlob(blob, `${baseName}-${timestamp()}.gif`)
        setStatus('done')
        setProgress(1)
        setMessage(t('exportSuccess'))
      })
      .catch((error: unknown) => {
        taskRef.current = null
        if (error instanceof DOMException && error.name === 'AbortError') return
        setError(error)
      })
  }

  const runVideo = () => {
    if (!hasSource) return
    const size = formatSize(videoWidth, imageAspect)
    setWorking(t('recording'))
    let task: VideoTask
    try {
      task = exportVideo({
        layers,
        frameBackground,
        projectWidth: canvas.width,
        projectHeight: canvas.height,
        opacity: canvas.opacity,
        width: size.width,
        height: size.height,
        fps: videoFps,
        duration: videoDuration,
        onProgress: (value) => {
          if (mountedRef.current) {
            setProgress(value)
            setMessage(t('recording'))
          }
        },
      })
    } catch (error) {
      setError(error)
      return
    }
    taskRef.current = task
    task.promise
      .then((blob) => {
        if (!mountedRef.current) return
        taskRef.current = null
        downloadBlob(blob, `${baseName}-${timestamp()}.webm`)
        setStatus('done')
        setProgress(1)
        setMessage(t('exportSuccess'))
      })
      .catch((error: unknown) => {
        taskRef.current = null
        if (error instanceof DOMException && error.name === 'AbortError') return
        setError(error)
      })
  }

  const runStill = () => {
    if (!hasSource) return
    const size = formatSize(stillWidth, imageAspect)
    setWorking(t('processing'))
    const task = exportStill({
      layers,
      frameBackground,
      projectWidth: canvas.width,
      projectHeight: canvas.height,
      opacity: canvas.opacity,
      width: size.width,
      height: size.height,
      format: stillFormat,
      quality: stillQuality,
    })
    task
      .then((blob) => {
        if (!mountedRef.current) return
        downloadBlob(blob, `${baseName}-${timestamp()}.${stillFormat}`)
        setStatus('done')
        setProgress(1)
        setMessage(t('exportSuccess'))
      })
      .catch(setError)
  }

  const runCode = () => {
    if (!hasSource) return
    const size = formatSize(codeWidth, imageAspect)
    setWorking(t('processing'))
    setCodeResult(null)
    window.setTimeout(() => {
      if (!mountedRef.current) return
      try {
        const result = generateCode({
          layers,
          frameBackground,
          projectWidth: canvas.width,
          projectHeight: canvas.height,
          opacity: canvas.opacity,
          width: size.width,
          height: size.height,
          animate: codeAnimate,
          format: codeFormat,
        })
        setCodeResult(result)
        setStatus('done')
        setProgress(1)
        setMessage(t('done'))
      } catch (error) {
        setError(error)
      }
    }, 40)
  }

  const copyCode = () => {
    if (!codeResult) return
    if (!navigator.clipboard) {
      setMessage(t('copyFailed'))
      return
    }
    navigator.clipboard
      .writeText(codeResult.code)
      .then(() => {
        setCopied(true)
        setMessage(t('codeCopied'))
        if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
        copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => setMessage(t('copyFailed')))
  }

  const selectTab = (value: ExportTab) => {
    if (status === 'working') cancelTask()
    setTab(value)
    if (value !== 'code') setCodeResult(null)
    setStatus('idle')
    setProgress(0)
    setMessage('')
  }

  const resetStatus = () => {
    setStatus('idle')
    setProgress(0)
    setMessage('')
  }

  const working = status === 'working'
  const dimensions = {
    gif: formatSize(gifWidth, imageAspect),
    video: formatSize(videoWidth, imageAspect),
    image: formatSize(stillWidth, imageAspect),
    code: formatSize(codeWidth, imageAspect),
  }

  return {
    t,
    hasSource,
    imageName,
    tab,
    status,
    progress,
    message,
    working,
    dimensions,
    baseName,
    gifWidth,
    gifFps,
    gifDuration,
    gifLoop,
    videoWidth,
    videoFps,
    videoDuration,
    stillFormat,
    stillWidth,
    stillQuality,
    codeFormat,
    codeWidth,
    codeAnimate,
    codeResult,
    copied,
    setGifWidth,
    setGifFps,
    setGifDuration,
    setGifLoop,
    setVideoWidth,
    setVideoFps,
    setVideoDuration,
    setStillFormat,
    setStillWidth,
    setStillQuality,
    setCodeFormat,
    setCodeWidth,
    setCodeAnimate,
    setStatus,
    setProgress,
    setMessage,
    selectTab,
    resetStatus,
    close,
    cancelTask,
    runGif,
    runVideo,
    runStill,
    runCode,
    copyCode,
    downloadCode: () =>
      codeResult && downloadText(codeResult.code, codeResult.filename, codeResult.mime),
    widthOptions: WIDTH_OPTIONS,
  }
}
