/** Configuración local y datos exportables. */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Upload } from 'lucide-react'
import type { AppConfig } from '@/lib/types'
import {
  DEFAULT_CONFIG,
  exportConfigJson,
  getConfig,
  importConfigJson,
  saveConfig,
} from '@/lib/persistence/projects'
import { downloadText } from '@/lib/export/download'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'

export function ConfigPage() {
  const { t } = useI18n()
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG)
  const [status, setStatus] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void getConfig().then(setConfig)
  }, [])

  const update = (patch: Partial<AppConfig>) => {
    const next = { ...config, ...patch }
    setConfig(next)
    void saveConfig(next)
    if (patch.language) {
      useEditorStore.getState().setLanguage(patch.language)
    }
    setStatus(t('saved'))
    window.setTimeout(() => setStatus(''), 1200)
  }

  const importConfig = async (file: File | undefined) => {
    if (!file) return
    try {
      const next = await importConfigJson(await file.text())
      setConfig(next)
      useEditorStore.getState().setLanguage(next.language)
      setStatus(t('configImported'))
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('importError'))
    }
    window.setTimeout(() => setStatus(''), 2600)
  }

  return (
    <div className="min-h-dvh bg-[#080a09] px-5 py-10 text-[#f0f2ea]">
      <div className="mx-auto max-w-[760px]">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              to="/projects"
              className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8d978f] hover:text-[#c8ff4d]"
            >
              {t('backToProjects')}
            </Link>
            <h1 className="font-display mt-3 text-[42px] font-medium tracking-[-0.04em]">
              {t('settings')}
            </h1>
            <p className="mt-2 text-sm text-[#9aa59c]">{t('configSubtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="config-export"
              onClick={() =>
                downloadText(
                  exportConfigJson(config),
                  'tframe-config.json',
                  'application/json',
                )
              }
              className="term-topbar-button"
            >
              <Download size={14} />
              {t('exportData')}
            </button>
            <button
              type="button"
              data-testid="config-import"
              onClick={() => fileRef.current?.click()}
              className="term-topbar-button"
            >
              <Upload size={14} />
              {t('importData')}
            </button>
          </div>
        </header>

        <div className="flex flex-col gap-6 rounded-2xl border border-[#252b27] bg-[#0b0e0c] p-6">
          <label className="flex flex-col gap-2">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#8d978f]">
              {t('language')}
            </span>
            <select
              data-testid="config-language"
              value={config.language}
              onChange={(event) =>
                update({ language: event.target.value as AppConfig['language'] })
              }
              className="term-input"
            >
              <option value="es">{t('spanish')}</option>
              <option value="en">{t('english')}</option>
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#8d978f]">
              {t('configTheme')}
            </span>
            <select
              data-testid="config-theme"
              value={config.theme}
              onChange={(event) =>
                update({ theme: event.target.value as AppConfig['theme'] })
              }
              className="term-input"
            >
              <option value="dark">{t('themeDark')}</option>
              <option value="light">{t('themeLight')}</option>
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#8d978f]">
              {t('configAutoVersion')}
            </span>
            <input
              data-testid="config-auto-version"
              type="number"
              min={1}
              max={120}
              value={config.autoVersionMinutes}
              onChange={(event) =>
                update({
                  autoVersionMinutes: Math.max(
                    1,
                    Math.min(120, Number(event.target.value) || 1),
                  ),
                })
              }
              className="term-input font-mono"
            />
          </label>

          <p className="text-[11px] leading-relaxed text-[#7f8a81]">
            {t('configImportHint')}
          </p>
        </div>

        {status && (
          <div className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[#c8ff4d]">
            {status}
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          data-testid="config-import-input"
          onChange={(event) => {
            void importConfig(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
