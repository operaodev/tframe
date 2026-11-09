import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEditorStore } from '@/state/editorStore'
import { getProject } from '@/lib/persistence/projects'
import { hydrateProject } from '@/lib/persistence/serialize'
import { resetHistory } from '@/lib/persistence/history'
import { createId } from '@/lib/random'

interface ProjectSession {
  ready: boolean
  createdAt: number
}

/**
 * Carga un proyecto existente o crea uno nuevo y deja el store listo para editar.
 * También reinicia el historial para que el proyecto arranque con un baseline limpio.
 */
export function useProjectSession(projectId: string | undefined): ProjectSession {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [createdAt, setCreatedAt] = useState(0)
  const justCreatedRef = useRef<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      // Al crear un proyecto navegamos a su URL; no recargamos ese mismo id.
      if (projectId && justCreatedRef.current === projectId) {
        justCreatedRef.current = null
        resetHistory()
        if (!controller.signal.aborted) setReady(true)
        return
      }

      setReady(false)
      if (projectId) {
        const record = await getProject(projectId)
        if (controller.signal.aborted) return
        if (record) {
          setCreatedAt(record.createdAt)
          try {
            const hydrated = await hydrateProject(record.document)
            if (controller.signal.aborted) return
            useEditorStore
              .getState()
              .hydrateProject(record.id, record.name, hydrated.canvas, hydrated.frame)
          } catch {
            useEditorStore.getState().newProject(projectId)
            setCreatedAt(Date.now())
          }
        } else {
          useEditorStore.getState().newProject(projectId)
          setCreatedAt(Date.now())
        }
      } else {
        const id = createId('project')
        useEditorStore.getState().newProject(id)
        setCreatedAt(Date.now())
        justCreatedRef.current = id
        navigate(`/labs/${id}`, { replace: true })
      }
      resetHistory()
      if (!controller.signal.aborted) setReady(true)
    }

    void load()
    return () => controller.abort()
  }, [projectId, navigate])

  return { ready, createdAt }
}
