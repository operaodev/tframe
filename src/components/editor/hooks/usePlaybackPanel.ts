/** Estado de reproducción y FPS. */
import { useEditorStore } from '@/state/editorStore'

export function usePlaybackPanel() {
  const playing = useEditorStore((state) => state.playing)
  const setPlaying = useEditorStore((state) => state.setPlaying)
  const fps = useEditorStore((state) => state.fps)
  const setFps = useEditorStore((state) => state.setFps)

  return {
    playing,
    fps,
    toggle: () => setPlaying(!playing),
    setFps: (value: number) => setFps(value),
  }
}
