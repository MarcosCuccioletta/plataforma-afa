import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { RADAR_METRICS, METRIC_ABBREVIATIONS, POSITION_MAP } from '@/constants/scoring'
import { normalizeName, computePositionMinMax } from '@/utils/scoring'
import type { EnrichedPlayer, NormalizedPlayer, RadarDataPoint } from '@/types'

interface PlayerRadarChartProps {
  player: EnrichedPlayer
  allNormalized: NormalizedPlayer[]
  allPlayers: EnrichedPlayer[]
  comparePlayer?: EnrichedPlayer
  compareColor?: string
}

function getPlayerNormalizedValues(
  player: EnrichedPlayer,
  allNormalized: NormalizedPlayer[],
  allPlayers: EnrichedPlayer[],
  metrics: string[]
): Record<string, number> {
  // Try finding in the Normalizado sheet first (pre-computed 0-1 values)
  const normPlayer = allNormalized.find(n =>
    normalizeName(n.Jugador) === normalizeName(player.Jugador)
  )

  if (normPlayer) {
    const result: Record<string, number> = {}
    for (const metric of metrics) {
      const val = normPlayer[metric]
      result[metric] = typeof val === 'number' ? Math.min(1, Math.max(0, val)) * 100 : 0
    }
    return result
  }

  // Fallback: compute normalization from players array (used for internal players)
  const posKey = POSITION_MAP[player['Posición']?.trim() ?? ''] ?? ''
  const minMax = computePositionMinMax(allPlayers, posKey, metrics)
  const result: Record<string, number> = {}

  for (const metric of metrics) {
    const raw = player[metric]
    const rawNum = typeof raw === 'number' ? raw : parseFloat(String(raw ?? '').replace(',', '.')) || 0
    const { min, max } = minMax[metric] ?? { min: 0, max: 1 }
    result[metric] = max > min ? ((rawNum - min) / (max - min)) * 100 : 50
  }
  return result
}

function getPositionAverage(
  allNormalized: NormalizedPlayer[],
  posicion: string,
  metrics: string[]
): Record<string, number> {
  const posPlayers = allNormalized.filter(p => p['Posición'] === posicion)
  if (posPlayers.length === 0) return {}
  const result: Record<string, number> = {}
  for (const metric of metrics) {
    const sum = posPlayers.reduce((s, p) => {
      const v = p[metric]
      return s + (typeof v === 'number' ? v : 0)
    }, 0)
    result[metric] = (sum / posPlayers.length) * 100
  }
  return result
}

export default function PlayerRadarChart({
  player, allNormalized, allPlayers, comparePlayer, compareColor = '#3B82F6'
}: PlayerRadarChartProps) {
  const posicion = player['Posición']?.trim() ?? ''
  const posKey = POSITION_MAP[posicion] ?? ''
  const metrics = RADAR_METRICS[posKey] ?? RADAR_METRICS['Defensor Central']

  const playerValues = getPlayerNormalizedValues(player, allNormalized, allPlayers, metrics)
  const avgValues = getPositionAverage(allNormalized, posicion, metrics)
  const compareValues = comparePlayer
    ? getPlayerNormalizedValues(comparePlayer, allNormalized, allPlayers, metrics)
    : null

  const data: RadarDataPoint[] = metrics.map(metric => ({
    subject: METRIC_ABBREVIATIONS[metric] ?? metric,
    fullMetric: metric,
    player: Math.round(playerValues[metric] ?? 0),
    average: Math.round(avgValues[metric] ?? 50),
    fullMark: 100,
    ...(compareValues ? { compare: Math.round(compareValues[metric] ?? 0) } : {}),
  }))

  const playerName = player.Jugador.split(' ').pop() ?? player.Jugador

  return (
    <ResponsiveContainer width="100%" height={380}>
      <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="#374151" strokeOpacity={0.5} />
        <PolarAngleAxis
          dataKey="subject"
          tick={{ fontSize: 11, fill: '#9CA3AF' }}
          tickLine={false}
        />
        {/* Position average */}
        <Radar
          name="Promedio posición"
          dataKey="average"
          stroke="#6B7280"
          fill="#6B7280"
          fillOpacity={0.1}
          strokeWidth={1}
          strokeDasharray="4 2"
        />
        {/* Main player */}
        <Radar
          name={playerName}
          dataKey="player"
          stroke="#003DA5"
          fill="#003DA5"
          fillOpacity={0.2}
          strokeWidth={2}
        />
        {/* Compare player */}
        {comparePlayer && (
          <Radar
            name={comparePlayer.Jugador.split(' ').pop() ?? comparePlayer.Jugador}
            dataKey="compare"
            stroke={compareColor}
            fill={compareColor}
            fillOpacity={0.15}
            strokeWidth={2}
          />
        )}
        <Tooltip
          contentStyle={{
            backgroundColor: '#1F2937',
            border: '1px solid #374151',
            borderRadius: '8px',
            fontSize: '12px',
          }}
          formatter={(value: number, name: string) => [`${value}`, name]}
        />
        <Legend
          wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
          formatter={(value) => <span style={{ color: '#9CA3AF' }}>{value}</span>}
        />
      </RadarChart>
    </ResponsiveContainer>
  )
}
