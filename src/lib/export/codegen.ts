/** Generación de HTML/CSS o React a partir del proyecto. */
import { buildGrid } from '@/lib/ascii/grid'
import { isSparkleCell, sparkleDelaySeconds } from '@/lib/ascii/sparkle'
import { createEffectRenderer, getEffectDefinition } from '@/lib/effects/registry'
import { SceneRenderer } from '@/lib/effects/SceneRenderer'
import { clipPathFor, getPaneGeometries } from '@/lib/layout/layout'
import type { FrameBackground, LayerState } from '@/lib/types'

export type CodeFormat = 'html' | 'react'

export interface CodeExportOptions {
  layers: LayerState[]
  frameBackground?: FrameBackground
  projectWidth: number
  projectHeight: number
  opacity: number
  width: number
  height: number
  animate: boolean
  format: CodeFormat
}

export interface CodeResult {
  code: string
  filename: string
  mime: string
}

interface GeneratedTextPane {
  kind: 'text'
  index: number
  clipPath: string
  cols: number
  rows: number
  fontSize: number
  bg: string
  accent: string
  glowPx: number
  scan: number
  opacity: number
  cells: Array<[char: string, color: string, sparkDelay: number]>
}

interface GeneratedRasterPane {
  kind: 'raster'
  index: number
  clipPath: string
  opacity: number
  src: string
}

type GeneratedPane = GeneratedTextPane | GeneratedRasterPane

