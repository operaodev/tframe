/** Serialización e hidratación de proyectos con imágenes embebidas. */
import { createBackgroundImage } from '@/lib/background'
import { ensureShapeMaskImage } from '@/lib/layout/maskShape'
import type {
  FrameBackground,
  FrameBackgroundDocument,
  LayerDocument,
  LayerSource,
  LayerSourceDocument,
  LayerState,
  ProjectCanvas,
  ProjectDocument,
} from '@/lib/types'
import {
  DEFAULT_FRAME_BACKGROUND,
  DEFAULT_LAYER_MASK,
  cloneLayerMask,
} from '@/state/editor/helpers'

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function urlToDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url
  const response = await fetch(url)
  const blob = await response.blob()
  return blobToDataUrl(blob)
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  await image.decode()
  return image
}

async function serializeSource(
  source: LayerSource | null,
): Promise<LayerSourceDocument | null> {
  if (!source) return null
  return {
    kind: source.kind,
    dataUrl: await urlToDataUrl(source.url),
    name: source.name,
    width: source.width,
    height: source.height,
    background: source.background
      ? { ...source.background, stops: [...source.background.stops] }
      : null,
  }
}

async function hydrateSource(
  source: LayerSourceDocument | null,
): Promise<LayerSource | null> {
  if (!source) return null
  if (source.kind === 'background' && source.background) {
    const generated = await createBackgroundImage(source.background)
    return {
      kind: 'background',
      image: generated.image,
      url: generated.url,
      name: null,
      width: generated.image.naturalWidth,
      height: generated.image.naturalHeight,
      background: source.background,
    }
  }
  const image = await loadImage(source.dataUrl)
  return {
    kind: 'image',
    image,
    url: source.dataUrl,
    name: source.name,
    width: source.width,
    height: source.height,
    background: null,
  }
}

export async function serializeProject(
  name: string,
  canvas: ProjectCanvas,
  frameBackground: FrameBackground,
  layers: LayerState[],
): Promise<ProjectDocument> {
  const docs: LayerDocument[] = []
  for (const layer of layers) {
    docs.push({
      id: layer.id,
      name: layer.name,
      visible: layer.visible,
      opacity: layer.opacity,
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
      widthUnit: layer.widthUnit ?? 'px',
      heightUnit: layer.heightUnit ?? 'px',
      source: await serializeSource(layer.source),
      backgroundOpacity: layer.backgroundOpacity ?? 1,
      backgroundSize: layer.backgroundSize ?? 'cover',
      backgroundRepeat: layer.backgroundRepeat ?? 'no-repeat',
      backgroundPosition: layer.backgroundPosition ?? 'center',
      lockAspect: layer.lockAspect ?? false,
      layout: {
        ...layer.layout,
        cuts: [...layer.layout.cuts],
      },
      mask: cloneLayerMask(layer.mask ?? DEFAULT_LAYER_MASK),
      panes: layer.panes.map((pane) => ({
        ...pane,
        effect: pane.effect
          ? { ...pane.effect, params: { ...pane.effect.params } }
          : null,
      })),
      selectedPaneId: layer.selectedPaneId,
    })
  }

  const frameDocument: FrameBackgroundDocument = {
    source: await serializeSource(frameBackground.source),
    opacity: frameBackground.opacity,
    size: frameBackground.size,
    repeat: frameBackground.repeat,
    position: frameBackground.position,
  }

  return {
    schemaVersion: 4,
    type: 'LAB',
    name,
    canvas: { ...canvas },
    frameBackground: frameDocument,
    layers: docs,
  }
}

export async function hydrateProject(doc: ProjectDocument): Promise<{
  canvas: ProjectCanvas
  frameBackground: FrameBackground
  layers: LayerState[]
}> {
  const layers: LayerState[] = []
  for (const layer of doc.layers) {
    const mask = layer.mask
      ? cloneLayerMask(layer.mask)
      : cloneLayerMask(DEFAULT_LAYER_MASK)
    if (mask.customMask) {
      await ensureShapeMaskImage(mask.customMask.dataUrl).catch(() => undefined)
    }
    layers.push({
      ...layer,
      widthUnit: layer.widthUnit ?? 'px',
      heightUnit: layer.heightUnit ?? 'px',
      backgroundOpacity: layer.backgroundOpacity ?? 1,
      backgroundSize: layer.backgroundSize ?? 'cover',
      backgroundRepeat: layer.backgroundRepeat ?? 'no-repeat',
      backgroundPosition: layer.backgroundPosition ?? 'center',
      lockAspect: layer.lockAspect ?? false,
      layout: {
        ...layer.layout,
        cuts: [...layer.layout.cuts],
      },
      mask,
      panes: layer.panes.map((pane) => ({
        ...pane,
        effect: pane.effect
          ? { ...pane.effect, params: { ...pane.effect.params } }
          : null,
      })),
      source: await hydrateSource(layer.source),
    })
  }

  const storedFrame = doc.frameBackground
  const frameBackground: FrameBackground = {
    source: await hydrateSource(storedFrame?.source ?? null),
    opacity: storedFrame?.opacity ?? DEFAULT_FRAME_BACKGROUND.opacity,
    size: storedFrame?.size ?? DEFAULT_FRAME_BACKGROUND.size,
    repeat: storedFrame?.repeat ?? DEFAULT_FRAME_BACKGROUND.repeat,
    position: storedFrame?.position ?? DEFAULT_FRAME_BACKGROUND.position,
  }

  return { canvas: { ...doc.canvas }, frameBackground, layers }
}

export function cloneProjectState(
  canvas: ProjectCanvas,
  frameBackground: FrameBackground,
  layers: LayerState[],
): { canvas: ProjectCanvas; frameBackground: FrameBackground; layers: LayerState[] } {
  return {
    canvas: { ...canvas },
    frameBackground: { ...frameBackground },
    layers: layers.map((layer) => ({
      ...layer,
      layout: {
        ...layer.layout,
        cuts: [...layer.layout.cuts],
      },
      mask: cloneLayerMask(layer.mask ?? DEFAULT_LAYER_MASK),
      panes: layer.panes.map((pane) => ({
        ...pane,
        effect: pane.effect
          ? { ...pane.effect, params: { ...pane.effect.params } }
          : null,
      })),
      source: layer.source,
    })),
  }
}
