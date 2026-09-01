import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/**
 * Red de seguridad de último nivel: si cualquier componente lanza una excepción
 * durante el render (dato inesperado de la planilla, prop indefinida, etc.),
 * React desmonta todo el árbol y la app queda en blanco sin ningún aviso.
 * Este boundary evita eso mostrando un mensaje con opción de recargar,
 * en vez de una pantalla en blanco silenciosa.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary] Error no controlado:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-apple-gray-50 p-6 text-center dark:bg-apple-gray-900">
          <div className="max-w-md space-y-3">
            <h1 className="text-xl font-semibold text-apple-gray-800 dark:text-apple-gray-100">
              Algo salió mal
            </h1>
            <p className="text-sm text-apple-gray-500 dark:text-apple-gray-400">
              La aplicación encontró un error inesperado y no pudo mostrar esta pantalla.
            </p>
            <p className="rounded-apple bg-apple-gray-100 p-2 text-left text-xs text-apple-gray-600 dark:bg-apple-gray-800 dark:text-apple-gray-300">
              {this.state.error.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 rounded-apple bg-brand-blue px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90"
            >
              Recargar página
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
