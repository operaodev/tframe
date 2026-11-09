import { beforeEach, describe, expect, it } from 'vitest'
import { dbPromise } from '@/lib/persistence/db'
import {
  createVersion,
  getProject,
  listVersions,
  saveProject,
} from '@/lib/persistence/projects'
import { hydrateProject } from '@/lib/persistence/serialize'
import { createProjectDocument } from '@/test/factories/project'

async function clearDatabase(): Promise<void> {
  const db = await dbPromise
  await db.clear('projects')
  await db.clear('versions')
  await db.clear('config')
}

describe('integración de persistencia local', () => {
  beforeEach(async () => {
    await clearDatabase()
  })

  it('guarda un proyecto, lo recupera y lo hidrata', async () => {
    const document = createProjectDocument({ name: 'Integración' })
    await saveProject({
      id: 'project-1',
      name: 'Integración',
      type: 'LAB',
      createdAt: 1_000,
      updatedAt: 2_000,
      document,
    })

    const stored = await getProject('project-1')
    expect(stored).not.toBeNull()
    const hydrated = await hydrateProject(stored!.document)

    expect(hydrated.canvas).toEqual(document.canvas)
    expect(hydrated.layers[0].name).toBe('Capa 1')
    expect(hydrated.layers[0].source).toBeNull()
  })

  it('restaura una versión anterior desde IndexedDB', async () => {
    const original = createProjectDocument({ name: 'Original' })
    await saveProject({
      id: 'project-1',
      name: 'Original',
      type: 'LAB',
      createdAt: 1_000,
      updatedAt: 2_000,
      document: original,
    })
    await createVersion('project-1', 'Antes de editar', original)

    const edited = createProjectDocument({ name: 'Editado' })
    await saveProject({
      id: 'project-1',
      name: 'Editado',
      type: 'LAB',
      createdAt: 1_000,
      updatedAt: 3_000,
      document: edited,
    })

    const versions = await listVersions('project-1')
    expect(versions).toHaveLength(1)
    const version = versions[0]
    await saveProject({
      id: 'project-1',
      name: version.document.name,
      type: 'LAB',
      createdAt: 1_000,
      updatedAt: 4_000,
      document: version.document,
    })

    const restored = await getProject('project-1')
    const hydrated = await hydrateProject(restored!.document)
    expect(hydrated.canvas).toEqual(original.canvas)
    expect(hydrated.layers).toHaveLength(original.layers.length)
  })
})
