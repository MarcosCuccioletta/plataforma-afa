import { useState } from 'react'

function initials(name: string): string {
  const parts = name.trim().split(' ')
  return parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : name.slice(0, 2)
}

export default function PlayerPhoto({ src, name, className }: { src: string; name: string; className?: string }) {
  const [failed, setFailed] = useState(false)

  if (failed || !src) {
    return (
      <div className={`flex items-center justify-center bg-brand-blue/15 text-brand-blue font-bold ${className}`}>
        {initials(name).toUpperCase()}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={name}
      className={`object-cover bg-apple-gray-100 dark:bg-apple-gray-800 ${className}`}
      onError={() => setFailed(true)}
    />
  )
}
