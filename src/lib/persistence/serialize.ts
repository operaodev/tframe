/** Serialización e hidratación de proyectos con imágenes embebidas. */
import { createBackgroundImage } from '@/lib/background'
import { ensureShapeMaskImage } from '@/lib/layout/maskShape'
import type {
  LayerDocument,
  LayerSource,
  LayerState,
  ProjectCanvas,
  ProjectDocument,
} from '@/lib/types'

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

export async function serializeProject(
  name: string,
  canvas: ProjectCanvas,
  layers: LayerState[],
): Promise<ProjectDocument> {
  const docs: LayerDocument[] = []
  for (const layer of layers) {
    let source = null
    if (layer.source) {
      source = {
        kind: layer.source.kind,
        dataUrl: await urlToDataUrl(layer.source.url),
        name: layer.source.name,
        width: layer.source.width,
        height: layer.source.height,
        background: layer.source.background
          ? { ...layer.source.background, stops: [...layer.source.background.stops] }
          : null,
      }
    }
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
      source,
      backgroundOpacity: layer.backgroundOpacity ?? 1,
      lockAspect: layer.lockAspect ?? false,
      layout: {
        ...layer.layout,
        cuts: [...layer.layout.cuts],
        shapeRect: layer.layout.shapeRect ? { ...layer.layout.shapeRect } : undefined,
        customMask: layer.layout.customMask ? { ...layer.layout.customMask } : undefined,
      },
      panes: layer.panes.map((pane) => ({
        ...pane,
        effect: pane.effect
          ? { ...pane.effect, params: { ...pane.effect.params } }
          : null,
      })),
      selectedPaneId: layer.selectedPaneId,
    })
  }

  return {
    schemaVersion: 1,
    type: 'LAB',
    name,
    canvas: { ...canvas },
    layers: docs,
  }
}

async function hydrateSource(
  source: LayerDocument['source'],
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

export async function hydrateProject(
  doc: ProjectDocument,
): Promise<{ canvas: ProjectCanvas; layers: LayerState[] }> {
  const layers: LayerState[] = []
  for (const layer of doc.layers) {
    if (layer.layout.customMask) {
      await ensureShapeMaskImage(layer.layout.customMask.dataUrl).catch(() => undefined)
    }
    layers.push({
      ...layer,
      widthUnit: layer.widthUnit ?? 'px',
      heightUnit: layer.heightUnit ?? 'px',
      backgroundOpacity: layer.backgroundOpacity ?? 1,
      lockAspect: layer.lockAspect ?? false,
      layout: {
        ...layer.layout,
        cuts: [...layer.layout.cuts],
        shapeRect: layer.layout.shapeRect ? { ...layer.layout.shapeRect } : undefined,
        customMask: layer.layout.customMask ? { ...layer.layout.customMask } : undefined,
      },
      panes: layer.panes.map((pane) => ({
        ...pane,
        effect: pane.effect
          ? { ...pane.effect, params: { ...pane.effect.params } }
          : null,
      })),
      source: await hydrateSource(layer.source),
    })
  }
  return { canvas: { ...doc.canvas }, layers }
}

export function cloneProjectState(
  canvas: ProjectCanvas,
  layers: LayerState[],
): { canvas: ProjectCanvas; layers: LayerState[] } {
  return {
    canvas: { ...canvas },
    layers: layers.map((layer) => ({
      ...layer,
      layout: {
        ...layer.layout,
        cuts: [...layer.layout.cuts],
        shapeRect: layer.layout.shapeRect ? { ...layer.layout.shapeRect } : undefined,
        customMask: layer.layout.customMask ? { ...layer.layout.customMask } : undefined,
      },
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
