import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dbPromise } from '@/lib/persistence/db'
import {
  DEFAULT_CONFIG,
  createVersion,
  deleteProject,
  deleteVersion,
  exportAllProjectsJson,
  exportProjectJson,
  getConfig,
  getProject,
  importConfigJson,
  importProjectsJson,
  listProjects,
  listVersions,
  saveConfig,
  saveProject,
} from '@/lib/persistence/projects'
import { createProjectDocument } from '@/test/factories/project'

async function clearDatabase(): Promise<void> {
  const db = await dbPromise
  await db.clear('projects')
  await db.clear('versions')
  await db.clear('config')
}

function createRecord(id = 'project-1', name = 'Proyecto 1') {
  return {
    id,
    name,
    type: 'LAB' as const,
    createdAt: 1_000,
    updatedAt: 2_000,
    document: createProjectDocument({ name }),
  }
}

describe('persistencia de proyectos', () => {
  beforeEach(async () => {
    await clearDatabase()
  })

  it('guarda y recupera un proyecto', async () => {
    const record = createRecord()
    await saveProject(record)

    expect(await getProject(record.id)).toEqual(record)
    expect(await getProject('missing')).toBeNull()
  })

  it('lista proyectos por fecha de actualización y cuenta sus versiones', async () => {
    await saveProject(createRecord('old', 'Antiguo'))
    await saveProject({ ...createRecord('new', 'Nuevo'), updatedAt: 5_000 })
    await createVersion('new', 'Versión 1', createProjectDocument())

    const projects = await listProjects()
    expect(projects.map((project) => project.id)).toEqual(['new', 'old'])
    expect(projects[0].versionCount).toBe(1)
    expect(projects[1].versionCount).toBe(0)
  })

  it('crea, lista y elimina versiones', async () => {
    const now = vi.spyOn(Date, 'now')
    now.mockReturnValueOnce(1_000).mockReturnValueOnce(2_000)
    const first = await createVersion('project-1', 'Primera', createProjectDocument())
    const second = await createVersion('project-1', 'Segunda', createProjectDocument())
    now.mockRestore()

    const versions = await listVersions('project-1')
    expect(versions.map((version) => version.id)).toEqual([second.id, first.id])

    await deleteVersion(first.id)
    expect(await listVersions('project-1')).toHaveLength(1)
  })

  it('elimina un proyecto junto con sus versiones', async () => {
    await saveProject(createRecord())
    await createVersion('project-1', 'Versión', createProjectDocument())

    await deleteProject('project-1')

    expect(await getProject('project-1')).toBeNull()
    expect(await listVersions('project-1')).toHaveLength(0)
  })

  it('combina la configuración guardada con los valores por defecto', async () => {
    await saveConfig({ ...DEFAULT_CONFIG, theme: 'light' })

    const config = await getConfig()
    expect(config.theme).toBe('light')
    expect(config.autosaveMs).toBe(DEFAULT_CONFIG.autosaveMs)
    expect(config.autoVersionMinutes).toBe(DEFAULT_CONFIG.autoVersionMinutes)
  })

  it('exporta e importa un proyecto individual', async () => {
    const record = createRecord()
    const imported = await importProjectsJson(exportProjectJson(record))

    expect(imported).toHaveLength(1)
    expect(imported[0].document.name).toBe(record.document.name)
    expect(await listProjects()).toHaveLength(1)
  })

  it('exporta e importa un bundle de proyectos', async () => {
    await saveProject(createRecord('one', 'Uno'))
    await saveProject(createRecord('two', 'Dos'))
    const projects = await listProjects()
    const imported = await importProjectsJson(exportAllProjectsJson(projects))

    expect(imported).toHaveLength(2)
    expect(await listProjects()).toHaveLength(4)
  })

  it('rechaza JSON de proyectos inválido', async () => {
    await expect(importProjectsJson('{')).rejects.toThrow()
    await expect(
      importProjectsJson(JSON.stringify({ format: 'unknown' })),
    ).rejects.toThrow()
    await expect(
      importProjectsJson(JSON.stringify({ format: 'tframe-projects', projects: [] })),
    ).rejects.toThrow()
  })

  it('exporta e importa configuración combinando claves', async () => {
    await saveConfig({ ...DEFAULT_CONFIG, autoVersionMinutes: 9 })
    const imported = await importConfigJson(
      JSON.stringify({
        format: 'tframe-config',
        schemaVersion: 1,
        config: { theme: 'light' },
      }),
    )

    expect(imported.theme).toBe('light')
    expect(imported.autoVersionMinutes).toBe(9)
    expect(imported.language).toBe(DEFAULT_CONFIG.language)
  })

  it('rechaza configuración con formato desconocido', async () => {
    await expect(
      importConfigJson(JSON.stringify({ format: 'unknown', config: {} })),
    ).rejects.toThrow()
  })
})
