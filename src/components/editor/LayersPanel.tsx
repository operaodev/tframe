/** Lista de capas y acciones de apilado. */
import { useRef, useState } from 'react'
import {
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Opacity,
  Palette,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import type { LayerSource, LayerState } from '@/lib/types'

function sourceBackground(source: LayerSource): string {
  if (source.kind === 'image') return '#0b0e0c'
  const config = source.background
  if (!config) return '#0b0e0c'
  if (config.kind === 'color') return config.color
  const stops = [...config.stops]
    .sort((first, second) => first.position - second.position)
    .map(
      (stop) =>
        `${stop.color} ${Math.round(Math.max(0, Math.min(1, stop.position)) * 100)}%`,
    )
    .join(', ')
  return config.mode === 'radial'
    ? `radial-gradient(circle at 50% 50%, ${stops})`
    : `linear-gradient(${config.angle}deg, ${stops})`
}

function LayerThumbnail({ layer }: { layer: LayerState }) {
  if (!layer.source) {
    return <span className="h-8 w-8 rounded border border-dashed border-[#3f4a42]" />
  }
  if (layer.source.kind === 'image') {
    return (
      <img
        src={layer.source.url}
        alt=""
        draggable={false}
        className="h-8 w-8 rounded border border-[#2b322d] object-cover"
      />
    )
  }
  return (
    <span
      className="h-8 w-8 rounded border border-[#2b322d]"
      style={{ background: sourceBackground(layer.source) }}
    />
  )
}

export function LayersPanel() {
  const { t } = useI18n()
  const layers = useEditorStore((state) => state.layers)
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId)
  const selectLayer = useEditorStore((state) => state.selectLayer)
  const addLayer = useEditorStore((state) => state.addLayer)
  const addImageLayer = useEditorStore((state) => state.addImageLayer)
  const duplicateLayer = useEditorStore((state) => state.duplicateLayer)
  const removeLayer = useEditorStore((state) => state.removeLayer)
  const reorderLayer = useEditorStore((state) => state.reorderLayer)
  const setLayerVisible = useEditorStore((state) => state.setLayerVisible)
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragLayerId, setDragLayerId] = useState<string | null>(null)
  const [overLayerId, setOverLayerId] = useState<string | null>(null)

  const visualLayers = [...layers].reverse()

  return (
    <section data-testid="layers-panel" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {t('layers')}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="layer-add-empty"
            onClick={() => void addLayer('empty')}
            title={t('addEmptyLayer')}
            aria-label={t('addEmptyLayer')}
            className="flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
          >
            <Plus size={12} />
          </button>
          <button
            type="button"
            data-testid="layer-add-image"
            onClick={() => fileRef.current?.click()}
            title={t('addImageLayer')}
            aria-label={t('addImageLayer')}
            className="flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
          >
            <ImagePlus size={12} />
          </button>
          <button
            type="button"
            data-testid="layer-add-color"
            onClick={() => void addLayer('color')}
            title={t('addColorLayer')}
            aria-label={t('addColorLayer')}
            className="flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
          >
            <Palette size={12} />
          </button>
          <button
            type="button"
            data-testid="layer-add-gradient"
            onClick={() => void addLayer('gradient')}
            title={t('addGradientLayer')}
            aria-label={t('addGradientLayer')}
            className="flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
          >
            <Opacity size={12} />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        {visualLayers.map((layer, visualIndex) => {
          const selected = layer.id === selectedLayerId
          const dropTarget = overLayerId === layer.id && dragLayerId !== layer.id
          return (
            <div
              key={layer.id}
              data-testid={`layer-row-${visualIndex}`}
              draggable
              onDragStart={(event) => {
                setDragLayerId(layer.id)
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', layer.id)
              }}
              onDragOver={(event) => {
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                if (layer.id !== dragLayerId) setOverLayerId(layer.id)
              }}
              onDragLeave={() => {
                setOverLayerId((current) => (current === layer.id ? null : current))
              }}
              onDrop={(event) => {
                event.preventDefault()
                const sourceId = event.dataTransfer.getData('text/plain') || dragLayerId
                if (sourceId && sourceId !== layer.id) {
                  reorderLayer(sourceId, layer.id)
                }
                setDragLayerId(null)
                setOverLayerId(null)
              }}
              onDragEnd={() => {
                setDragLayerId(null)
                setOverLayerId(null)
              }}
              onClick={() => selectLayer(layer.id)}
              className={`group flex cursor-grab items-center gap-2 rounded-lg border p-1.5 transition active:cursor-grabbing ${
                selected
                  ? 'border-[#c8ff4d]/60 bg-[#c8ff4d]/10'
                  : 'border-[#252b27] bg-[#101412] hover:border-[#3a443c]'
              } ${dropTarget ? 'ring-1 ring-[#c8ff4d]/70' : ''} ${
                dragLayerId === layer.id ? 'opacity-60' : ''
              }`}
            >
              <GripVertical
                size={12}
                className="shrink-0 text-[#5f6a61]"
                aria-hidden="true"
              />
              <button
                type="button"
                data-testid={`layer-visibility-${visualIndex}`}
                onClick={(event) => {
                  event.stopPropagation()
                  setLayerVisible(layer.id, !layer.visible)
                }}
                title={layer.visible ? t('hideLayer') : t('showLayer')}
                aria-label={layer.visible ? t('hideLayer') : t('showLayer')}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#8d978f] transition hover:bg-[#c8ff4d]/10 hover:text-[#eef7db]"
              >
                {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>

              <LayerThumbnail layer={layer} />

              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] text-[#e7ece5]">{layer.name}</div>
                <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#7f8a81]">
                  {layer.layout.orientation === 'shape' &&
                  (layer.layout.shapeMode ?? 'independent') !== 'independent'
                    ? t('singleEffect')
                    : `${layer.layout.count} ${
                        layer.layout.count === 1 ? t('panel') : t('panes')
                      }`}{' '}
                  · {Math.round(layer.opacity * 100)}%
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                <button
                  type="button"
                  data-testid={`layer-duplicate-${visualIndex}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    duplicateLayer(layer.id)
                  }}
                  title={t('duplicateLayer')}
                  aria-label={t('duplicateLayer')}
                  className="flex h-5 w-5 items-center justify-center rounded text-[#7f8a81] hover:bg-[#c8ff4d]/10 hover:text-[#eef7db]"
                >
                  <Copy size={11} />
                </button>
                <button
                  type="button"
                  data-testid={`layer-delete-${visualIndex}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    removeLayer(layer.id)
                  }}
                  disabled={layers.length <= 1}
                  title={t('deleteLayer')}
                  aria-label={t('deleteLayer')}
                  className="flex h-5 w-5 items-center justify-center rounded text-[#e18b8b] hover:bg-[#e18b8b]/10 hover:text-[#ffc0c0] disabled:opacity-25"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        data-testid="layer-image-input"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void addImageLayer(file)
          event.target.value = ''
        }}
      />
    </section>
  )
}
