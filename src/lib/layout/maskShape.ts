import type { ShapeMask } from '@/lib/types'

const maskCache = new Map<string, HTMLImageElement>()

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('No se pudo cargar la imagen de forma'))
    image.src = url
  })
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('No se pudo leer la imagen de forma'))
    reader.readAsDataURL(file)
  })
}

/** Devuelve la imagen de máscara cargada o null mientras se decodifica. */
export function getShapeMaskImage(dataUrl: string): HTMLImageElement | null {
  return maskCache.get(dataUrl) ?? null
}

export async function ensureShapeMaskImage(dataUrl: string): Promise<HTMLImageElement> {
  const cached = maskCache.get(dataUrl)
  if (cached) return cached
  const image = await loadImage(dataUrl)
  maskCache.set(dataUrl, image)
  return image
}

export async function loadShapeMaskFromFile(file: File): Promise<ShapeMask> {
  const dataUrl = await readFileAsDataUrl(file)
  const image = await ensureShapeMaskImage(dataUrl)
  return {
    name: file.name.replace(/\.[^.]+$/, '') || 'Forma',
    dataUrl,
    width: image.naturalWidth,
    height: image.naturalHeight,
  }
}
