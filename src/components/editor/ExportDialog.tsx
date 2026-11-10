/** Diálogo de exportación a GIF, WebM, imagen y código. */
import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Code2,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  X,
} from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { exportGif } from '@/lib/export/gif'
import type { GifTask } from '@/lib/export/gif'
import { exportVideo } from '@/lib/export/video'
import type { VideoTask } from '@/lib/export/video'
import { exportStill } from '@/lib/export/still'
import type { StillFormat } from '@/lib/export/still'
import { generateCode } from '@/lib/export/codegen'
import type { CodeFormat, CodeResult } from '@/lib/export/codegen'
import {
  downloadBlob,
  downloadText,
  safeFilename,
  timestamp,
} from '@/lib/export/download'

type Tab = 'gif' | 'video' | 'image' | 'code'
type Status = 'idle' | 'working' | 'done' | 'error'

const WIDTH_OPTIONS = [480, 640, 800, 960, 1280, 1920]

function formatSize(width: number, aspect: number): { width: number; height: number } {
  return {
    width,
    height: Math.max(2, Math.round(width / Math.max(0.05, aspect))),
  }
}

export function ExportDialog() {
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

  const [tab, setTab] = useState<Tab>('gif')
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

  const working = status === 'working'
  const dimensions = {
    gif: formatSize(gifWidth, imageAspect),
    video: formatSize(videoWidth, imageAspect),
    image: formatSize(stillWidth, imageAspect),
    code: formatSize(codeWidth, imageAspect),
  }

  return (
    <div
      data-testid="export-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t('exportTitle')}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#353d37] bg-[#111412] shadow-[0_0_80px_rgba(200,255,77,0.12)]">
        <header className="flex shrink-0 items-center justify-between border-b border-[#252b27] px-5 py-3">
          <div>
            <h2 className="font-mono text-sm uppercase tracking-[0.18em] text-[#f0f2ea]">
              {t('exportTitle')}
            </h2>
            <p className="mt-0.5 font-mono text-[10px] text-[#7f8a81]">
              {imageName ?? t('appName')}
            </p>
          </div>
          <button
            type="button"
            data-testid="export-close"
            onClick={close}
            className="term-icon-button"
            aria-label={t('close')}
          >
            <X size={16} />
          </button>
        </header>

        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-[#252b27] px-4 py-2">
          {(
            [
              ['gif', Film, t('gif')],
              ['video', Film, t('video')],
              ['image', ImageIcon, t('image')],
              ['code', Code2, t('code')],
            ] as const
          ).map(([value, Icon, label]) => (
            <button
              key={value}
              type="button"
              data-testid={`export-tab-${value}`}
              onClick={() => {
                if (working) cancelTask()
                setTab(value)
                if (value !== 'code') setCodeResult(null)
                setStatus('idle')
                setProgress(0)
                setMessage('')
              }}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-[11px] uppercase tracking-[0.1em] transition ${
                tab === value
                  ? 'bg-[#c8ff4d]/15 text-[#e9f5cf]'
                  : 'text-[#8d978f] hover:bg-[#0c1a12] hover:text-[#b6bfb6]'
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>

        <div className="term-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {!hasSource ? (
            <div className="rounded border border-[#5b4726]/60 bg-[#1a1408] p-4 text-sm text-[#e8c98a]">
              {t('chooseImageFirst')}
            </div>
          ) : (
            <>
              {tab === 'gif' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <label className="term-field">
                      <span>{t('width')}</span>
                      <select
                        value={gifWidth}
                        onChange={(event) => setGifWidth(Number(event.target.value))}
                        className="term-input"
                      >
                        {WIDTH_OPTIONS.filter((width) => width <= 1280).map((width) => (
                          <option key={width} value={width}>
                            {width}px
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('fps')}</span>
                      <select
                        value={gifFps}
                        onChange={(event) => setGifFps(Number(event.target.value))}
                        className="term-input"
                      >
                        {[10, 12, 15, 20, 24].map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('duration')}</span>
                      <select
                        value={gifDuration}
                        onChange={(event) => setGifDuration(Number(event.target.value))}
                        className="term-input"
                      >
                        {[1, 2, 3, 4, 5, 6].map((value) => (
                          <option key={value} value={value}>
                            {value}
                            {t('seconds')}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('loopForever')}</span>
                      <span className="flex h-[34px] items-center">
                        <input
                          type="checkbox"
                          checked={gifLoop}
                          onChange={(event) => setGifLoop(event.target.checked)}
                          className="term-checkbox"
                        />
                      </span>
                    </label>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#8d978f]">
                    {t('gifNote')}
                  </p>
                  <div className="flex items-center justify-between gap-3 rounded border border-[#252b27] bg-[#0c100e] px-3 py-2 text-[10px] uppercase tracking-[0.12em] text-[#7f8a81]">
                    <span>
                      {dimensions.gif.width} × {dimensions.gif.height}
                    </span>
                    <span>
                      {Math.round(gifFps * gifDuration)} {t('gifFrames')}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="export-generate-gif"
                    onClick={runGif}
                    disabled={working}
                    className="term-primary-button"
                  >
                    {working ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Download size={14} />
                    )}
                    {t('generate')} GIF
                  </button>
                </div>
              )}

              {tab === 'video' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-3 gap-3">
                    <label className="term-field">
                      <span>{t('width')}</span>
                      <select
                        value={videoWidth}
                        onChange={(event) => setVideoWidth(Number(event.target.value))}
                        className="term-input"
                      >
                        {[640, 800, 960, 1280, 1920].map((width) => (
                          <option key={width} value={width}>
                            {width}px
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('fps')}</span>
                      <select
                        value={videoFps}
                        onChange={(event) => setVideoFps(Number(event.target.value))}
                        className="term-input"
                      >
                        {[12, 15, 24, 30].map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('duration')}</span>
                      <select
                        value={videoDuration}
                        onChange={(event) => setVideoDuration(Number(event.target.value))}
                        className="term-input"
                      >
                        {[2, 3, 4, 5, 6, 8, 10].map((value) => (
                          <option key={value} value={value}>
                            {value}
                            {t('seconds')}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#8d978f]">
                    {t('webmNote')}
                  </p>
                  <div className="flex items-center justify-between gap-3 rounded border border-[#252b27] bg-[#0c100e] px-3 py-2 text-[10px] uppercase tracking-[0.12em] text-[#7f8a81]">
                    <span>
                      {dimensions.video.width} × {dimensions.video.height}
                    </span>
                    <span>WebM · VP9/VP8</span>
                  </div>
                  <button
                    type="button"
                    data-testid="export-generate-video"
                    onClick={runVideo}
                    disabled={working}
                    className="term-primary-button"
                  >
                    {working ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Download size={14} />
                    )}
                    {t('generate')} WebM
                  </button>
                </div>
              )}

              {tab === 'image' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-3 gap-3">
                    <label className="term-field">
                      <span>{t('format')}</span>
                      <select
                        value={stillFormat}
                        onChange={(event) =>
                          setStillFormat(event.target.value as StillFormat)
                        }
                        className="term-input"
                      >
                        <option value="png">PNG</option>
                        <option value="webp">WebP</option>
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('width')}</span>
                      <select
                        value={stillWidth}
                        onChange={(event) => setStillWidth(Number(event.target.value))}
                        className="term-input"
                      >
                        {[640, 800, 960, 1280, 1920].map((width) => (
                          <option key={width} value={width}>
                            {width}px
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('quality')}</span>
                      <input
                        type="range"
                        min={0.4}
                        max={1}
                        step={0.01}
                        value={stillQuality}
                        disabled={stillFormat !== 'webp'}
                        onChange={(event) => setStillQuality(Number(event.target.value))}
                        className="term-range mt-2 w-full disabled:opacity-30"
                      />
                    </label>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#8d978f]">
                    {t('imageNote')}
                  </p>
                  <div className="flex items-center justify-between gap-3 rounded border border-[#252b27] bg-[#0c100e] px-3 py-2 text-[10px] uppercase tracking-[0.12em] text-[#7f8a81]">
                    <span>
                      {dimensions.image.width} × {dimensions.image.height}
                    </span>
                    <span>{stillFormat.toUpperCase()}</span>
                  </div>
                  <button
                    type="button"
                    data-testid="export-generate-image"
                    onClick={runStill}
                    disabled={working}
                    className="term-primary-button"
                  >
                    {working ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Download size={14} />
                    )}
                    {t('download')} {stillFormat.toUpperCase()}
                  </button>
                </div>
              )}

              {tab === 'code' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-3 gap-3">
                    <label className="term-field">
                      <span>{t('codeFormat')}</span>
                      <select
                        value={codeFormat}
                        onChange={(event) =>
                          setCodeFormat(event.target.value as CodeFormat)
                        }
                        className="term-input"
                      >
                        <option value="html">{t('html')}</option>
                        <option value="react">{t('react')}</option>
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('width')}</span>
                      <select
                        value={codeWidth}
                        onChange={(event) => setCodeWidth(Number(event.target.value))}
                        className="term-input"
                      >
                        {[640, 800, 960, 1280].map((width) => (
                          <option key={width} value={width}>
                            {width}px
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="term-field">
                      <span>{t('animateSparkles')}</span>
                      <span className="flex h-[34px] items-center">
                        <input
                          type="checkbox"
                          checked={codeAnimate}
                          onChange={(event) => setCodeAnimate(event.target.checked)}
                          className="term-checkbox"
                        />
                      </span>
                    </label>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#8d978f]">
                    {t('codeNote')}
                  </p>
                  <button
                    type="button"
                    data-testid="export-generate-code"
                    onClick={runCode}
                    disabled={working}
                    className="term-primary-button"
                  >
                    {working ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Code2 size={14} />
                    )}
                    {t('generate')}
                  </button>

                  {codeResult && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-[0.14em] text-[#8d978f]">
                          {t('codePreview')}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-testid="export-copy-code"
                            onClick={copyCode}
                            className="term-secondary-button w-auto"
                          >
                            {copied ? <Check size={13} /> : <Copy size={13} />}
                            {copied ? t('copied') : t('copy')}
                          </button>
                          <button
                            type="button"
                            data-testid="export-download-code"
                            onClick={() =>
                              downloadText(
                                codeResult.code,
                                codeResult.filename,
                                codeResult.mime,
                              )
                            }
                            className="term-secondary-button w-auto"
                          >
                            <Download size={13} />
                            {t('download')}
                          </button>
                        </div>
                      </div>
                      <pre className="term-code-preview max-h-[340px] overflow-auto rounded border border-[#252b27] bg-[#030705] p-3 text-[10px] leading-[1.55] text-[#93d9ae]">
                        {codeResult.code}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {(status === 'working' || status === 'done' || status === 'error') && (
                <div className="mt-4 rounded border border-[#252b27] bg-[#0c100e] p-3">
                  <div className="mb-2 flex items-center justify-between gap-3 text-[10px] uppercase tracking-[0.12em]">
                    <span
                      className={
                        status === 'error'
                          ? 'text-[#e18b8b]'
                          : status === 'done'
                            ? 'text-[#dcff9a]'
                            : 'text-[#b7c0b7]'
                      }
                    >
                      {message}
                    </span>
                    <span className="font-mono text-[#8d978f]">
                      {Math.round(progress * 100)}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#1a1f1b]">
                    <div
                      className={`h-full transition-[width] duration-200 ${
                        status === 'error' ? 'bg-[#e18b8b]' : 'bg-[#c8ff4d]'
                      }`}
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </div>
                  {working && (
                    <button
                      type="button"
                      onClick={() => {
                        cancelTask()
                        setStatus('idle')
                        setProgress(0)
                        setMessage('')
                      }}
                      className="mt-3 text-[10px] uppercase tracking-[0.12em] text-[#e18b8b] hover:text-[#ffc0c0]"
                    >
                      {t('cancel')}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
