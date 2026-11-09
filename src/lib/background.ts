import type { BackgroundConfig } from '@/lib/types'

export const BACKGROUND_WIDTH = 1600
export const BACKGROUND_HEIGHT = 900

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  kind: 'gradient',
  color: '#c8ff4d',
  mode: 'linear',
  stops: [
    { color: '#c8ff4d', position: 0 },
    { color: '#0b0e0c', position: 1 },
  ],
  angle: 135,
}

function gradientStops(config: BackgroundConfig): string {
  return [...config.stops]
    .sort((a, b) => a.position - b.position)
    .map(
      (stop) =>
        `<stop offset="${Math.max(0, Math.min(1, stop.position))}" stop-color="${stop.color}"/>`,
    )
    .join('')
}

function backgroundSvg(config: BackgroundConfig): string {
  const width = BACKGROUND_WIDTH
  const height = BACKGROUND_HEIGHT
  const fill =
    config.kind === 'color'
      ? `<rect width="${width}" height="${height}" fill="${config.color}"/>`
      : config.mode === 'radial'
        ? `<defs><radialGradient id="bg" cx="50%" cy="50%" r="72%">${gradientStops(
            config,
          )}</radialGradient></defs><rect width="${width}" height="${height}" fill="url(#bg)"/>`
        : (() => {
            const radians = (config.angle * Math.PI) / 180
            const length = Math.max(width, height)
            const dx = Math.cos(radians) * length
            const dy = Math.sin(radians) * length
            return `<defs><linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="${
              width / 2 - dx / 2
            }" y1="${height / 2 - dy / 2}" x2="${
              width / 2 + dx / 2
            }" y2="${height / 2 + dy / 2}">${gradientStops(
              config,
            )}</linearGradient></defs><rect width="${width}" height="${height}" fill="url(#bg)"/>`
          })()

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${fill}</svg>`
}

export async function createBackgroundImage(
  config: BackgroundConfig,
): Promise<{ image: HTMLImageElement; url: string }> {
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    backgroundSvg(config),
  )}`
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  await image.decode()
  return { image, url }
}
