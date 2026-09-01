interface ScoreBarProps {
  score: number | null
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

function getScoreColor(score: number): { text: string; bg: string; bar: string; glow: string } {
  if (score >= 70) return {
    text: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
    bar: 'bg-gradient-to-r from-emerald-500 to-green-400',
    glow: 'shadow-emerald-500/20'
  }
  if (score >= 55) return {
    text: 'text-amber-600',
    bg: 'bg-amber-600/10',
    bar: 'bg-gradient-to-r from-amber-600 to-yellow-500',
    glow: 'shadow-amber-600/20'
  }
  if (score >= 40) return {
    text: 'text-orange-500',
    bg: 'bg-orange-500/10',
    bar: 'bg-gradient-to-r from-orange-500 to-orange-400',
    glow: 'shadow-orange-500/20'
  }
  return {
    text: 'text-red-500',
    bg: 'bg-red-500/10',
    bar: 'bg-gradient-to-r from-red-500 to-red-400',
    glow: 'shadow-red-500/20'
  }
}

export default function ScoreBar({ score, size = 'md', showLabel = true }: ScoreBarProps) {
  if (score === null) {
    return <span className="text-apple-gray-400 text-sm">—</span>
  }

  const colors = getScoreColor(score)
  const clampedScore = Math.max(0, Math.min(100, score))

  if (size === 'sm') {
    return (
      <span className={`font-semibold text-sm tabular-nums ${colors.text}`}>
        {score.toFixed(1)}
      </span>
    )
  }

  if (size === 'lg') {
    return (
      <div className="space-y-3">
        <div className="flex items-end justify-between">
          <span className="text-sm text-apple-gray-500 dark:text-apple-gray-400">Scoring AFA</span>
          <span className={`text-4xl font-bold tabular-nums ${colors.text}`}>
            {score.toFixed(1)}
          </span>
        </div>
        <div className="relative">
          <div className="w-full h-2 bg-apple-gray-200 dark:bg-apple-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full ${colors.bar} rounded-full transition-all duration-700 ease-apple shadow-lg ${colors.glow}`}
              style={{ width: `${clampedScore}%` }}
            />
          </div>
          {/* Tick marks */}
          <div className="absolute inset-x-0 top-0 h-2 flex justify-between pointer-events-none">
            <div className="w-px h-full bg-apple-gray-300 dark:bg-apple-gray-600 opacity-50" />
            <div className="w-px h-full bg-apple-gray-300 dark:bg-apple-gray-600 opacity-50" />
            <div className="w-px h-full bg-apple-gray-300 dark:bg-apple-gray-600 opacity-50" />
          </div>
        </div>
        <div className="flex justify-between text-xs text-apple-gray-400">
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2.5 min-w-[110px]">
      {showLabel && (
        <span className={`text-sm font-semibold w-10 text-right tabular-nums ${colors.text}`}>
          {score.toFixed(1)}
        </span>
      )}
      <div className="flex-1 h-1.5 bg-apple-gray-200 dark:bg-apple-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${colors.bar} rounded-full transition-all duration-500 ease-apple`}
          style={{ width: `${clampedScore}%` }}
        />
      </div>
    </div>
  )
}
