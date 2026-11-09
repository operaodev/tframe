import type {
  CanvasElement,
  ElementDocument,
  ElementKind,
  ElementStyle,
  ElementText,
  LayerLayout,
  LayerMask,
  ProjectCanvas,
} from '@/lib/types'
import { createId } from '@/lib/random'

export const DEFAULT_ELEMENT_STYLE: ElementStyle = {
  display: 'block',
  flexDirection: 'row',
  flexWrap: 'nowrap',
  justifyContent: 'flex-start',
  alignItems: 'stretch',
  gap: 0,
  gridColumns: 2,
  gridRows: 2,
  position: 'static',
  top: null,
  right: null,
  bottom: null,
  left: null,
  width: null,
  height: null,
  minWidth: 0,
  minHeight: 0,
  margin: 0,
  padding: 0,
  zIndex: 0,
  overflow: 'hidden',
  borderRadius: 0,
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center',
}

export const DEFAULT_LAYER_LAYOUT: LayerLayout = {
  count: 1,
  orientation: 'vertical',
  cuts: [],
  diagonalDirection: 'down',
}

export const DEFAULT_LAYER_MASK: LayerMask = {
  enabled: false,
  shape: 'circle',
  rect: { x: 0.25, y: 0.15, w: 0.5, h: 0.7 },
  mode: 'inside',
  fade: 0.5,
}

/** Estilo de una capa que ocupa el frame completo. */
export const FILL_LAYER_STYLE: ElementStyle = {
  ...DEFAULT_ELEMENT_STYLE,
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
}

export function createElementText(value = 'Texto'): ElementText {
  return {
    value,
    fontSize: 48,
    color: '#f0f2ea',
    fontWeight: 600,
    align: 'center',
    lineHeight: 1.2,
    font: 'sans',
  }
}

export function createCanvasElement(
  kind: ElementKind,
  name: string,
  style: Partial<ElementStyle> = {},
  text: ElementText | null = null,
): CanvasElement {
  return {
    id: createId(kind),
    name,
    kind,
    visible: true,
    opacity: 1,
    source: null,
    backgroundOpacity: 1,
    text,
    effect: null,
    style: { ...DEFAULT_ELEMENT_STYLE, ...style },
    layout: { ...DEFAULT_LAYER_LAYOUT, cuts: [] },
    mask: null,
    children: [],
  }
}

/** Crea el frame raíz a tamaño del lienzo. */
export function createRootFrame(canvas: ProjectCanvas): CanvasElement {
  const frame = createCanvasElement(
    'frame',
    'Frame',
    {
      display: 'block',
      position: 'relative',
      width: canvas.width,
      height: canvas.height,
      overflow: 'hidden',
    },
    null,
  )
  return frame
}

/** Busca un elemento por id dentro del árbol. */
export function findElement(root: CanvasElement, id: string): CanvasElement | null {
  if (root.id === id) return root
  for (const child of root.children) {
    const found = findElement(child, id)
    if (found) return found
  }
  return null
}

/** Devuelve el padre de un elemento o null si no existe. */
export function findElementParent(root: CanvasElement, id: string): CanvasElement | null {
  for (const child of root.children) {
    if (child.id === id) return root
    const found = findElementParent(child, id)
    if (found) return found
  }
  return null
}

/** Devuelve una copia del árbol con el elemento indicado actualizado. */
export function updateElementIn(
  root: CanvasElement,
  id: string,
  update: (element: CanvasElement) => CanvasElement,
): CanvasElement {
  if (root.id === id) return update(root)
  return {
    ...root,
    children: root.children.map((child) => updateElementIn(child, id, update)),
  }
}

/** Añade un hijo al contenedor indicado. */
export function insertElement(
  root: CanvasElement,
  parentId: string,
  child: CanvasElement,
): CanvasElement {
  return updateElementIn(root, parentId, (parent) => ({
    ...parent,
    children: [...parent.children, child],
  }))
}

/** Elimina un elemento y su subárbol. El frame raíz no se elimina. */
export function removeElement(root: CanvasElement, id: string): CanvasElement {
  return {
    ...root,
    children: root.children
      .filter((child) => child.id !== id)
      .map((child) => removeElement(child, id)),
  }
}

/** Clona un elemento completo, incluidos hijos y efectos. */
export function cloneElement(element: CanvasElement): CanvasElement {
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

/** Duplica un subárbol generando ids nuevos. */
export function duplicateElementWithNewIds(
  element: CanvasElement,
  nameSuffix = 'copia',
): CanvasElement {
  return {
    ...element,
    id: createId(element.kind),
    name: `${element.name} ${nameSuffix}`,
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
    children: element.children.map((child) => duplicateElementWithNewIds(child, '')),
  }
}

/** Mueve un elemento entre sus hermanos. */
export function moveElementInTree(
  root: CanvasElement,
  id: string,
  direction: -1 | 1,
): CanvasElement {
  return {
    ...root,
    children: (() => {
      const index = root.children.findIndex((child) => child.id === id)
      if (index >= 0) {
        const target = index + direction
        if (target < 0 || target >= root.children.length) return root.children
        const next = [...root.children]
        const [item] = next.splice(index, 1)
        next.splice(target, 0, item)
        return next
      }
      return root.children.map((child) => moveElementInTree(child, id, direction))
    })(),
  }
}

export interface FlatElement {
  element: CanvasElement
  depth: number
}

/** Recorre el árbol en profundidad para pintar listas jerárquicas. */
export function flattenElements(root: CanvasElement, depth = 0): FlatElement[] {
  return [
    { element: root, depth },
    ...root.children.flatMap((child) => flattenElements(child, depth + 1)),
  ]
}

/** Comprueba si el elemento o alguno de sus hijos tiene contenido visible. */
export function elementHasContent(element: CanvasElement): boolean {
  return (
    Boolean(element.source) ||
    Boolean(element.text) ||
    Boolean(element.effect) ||
    element.children.some(elementHasContent)
  )
}

/** Comprueba si el elemento o alguno de sus hijos tiene imagen/fondo. */
export function elementHasSource(element: CanvasElement): boolean {
  return Boolean(element.source) || element.children.some(elementHasSource)
}

/** Cuenta los elementos de un frame, sin incluir el frame raíz. */
export function countElements(root: CanvasElement): number {
  return root.children.reduce((total, child) => total + 1 + countElements(child), 0)
}

/** Cuenta elementos en un documento serializado. */
export function countDocumentElements(root: ElementDocument): number {
  return root.children.reduce(
    (total, child) => total + 1 + countDocumentElements(child),
    0,
  )
}

/** Comprueba si un elemento está dentro de otro. */
export function isDescendant(ancestor: CanvasElement, id: string): boolean {
  return ancestor.children.some((child) => child.id === id || isDescendant(child, id))
}
