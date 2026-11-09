/// <reference lib="webworker" />

import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import type { GifEncoder } from 'gifenc'

type InitMessage = {
  type: 'init'
  width: number
  height: number
  fps: number
  loop: boolean
  totalFrames: number
}

type FrameMessage = {
  type: 'frame'
  buffer: ArrayBuffer
  index: number
}

type FinishMessage = { type: 'finish' }

type IncomingMessage = InitMessage | FrameMessage | FinishMessage

const scope = self as unknown as DedicatedWorkerGlobalScope

let encoder: GifEncoder | null = null
let width = 0
let height = 0
let delay = 80
let loop = true
let written = 0

scope.onmessage = (event: MessageEvent<IncomingMessage>) => {
  const message = event.data

  try {
    if (message.type === 'init') {
      width = message.width
      height = message.height
      delay = 1000 / message.fps
      loop = message.loop
      written = 0
      encoder = GIFEncoder()
      scope.postMessage({ type: 'ready' })
      return
    }

    if (message.type === 'frame') {
      if (!encoder) throw new Error('Encoder no inicializado')
      const rgba = new Uint8ClampedArray(message.buffer)
      const palette = quantize(rgba, 256, { format: 'rgb565' })
      const index = applyPalette(rgba, palette, 'rgb565')
      encoder.writeFrame(index, width, height, {
        palette,
        delay,
        repeat: loop ? 0 : -1,
      })
      written += 1
      scope.postMessage({ type: 'frameDone', index: message.index })
      return
    }

    if (message.type === 'finish') {
      if (!encoder) throw new Error('Encoder no inicializado')
      encoder.finish()
      const bytes = encoder.bytes()
      const output = bytes.buffer as ArrayBuffer
      scope.postMessage({ type: 'done', buffer: output, frames: written }, [output])
    }
  } catch (error) {
    scope.postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    })
  }
}
