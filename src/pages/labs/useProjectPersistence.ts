import { useEffect, useRef, useState } from 'react'
import { useEditorStore } from '@/state/editorStore'
import {
  DEFAULT_CONFIG,
  createVersion,
  getConfig,
  saveProject,
} from '@/lib/persistence/projects'
import { serializeProject } from '@/lib/persistence/serialize'
import { flushHistory } from '@/lib/persistence/history'
import type { AppConfig } from '@/lib/types'
import { useI18n } from '@/i18n/useI18n'

const AUTO_VERSION_CHECK_MS = 30_000

async function saveCurrentProject(createdAt: number): Promise<void> {
  const state = useEditorStore.getState()
  if (!state.projectId) return
  const document = await serializeProject(
    state.projectName,
    state.canvas,
    state.frameBackground,
    state.layers,
  )
  await saveProject({
    id: state.projectId,
    name: state.projectName,
    type: 'LAB',
    createdAt,
    updatedAt: Date.now(),
    document,
  })
}

async function createVersionFromState(label: string): Promise<void> {
  const state = useEditorStore.getState()
  if (!state.projectId) return
  const document = await serializeProject(
    state.projectName,
    state.canvas,
    state.frameBackground,
    state.layers,
  )
  await createVersion(state.projectId, label, document)
}

/**
 * Mantiene el proyecto sincronizado con IndexedDB: autosave, versiones manuales,
 * versiones automáticas y guardado final al salir.
 */
export function useProjectPersistence(ready: boolean, createdAt: number): void {
  const { t, language } = useI18n()
  const canvas = useEditorStore((state) => state.canvas)
  const frameBackground = useEditorStore((state) => state.frameBackground)
  const layers = useEditorStore((state) => state.layers)
  const projectName = useEditorStore((state) => state.projectName)
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG)
  const lastVersionRef = useRef(0)
  const createdAtRef = useRef(createdAt)
  const readyRef = useRef(ready)
  const labelsRef = useRef({
    manual: t('versionDefault'),
    auto: t('versionAuto'),
  })

  useEffect(() => {
    labelsRef.current = {
      manual: t('versionDefault'),
      auto: t('versionAuto'),
    }
  }, [language, t])

  useEffect(() => {
    createdAtRef.current = createdAt
  }, [createdAt])

  useEffect(() => {
    readyRef.current = ready
  }, [ready])

  useEffect(() => {
    let cancelled = false
    void getConfig().then((value) => {
      if (!cancelled) setConfig(value)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    if (!lastVersionRef.current) lastVersionRef.current = Date.now()
    const onSaveVersion = () => {
      void createVersionFromState(labelsRef.current.manual).then(() => {
        lastVersionRef.current = Date.now()
      })
    }
    window.addEventListener('tframe:save-version', onSaveVersion)
    return () => window.removeEventListener('tframe:save-version', onSaveVersion)
  }, [ready])

  useEffect(() => {
    if (!ready) return
    const interval = window.setInterval(() => {
      const state = useEditorStore.getState()
      if (!state.projectId) return
      const elapsed = Date.now() - lastVersionRef.current
      if (elapsed < config.autoVersionMinutes * 60_000) return
      lastVersionRef.current = Date.now()
      void createVersionFromState(labelsRef.current.auto)
    }, AUTO_VERSION_CHECK_MS)
    return () => window.clearInterval(interval)
  }, [ready, config.autoVersionMinutes])

  useEffect(() => {
    if (!ready) return
    flushHistory()
    const state = useEditorStore.getState()
    if (!state.projectId) return
    const timer = window.setTimeout(() => {
      void saveCurrentProject(createdAtRef.current)
    }, config.autosaveMs)
    return () => window.clearTimeout(timer)
  }, [ready, canvas, frameBackground, layers, projectName, config.autosaveMs])

  useEffect(() => {
    return () => {
      if (!readyRef.current) return
      void saveCurrentProject(createdAtRef.current)
    }
  }, [])
}
