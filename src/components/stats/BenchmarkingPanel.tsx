import { useState, useMemo } from 'react'
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import type { EnrichedPlayer } from '@/types'
import { RADAR_METRICS, METRIC_ABBREVIATIONS, POSITION_MAP } from '@/constants/scoring'

interface BenchmarkingPanelProps {
  mayorPlayers: EnrichedPlayer[]
  sub23Players: EnrichedPlayer[]
}

function getGroupAvg(players: EnrichedPlayer[], posKey: string, metrics: string[]): Record<string, number> {
  const grouped = players.filter(p => POSITION_MAP[(p['Posición'] ?? '').trim()] === posKey)
  if (grouped.length === 0) return {}
  const result: Record<string, number> = {}
  for (const m of metrics) {
    const vals = grouped.map(p => {
      const v = p[m]
      if (typeof v === 'number') return v
      const n = parseFloat(String(v ?? '').replace(',', '.'))
      return isNaN(n) ? 0 : n
    })
    result[m] = vals.reduce((a, b) => a + b, 0) / vals.length
  }
  return result
}

const POSITIONS = Object.keys(RADAR_METRICS)

export default function BenchmarkingPanel({ mayorPlayers, sub23Players }: BenchmarkingPanelProps) {
  const [pos, setPos] = useState('Defensor Central')

  const radarData = useMemo(() => {
    const metrics = RADAR_METRICS[pos] ?? RADAR_METRICS['Defensor Central']
    const mayorRaw = getGroupAvg(mayorPlayers, pos, metrics)
    const sub23Raw = getGroupAvg(sub23Players, pos, metrics)

    if (Object.keys(mayorRaw).length === 0 && Object.keys(sub23Raw).length === 0) return []

    // Normalize relative to max across both groups
    return metrics.map(m => {
      const mv = mayorRaw[m] ?? 0
      const sv = sub23Raw[m] ?? 0
      const max = Math.max(mv, sv, 0.001)
      return {
        subject: METRIC_ABBREVIATIONS[m] ?? m,
        mayor: Math.round((mv / max) * 100),
        sub23: Math.round((sv / max) * 100),
        fullMark: 100,
      }
    })
  }, [mayorPlayers, sub23Players, pos])

  return (
    <div className="card-apple p-5">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300">
          Mayor vs SUB-23 — Radar por Posición
        </h4>
        <select
          className="input-apple text-sm w-auto"
          value={pos}
          onChange={e => setPos(e.target.value)}
        >
          {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {radarData.length === 0 ? (
        <p className="text-apple-gray-400 text-sm text-center py-8">
          Sin datos suficientes para comparar estas posiciones.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={360}>
          <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
            <PolarGrid stroke="#374151" strokeOpacity={0.5} />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fontSize: 11, fill: '#9CA3AF' }}
              tickLine={false}
            />
            <Radar
              name="Mayor"
              dataKey="mayor"
              stroke="#003DA5"
              fill="#003DA5"
              fillOpacity={0.2}
              strokeWidth={2}
            />
            <Radar
              name="SUB-23"
              dataKey="sub23"
              stroke="#C9A84C"
              fill="#C9A84C"
              fillOpacity={0.15}
              strokeWidth={2}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1D1D1F',
                border: '1px solid rgba(110,110,115,0.3)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              formatter={(v) => <span style={{ color: '#9CA3AF' }}>{v}</span>}
            />
          </RadarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
