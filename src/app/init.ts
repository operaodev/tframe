import { initHistory } from '@/lib/persistence/history'

/**
 * Inicializa los servicios globales que deben existir antes de montar React.
 * Hoy activa el historial; aquí irían otros servicios de arranque.
 */
export function initApp(): void {
  initHistory()
}
