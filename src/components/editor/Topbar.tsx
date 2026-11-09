/** Barra superior: historial, proyecto, idioma y exportación. */
import { useRef } from 'react'
import {
  Download,
  Frame,
  Languages,
  Redo2,
  Save,
  Settings,
  Undo2,
  Upload,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { redo, undo } from '@/lib/persistence/history'

export function Topbar() {
  const { t, language, setLanguage } = useI18n()
  const selectedLayer = useEditorStore((state) =>
    state.layers.find((layer) => layer.id === state.selectedLayerId),
  )
  const projectName = useEditorStore((state) => state.projectName)
  const canUndo = useEditorStore((state) => state.canUndo)
  const canRedo = useEditorStore((state) => state.canRedo)
  const hasSource = useEditorStore((state) => state.layers.some((layer) => layer.source))
  const loadImage = useEditorStore((state) => state.loadImage)
  const setExportOpen = useEditorStore((state) => state.setExportOpen)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const sourceName =
    selectedLayer?.source?.name ?? (selectedLayer?.source ? t('background') : null)
  const hasLayerSource = Boolean(selectedLayer?.source)

  return (
    <header
      data-testid="topbar"
      className="flex h-16 shrink-0 items-center gap-4 border-b border-[#252b27] bg-[#0b0e0c] px-4 lg:px-6"
    >
      <Link
        to="/"
        className="flex min-w-0 items-center gap-3 rounded-lg outline-offset-4"
        aria-label="Inicio de TFrame"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#c8ff4d]/45 bg-[#c8ff4d]/10 text-[#c8ff4d]">
          <Frame size={18} strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[18px] font-semibold tracking-[-0.03em] text-[#f0f2ea]">
              {t('appName')}
            </span>
            <span className="hidden text-[11px] text-[#7f8a81] sm:inline">Editor</span>
          </div>
          <div className="truncate font-mono text-[9px] text-[#7f8a81]">
            {projectName}
            {sourceName ? ` · ${sourceName}` : ''}
          </div>
        </div>
      </Link>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          data-testid="undo-button"
          onClick={() => undo()}
          disabled={!canUndo}
          title={t('undo')}
          aria-label={t('undo')}
          className="term-icon-button disabled:opacity-30"
        >
          <Undo2 size={14} />
        </button>
        <button
          type="button"
          data-testid="redo-button"
          onClick={() => redo()}
          disabled={!canRedo}
          title={t('redo')}
          aria-label={t('redo')}
          className="term-icon-button disabled:opacity-30"
        >
          <Redo2 size={14} />
        </button>
        <button
          type="button"
          data-testid="save-version"
          onClick={() => window.dispatchEvent(new Event('tframe:save-version'))}
          title={t('saveVersion')}
          aria-label={t('saveVersion')}
          className="term-topbar-button"
        >
          <Save size={14} />
        </button>
        <Link
          to="/config"
          className="term-icon-button"
          title={t('settings')}
          aria-label={t('settings')}
        >
          <Settings size={14} />
        </Link>
        <button
          type="button"
          data-testid="upload-button"
          onClick={() => fileInputRef.current?.click()}
          className="term-topbar-button"
        >
          <Upload size={14} />
          <span className="hidden sm:inline">
            {hasLayerSource ? t('changeImage') : t('uploadImage')}
          </span>
        </button>

        <div className="flex items-center gap-1 rounded border border-[#2b322d] bg-[#151917] p-0.5">
          <Languages size={13} className="ml-1.5 mr-0.5 text-[#7f8a81]" />
          {(['es', 'en'] as const).map((code) => (
            <button
              key={code}
              type="button"
              data-testid={`language-${code}`}
              onClick={() => setLanguage(code)}
              className={`rounded px-1.5 py-1 text-[10px] uppercase tracking-[0.1em] transition ${
                language === code
                  ? 'bg-[#c8ff4d]/15 text-[#e9f5cf]'
                  : 'text-[#8d978f] hover:text-[#b6bfb6]'
              }`}
              aria-pressed={language === code}
            >
              {code}
            </button>
          ))}
        </div>

        <button
          type="button"
          data-testid="export-button"
          onClick={() => setExportOpen(true)}
          disabled={!hasSource}
          className="inline-flex items-center gap-2 rounded border border-[#c8ff4d]/60 bg-[#c8ff4d]/15 px-3 py-1.5 text-xs font-medium text-[#eef7db] transition hover:bg-[#c8ff4d]/25 disabled:cursor-not-allowed disabled:opacity-30"
          title={!hasSource ? t('chooseImageFirst') : t('export')}
        >
          <Download size={14} />
          <span>{t('export')}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        data-testid="image-input"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void loadImage(file).catch(() => undefined)
          event.target.value = ''
        }}
      />
    </header>
  )
}
