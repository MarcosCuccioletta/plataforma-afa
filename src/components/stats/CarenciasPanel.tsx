import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import type { EnrichedPlayer } from '@/types'
import { SCORING_CONFIG, POSITION_MAP, METRIC_ABBREVIATIONS } from '@/constants/scoring'

interface CarenciasPanelProps {
  players: EnrichedPlayer[]
}

export default function CarenciasPanel({ players }: CarenciasPanelProps) {
  const { bottomMetrics, lowScorers, weakPositions } = useMemo(() => {
    if (players.length === 0) return { bottomMetrics: [], lowScorers: [], weakPositions: [] }

    const allColumns = new Set<string>()
    Object.values(SCORING_CONFIG).forEach(config => config.forEach(m => allColumns.add(m.column)))

    const metricMeans = [...allColumns].map(col => {
      const vals = players.map(p => {
        const v = p[col]
        if (typeof v === 'number') return v
        const n = parseFloat(String(v ?? '').replace(',', '.'))
        return isNaN(n) ? null : n
      }).filter((v): v is number => v !== null && v > 0)
      return {
        col,
        label: METRIC_ABBREVIATIONS[col] ?? col,
        mean: vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0,
        hasSamples: vals.length >= 3,
      }
    }).filter(m => m.hasSamples)

    const maxMean = Math.max(...metricMeans.map(m => m.mean))
    const normalized = metricMeans.map(m => ({
      ...m,
      value: maxMean > 0 ? Math.round((m.mean / maxMean) * 100) : 0,
    }))

    const bottom5 = [...normalized].sort((a, b) => a.value - b.value).slice(0, 5)

    // Positions below median ggScore
    const posScores = new Map<string, number[]>()
    players.forEach(p => {
      if (p.ggScore === null) return
      const pk = POSITION_MAP[(p['Posición'] ?? '').trim()]
      if (!pk) return
      if (!posScores.has(pk)) posScores.set(pk, [])
      posScores.get(pk)!.push(p.ggScore)
    })

    const globalScores = players.map(p => p.ggScore).filter((s): s is number => s !== null)
    const globalMedian = globalScores.length > 0
      ? [...globalScores].sort((a, b) => a - b)[Math.floor(globalScores.length / 2)]
      : 50

    const weakPos = [...posScores.entries()]
      .map(([pos, scores]) => ({
        pos,
        avg: scores.reduce((a, b) => a + b, 0) / scores.length,
      }))
      .filter(p => p.avg < globalMedian)
      .sort((a, b) => a.avg - b.avg)

    // Low scoring players
    const sortedByScore = [...players]
      .filter(p => p.ggScore !== null)
      .sort((a, b) => (a.ggScore ?? 0) - (b.ggScore ?? 0))
      .slice(0, 5)

    return { bottomMetrics: bottom5, lowScorers: sortedByScore, weakPositions: weakPos }
  }, [players])

  return (
    <div className="space-y-6">
      <div className="card-apple p-5">
        <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-4">
          5 Métricas con Menor Rendimiento
        </h4>
        {bottomMetrics.length === 0 ? (
          <p className="text-apple-gray-400 text-sm">Sin datos suficientes.</p>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={bottomMetrics} layout="vertical" margin={{ left: 80, right: 20 }}>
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
              <Bar dataKey="value" fill="#C9A84C" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Weak positions */}
        {weakPositions.length > 0 && (
          <div className="card-apple p-5">
            <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">
              Posiciones bajo la mediana
            </h4>
            <div className="space-y-2">
              {weakPositions.map(wp => (
                <div key={wp.pos} className="flex items-center justify-between py-2 border-b border-apple-gray-100 dark:border-apple-gray-800/50 last:border-0">
                  <span className="text-sm text-apple-gray-700 dark:text-apple-gray-300">{wp.pos}</span>
                  <span className="text-sm font-semibold text-amber-500">{wp.avg.toFixed(1)} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Low scorers */}
        {lowScorers.length > 0 && (
          <div className="card-apple p-5">
            <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">
              Jugadores con menor Scoring AFA
            </h4>
            <div className="space-y-2">
              {lowScorers.map(p => (
                <div key={p.Jugador} className="flex items-center justify-between py-2 border-b border-apple-gray-100 dark:border-apple-gray-800/50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-apple-gray-800 dark:text-white">{p.Jugador}</p>
                    <p className="text-xs text-apple-gray-500">{p['Posición']}</p>
                  </div>
                  <span className="text-sm font-semibold text-red-500">{p.ggScore?.toFixed(1) ?? '—'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
