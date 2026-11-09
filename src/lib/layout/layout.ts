/** Geometría de paneles, cortes, diagonales y formas. */
import type {
  DiagonalDirection,
  LabelCorner,
  LayoutOrientation,
  LayoutState,
  PaneGeometry,
  PaneRect,
  Point,
  ShapeKind,
} from '@/lib/types'

export const MAX_PANES = 4
export const MIN_FRACTION = 0.06
export const DEFAULT_SHAPE_RECT = { x: 0.25, y: 0.16, w: 0.5, h: 0.62 }

/** Ajusta un polígono al rectángulo para que sus extremos toquen los bordes. */
function fitPolygon(points: Point[], rect: PaneRect): Point[] {
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = Math.max(0.0001, maxX - minX)
  const spanY = Math.max(0.0001, maxY - minY)
  return points.map((point) => ({
    x: rect.x + ((point.x - minX) / spanX) * rect.w,
    y: rect.y + ((point.y - minY) / spanY) * rect.h,
  }))
}

/** Rectángulo de recorte centrado en la capa, conservando la proporción en píxeles. */
export function createShapeRect(
  layerWidth: number,
  layerHeight: number,
  aspect = 1,
): PaneRect {
  const width = Math.max(1, layerWidth)
  const height = Math.max(1, layerHeight)
  const safeAspect = Math.max(0.01, aspect)
  const maxWidth = width * 0.7
  const maxHeight = height * 0.7
  let pixelWidth = maxWidth
  let pixelHeight = pixelWidth / safeAspect
  if (pixelHeight > maxHeight) {
    pixelHeight = maxHeight
    pixelWidth = pixelHeight * safeAspect
  }
  const w = pixelWidth / width
  const h = pixelHeight / height
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h }
}

export function shapePolygon(kind: ShapeKind, rect: PaneRect): Point[] {
  const cx = rect.x + rect.w / 2
  const cy = rect.y + rect.h / 2
  const rx = rect.w / 2
  const ry = rect.h / 2

  if (kind === 'circle') {
    return Array.from({ length: 64 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 64
      return { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry }
    })
  }

  if (kind === 'star') {
    const star = Array.from({ length: 10 }, (_, index) => {
      const radius = index % 2 === 0 ? 1 : 0.42
      const angle = -Math.PI / 2 + (Math.PI * index) / 5
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      }
    })
    return fitPolygon(star, rect)
  }

  if (kind === 'triangle') {
    return [
      { x: cx, y: rect.y },
      { x: rect.x + rect.w, y: rect.y + rect.h },
      { x: rect.x, y: rect.y + rect.h },
    ]
  }

  if (kind === 'custom') {
    return [
      { x: rect.x, y: rect.y },
      { x: rect.x + rect.w, y: rect.y },
      { x: rect.x + rect.w, y: rect.y + rect.h },
      { x: rect.x, y: rect.y + rect.h },
    ]
  }

  const heart = Array.from({ length: 80 }, (_, index) => {
    const t = (Math.PI * 2 * index) / 80
    return {
      x: 16 * Math.pow(Math.sin(t), 3),
      y: -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      ),
    }
  })
  return fitPolygon(heart, rect)
}

const EPSILON = 1e-7

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function clampPaneCount(count: number): number {
  return Math.round(clamp(count, 0, MAX_PANES))
}

export function equalCuts(count: number): number[] {
  const safeCount = clampPaneCount(count)
  if (safeCount <= 1) return []
  return Array.from({ length: safeCount - 1 }, (_, index) => (index + 1) / safeCount)
}

export function createLayout(
  count = 2,
  orientation: LayoutOrientation = 'vertical',
  direction: DiagonalDirection = 'down',
): LayoutState {
  const safeCount = clampPaneCount(count)
  return {
    count: safeCount,
    orientation,
    cuts: equalCuts(safeCount),
    diagonalDirection: direction,
    shape: 'circle',
    shapeRect: { ...DEFAULT_SHAPE_RECT },
  }
}

export function clampCut(cuts: number[], index: number, value: number): number[] {
  if (index < 0 || index >= cuts.length) return cuts
  const next = [...cuts]
  const min = index === 0 ? MIN_FRACTION : next[index - 1] + MIN_FRACTION
  const max =
    index === next.length - 1 ? 1 - MIN_FRACTION : next[index + 1] - MIN_FRACTION
  next[index] = clamp(value, min, Math.max(min, max))
  return next
}

