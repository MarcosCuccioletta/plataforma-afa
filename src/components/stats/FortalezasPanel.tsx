import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import type { EnrichedPlayer } from '@/types'
import { SCORING_CONFIG, POSITION_MAP, METRIC_ABBREVIATIONS } from '@/constants/scoring'

interface FortalezasPanelProps {
  players: EnrichedPlayer[]
}

function getMetricMean(players: EnrichedPlayer[], column: string): number {
  const vals = players.map(p => {
    const v = p[column]
    if (typeof v === 'number') return v
    const n = parseFloat(String(v ?? '').replace(',', '.'))
    return isNaN(n) ? 0 : n
  }).filter(v => v > 0)
  if (vals.length === 0) return 0
  return vals.reduce((a, b) => a + b, 0) / vals.length
}

export default function FortalezasPanel({ players }: FortalezasPanelProps) {
  const { topMetrics, strongestPosition } = useMemo(() => {
    if (players.length === 0) return { topMetrics: [], strongestPosition: null }

    // Collect all unique metrics across all positions
    const allColumns = new Set<string>()
    Object.values(SCORING_CONFIG).forEach(config => config.forEach(m => allColumns.add(m.column)))

    // Compute mean per metric (normalized 0-100 relative to max)
    const metricMeans = [...allColumns].map(col => ({
      col,
      mean: getMetricMean(players, col),
    }))

    const maxMean = Math.max(...metricMeans.map(m => m.mean))
    const normalized = metricMeans.map(m => ({
      col: m.col,
      label: METRIC_ABBREVIATIONS[m.col] ?? m.col,
      value: maxMean > 0 ? Math.round((m.mean / maxMean) * 100) : 0,
    }))

    const top5 = [...normalized].sort((a, b) => b.value - a.value).slice(0, 5)

    // Strongest position: avg ggScore per position
    const posScores = new Map<string, number[]>()
    players.forEach(p => {
      if (p.ggScore === null) return
      const pk = POSITION_MAP[(p['Posición'] ?? '').trim()]
      if (!pk) return
      if (!posScores.has(pk)) posScores.set(pk, [])
      posScores.get(pk)!.push(p.ggScore)
    })

    let bestPos = ''
    let bestAvg = 0
    posScores.forEach((scores, pos) => {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length
      if (avg > bestAvg) { bestAvg = avg; bestPos = pos }
    })

    return {
      topMetrics: top5,
      strongestPosition: bestPos ? { pos: bestPos, avg: bestAvg } : null,
    }
  }, [players])

  return (
    <div className="space-y-6">
      <div className="card-apple p-5">
        <div className="flex items-start justify-between mb-4">
          <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300">
            Top 5 Métricas del Grupo
          </h4>
          {strongestPosition && (
            <div className="text-right">
              <p className="text-2xs text-apple-gray-400 uppercase tracking-wider">Posición más fuerte</p>
              <p className="text-sm font-bold text-brand-blue">{strongestPosition.pos}</p>
              <p className="text-2xs text-apple-gray-500">{strongestPosition.avg.toFixed(1)} pts prom.</p>
            </div>
          )}
        </div>
        {topMetrics.length === 0 ? (
          <p className="text-apple-gray-400 text-sm">Sin datos suficientes.</p>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={topMetrics} layout="vertical" margin={{ left: 80, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#86868B' }} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: '#86868B' }} width={78} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1D1D1F',
                  border: '1px solid rgba(110,110,115,0.3)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(v: number) => [`${v}%`, 'Índice relativo']}
              />
              <Bar dataKey="value" fill="#003DA5" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
