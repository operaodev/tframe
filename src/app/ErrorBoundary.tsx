import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useEditorStore } from '@/state/editorStore'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Captura errores de render y muestra una salida segura en lugar de una
 * pantalla en blanco.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('TFRAMES render error', error, info)
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children
    const english = useEditorStore.getState().language === 'en'
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#080a09] p-6 text-[#f0f2ea]">
        <div className="max-w-md rounded-lg border border-[#2b322d] bg-[#0f1311] p-6">
          <h1 className="mb-2 text-lg font-medium">
            {english ? 'Something went wrong' : 'Algo salió mal'}
          </h1>
          <p className="mb-4 text-sm leading-relaxed text-[#9aa59c]">
            {english
              ? 'Reload the page to continue. Your local projects are safe.'
              : 'Recarga la página para continuar. Tus proyectos locales están a salvo.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded border border-[#c8ff4d]/60 bg-[#c8ff4d]/10 px-3 py-1.5 text-sm text-[#e9f5cf]"
          >
            {english ? 'Reload' : 'Recargar'}
          </button>
        </div>
      </div>
    )
  }
}