export function rectPolygon(rect: PaneRect): Point[] {
  return [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.w, y: rect.y },
    { x: rect.x + rect.w, y: rect.y + rect.h },
    { x: rect.x, y: rect.y + rect.h },
  ]
}

function polygonArea(polygon: Point[]): number {
  let area = 0
  for (let index = 0; index < polygon.length; index += 1) {
    const current = polygon[index]
    const next = polygon[(index + 1) % polygon.length]
    area += current.x * next.y - next.x * current.y
  }
  return Math.abs(area) / 2
}

export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false
  for (
    let index = 0, previous = polygon.length - 1;
    index < polygon.length;
    previous = index, index += 1
  ) {
    const a = polygon[index]
    const b = polygon[previous]
    const intersects =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || EPSILON) + a.x
    if (intersects) inside = !inside
  }
  return inside
}

function clipAgainstHalfPlane(
  polygon: Point[],
  valueAt: (point: Point) => number,
  keepPositive: boolean,
): Point[] {
  if (polygon.length === 0) return []
  const output: Point[] = []
  const keep = (value: number) => (keepPositive ? value >= -EPSILON : value <= EPSILON)

  for (let index = 0; index < polygon.length; index += 1) {
    const current = polygon[index]
    const next = polygon[(index + 1) % polygon.length]
    const currentValue = valueAt(current)
    const nextValue = valueAt(next)
    const currentInside = keep(currentValue)
    const nextInside = keep(nextValue)

    if (currentInside) output.push(current)

    if (currentInside !== nextInside) {
      const denominator = currentValue - nextValue
      const t = Math.abs(denominator) < EPSILON ? 0 : currentValue / denominator
      output.push({
        x: current.x + (next.x - current.x) * t,
        y: current.y + (next.y - current.y) * t,
      })
    }
  }

  return output
}

function diagonalCoordinate(direction: DiagonalDirection, point: Point): number {
  return direction === 'down' ? (point.y - point.x + 1) / 2 : (point.x + point.y) / 2
}

export function diagonalBandPolygon(
  direction: DiagonalDirection,
  lower: number,
  upper: number,
): Point[] {
  const square: Point[] = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ]
  let polygon = square
  if (lower > EPSILON) {
    polygon = clipAgainstHalfPlane(
      polygon,
      (point) => diagonalCoordinate(direction, point) - lower,
      true,
    )
  }
  if (upper < 1 - EPSILON) {
    polygon = clipAgainstHalfPlane(
      polygon,
      (point) => upper - diagonalCoordinate(direction, point),
      true,
    )
  }
  return polygon
}

export function diagonalLine(
  direction: DiagonalDirection,
  offset: number,
): { start: Point; end: Point } {
  const slope = direction === 'down' ? 1 : -1
  const intercept = direction === 'down' ? offset : 1 + offset
  const candidates: Point[] = []

  const add = (x: number, y: number) => {
    if (x < -EPSILON || x > 1 + EPSILON || y < -EPSILON || y > 1 + EPSILON) return
    const point = { x: clamp(x, 0, 1), y: clamp(y, 0, 1) }
    if (
      !candidates.some(
        (item) => Math.abs(item.x - point.x) < 1e-6 && Math.abs(item.y - point.y) < 1e-6,
      )
    ) {
      candidates.push(point)
    }
  }

  add(0, intercept)
  add(1, slope + intercept)
  add((0 - intercept) / slope, 0)
  add((1 - intercept) / slope, 1)

  if (candidates.length < 2) {
    return { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }
  }
  return { start: candidates[0], end: candidates[candidates.length - 1] }
}

