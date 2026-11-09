import { describe, expect, it } from 'vitest'
import {
  MIN_FRACTION,
  clampCut,
  createLayout,
  createShapeRect,
  diagonalLine,
  equalCuts,
  getPaneGeometries,
  pointInPolygon,
  polygonAreaOf,
} from '@/lib/layout/layout'

const ids = ['a', 'b', 'c', 'd']

describe('layout geometry', () => {
  it('creates equal cuts for each panel count', () => {
    expect(equalCuts(1)).toEqual([])
    expect(equalCuts(2)).toEqual([0.5])
    expect(equalCuts(3)).toEqual([1 / 3, 2 / 3])
    expect(equalCuts(4)).toEqual([0.25, 0.5, 0.75])
  })

  it('clamps cuts between neighbours', () => {
    expect(clampCut([0.5], 0, 2)).toEqual([1 - MIN_FRACTION])
    expect(clampCut([0.5], 0, -2)).toEqual([MIN_FRACTION])
    const first = clampCut([0.3, 0.7], 0, 0.9)
    expect(first[0]).toBeCloseTo(0.64)
    expect(first[1]).toBeCloseTo(0.7)
    const second = clampCut([0.3, 0.7], 1, -1)
    expect(second[0]).toBeCloseTo(0.3)
    expect(second[1]).toBeCloseTo(0.36)
  })

  it('tiles the artboard with vertical panels', () => {
    const layout = createLayout(3, 'vertical')
    const geometries = getPaneGeometries(layout, ids)
    expect(geometries).toHaveLength(3)
    expect(geometries[0].bounds.x).toBeCloseTo(0)
    expect(geometries[0].bounds.w).toBeCloseTo(1 / 3)
    expect(geometries[2].bounds.x + geometries[2].bounds.w).toBeCloseTo(1)
    expect(geometries.reduce((sum, item) => sum + polygonAreaOf(item), 0)).toBeCloseTo(1)
  })

  it('tiles the artboard with horizontal panels', () => {
    const layout = createLayout(4, 'horizontal')
    const geometries = getPaneGeometries(layout, ids)
    expect(geometries).toHaveLength(4)
    expect(geometries[1].bounds.y).toBeCloseTo(0.25)
    expect(geometries[3].bounds.y + geometries[3].bounds.h).toBeCloseTo(1)
    expect(geometries.reduce((sum, item) => sum + polygonAreaOf(item), 0)).toBeCloseTo(1)
  })

  it('splits the artboard into two diagonal halves', () => {
    const layout = createLayout(2, 'diagonal', 'down')
    const geometries = getPaneGeometries(layout, ids)
    expect(geometries).toHaveLength(2)
    expect(polygonAreaOf(geometries[0])).toBeCloseTo(0.5)
    expect(polygonAreaOf(geometries[1])).toBeCloseTo(0.5)
    expect(pointInPolygon(geometries[0].labelPoint, geometries[0].polygon)).toBe(true)
    expect(pointInPolygon(geometries[1].labelPoint, geometries[1].polygon)).toBe(true)
  })

  it('keeps diagonal areas complementary when the cut moves', () => {
    for (const direction of ['down', 'up'] as const) {
      for (const cut of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const layout = { ...createLayout(2, 'diagonal', direction), cuts: [cut] }
        const geometries = getPaneGeometries(layout, ids)
        expect(geometries).toHaveLength(2)
        const first = polygonAreaOf(geometries[0])
        const second = polygonAreaOf(geometries[1])
        expect(first + second).toBeCloseTo(1, 5)
        expect(first).toBeGreaterThan(0)
        expect(second).toBeGreaterThan(0)
        expect(pointInPolygon(geometries[0].labelPoint, geometries[0].polygon)).toBe(true)
        expect(pointInPolygon(geometries[1].labelPoint, geometries[1].polygon)).toBe(true)
      }
    }
  })

  it('builds four diagonal bands', () => {
    for (const direction of ['down', 'up'] as const) {
      const layout = createLayout(4, 'diagonal', direction)
      const geometries = getPaneGeometries(layout, ids)
      expect(geometries).toHaveLength(4)
      expect(geometries.reduce((sum, item) => sum + polygonAreaOf(item), 0)).toBeCloseTo(
        1,
        5,
      )
      for (const geometry of geometries) {
        expect(polygonAreaOf(geometry)).toBeGreaterThan(0.01)
        expect(pointInPolygon(geometry.labelPoint, geometry.polygon)).toBe(true)
      }
    }
  })

  it('creates shape rects with the requested pixel aspect', () => {
    const square = createShapeRect(1600, 900, 1)
    expect((square.w * 1600) / (square.h * 900)).toBeCloseTo(1, 5)
    expect(square.x + square.w / 2).toBeCloseTo(0.5, 5)
    expect(square.y + square.h / 2).toBeCloseTo(0.5, 5)

    const wide = createShapeRect(1600, 900, 2)
    expect((wide.w * 1600) / (wide.h * 900)).toBeCloseTo(2, 5)
    expect(wide.w).toBeLessThanOrEqual(1)
    expect(wide.h).toBeLessThanOrEqual(1)
    expect(wide.x).toBeGreaterThanOrEqual(0)
    expect(wide.y).toBeGreaterThanOrEqual(0)
  })

  it('creates a shape cutout with a shape pane and a full remainder', () => {
    const layout = createLayout(2, 'shape')
    const geometries = getPaneGeometries(layout, ids)
    expect(geometries).toHaveLength(2)
    expect(geometries[0].bounds.x).toBeCloseTo(0.25)
    expect(geometries[0].bounds.w).toBeCloseTo(0.5)
    expect(geometries[1].polygon).toHaveLength(4)
    expect(polygonAreaOf(geometries[1])).toBeCloseTo(1)
    expect(pointInPolygon({ x: 0.5, y: 0.5 }, geometries[0].polygon)).toBe(true)
    expect(pointInPolygon({ x: 0.02, y: 0.02 }, geometries[1].polygon)).toBe(true)
    expect(pointInPolygon(geometries[0].labelPoint, geometries[0].polygon)).toBe(true)
    expect(pointInPolygon(geometries[1].labelPoint, geometries[1].polygon)).toBe(true)
  })

  it('supports every shape kind inside its rectangle', () => {
    for (const shape of ['circle', 'star', 'triangle', 'heart'] as const) {
      const layout = {
        ...createLayout(2, 'shape'),
        shape,
        shapeRect: { x: 0.2, y: 0.1, w: 0.6, h: 0.8 },
      }
      const [shapeGeometry] = getPaneGeometries(layout, ids)
      expect(shapeGeometry.polygon.length).toBeGreaterThan(2)
      for (const point of shapeGeometry.polygon) {
        expect(point.x).toBeGreaterThanOrEqual(0.2 - 1e-6)
        expect(point.x).toBeLessThanOrEqual(0.8 + 1e-6)
        expect(point.y).toBeGreaterThanOrEqual(0.1 - 1e-6)
        expect(point.y).toBeLessThanOrEqual(0.9 + 1e-6)
      }
    }
  })

  it('fits star and heart points to the rectangle extremes', () => {
    const rect = { x: 0.2, y: 0.1, w: 0.6, h: 0.8 }
    for (const shape of ['star', 'heart'] as const) {
      const layout = { ...createLayout(2, 'shape'), shape, shapeRect: rect }
      const [geometry] = getPaneGeometries(layout, ids)
      expect(geometry.bounds.x).toBeCloseTo(rect.x, 4)
      expect(geometry.bounds.y).toBeCloseTo(rect.y, 4)
      expect(geometry.bounds.x + geometry.bounds.w).toBeCloseTo(rect.x + rect.w, 4)
      expect(geometry.bounds.y + geometry.bounds.h).toBeCloseTo(rect.y + rect.h, 4)
    }
  })

  it('uses the rectangle as geometry for custom masks', () => {
    const rect = { x: 0.25, y: 0.16, w: 0.5, h: 0.62 }
    const layout = {
      ...createLayout(2, 'shape'),
      shape: 'custom' as const,
      shapeRect: rect,
    }
    const [geometry] = getPaneGeometries(layout, ids)
    expect(geometry.polygon).toHaveLength(4)
    expect(geometry.bounds).toEqual(rect)
  })

  it('returns a diagonal line inside the artboard', () => {
    for (const direction of ['down', 'up'] as const) {
      for (const offset of [-0.5, 0, 0.45]) {
        const line = diagonalLine(direction, offset)
        for (const point of [line.start, line.end]) {
          expect(point.x).toBeGreaterThanOrEqual(0)
          expect(point.x).toBeLessThanOrEqual(1)
          expect(point.y).toBeGreaterThanOrEqual(0)
          expect(point.y).toBeLessThanOrEqual(1)
        }
        expect(line.start).not.toEqual(line.end)
      }
    }
  })
})