function escapeHtml(value: string): string {
  if (value === ' ') return '&nbsp;'
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function imageToDataUrl(
  image: CanvasImageSource,
  imageWidth: number,
  imageHeight: number,
  maxWidth = 1600,
): string {
  const scale = Math.min(1, maxWidth / Math.max(1, imageWidth))
  const width = Math.max(1, Math.round(imageWidth * scale))
  const height = Math.max(1, Math.round(imageHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.drawImage(image, 0, 0, width, height)
  return canvas.toDataURL('image/webp', 0.82)
}

function buildPanes(options: CodeExportOptions, layer: LayerState): GeneratedPane[] {
  const source = layer.source
  if (!source) return []
  const geometries = getPaneGeometries(
    layer.layout,
    layer.panes.map((pane) => pane.id),
  )

  return geometries.flatMap((geometry, index): GeneratedPane[] => {
    const pane = layer.panes[index]
    if (!pane?.effect) return []

    const definition = getEffectDefinition(pane.effect.filter)
    const opacity = Number(
      (
        Math.max(0, Math.min(1, pane.opacity ?? 1)) *
        layer.opacity *
        options.opacity
      ).toFixed(3),
    )

    if (!definition.textCode) {
      const renderer = createEffectRenderer({
        image: source.image,
        imageWidth: source.width,
        imageHeight: source.height,
        region: { x: 0, y: 0, w: 1, h: 1 },
        effect: pane.effect,
        width: options.width,
        height: options.height,
        bounds: geometry.bounds,
        clip: geometry.polygon,
      })
      renderer.render(0)
      return [
        {
          kind: 'raster' as const,
          index,
          clipPath: clipPathFor(geometry.polygon),
          opacity,
          src: renderer.canvas.toDataURL('image/webp', 0.9),
        },
      ]
    }

    const grid = buildGrid({
      image: source.image,
      imageWidth: source.width,
      imageHeight: source.height,
      region: { x: 0, y: 0, w: 1, h: 1 },
      effect: pane.effect,
      paneWidth: options.width,
      paneHeight: options.height,
    })

    const cells: GeneratedTextPane['cells'] = grid.cells.map((cell, cellIndex) => {
      const spark =
        options.animate &&
        isSparkleCell(cellIndex, 0, pane.effect!.sparkle, pane.effect!.seed)
      return [
        cell.char,
        cell.color,
        spark ? Number(sparkleDelaySeconds(cellIndex, pane.effect!.seed).toFixed(2)) : 0,
      ]
    })

    return [
      {
        kind: 'text' as const,
        index,
        clipPath: clipPathFor(geometry.polygon),
        cols: grid.spec.cols,
        rows: grid.spec.rows,
        fontSize: Number(grid.spec.fontSize.toFixed(2)),
        bg: pane.effect.bg,
        accent: pane.effect.accent,
        glowPx: Number(
          Math.max(0, grid.spec.fontSize * pane.effect.glow * 0.55).toFixed(2),
        ),
        scan: Number((pane.effect.scanlines * 0.45).toFixed(3)),
        opacity,
        cells,
      },
    ]
  })
}

const BASE_CSS = `*{box-sizing:border-box}
html,body{margin:0;min-height:100%;background:#050505}
body{display:grid;place-items:center;min-height:100vh;padding:24px;color-scheme:dark}
.tframe{position:relative;overflow:hidden;background:#000;font-family:"JetBrains Mono","DotGothic16","MS Gothic","Yu Gothic",monospace;line-height:1}
.tf-source{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.tf-pane{position:absolute;inset:0;overflow:hidden}
.tf-raster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.tf-pane::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,transparent 0,transparent 2px,rgba(0,0,0,.35) 2px,rgba(0,0,0,.35) 3px);opacity:var(--tf-scan,0)}
.tf-grid{display:grid;width:100%;height:100%}
.tf-cell{display:flex;align-items:center;justify-content:center;white-space:pre;overflow:hidden;font-weight:500}
@keyframes tf-flicker{0%,100%{opacity:1}50%{opacity:.35;color:var(--tf-accent);text-shadow:0 0 .8em var(--tf-accent)}}
.tf-spark{animation:tf-flicker .7s steps(2,end) infinite}`

function htmlPane(pane: GeneratedPane): string {
  if (pane.kind === 'raster') {
    return `<div class="tf-pane" style="clip-path:${pane.clipPath};opacity:${pane.opacity}"><img class="tf-raster" src="${pane.src}" alt=""></div>`
  }

  const gridStyle = [
    `grid-template-columns:repeat(${pane.cols},minmax(0,1fr))`,
    `grid-template-rows:repeat(${pane.rows},minmax(0,1fr))`,
    `font-size:${pane.fontSize}px`,
    pane.glowPx > 0 ? `text-shadow:0 0 ${pane.glowPx}px currentColor` : '',
  ]
    .filter(Boolean)
    .join(';')

  const cells = pane.cells
    .map(([char, color, delay]) => {
      const spark = delay > 0
      const style = `color:${color}${spark ? `;animation-delay:-${delay}s` : ''}`
      return `<span class="tf-cell${spark ? ' tf-spark' : ''}" style="${style}">${escapeHtml(char)}</span>`
    })
    .join('')

  return `<div class="tf-pane" style="clip-path:${pane.clipPath};background:${pane.bg};--tf-accent:${pane.accent};--tf-scan:${pane.scan};opacity:${pane.opacity}"><div class="tf-grid" style="${gridStyle}">${cells}</div></div>`
}

function generateHtml(
  options: CodeExportOptions,
  panes: GeneratedPane[],
  source: string,
): string {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TFrame</title>
<style>
${BASE_CSS}
.tframe{width:${options.width}px;height:${options.height}px}
</style>
</head>
<body>
<div class="tframe">
<img class="tf-source" src="${source}" alt="">
${panes.map(htmlPane).join('\n')}
</div>
</body>
</html>
`
}

function reactPane(pane: GeneratedPane): string {
  if (pane.kind === 'raster') {
    return `  {
    kind: 'raster',
    clipPath: ${JSON.stringify(pane.clipPath)},
    opacity: ${pane.opacity},
    src: ${JSON.stringify(pane.src)},
  }`
  }

  return `  {
    kind: 'text',
    clipPath: ${JSON.stringify(pane.clipPath)},
    cols: ${pane.cols},
    rows: ${pane.rows},
    fontSize: ${pane.fontSize},
    bg: ${JSON.stringify(pane.bg)},
    accent: ${JSON.stringify(pane.accent)},
    glow: ${pane.glowPx},
    scan: ${pane.scan},
    opacity: ${pane.opacity},
    cells: [
${pane.cells.map(([char, color, delay]) => `      [${JSON.stringify(char)}, ${JSON.stringify(color)}, ${delay}]`).join(',\n')}
    ],
  }`
}

function generateReact(
  options: CodeExportOptions,
  panes: GeneratedPane[],
  source: string,
): string {
  return `// Generated by TFrame
import type { CSSProperties } from 'react'

type Cell = [char: string, color: string, sparkDelay: number]

interface PaneData {
  kind: 'text' | 'raster'
  clipPath: string
  opacity: number
  src?: string
  cols?: number
  rows?: number
  fontSize?: number
  bg?: string
  accent?: string
  glow?: number
  scan?: number
  cells?: Cell[]
}

const SOURCE = ${JSON.stringify(source)}

const PANES: PaneData[] = [
${panes.map(reactPane).join(',\n')}
]

const CSS = \`
${BASE_CSS}
.tframe{width:${options.width}px;height:${options.height}px}
\`

export default function TFrameArt() {
  return (
    <div className="tframe">
      <img className="tf-source" src={SOURCE} alt="" />
      {PANES.map((pane, paneIndex) => (
        <div
          key={paneIndex}
          className="tf-pane"
          style={{
            clipPath: pane.clipPath,
            background: pane.kind === 'text' ? pane.bg : undefined,
            '--tf-accent': pane.accent,
            '--tf-scan': pane.scan,
            opacity: pane.opacity,
          } as CSSProperties}
        >
          {pane.kind === 'raster' ? (
            <img className="tf-raster" src={pane.src} alt="" />
          ) : (
            <div
              className="tf-grid"
              style={{
                gridTemplateColumns: \`repeat(\${pane.cols}, minmax(0, 1fr))\`,
                gridTemplateRows: \`repeat(\${pane.rows}, minmax(0, 1fr))\`,
                fontSize: \`\${pane.fontSize}px\`,
                textShadow: pane.glow && pane.glow > 0 ? \`0 0 \${pane.glow}px currentColor\` : undefined,
              }}
            >
              {pane.cells?.map(([char, color, delay], cellIndex) => (
                <span
                  key={cellIndex}
                  className={delay > 0 ? 'tf-cell tf-spark' : 'tf-cell'}
                  style={{
                    color,
                    animationDelay: delay > 0 ? \`-\${delay}s\` : undefined,
                  }}
                >
                  {char === ' ' ? '\\u00a0' : char}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
      <style>{CSS}</style>
    </div>
  )
}
`
}

function generateRasterHtml(options: CodeExportOptions, source: string): string {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TFrame</title>
<style>
${BASE_CSS}
.tframe{width:${options.width}px;height:${options.height}px}
</style>
</head>
<body>
<div class="tframe">
<img class="tf-source" src="${source}" alt="">
</div>
</body>
</html>
`
}

function generateRasterReact(options: CodeExportOptions, source: string): string {
  return `// Generated by TFrame
const SOURCE = ${JSON.stringify(source)}

const CSS = \`
${BASE_CSS}
.tframe{width:${options.width}px;height:${options.height}px}
\`

export default function TFrameArt() {
  return (
    <div className="tframe">
      <img className="tf-source" src={SOURCE} alt="" />
      <style>{CSS}</style>
    </div>
  )
}
`
}

export function generateCode(options: CodeExportOptions): CodeResult {
  const visibleLayers = options.layers.filter((layer) => layer.visible && layer.source)
  const singleLayer = visibleLayers.length === 1 ? visibleLayers[0] : null
  const fullCanvas =
    singleLayer !== null &&
    singleLayer.x === 0 &&
    singleLayer.y === 0 &&
    singleLayer.width === options.projectWidth &&
    singleLayer.height === options.projectHeight
  const textCapable =
    singleLayer !== null &&
    fullCanvas &&
    !options.frameBackground?.source &&
    !options.layers.some(
      (layer) =>
        layer.mask?.enabled ||
        (layer.backgroundOpacity ?? 1) !== 1 ||
        layer.backgroundSize !== 'cover' ||
        layer.backgroundRepeat !== 'no-repeat' ||
        layer.backgroundPosition !== 'center' ||
        layer.source?.kind === 'background',
    ) &&
    singleLayer.panes
      .slice(0, singleLayer.layout.count)
      .every((pane) => !pane.effect || getEffectDefinition(pane.effect.filter).textCode)

  if (singleLayer && textCapable) {
    const panes = buildPanes(options, singleLayer)
    const source = imageToDataUrl(
      singleLayer.source!.image,
      singleLayer.source!.width,
      singleLayer.source!.height,
    )
    if (options.format === 'react') {
      return {
        code: generateReact(options, panes, source),
        filename: 'TFrameArt.tsx',
        mime: 'text/plain;charset=utf-8',
      }
    }
    return {
      code: generateHtml(options, panes, source),
      filename: 'tframe-art.html',
      mime: 'text/html;charset=utf-8',
    }
  }

  const scene = new SceneRenderer({
    layers: options.layers,
    frameBackground: options.frameBackground,
    projectWidth: options.projectWidth,
    projectHeight: options.projectHeight,
    opacity: options.opacity,
    width: options.width,
    height: options.height,
  })
  scene.render(0)
  const source = scene.canvas.toDataURL('image/webp', 0.9)

  if (options.format === 'react') {
    return {
      code: generateRasterReact(options, source),
      filename: 'TFrameArt.tsx',
      mime: 'text/plain;charset=utf-8',
    }
  }
  return {
    code: generateRasterHtml(options, source),
    filename: 'tframe-art.html',
    mime: 'text/html;charset=utf-8',
  }
}
