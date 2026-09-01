import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import type { EnrichedPlayer } from '@/types'
import { POSITION_MAP } from '@/constants/scoring'

interface RecomendacionesPanelProps {
  mayorPlayers: EnrichedPlayer[]
  sub23Players: EnrichedPlayer[]
}

// Ideal 4-3-3 distribution targets
const FORMATION_TARGETS: Record<string, number> = {
  'Arquero': 1,
  'Defensor Central': 4,
  'Lateral': 2,
  'Volante central': 2,
  'Volante interno': 1,
  'Extremo': 3,
  'Delantero': 1,
}

export default function RecomendacionesPanel({ mayorPlayers, sub23Players }: RecomendacionesPanelProps) {
  const { formationData, topByPosition, sub23Ready } = useMemo(() => {
    // Formation coverage
    const posCounts = new Map<string, number>()
    mayorPlayers.forEach(p => {
      const pk = POSITION_MAP[(p['Posición'] ?? '').trim()]
      if (pk) posCounts.set(pk, (posCounts.get(pk) ?? 0) + 1)
    })

    const fmData = Object.entries(FORMATION_TARGETS).map(([pos, target]) => ({
      pos: pos.split(' ').map(w => w[0]).join('') + (pos === 'Defensor Central' ? 'C' : pos === 'Volante central' ? 'c' : pos === 'Volante interno' ? 'i' : ''),
      fullPos: pos,
      actual: posCounts.get(pos) ?? 0,
      target,
    }))

    // Top player per position in Mayor
    const topByPos: { pos: string; player: EnrichedPlayer }[] = []
    const mayorByPos = new Map<string, EnrichedPlayer[]>()
    mayorPlayers.forEach(p => {
      const pk = POSITION_MAP[(p['Posición'] ?? '').trim()]
      if (!pk) return
      if (!mayorByPos.has(pk)) mayorByPos.set(pk, [])
      mayorByPos.get(pk)!.push(p)
    })
    mayorByPos.forEach((players, pos) => {
      const top = players.filter(p => p.ggScore !== null).sort((a, b) => (b.ggScore ?? 0) - (a.ggScore ?? 0))[0]
      if (top) topByPos.push({ pos, player: top })
    })

    // SUB-23 players ready for Mayor (ggScore >= mayor median for that position)
    const mayorMedianByPos = new Map<string, number>()
    mayorByPos.forEach((players, pos) => {
      const scores = players.map(p => p.ggScore).filter((s): s is number => s !== null).sort((a, b) => a - b)
      if (scores.length > 0) mayorMedianByPos.set(pos, scores[Math.floor(scores.length / 2)])
    })

    const readyPlayers = sub23Players
      .filter(p => {
        if (p.ggScore === null) return false
        const pk = POSITION_MAP[(p['Posición'] ?? '').trim()]
        if (!pk) return false
        const median = mayorMedianByPos.get(pk)
        return median !== undefined && p.ggScore >= median
      })
      .sort((a, b) => (b.ggScore ?? 0) - (a.ggScore ?? 0))
      .slice(0, 8)

    return { formationData: fmData, topByPosition: topByPos, sub23Ready: readyPlayers }
  }, [mayorPlayers, sub23Players])

  return (
    <div className="space-y-6">
      {/* Formation coverage */}
      <div className="card-apple p-5">
        <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-4">
          Cobertura de Posiciones (referencia 4-3-3)
        </h4>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={formationData}>
            <XAxis dataKey="pos" tick={{ fontSize: 10, fill: '#86868B' }} />
            <YAxis tick={{ fontSize: 10, fill: '#86868B' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1D1D1F',
                border: '1px solid rgba(110,110,115,0.3)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(v, name) => [v, name === 'actual' ? 'Disponibles' : 'Objetivo']}
              labelFormatter={((_: any, p: any[]) => p?.[0]?.payload?.fullPos ?? '') as any}
            />
            <Bar dataKey="actual" name="actual" fill="#003DA5" radius={[4, 4, 0, 0]} />
            <ReferenceLine y={0} stroke="#374151" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top players by position */}
        <div className="card-apple p-5">
          <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">
            Mejor Jugador por Posición — Mayor
          </h4>
          <div className="space-y-2">
            {topByPosition.map(({ pos, player }) => (
              <div key={pos} className="flex items-center justify-between py-2 border-b border-apple-gray-100 dark:border-apple-gray-800/50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-apple-gray-800 dark:text-white">{player.Jugador}</p>
                  <p className="text-xs text-apple-gray-500">{pos}</p>
                </div>
                <span className="text-sm font-bold text-brand-blue">{player.ggScore?.toFixed(1) ?? '—'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* SUB-23 ready for Mayor */}
        <div className="card-apple p-5">
          <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">
            SUB-23 listos para Mayor
          </h4>
          {sub23Ready.length === 0 ? (
            <p className="text-apple-gray-400 text-sm">Sin jugadores elegibles con datos suficientes.</p>
          ) : (
            <div className="space-y-2">
              {sub23Ready.map(player => (
                <div key={player.Jugador} className="flex items-center justify-between py-2 border-b border-apple-gray-100 dark:border-apple-gray-800/50 last:border-0">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-apple-gray-800 dark:text-white">{player.Jugador}</p>
                      <span className="px-1.5 py-0.5 bg-brand-blue/10 text-brand-blue text-2xs rounded font-medium">
                        Listo
                      </span>
                    </div>
                    <p className="text-xs text-apple-gray-500">{player['Posición']} · {player.Edad} años</p>
                  </div>
                  <span className="text-sm font-bold text-brand-gold" style={{ color: '#C9A84C' }}>
                    {player.ggScore?.toFixed(1) ?? '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
