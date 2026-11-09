import { useEditorStore } from '@/state/editorStore'
import { STRINGS } from '@/i18n/strings'
import type { MessageKey } from '@/i18n/strings'

export function useI18n() {
  const language = useEditorStore((state) => state.language)
  const setLanguage = useEditorStore((state) => state.setLanguage)

  const t = (key: MessageKey): string => STRINGS[language][key]

  return { t, language, setLanguage }
}
