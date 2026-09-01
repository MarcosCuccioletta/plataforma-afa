import { useMemo, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend,
} from 'recharts'
import { useFootballData } from '@/hooks/useFootballData'
import { getArgentinaMatchAnalysis } from '@/services/footballApiService'
import EmptyState from '@/components/ui/EmptyState'
import type { ParsedFixtureStats } from '@/types/football'

const ANALYSIS_FROM = '2025-01-01'
const AFA_CELESTE = '#74ACDF'
const AFA_GOLD = '#C9A84C'

const CHART_STYLE = {
  contentStyle: {
    backgroundColor: '#1D1D1F',
    border: '1px solid rgba(110,110,115,0.3)',
    borderRadius: '8px',
    fontSize: '12px',
  },
}

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="card-apple p-4">
      <p className="text-2xs text-apple-gray-400 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-2xl font-bold leading-tight ${accent ? 'text-brand-blue' : 'text-apple-gray-800 dark:text-white'}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-apple-gray-500 mt-0.5">{sub}</p>}
    </div>
  )
}

function ResultBadge({ r }: { r: 'W' | 'D' | 'L' }) {
  const map = { W: ['bg-green-500', 'G'], D: ['bg-amber-500', 'E'], L: ['bg-red-500', 'P'] } as const
  const [cls, lbl] = map[r]
  return (
    <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-white font-bold text-xs ${cls}`}>
      {lbl}
    </span>
  )
}

function avg(values: (number | null)[]): number {
  const nums = values.filter((v): v is number => v !== null)
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0
}

type Tab = 'resumen' | 'partidos' | 'ataque' | 'posesion'
const TABS: { id: Tab; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'partidos', label: 'Partidos' },
  { id: 'ataque', label: 'Ataque' },
  { id: 'posesion', label: 'Posesión y pases' },
]

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })
}

export default function CollectiveAnalysisPage() {
  const [tab, setTab] = useState<Tab>('resumen')
  const { data: matches, loading, error } = useFootballData(() => getArgentinaMatchAnalysis(ANALYSIS_FROM), [])

  const chartData = useMemo(() => (matches ?? []).map(m => ({
    ...m,
    label: m.rival.length > 10 ? m.rival.slice(0, 9) + '…' : m.rival,
  })), [matches])

  // Posesión/pases no están disponibles para todos los partidos (sobre todo
  // eliminatorias sudamericanas) — se filtran para no graficar huecos como si fueran 0.
  const possessionChartData = useMemo(() => chartData.filter(m => m.possession !== null), [chartData])
  const passesChartData = useMemo(() => chartData.filter(m => m.passesPct !== null), [chartData])

  const summary = useMemo(() => {
    if (!matches || matches.length === 0) return null
    return {
      wins: matches.filter(m => m.result === 'W').length,
      draws: matches.filter(m => m.result === 'D').length,
      losses: matches.filter(m => m.result === 'L').length,
      avgGoalsFor: avg(matches.map(m => m.goalsFor)),
      avgGoalsAgainst: avg(matches.map(m => m.goalsAgainst)),
      avgPossession: avg(matches.map(m => m.possession)),
      possessionCount: matches.filter(m => m.possession !== null).length,
      avgPassesPct: avg(matches.map(m => m.passesPct)),
      passesCount: matches.filter(m => m.passesPct !== null).length,
      avgXg: avg(matches.map(m => m.xg)),
      xgCount: matches.filter(m => m.xg !== null).length,
      avgShots: avg(matches.map(m => m.shotsTotal)),
    }
  }, [matches])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-brand-blue border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-8">
        <EmptyState title="Error al cargar datos de la API" description={error} icon="error" />
      </div>
    )
  }

  if (!matches || matches.length === 0) {
    return (
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-8">
        <EmptyState title="Sin partidos con estadísticas" description="No hay partidos con estadísticas disponibles en el rango 2025-2026." icon="filter" />
      </div>
    )
  }

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-apple-gray-900 dark:text-white tracking-tight">
          Análisis Colectivo — Selección Mayor
        </h1>
        <p className="text-sm text-apple-gray-500 mt-0.5">
          {matches.length} partidos analizados · 2025-2026 · Datos en vivo — API-Football
        </p>
      </div>

      <div className="rounded-lg border border-amber-300/40 bg-amber-50 dark:bg-amber-900/15 dark:border-amber-800/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
        Estos gráficos usan las estadísticas que expone la API (goles, xG, posesión, pases, tiros, tarjetas por partido). La cobertura no es pareja en todas las competiciones —
        el Mundial y varios amistosos tienen el detalle completo, pero algunas eliminatorias no reportan posesión ni pases (se indica cuántos partidos tienen cada dato).
        Con un plan superior sumaríamos pases progresivos, mapas de calor y métricas avanzadas por jugador dentro del propio partido.
      </div>

      {/* Tabs */}
      <div className="card-apple p-1 flex gap-0.5 overflow-x-auto">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 min-w-fit px-3 py-2 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
              tab === t.id
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-apple-gray-600 dark:text-apple-gray-400 hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800/60'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* RESUMEN */}
      {tab === 'resumen' && summary && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <StatCard label="Partidos" value={String(matches.length)} />
            <StatCard label="Ganados" value={String(summary.wins)} accent />
            <StatCard label="Empates" value={String(summary.draws)} />
            <StatCard label="Perdidos" value={String(summary.losses)} />
            <StatCard label="Goles/PJ" value={summary.avgGoalsFor.toFixed(2)} sub="marcados" accent />
            <StatCard label="Goles/PJ" value={summary.avgGoalsAgainst.toFixed(2)} sub="recibidos" />
            <StatCard label="Posesión prom." value={`${summary.avgPossession.toFixed(1)}%`} sub={`${summary.possessionCount}/${matches.length} partidos con dato`} accent />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="xG promedio" value={summary.avgXg.toFixed(2)} sub={`${summary.xgCount}/${matches.length} partidos con dato`} accent />
            <StatCard label="Pases % prom." value={`${summary.avgPassesPct.toFixed(1)}%`} sub={`${summary.passesCount}/${matches.length} partidos con dato`} />
            <StatCard label="Tiros/PJ" value={summary.avgShots.toFixed(1)} />
            <StatCard label="% Victorias" value={`${((summary.wins / matches.length) * 100).toFixed(0)}%`} accent />
          </div>

          <div className="card-apple p-5">
            <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-4">Goles marcados vs xG por partido</h4>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} />
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#86868B' }} angle={-40} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 10, fill: '#86868B' }} />
                <Tooltip {...CHART_STYLE} labelFormatter={(_, p) => p?.[0]?.payload?.rival ?? ''} />
                <Legend wrapperStyle={{ fontSize: '11px' }} formatter={v => <span style={{ color: '#9CA3AF' }}>{v === 'goalsFor' ? 'Goles' : 'xG'}</span>} />
                <Bar dataKey="goalsFor" name="goalsFor" fill={AFA_CELESTE} radius={[3, 3, 0, 0]} />
                <Bar dataKey="xg" name="xg" fill={AFA_GOLD} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* PARTIDOS */}
      {tab === 'partidos' && (
        <div className="card-apple overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-apple-gray-50 dark:bg-apple-gray-800/50 border-b border-apple-gray-200 dark:border-apple-gray-700">
                  <th className="text-left px-3 py-2.5 text-apple-gray-500 font-semibold">Fecha</th>
                  <th className="text-left px-3 py-2.5 text-apple-gray-500 font-semibold">Rival</th>
                  <th className="text-left px-3 py-2.5 text-apple-gray-500 font-semibold">Competición</th>
                  <th className="text-center px-3 py-2.5 text-apple-gray-500 font-semibold">Res.</th>
                  <th className="text-center px-3 py-2.5 text-apple-gray-500 font-semibold">xG</th>
                  <th className="text-center px-3 py-2.5 text-apple-gray-500 font-semibold">Pos %</th>
                  <th className="text-center px-3 py-2.5 text-apple-gray-500 font-semibold">Tiros</th>
                  <th className="text-center px-3 py-2.5 text-apple-gray-500 font-semibold">Pases %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {[...matches].reverse().map(m => (
                  <tr key={m.fixtureId} className="hover:bg-apple-gray-50 dark:hover:bg-apple-gray-800/30 transition-colors">
                    <td className="px-3 py-2.5 text-apple-gray-500 whitespace-nowrap">{formatDate(m.date)}</td>
                    <td className="px-3 py-2.5 font-medium text-apple-gray-800 dark:text-white">{m.rival}</td>
                    <td className="px-3 py-2.5 text-apple-gray-500 max-w-[160px] truncate">{m.round}</td>
                    <td className="px-3 py-2.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <ResultBadge r={m.result} />
                        <span className="font-bold text-apple-gray-800 dark:text-white">{m.goalsFor}:{m.goalsAgainst}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center text-brand-blue font-semibold">{m.xg?.toFixed(2) ?? '—'}</td>
                    <td className="px-3 py-2.5 text-center">{m.possession !== null ? `${m.possession}%` : '—'}</td>
                    <td className="px-3 py-2.5 text-center">{m.shotsTotal ?? '—'}</td>
                    <td className="px-3 py-2.5 text-center">{m.passesPct !== null ? `${m.passesPct}%` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ATAQUE */}
      {tab === 'ataque' && (
        <div className="space-y-5">
          <div className="card-apple p-5">
            <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-4">Tiros totales y al arco por partido</h4>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} />
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#86868B' }} angle={-40} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 10, fill: '#86868B' }} />
                <Tooltip {...CHART_STYLE} labelFormatter={(_, p) => p?.[0]?.payload?.rival ?? ''} />
                <Legend wrapperStyle={{ fontSize: '11px' }} formatter={v => <span style={{ color: '#9CA3AF' }}>{v === 'shotsTotal' ? 'Tiros totales' : 'Al arco'}</span>} />
                <Bar dataKey="shotsTotal" name="shotsTotal" fill={AFA_CELESTE} radius={[3, 3, 0, 0]} />
                <Bar dataKey="shotsOnGoal" name="shotsOnGoal" fill={AFA_GOLD} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card-apple p-5">
            <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-4">xG por partido (evolución)</h4>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData} margin={{ bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} />
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#86868B' }} angle={-40} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 10, fill: '#86868B' }} />
                <Tooltip {...CHART_STYLE} labelFormatter={(_, p) => p?.[0]?.payload?.rival ?? ''} />
                <Line type="monotone" dataKey="xg" stroke={AFA_GOLD} strokeWidth={2} dot={{ r: 3, fill: AFA_GOLD }} name="xG" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* POSESION */}
      {tab === 'posesion' && (
        <div className="space-y-5">
          <div className="card-apple p-5">
            <div className="flex items-baseline justify-between mb-4">
              <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300">Posesión por partido (%)</h4>
              <span className="text-2xs text-apple-gray-400">{possessionChartData.length}/{matches.length} partidos con dato</span>
            </div>
            {possessionChartData.length === 0 ? (
              <p className="text-sm text-apple-gray-400">Sin datos de posesión en este rango.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={possessionChartData} margin={{ bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#86868B' }} angle={-40} textAnchor="end" interval={0} />
                  <YAxis domain={[30, 80]} tick={{ fontSize: 10, fill: '#86868B' }} unit="%" />
                  <Tooltip {...CHART_STYLE} formatter={v => [`${v}%`, 'Posesión']} labelFormatter={(_, p) => p?.[0]?.payload?.rival ?? ''} />
                  <Line type="monotone" dataKey="possession" stroke={AFA_CELESTE} strokeWidth={2} dot={{ r: 3, fill: AFA_CELESTE }} name="Posesión %" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="card-apple p-5">
            <div className="flex items-baseline justify-between mb-4">
              <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300">Precisión de pases por partido (%)</h4>
              <span className="text-2xs text-apple-gray-400">{passesChartData.length}/{matches.length} partidos con dato</span>
            </div>
            {passesChartData.length === 0 ? (
              <p className="text-sm text-apple-gray-400">Sin datos de pases en este rango.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={passesChartData} margin={{ bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" strokeOpacity={0.3} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#86868B' }} angle={-40} textAnchor="end" interval={0} />
                  <YAxis domain={[50, 100]} tick={{ fontSize: 10, fill: '#86868B' }} unit="%" />
                  <Tooltip {...CHART_STYLE} formatter={v => [`${v}%`, 'Pases precisos']} labelFormatter={(_, p) => p?.[0]?.payload?.rival ?? ''} />
                  <Bar dataKey="passesPct" fill={AFA_CELESTE} radius={[3, 3, 0, 0]} name="Pases precisos %" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
