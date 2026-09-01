import { useMemo } from 'react'
import {
  ScatterChart, Scatter, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, BarChart, Bar, Cell
} from 'recharts'
import type { EnrichedPlayer } from '@/types'
import { POSITION_MAP } from '@/constants/scoring'

interface OportunidadesPanelProps {
  mayorPlayers: EnrichedPlayer[]
  sub23Players: EnrichedPlayer[]
  seguimientoPlayers: { Jugador: string; Edad: string; 'Posición': string; Club: string }[]
}

const POSITION_COLORS: Record<string, string> = {
  'Arquero': '#003DA5',
  'Defensor Central': '#1A5AC2',
  'Lateral': '#3571DF',
  'Volante central': '#C9A84C',
  'Volante interno': '#D9B86C',
  'Extremo': '#E07020',
  'Delantero': '#EF4444',
}

export default function OportunidadesPanel({ mayorPlayers, sub23Players, seguimientoPlayers }: OportunidadesPanelProps) {
  const { scatterData, clubData, youngSeguimiento } = useMemo(() => {
    // Scatter: age vs scoring for mayor + sub23
    const combined = [...mayorPlayers, ...sub23Players]
      .filter(p => p.ggScore !== null && p.ageNum > 0)
    const scatter = combined.map(p => ({
      x: p.ageNum,
      y: p.ggScore as number,
      name: p.Jugador,
      pos: POSITION_MAP[(p['Posición'] ?? '').trim()] ?? p['Posición'] ?? '',
      color: POSITION_COLORS[POSITION_MAP[(p['Posición'] ?? '').trim()] ?? ''] ?? '#6B7280',
    }))

    // Club talent index
    const clubScores = new Map<string, { total: number; count: number }>()
    combined.forEach(p => {
      if (!p.Equipo || p.ggScore === null) return
      const prev = clubScores.get(p.Equipo) ?? { total: 0, count: 0 }
      clubScores.set(p.Equipo, { total: prev.total + p.ggScore, count: prev.count + 1 })
    })
    const clubs = [...clubScores.entries()]
      .map(([name, { total, count }]) => ({ name, avg: total / count, count }))
      .filter(c => c.count >= 2)
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 8)

    // Youngest seguimiento players
    const young = [...seguimientoPlayers]
      .filter(p => p.Edad && !isNaN(parseInt(p.Edad)))
      .sort((a, b) => parseInt(a.Edad) - parseInt(b.Edad))
      .slice(0, 6)

    return { scatterData: scatter, clubData: clubs, youngSeguimiento: young }
  }, [mayorPlayers, sub23Players, seguimientoPlayers])

  return (
    <div className="space-y-6">
      {/* Scatter: Age vs Scoring */}
      <div className="card-apple p-5">
        <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-4">
          Edad vs Scoring AFA — Mayor + SUB-23
        </h4>
        {scatterData.length === 0 ? (
          <p className="text-apple-gray-400 text-sm">Sin datos suficientes.</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} />
              <XAxis
                type="number"
                dataKey="x"
                name="Edad"
                tick={{ fontSize: 10, fill: '#86868B' }}
                label={{ value: 'Edad', position: 'insideBottom', offset: -5, fill: '#86868B', fontSize: 11 }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Scoring AFA"
                tick={{ fontSize: 10, fill: '#86868B' }}
                label={{ value: 'Scoring', angle: -90, position: 'insideLeft', fill: '#86868B', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1D1D1F',
                  border: '1px solid rgba(110,110,115,0.3)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                content={({ payload }) => {
                  if (!payload?.length) return null
                  const d = payload[0]?.payload
                  return (
                    <div className="p-2 text-xs text-white">
                      <p className="font-semibold">{d.name}</p>
                      <p>{d.pos}</p>
                      <p>Edad: {d.x} · Score: {d.y.toFixed(1)}</p>
                    </div>
                  )
                }}
              />
              <Scatter
                data={scatterData}
                fill="#003DA5"
              >
                {scatterData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Club talent ranking */}
        {clubData.length > 0 && (
          <div className="card-apple p-5">
            <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-4">
              Clubes con mayor talento (≥2 jugadores)
            </h4>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={clubData} layout="vertical" margin={{ left: 100, right: 20 }}>
                <XAxis type="number" tick={{ fontSize: 10, fill: '#86868B' }} domain={[0, 100]} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#86868B' }} width={98} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1D1D1F',
                    border: '1px solid rgba(110,110,115,0.3)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(v: number, _, props) => [
                    `${v.toFixed(1)} pts (${props.payload?.count} jugadores)`,
                    'Scoring prom.',
                  ]}
                />
                <Bar dataKey="avg" fill="#003DA5" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Young seguimiento players */}
        {youngSeguimiento.length > 0 && (
          <div className="card-apple p-5">
            <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">
              Seguimiento — Más jóvenes
            </h4>
            <div className="space-y-2">
              {youngSeguimiento.map((p, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-apple-gray-100 dark:border-apple-gray-800/50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-apple-gray-800 dark:text-white">{p.Jugador}</p>
                    <p className="text-xs text-apple-gray-500">{p['Posición']} · {p.Club || '—'}</p>
                  </div>
                  <span className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300">
                    {p.Edad} años
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
