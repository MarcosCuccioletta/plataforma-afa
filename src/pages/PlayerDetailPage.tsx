import { useState, useMemo } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { useData } from '@/context/DataContext'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import EmptyState from '@/components/ui/EmptyState'
import ScoreBar from '@/components/ui/ScoreBar'
import PlayerRadarChart from '@/components/charts/PlayerRadarChart'
import { exportPlayerToPdf } from '@/utils/pdfExport'
import { normalizeName } from '@/utils/scoring'
import { POSITION_MAP, DISPLAY_METRICS } from '@/constants/scoring'
import type { EnrichedPlayer } from '@/types'

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value || value === '-' || value === '') return null
  return (
    <div className="flex justify-between py-2.5 border-b border-apple-gray-100 dark:border-apple-gray-800/50 last:border-0">
      <span className="text-sm text-apple-gray-500 dark:text-apple-gray-400">{label}</span>
      <span className="text-sm font-medium text-apple-gray-800 dark:text-white text-right ml-4">{value}</span>
    </div>
  )
}

function MetricRow({ label, value }: { label: string; value?: string }) {
  const num = parseFloat(String(value ?? '').replace(',', '.'))
  const displayVal = isNaN(num) ? (value || '—') : (num % 1 === 0 ? num.toFixed(0) : num.toFixed(2))
  return (
    <div className="flex justify-between py-2.5 border-b border-apple-gray-100 dark:border-apple-gray-800/50 last:border-0">
      <span className="text-sm text-apple-gray-500 dark:text-apple-gray-400">{label}</span>
      <span className="text-sm font-semibold text-apple-gray-800 dark:text-white tabular-nums">{displayVal}</span>
    </div>
  )
}

type SourceType = EnrichedPlayer['source']

function breadcrumbFor(source: SourceType): { label: string; to: string } {
  if (source === 'mayor') return { label: 'Selección Mayor', to: '/' }
  if (source === 'sub23' || source === 'sub20' || source === 'sub17' || source === 'sub15') return { label: 'Juveniles', to: '/juveniles' }
  return { label: 'Seguimiento', to: '/seguimiento' }
}

