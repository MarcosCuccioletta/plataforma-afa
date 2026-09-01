interface LoadingSpinnerProps {
  message?: string
  fullScreen?: boolean
}

export default function LoadingSpinner({ message = 'Cargando datos...', fullScreen = false }: LoadingSpinnerProps) {

  const content = (
    <div className="flex flex-col items-center gap-6 animate-fade-in">
      {/* Logo pulse animation */}
      <div className="relative">
        <div className="absolute inset-0 w-20 h-20 bg-brand-blue/15 rounded-full animate-ping" />
        <div className="relative w-20 h-20 flex items-center justify-center">
          <img
            src="/afa-logo.png"
            alt="AFA"
            className="w-16 h-16 object-contain animate-pulse-soft"
            onError={(e) => {
              const img = e.target as HTMLImageElement
              img.style.display = 'none'
              const fallback = img.nextElementSibling as HTMLElement | null
              if (fallback) fallback.style.display = 'flex'
            }}
          />
          {/* Fallback when PNG not yet copied */}
          <div style={{ display: 'none' }} className="w-16 h-16 items-center justify-center flex-col gap-0.5">
            <span className="text-brand-gold font-bold tracking-widest leading-none" style={{ fontSize: '11px', color: '#C9A84C' }}>★★★</span>
            <span className="font-bold" style={{ fontSize: '22px', color: '#C9A84C', fontFamily: 'Georgia, serif', letterSpacing: '-1px' }}>AFA</span>
          </div>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <p className="text-sm font-medium text-apple-gray-600 dark:text-apple-gray-300">{message}</p>
        {/* Apple-style loading dots */}
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-brand-blue rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-1.5 h-1.5 bg-brand-blue rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-1.5 h-1.5 bg-brand-blue rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-apple-gray-50 dark:bg-apple-gray-900 z-50">
        {content}
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center py-20">
      {content}
    </div>
  )
}
