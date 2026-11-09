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

export const dbPromise = openDB<TFrameDB>('tframe', 1, {
  upgrade(db) {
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