export default function PlayerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const source = (searchParams.get('source') ?? 'mayor') as SourceType
  const { mayor, sub23, sub20, sub17, sub15, normalized, loading, error } = useData()
  const [activeTab, setActiveTab] = useState('General')
  const [exporting, setExporting] = useState(false)

  // All AFA players for radar normalization
  const allPlayers = useMemo(
    () => [...mayor, ...sub23, ...sub20, ...sub17, ...sub15],
    [mayor, sub23, sub20, sub17, sub15]
  )

  const player: EnrichedPlayer | null = useMemo(() => {
    if (!id) return null
    const decodedId = decodeURIComponent(id)

    // Search in the source array first
    const sourceMap: Record<SourceType, EnrichedPlayer[]> = {
      mayor, sub23, sub20, sub17, sub15, externo: [], interno: [],
    }
    const sourceArr = sourceMap[source] ?? []
    const found = sourceArr.find(p =>
      normalizeName(p.Jugador) === normalizeName(decodedId) || String(p.id) === decodedId
    )
    if (found) return found

    // Fallback: search all arrays
    return allPlayers.find(p =>
      normalizeName(p.Jugador) === normalizeName(decodedId)
    ) ?? null
  }, [id, source, mayor, sub23, sub20, sub17, sub15, allPlayers])

  const posKey = POSITION_MAP[(player?.['Posición'] ?? '').trim()] ?? ''
  const breadcrumb = breadcrumbFor(source)

  if (loading) return <LoadingSpinner fullScreen message="Cargando ficha del jugador..." />
  if (error) return <EmptyState title="Error" description={error} icon="error" />
  if (!player) return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-8">
      <EmptyState title="Jugador no encontrado" description="No se encontró el jugador solicitado." icon="search" />
    </div>
  )

  const displayMetrics = DISPLAY_METRICS[posKey] ?? DISPLAY_METRICS['_default']
  const tabs = ['General', 'Radar']

  const hasContractInfo = player.monthsRemaining !== null || (player['Vencimiento contrato'] && player['Vencimiento contrato'] !== '-' && player['Vencimiento contrato'] !== '')
  const hasMarketValue = player.marketValueRaw > 0

  const handleExport = async () => {
    setExporting(true)
    try { await exportPlayerToPdf(player.Jugador) } finally { setExporting(false) }
  }

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 animate-fade-in" id="player-detail-content">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-apple-gray-500 dark:text-apple-gray-400 mb-5">
        <Link to={breadcrumb.to} className="hover:text-brand-blue transition-colors">
          {breadcrumb.label}
        </Link>
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="text-apple-gray-800 dark:text-white font-medium">{player.Jugador}</span>
      </nav>

      {/* Player header */}
      <div className="card-apple p-6 mb-5">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-5">
            {/* Avatar */}
            <div className="w-20 h-20 bg-gradient-to-br from-apple-gray-100 to-apple-gray-200 dark:from-apple-gray-700 dark:to-apple-gray-800 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-apple dark:shadow-apple-dark">
              <span className="text-2xl font-bold text-apple-gray-400 dark:text-apple-gray-500">
                {player.Jugador.split(' ').map(w => w[0]).slice(0, 2).join('')}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-apple-gray-800 dark:text-white tracking-tight">{player.Jugador}</h1>
              <p className="text-apple-gray-500 dark:text-apple-gray-400 text-sm mt-1">
                {player.Equipo || '—'}
                {player['País de nacimiento'] ? ` · ${player['País de nacimiento']}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="inline-flex px-2.5 py-1 bg-apple-gray-100 dark:bg-apple-gray-700 rounded-lg text-xs font-medium text-apple-gray-600 dark:text-apple-gray-300">
                  {player['Posición']}
                </span>
                <span className="inline-flex px-2 py-0.5 bg-brand-blue/10 text-brand-blue rounded text-xs font-medium">
                  {source.toUpperCase()}
                </span>
                <span className="text-sm text-apple-gray-500 dark:text-apple-gray-400">
                  {player.Edad} años
                  {player.Altura ? ` · ${player.Altura} cm` : ''}
                  {player.Pie ? ` · Pie ${player.Pie}` : ''}
                </span>
              </div>
            </div>
          </div>
          {/* Actions */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {player.Transfermkt && (
              <a
                href={player.Transfermkt}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-apple-secondary"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                Transfermarkt
              </a>
            )}
            <button
              onClick={handleExport}
              disabled={exporting}
              className="btn-apple-primary disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Exportar PDF
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-apple-gray-100/50 dark:bg-apple-gray-800/50 rounded-xl p-1 w-fit">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ease-apple ${
              activeTab === tab
                ? 'bg-white dark:bg-apple-gray-700 text-apple-gray-800 dark:text-white shadow-apple dark:shadow-apple-dark'
                : 'text-apple-gray-500 dark:text-apple-gray-400 hover:text-apple-gray-700 dark:hover:text-apple-gray-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="card-apple p-6">

        {/* GENERAL TAB */}
        {activeTab === 'General' && (
          <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left: info */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 uppercase tracking-wider mb-3">
                    Información Personal
                  </h3>
                  <div className="space-y-0">
                    <InfoRow label="Edad" value={player.Edad ? `${player.Edad} años` : null} />
                    <InfoRow label="Nacionalidad" value={player['País de nacimiento']} />
                    <InfoRow label="Altura" value={player.Altura ? `${player.Altura} cm` : null} />
                    <InfoRow label="Pie dominante" value={player.Pie} />
                  </div>
                </div>
                {(hasContractInfo || hasMarketValue) && (
                  <div>
                    <h3 className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 uppercase tracking-wider mb-3">
                      Contrato
                    </h3>
                    <div className="space-y-0">
                      {hasContractInfo && (
                        <div className="flex justify-between py-2.5">
                          <span className="text-sm text-apple-gray-500 dark:text-apple-gray-400">Vence</span>
                          <span className="text-sm font-medium text-apple-gray-700 dark:text-apple-gray-300">
                            {player['Vencimiento contrato'] || '—'}
                            {player.monthsRemaining !== null && (
                              <span className="ml-1.5 text-xs font-normal text-apple-gray-400">({player.monthsRemaining}m)</span>
                            )}
                          </span>
                        </div>
                      )}
                      {hasMarketValue && (
                        <InfoRow label="Valor mercado" value={player.marketValueFormatted} />
                      )}
                    </div>
                  </div>
                )}
              </div>
              {/* Center: Scoring AFA */}
              <div className="space-y-4">
                <h3 className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 uppercase tracking-wider">
                  Scoring AFA
                </h3>
                <ScoreBar score={player.ggScore} size="lg" />
                {!posKey && (
                  <p className="text-xs text-apple-gray-400">Posición no reconocida para el cálculo.</p>
                )}
              </div>
              {/* Right: Key metrics */}
              <div>
                <h3 className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 uppercase tracking-wider mb-3">
                  Métricas Clave — {posKey || 'General'}
                </h3>
                <div className="space-y-0">
                  {displayMetrics.map(metric => (
                    <MetricRow key={metric} label={metric} value={String(player[metric] ?? '')} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* RADAR TAB */}
        {activeTab === 'Radar' && (
          <div className="animate-fade-in">
            <h3 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-5">
              Radar — {posKey || player['Posición']}
              <span className="ml-2 text-xs text-apple-gray-400 font-normal">vs promedio de posición</span>
            </h3>
            {!posKey ? (
              <EmptyState title="Posición no reconocida" description="No se puede generar el radar para esta posición." />
            ) : (
              <PlayerRadarChart
                player={player}
                allNormalized={normalized}
                allPlayers={allPlayers}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
