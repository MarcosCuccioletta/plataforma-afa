import { useMemo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import type { EnrichedPlayer } from '@/types'
import { POSITION_MAP } from '@/constants/scoring'

interface OverviewCardsProps {
  players: EnrichedPlayer[]
  label: string
}

const POSITION_COLORS: Record<string, string> = {
  'Arquero': '#003DA5',
  'Defensor Central': '#1A5AC2',
  'Lateral': '#3571DF',
  'Volante central': '#C9A84C',
  'Volante interno': '#D9B86C',
  'Extremo': '#E8C88C',
  'Delantero': '#F2D9AC',
}

export default function OverviewCards({ players, label }: OverviewCardsProps) {
  const stats = useMemo(() => {
    if (players.length === 0) return null

    const totalAge = players.reduce((s, p) => s + (p.ageNum || 0), 0)
    const avgAge = totalAge / players.length

    const totalMin = players.reduce((s, p) => s + (p.minutesPlayed || 0), 0)
    const avgMin = totalMin / players.length

    const teamCounts = new Map<string, number>()
    players.forEach(p => {
      if (p.Equipo) teamCounts.set(p.Equipo, (teamCounts.get(p.Equipo) ?? 0) + 1)
    })
    let topTeam = ''
    let topTeamCount = 0
    teamCounts.forEach((count, team) => {
      if (count > topTeamCount) { topTeamCount = count; topTeam = team }
    })

    const posCounts = new Map<string, number>()
    players.forEach(p => {
      const pk = POSITION_MAP[(p['Posición'] ?? '').trim()]
      if (pk) posCounts.set(pk, (posCounts.get(pk) ?? 0) + 1)
    })
    const posData = [...posCounts.entries()].map(([name, value]) => ({ name, value }))

    const withScore = players.filter(p => p.ggScore !== null)
    const avgScore = withScore.length > 0 ? withScore.reduce((s, p) => s + (p.ggScore ?? 0), 0) / withScore.length : 0

    return { avgAge, avgMin, topTeam, topTeamCount, posData, avgScore }
  }, [players])

  if (!stats) return <p className="text-apple-gray-500 text-sm">Sin datos</p>

  const cards = [
    { label: 'Jugadores', value: String(players.length), sub: label },
    { label: 'Edad promedio', value: stats.avgAge.toFixed(1), sub: 'años' },
    { label: 'Min. promedio', value: Math.round(stats.avgMin).toLocaleString('es'), sub: 'minutos jugados' },
    { label: 'Scoring AFA prom.', value: stats.avgScore.toFixed(1), sub: 'pts promedio' },
    { label: 'Club con más jugadores', value: stats.topTeam || '—', sub: `${stats.topTeamCount} jugadores` },
  ]

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map(c => (
          <div key={c.label} className="card-apple p-4 text-center">
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mb-1">{c.label}</p>
            <p className="text-xl font-bold text-apple-gray-800 dark:text-white truncate">{c.value}</p>
            <p className="text-2xs text-apple-gray-400 mt-0.5">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Positional distribution donut */}
      <div className="card-apple p-5">
        <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-4">
          Distribución por Posición
        </h4>
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={stats.posData}
              cx="50%"
              cy="50%"
              innerRadius={70}
              outerRadius={110}
              paddingAngle={2}
              dataKey="value"
            >
              {stats.posData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={POSITION_COLORS[entry.name] ?? '#6B7280'}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#1D1D1F',
                border: '1px solid rgba(110,110,115,0.3)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value: number, name: string) => [value, name]}
            />
            <Legend
              wrapperStyle={{ fontSize: '11px' }}
              formatter={(v) => <span style={{ color: '#86868B' }}>{v}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
