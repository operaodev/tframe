/** Estado y acciones de la página de proyectos. */
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  createVersion,
  deleteProject,
  deleteVersion,
  exportAllProjectsJson,
  exportProjectJson,
  importProjectsJson,
  listProjects,
  listVersions,
  saveProject,
} from '@/lib/persistence/projects'
import { downloadText } from '@/lib/export/download'
import type { ProjectRecord, ProjectVersion } from '@/lib/types'
import { useI18n } from '@/i18n/useI18n'

export type ProjectSummary = ProjectRecord & { versionCount: number }

export function useProjectsPage() {
  const { t } = useI18n()
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [versions, setVersions] = useState<ProjectVersion[]>([])
  const [status, setStatus] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setProjects(await listProjects())
  }

  useEffect(() => {
    let cancelled = false
    void listProjects().then((next) => {
      if (!cancelled) setProjects(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const loadVersions = async (projectId: string) => {
    setVersions(await listVersions(projectId))
  }

  const toggleExpanded = (projectId: string) => {
    if (expandedId === projectId) {
      setExpandedId(null)
      setVersions([])
    } else {
      setExpandedId(projectId)
      void loadVersions(projectId)
    }
  }

  const handleImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const imported = await importProjectsJson(await file.text())
      await load()
      setStatus(`${imported.length} ${t('projectsImportedSuffix')}`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('importError'))
    }
    window.setTimeout(() => setStatus(''), 2600)
  }

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleImport(event.target.files?.[0])
    event.target.value = ''
  }

  const createManualVersion = async (project: ProjectSummary) => {
    const label = window.prompt(t('versionNamePrompt'), t('versionDefault'))
    if (!label) return
    await createVersion(project.id, label, project.document)
    await loadVersions(project.id)
    await load()
    setStatus(t('versionSaved'))
  }

  const restoreVersion = async (project: ProjectSummary, version: ProjectVersion) => {
    if (!window.confirm(t('restoreVersionConfirm'))) return
    await createVersion(project.id, t('versionBeforeRestore'), project.document)
    await saveProject({
      ...project,
      document: version.document,
      updatedAt: Date.now(),
    })
    await load()
    await loadVersions(project.id)
    setStatus(t('versionRestored'))
  }

  const renameProject = (project: ProjectSummary) => {
    const name = window.prompt(t('projectNamePrompt'), project.name)
    if (name) {
      void saveProject({
        ...project,
        name,
        document: { ...project.document, name },
        updatedAt: Date.now(),
      }).then(load)
    }
  }

  const removeProject = (project: ProjectSummary) => {
    if (window.confirm(t('deleteProjectConfirm'))) {
      void deleteProject(project.id).then(load)
    }
  }

  const removeVersion = (project: ProjectSummary, version: ProjectVersion) => {
    void deleteVersion(version.id).then(() => loadVersions(project.id))
  }

  const exportAll = () => {
    downloadText(
      exportAllProjectsJson(projects),
      'tframe-projects.json',
      'application/json',
    )
  }

  const exportProject = (project: ProjectSummary) => {
    downloadText(
      exportProjectJson(project),
      `${project.name || 'tframe'}.tframe.json`,
      'application/json',
    )
  }

  return {
    projects,
    expandedId,
    versions,
    status,
    fileRef,
    total: projects.length,
    openImport: () => fileRef.current?.click(),
    onFileChange,
    toggleExpanded,
    createManualVersion,
    restoreVersion,
    renameProject,
    removeProject,
    removeVersion,
    exportAll,
    exportProject,
  }
}
