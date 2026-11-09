import { useParams } from 'react-router-dom'
import { Editor } from '@/components/editor/Editor'
import { useI18n } from '@/i18n/useI18n'
import { useEditorShortcuts } from './useEditorShortcuts'
import { useProjectPersistence } from './useProjectPersistence'
import { useProjectSession } from './useProjectSession'

/** Página del editor: carga la sesión y conecta persistencia y atajos. */
export function LabsPage() {
  const { t } = useI18n()
  const { projectId } = useParams()
  const { ready, createdAt } = useProjectSession(projectId)

  useEditorShortcuts(ready)
  useProjectPersistence(ready, createdAt)

  if (!ready) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#080a09] font-mono text-xs uppercase tracking-[0.16em] text-[#8d978f]">
        {t('loadingProject')}
      </div>
    )
  }

  return <Editor />
}
