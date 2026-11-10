/** Host del canvas de un efecto con animación y geometría de panel. */
import { memo } from 'react'
import { useTerminalEffectRenderer } from '@/components/editor/hooks/useTerminalEffectRenderer'
import type { TerminalEffectOptions } from '@/components/editor/hooks/useTerminalEffectRenderer'

export const TerminalEffect = memo(function TerminalEffect(props: TerminalEffectOptions) {
  const canvasRef = useTerminalEffectRenderer(props)
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ opacity: Math.max(0, Math.min(1, props.opacity)) }}
    />
  )
})