function boundsOf(polygon: Point[]): PaneRect {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const point of polygon) {
    minX = Math.min(minX, point.x)
    minY = Math.min(minY, point.y)
    maxX = Math.max(maxX, point.x)
    maxY = Math.max(maxY, point.y)
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

function centroidOf(polygon: Point[]): Point {
  if (polygon.length === 0) return { x: 0.5, y: 0.5 }
  const sum = polygon.reduce(
    (accumulator, point) => ({
      x: accumulator.x + point.x,
      y: accumulator.y + point.y,
    }),
    { x: 0, y: 0 },
  )
  return { x: sum.x / polygon.length, y: sum.y / polygon.length }
}

export function pickLabelCorner(polygon: Point[]): { corner: LabelCorner; point: Point } {
  const bounds = boundsOf(polygon)
  const insetX = 0.018
  const insetY = 0.028
  const padX = Math.min(0.09, Math.max(0.025, bounds.w * 0.16))
  const padY = Math.min(0.07, Math.max(0.018, bounds.h * 0.1))
  const candidates: Array<{
    corner: LabelCorner
    point: Point
    directionX: 1 | -1
    directionY: 1 | -1
  }> = [
    {
      corner: 'top-right',
      point: {
        x: bounds.x + bounds.w - insetX,
        y: bounds.y + insetY,
      },
      directionX: -1,
      directionY: 1,
    },
    {
      corner: 'top-left',
      point: { x: bounds.x + insetX, y: bounds.y + insetY },
      directionX: 1,
      directionY: 1,
    },
    {
      corner: 'bottom-right',
      point: {
        x: bounds.x + bounds.w - insetX,
        y: bounds.y + bounds.h - insetY,
      },
      directionX: -1,
      directionY: -1,
    },
    {
      corner: 'bottom-left',
      point: {
        x: bounds.x + insetX,
        y: bounds.y + bounds.h - insetY,
      },
      directionX: 1,
      directionY: -1,
    },
  ]

  for (const candidate of candidates) {
    const opposite = {
      x: candidate.point.x + candidate.directionX * padX,
      y: candidate.point.y + candidate.directionY * padY,
    }
    if (pointInPolygon(candidate.point, polygon) && pointInPolygon(opposite, polygon)) {
      return { corner: candidate.corner, point: candidate.point }
    }
  }

  return { corner: 'top-left', point: centroidOf(polygon) }
}

export function getPaneGeometries(
  layout: LayoutState,
  paneIds: string[],
): PaneGeometry[] {
  const count = clampPaneCount(layout.count)
  if (layout.orientation === 'shape') {
    const rect = layout.shapeRect ?? DEFAULT_SHAPE_RECT
    const polygon = shapePolygon(layout.shape ?? 'circle', rect)
    const shapeBounds = boundsOf(polygon)
    const shapeLabel = pickLabelCorner(polygon)
    const full = rectPolygon({ x: 0, y: 0, w: 1, h: 1 })
    const fullLabel = pickLabelCorner(full)
    return [
      {
        paneId: paneIds[0] ?? 'pane-0',
        index: 0,
        polygon,
        bounds: shapeBounds,
        labelCorner: shapeLabel.corner,
        labelPoint: shapeLabel.point,
      },
      {
        paneId: paneIds[1] ?? 'pane-1',
        index: 1,
        polygon: full,
        bounds: { x: 0, y: 0, w: 1, h: 1 },
        labelCorner: fullLabel.corner,
        labelPoint: fullLabel.point,
      },
    ]
  }
  if (count === 0) return []
  if (count === 1) {
    const polygon = rectPolygon({ x: 0, y: 0, w: 1, h: 1 })
    const label = pickLabelCorner(polygon)
    return [
      {
        paneId: paneIds[0] ?? 'pane-0',
        index: 0,
        polygon,
        bounds: { x: 0, y: 0, w: 1, h: 1 },
        labelCorner: label.corner,
        labelPoint: label.point,
      },
    ]
  }

  const cuts = layout.cuts.length === count - 1 ? layout.cuts : equalCuts(count)
  const vertical = layout.orientation === 'vertical'
  const diagonal = layout.orientation === 'diagonal'
  const geometries: PaneGeometry[] = []

  for (let index = 0; index < count; index += 1) {
    const start = index === 0 ? 0 : cuts[index - 1]
    const end = index === count - 1 ? 1 : cuts[index]
    const polygon = diagonal
      ? diagonalBandPolygon(layout.diagonalDirection, start, end)
      : rectPolygon(
          vertical
            ? { x: start, y: 0, w: Math.max(0, end - start), h: 1 }
            : { x: 0, y: start, w: 1, h: Math.max(0, end - start) },
        )
    const bounds = boundsOf(polygon)
    const label = pickLabelCorner(polygon)
    geometries.push({
      paneId: paneIds[index] ?? `pane-${index}`,
      index,
      polygon,
      bounds,
      labelCorner: label.corner,
      labelPoint: label.point,
    })
  }

  return geometries
}

export function polygonAreaOf(geometry: PaneGeometry): number {
  return polygonArea(geometry.polygon)
}

export function clipPathFor(polygon: Point[]): string {
  return `polygon(${polygon
    .map((point) => `${(point.x * 100).toFixed(4)}% ${(point.y * 100).toFixed(4)}%`)
    .join(', ')})`
}

export function svgPointsFor(polygon: Point[]): string {
  return polygon
    .map((point) => `${(point.x * 100).toFixed(4)},${(point.y * 100).toFixed(4)}`)
    .join(' ')
}
