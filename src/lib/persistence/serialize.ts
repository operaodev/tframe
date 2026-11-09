/** Serialización e hidratación de proyectos con imágenes embebidas. */
import { createBackgroundImage } from '@/lib/background'
import type {
  CanvasElement,
  ElementDocument,
  LayerSource,
  LayerSourceDocument,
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
  return blobToDataUrl(await response.blob())
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  await image.decode()
  return image
}

async function serializeElement(element: CanvasElement): Promise<ElementDocument> {
  let source: LayerSourceDocument | null = null
  if (element.source) {
    source = {
      kind: element.source.kind,
      dataUrl: await urlToDataUrl(element.source.url),
      name: element.source.name,
      width: element.source.width,
      height: element.source.height,
      background: element.source.background
        ? {
            ...element.source.background,
            stops: [...element.source.background.stops],
          }
        : null,
    }
  }

  return {
    id: element.id,
    name: element.name,
    kind: element.kind,
    visible: element.visible,
    opacity: element.opacity,
    source,
    backgroundOpacity: element.backgroundOpacity,
    text: element.text ? { ...element.text } : null,
    effect: element.effect
      ? { ...element.effect, params: { ...element.effect.params } }
      : null,
    style: { ...element.style },
    layout: { ...element.layout, cuts: [...element.layout.cuts] },
    mask: element.mask
      ? {
          ...element.mask,
          rect: { ...element.mask.rect },
          customMask: element.mask.customMask
            ? { ...element.mask.customMask }
            : undefined,
        }
      : null,
    children: await Promise.all(element.children.map(serializeElement)),
  }
}

async function hydrateElement(element: ElementDocument): Promise<CanvasElement> {
  let source: LayerSource | null = null
  if (element.source) {
    if (element.source.kind === 'background' && element.source.background) {
      const generated = await createBackgroundImage(element.source.background)
      source = {
        kind: 'background',
        image: generated.image,
        url: generated.url,
        name: null,
        width: generated.image.naturalWidth,
        height: generated.image.naturalHeight,
        background: element.source.background,
      }
    } else {
      const image = await loadImage(element.source.dataUrl)
      source = {
        kind: 'image',
        image,
        url: element.source.dataUrl,
        name: element.source.name,
        width: element.source.width,
        height: element.source.height,
        background: null,
      }
    }
  }

  return {
    id: element.id,
    name: element.name,
    kind: element.kind,
    visible: element.visible,
    opacity: element.opacity,
    source,
    backgroundOpacity: element.backgroundOpacity ?? 1,
    text: element.text ? { ...element.text } : null,
    effect: element.effect
      ? { ...element.effect, params: { ...element.effect.params } }
      : null,
    style: { ...element.style },
    layout: { ...element.layout, cuts: [...element.layout.cuts] },
    mask: element.mask
      ? {
          ...element.mask,
          rect: { ...element.mask.rect },
          customMask: element.mask.customMask
            ? { ...element.mask.customMask }
            : undefined,
        }
      : null,
    children: await Promise.all(element.children.map(hydrateElement)),
  }
}

export async function serializeProject(
  name: string,
  canvas: ProjectCanvas,
  frame: CanvasElement,
): Promise<ProjectDocument> {
  return {
    schemaVersion: 3,
    type: 'LAB',
    name,
    canvas: { ...canvas },
    frame: await serializeElement(frame),
  }
}

export async function hydrateProject(
  doc: ProjectDocument,
): Promise<{ canvas: ProjectCanvas; frame: CanvasElement }> {
  return {
    canvas: { ...doc.canvas },
    frame: await hydrateElement(doc.frame),
  }
}

/** Clona el estado vivo para el historial sin compartir objetos anidados. */
export function cloneProjectState(
  canvas: ProjectCanvas,
  frame: CanvasElement,
): { canvas: ProjectCanvas; frame: CanvasElement } {
  return {
    canvas: { ...canvas },
    frame: cloneElement(frame),
  }
}

function cloneElement(element: CanvasElement): CanvasElement {
  return {
    ...element,
    style: { ...element.style },
    layout: { ...element.layout, cuts: [...element.layout.cuts] },
    mask: element.mask
      ? {
          ...element.mask,
          rect: { ...element.mask.rect },
          customMask: element.mask.customMask
            ? { ...element.mask.customMask }
            : undefined,
        }
      : null,
    text: element.text ? { ...element.text } : null,
    effect: element.effect
      ? { ...element.effect, params: { ...element.effect.params } }
      : null,
    children: element.children.map(cloneElement),
  }
}
