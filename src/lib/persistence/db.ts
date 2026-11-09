/** Esquema y conexión de IndexedDB. */
import { openDB } from 'idb'
import type { DBSchema } from 'idb'
import type { AppConfig, ProjectRecord, ProjectVersion } from '@/lib/types'

interface TFrameDB extends DBSchema {
  projects: {
    key: string
    value: ProjectRecord
  }
  versions: {
    key: string
    value: ProjectVersion
    indexes: { 'by-project': string }
  }
  config: {
    key: string
    value: AppConfig
  }
}

/**
 * v2 cambia el modelo de proyecto a frames/capas. Los proyectos y versiones
 * anteriores se descartan para evitar documentos incompatibles.
 */
export const dbPromise = openDB<TFrameDB>('tframe', 2, {
  upgrade(db, oldVersion) {
    if (oldVersion < 2) {
      if (db.objectStoreNames.contains('projects')) {
        db.deleteObjectStore('projects')
      }
      if (db.objectStoreNames.contains('versions')) {
        db.deleteObjectStore('versions')
      }
    }
    if (!db.objectStoreNames.contains('projects')) {
      db.createObjectStore('projects', { keyPath: 'id' })
    }
    if (!db.objectStoreNames.contains('versions')) {
      const store = db.createObjectStore('versions', { keyPath: 'id' })
      store.createIndex('by-project', 'projectId')
    }
    if (!db.objectStoreNames.contains('config')) {
      db.createObjectStore('config')
    }
  },
})
