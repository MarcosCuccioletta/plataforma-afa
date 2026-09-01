import { useState } from 'react'

interface PlayerAvatarProps {
  name: string
  transfermkt?: string
}

function extractTMId(url: string): string | null {
  const match = url.match(/spieler\/(\d+)/)
  return match ? match[1] : null
}

export default function PlayerAvatar({ name, transfermkt }: PlayerAvatarProps) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const tmId = transfermkt ? extractTMId(transfermkt) : null
  const photoUrl = tmId
    ? `https://img.a.transfermarkt.technology/portrait/medium/${tmId}.jpg?lm=1`
    : null

  const initials = name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('')

  return (
    <div className="w-8 h-8 rounded-lg overflow-hidden bg-apple-gray-100 dark:bg-apple-gray-700 flex-shrink-0 group-hover:bg-brand-blue/10 transition-colors relative flex items-center justify-center">
      {/* Initials as background — always visible until photo loads */}
      <span className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 group-hover:text-brand-blue transition-colors select-none">
        {initials}
      </span>
      {/* Photo overlaid on top — fades in when loaded */}
      {photoUrl && !failed && (
        <img
          src={photoUrl}
          alt={name}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
