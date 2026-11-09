/** Host del canvas de un efecto con animación y geometría de panel. */
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createEffectRenderer } from '@/lib/effects/registry'
import type { EffectRenderer } from '@/lib/effects/types'
import type { PaneRect, Point, TerminalEffect as TerminalEffectConfig } from '@/lib/types'

interface TerminalEffectProps {
  image: CanvasImageSource
  imageWidth: number
  imageHeight: number
  effect: TerminalEffectConfig
  playing: boolean
  fps: number
  cssWidth: number
  cssHeight: number
  dpr: number
  opacity: number
  bounds?: PaneRect
  clip?: Point[]
}

const FULL_REGION = { x: 0, y: 0, w: 1, h: 1 }

export const TerminalEffect = memo(function TerminalEffect({
  image,
  imageWidth,
  imageHeight,
  effect,
  playing,
  fps,
  cssWidth,
  cssHeight,
  dpr,
  opacity,
  bounds,
  clip,
}: TerminalEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const tickRef = useRef(0)
  const frameRef = useRef(0)
  const startRef = useRef(0)
  const playingRef = useRef(playing)
  const fpsRef = useRef(fps)
  const rendererRef = useRef<EffectRenderer | null>(null)
  const effectRef = useRef(effect)
  const boundsRef = useRef(bounds)
  const clipRef = useRef(clip)
  const createdEffectRef = useRef<TerminalEffectConfig | null>(null)
  const pausedTimerRef = useRef(0)
  const [fontsReady, setFontsReady] = useState(false)
  const [renderVersion, setRenderVersion] = useState(0)

  effectRef.current = effect
  playingRef.current = playing
  fpsRef.current = fps
  boundsRef.current = bounds
  clipRef.current = clip

  useEffect(() => {
    let alive = true
    Promise.all([
      document.fonts.load('500 16px "JetBrains Mono"'),
      document.fonts.load('400 16px "DotGothic16"'),
    ])
      .catch(() => undefined)
      .then(() => {
        if (alive) setFontsReady(true)
      })
    return () => {
      alive = false
    }
  }, [])

  useLayoutEffect(() => {
    startRef.current = performance.now() - (tickRef.current * 1000) / Math.max(1, fps)
  }, [playing, fps])

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !fontsReady || cssWidth < 2 || cssHeight < 2) return

    const pixelWidth = Math.max(2, Math.round(cssWidth * dpr))
    const pixelHeight = Math.max(2, Math.round(cssHeight * dpr))
    const activeEffect = effectRef.current

    const renderer = createEffectRenderer({
      image,
      imageWidth,
      imageHeight,
      region: FULL_REGION,
      effect: activeEffect,
      width: pixelWidth,
      height: pixelHeight,
      canvas,
      worker: true,
      bounds: boundsRef.current,
      clip: clipRef.current,
      fps,
    })
    rendererRef.current = renderer
    createdEffectRef.current = activeEffect
    startRef.current =
      performance.now() - (tickRef.current * 1000) / Math.max(1, fpsRef.current)

    const loop = (now: number) => {
      if (playingRef.current) {
        const tick = Math.floor(((now - startRef.current) / 1000) * fpsRef.current)
        tickRef.current = tick
        renderer.render(tick)
      }
      frameRef.current = requestAnimationFrame(loop)
    }

    frameRef.current = requestAnimationFrame(loop)
    if (!playingRef.current) renderer.render(tickRef.current)

    return () => {
      cancelAnimationFrame(frameRef.current)
      if (pausedTimerRef.current) {
        window.clearTimeout(pausedTimerRef.current)
        pausedTimerRef.current = 0
      }
      renderer.dispose?.()
      if (rendererRef.current === renderer) {
        rendererRef.current = null
        createdEffectRef.current = null
      }
    }
  }, [
    image,
    imageWidth,
    imageHeight,
    effect.filter,
    fps,
    cssWidth,
    cssHeight,
    dpr,
    fontsReady,
    renderVersion,
  ])

  useLayoutEffect(() => {
    const renderer = rendererRef.current
    if (!renderer) return
    if (createdEffectRef.current === effect) return

    if (renderer.update) {
      renderer.update(effect)
      createdEffectRef.current = effect
      if (!playingRef.current) {
        renderer.render(tickRef.current)
        if (pausedTimerRef.current) window.clearTimeout(pausedTimerRef.current)
        pausedTimerRef.current = window.setTimeout(() => {
          pausedTimerRef.current = 0
          renderer.render(tickRef.current)
        }, 160)
      }
      return
    }

    setRenderVersion((version) => version + 1)
  }, [effect])

  useLayoutEffect(() => {
    rendererRef.current?.setGeometry?.(bounds, clip)
  }, [bounds, clip])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ opacity: Math.max(0, Math.min(1, opacity)) }}
    />
  )
})
