/** Estado y acciones de la página de configuración. */
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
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

export function useConfigPage() {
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

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void importConfig(event.target.files?.[0])
    event.target.value = ''
  }

  const exportConfig = () => {
    downloadText(exportConfigJson(config), 'tframe-config.json', 'application/json')
  }

  return {
    config,
    status,
    fileRef,
    update,
    exportConfig,
    openImport: () => fileRef.current?.click(),
    onFileChange,
  }
}
