/** Hook genérico para mostrar un aviso temporal. */
import { useCallback, useEffect, useRef, useState } from 'react'

export function useToast(duration = 2400) {
  const [toast, setToast] = useState<string | null>(null)
  const timerRef = useRef(0)

  const showToast = useCallback(
    (message: string) => {
      setToast(message)
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setToast(null), duration)
    },
    [duration],
  )

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  return { toast, showToast }
}
