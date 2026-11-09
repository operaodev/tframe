/** Árbol de frames y capas del proyecto. */
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Palette,
  Plus,
  Trash2,
  Type,
} from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { flattenElements } from '@/lib/elements'

const iconButton =
  'flex h-5 w-5 items-center justify-center rounded text-[#7f8a81] transition hover:bg-[#c8ff4d]/10 hover:text-[#c8ff4d]'

export function ElementsPanel() {
  const { t } = useI18n()
  const frame = useEditorStore((state) => state.frame)
  const selectedElementId = useEditorStore((state) => state.selectedElementId)
  const selectElement = useEditorStore((state) => state.selectElement)
  const addElement = useEditorStore((state) => state.addElement)
  const duplicateElement = useEditorStore((state) => state.duplicateElement)
  const removeElement = useEditorStore((state) => state.removeElement)
  const moveElement = useEditorStore((state) => state.moveElement)
  const setElementVisible = useEditorStore((state) => state.setElementVisible)
  const rows = flattenElements(frame)

  return (
    <section data-testid="elements-panel" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {t('layers')}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="element-add-image"
            title={t('addImageLayer')}
            aria-label={t('addImageLayer')}
            onClick={() => void addElement('image')}
            className={iconButton}
          >
            <ImagePlus size={13} />
          </button>
          <button
            type="button"
            data-testid="element-add-color"
            title={t('solidColor')}
            aria-label={t('solidColor')}
            onClick={() => void addElement('color')}
            className={iconButton}
          >
            <Palette size={13} />
          </button>
          <button
            type="button"
            data-testid="element-add-gradient"
            title={t('gradient')}
            aria-label={t('gradient')}
            onClick={() => void addElement('gradient')}
            className={iconButton}
          >
            <Layers size={13} />
          </button>
          <button
            type="button"
            data-testid="element-add-text"
            title={t('addTextElement')}
            aria-label={t('addTextElement')}
            onClick={() => void addElement('text')}
            className={iconButton}
          >
            <Type size={13} />
          </button>
          <button
            type="button"
            data-testid="element-add-empty"
            title={t('addEmptyLayer')}
            aria-label={t('addEmptyLayer')}
            onClick={() => void addElement('empty')}
            className={iconButton}
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        {rows.map(({ element, depth }) => {
          const selected = element.id === selectedElementId
          const isRoot = element.kind === 'frame'
          return (
            <div
              key={element.id}
              data-testid={`element-row-${element.id}`}
              className={`group flex items-center gap-1.5 rounded border px-1.5 py-1.5 transition ${
                selected
                  ? 'border-[#c8ff4d]/60 bg-[#c8ff4d]/10'
                  : 'border-transparent hover:border-[#2b322d] hover:bg-[#151917]'
              }`}
              style={{ marginLeft: depth * 12 }}
              onClick={() => selectElement(element.id)}
            >
              <button
                type="button"
                data-testid={`element-visible-${element.id}`}
                onClick={(event) => {
                  event.stopPropagation()
                  setElementVisible(element.id, !element.visible)
                }}
                className={iconButton}
                title={t('visibility')}
                aria-label={t('visibility')}
              >
                {element.visible ? <Eye size={12} /> : <EyeOff size={12} />}
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] text-[#e7ece5]">{element.name}</div>
                <div className="font-mono text-[8px] uppercase tracking-[0.08em] text-[#7f8a81]">
                  {isRoot ? 'FRAME' : element.text ? 'TEXT' : 'DIV'}
                </div>
              </div>
              {!isRoot && (
                <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      duplicateElement(element.id)
                    }}
                    className={iconButton}
                    title={t('duplicate')}
                    aria-label={t('duplicate')}
                  >
                    <Copy size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      moveElement(element.id, -1)
                    }}
                    className={iconButton}
                    title={t('moveUp')}
                    aria-label={t('moveUp')}
                  >
                    <ArrowUp size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      moveElement(element.id, 1)
                    }}
                    className={iconButton}
                    title={t('moveDown')}
                    aria-label={t('moveDown')}
                  >
                    <ArrowDown size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      removeElement(element.id)
                    }}
                    className="flex h-5 w-5 items-center justify-center rounded text-[#e18b8b] transition hover:bg-[#e18b8b]/10"
                    title={t('delete')}
                    aria-label={t('delete')}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
