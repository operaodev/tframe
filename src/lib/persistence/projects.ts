/** CRUD de proyectos, versiones y configuración en IndexedDB. */
import { createId } from '@/lib/random'
import type {
  AppConfig,
  ProjectDocument,
  ProjectRecord,
  ProjectVersion,
} from '@/lib/types'
import { dbPromise } from '@/lib/persistence/db'

export const DEFAULT_CONFIG: AppConfig = {
  language: 'es',
  theme: 'dark',
  autoVersionMinutes: 5,
  autosaveMs: 800,
}

export async function listProjects(): Promise<
  Array<ProjectRecord & { versionCount: number }>
> {
  const db = await dbPromise
  const projects = await db.getAll('projects')
  projects.sort((first, second) => second.updatedAt - first.updatedAt)
  const result = []
  for (const project of projects) {
    const versions = await db.getAllKeysFromIndex('versions', 'by-project', project.id)
    result.push({ ...project, versionCount: versions.length })
  }
  return result
}

export async function getProject(id: string): Promise<ProjectRecord | null> {
  const db = await dbPromise
  return (await db.get('projects', id)) ?? null
}

export async function saveProject(record: ProjectRecord): Promise<void> {
  const db = await dbPromise
  await db.put('projects', record)
}

export async function deleteProject(id: string): Promise<void> {
  const db = await dbPromise
  await db.delete('projects', id)
  const keys = await db.getAllKeysFromIndex('versions', 'by-project', id)
  const tx = db.transaction('versions', 'readwrite')
  for (const key of keys) await tx.store.delete(key)
  await tx.done
}

export async function createVersion(
  projectId: string,
  label: string,
  document: ProjectDocument,
): Promise<ProjectVersion> {
  const db = await dbPromise
  const version: ProjectVersion = {
    id: createId('version'),
    projectId,
    label,
    createdAt: Date.now(),
    document,
  }
  await db.put('versions', version)
  return version
}

export async function listVersions(projectId: string): Promise<ProjectVersion[]> {
  const db = await dbPromise
  const versions = await db.getAllFromIndex('versions', 'by-project', projectId)
  return versions.sort((first, second) => second.createdAt - first.createdAt)
}

export async function deleteVersion(id: string): Promise<void> {
  const db = await dbPromise
  await db.delete('versions', id)
}

export async function getConfig(): Promise<AppConfig> {
  const db = await dbPromise
  const stored = await db.get('config', 'app')
  return { ...DEFAULT_CONFIG, ...(stored ?? {}) }
}

export async function saveConfig(config: AppConfig): Promise<void> {
  const db = await dbPromise
  await db.put('config', config, 'app')
}

interface ProjectFile {
  format: 'tframe-project'
  schemaVersion: 4
  exportedAt: string
  project: ProjectDocument
}

interface ProjectsFile {
  format: 'tframe-projects'
  schemaVersion: 4
  exportedAt: string
  projects: ProjectDocument[]
}

export function exportProjectJson(project: ProjectRecord): string {
  const file: ProjectFile = {
    format: 'tframe-project',
    schemaVersion: 4,
    exportedAt: new Date().toISOString(),
    project: project.document,
  }
  return JSON.stringify(file, null, 2)
}

export function exportAllProjectsJson(projects: ProjectRecord[]): string {
  const file: ProjectsFile = {
    format: 'tframe-projects',
    schemaVersion: 4,
    exportedAt: new Date().toISOString(),
    projects: projects.map((project) => project.document),
  }
  return JSON.stringify(file, null, 2)
}

function isProjectDocument(value: unknown): value is ProjectDocument {
  if (!value || typeof value !== 'object') return false
  const doc = value as ProjectDocument
  return (
    doc.schemaVersion === 4 &&
    doc.type === 'LAB' &&
    Array.isArray(doc.layers) &&
    typeof doc.canvas?.width === 'number' &&
    typeof doc.canvas?.height === 'number' &&
    typeof doc.frameBackground === 'object'
  )
}

export async function importProjectsJson(text: string): Promise<ProjectRecord[]> {
  const parsed = JSON.parse(text) as unknown
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON inválido')
  }
  const value = parsed as {
    format?: string
    projects?: unknown
    project?: unknown
  }
  const documents: ProjectDocument[] = []
  if (value.format === 'tframe-project' && isProjectDocument(value.project)) {
    documents.push(value.project)
  } else if (value.format === 'tframe-projects' && Array.isArray(value.projects)) {
    for (const project of value.projects) {
      if (isProjectDocument(project)) documents.push(project)
    }
  } else {
    throw new Error('Formato de proyecto no reconocido')
  }
  if (documents.length === 0) throw new Error('No hay proyectos válidos')

  const records: ProjectRecord[] = []
  const now = Date.now()
  for (const document of documents) {
    const record: ProjectRecord = {
      id: createId('project'),
      name: document.name || 'Proyecto importado',
      type: 'LAB',
      createdAt: now,
      updatedAt: now,
      document,
    }
    await saveProject(record)
    records.push(record)
  }
  return records
}

export function exportConfigJson(config: AppConfig): string {
  return JSON.stringify(
    {
      format: 'tframe-config',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      config,
    },
    null,
    2,
  )
}

export async function importConfigJson(text: string): Promise<AppConfig> {
  const parsed = JSON.parse(text) as {
    format?: string
    config?: Partial<AppConfig>
  }
  if (parsed.format !== 'tframe-config' || !parsed.config) {
    throw new Error('Formato de configuración no reconocido')
  }
  const current = await getConfig()
  const next: AppConfig = { ...current, ...parsed.config }
  await saveConfig(next)
  return next
}
