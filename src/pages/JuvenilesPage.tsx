import { useState, useMemo, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useData } from '@/context/DataContext'
import FilterSidebar from '@/components/filters/FilterSidebar'
import PlayerTable from '@/components/players/PlayerTable'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import EmptyState from '@/components/ui/EmptyState'
import { POSITION_MAP } from '@/constants/scoring'
import { exportTableToPdf } from '@/utils/pdfExport'
import DataSourceBadge from '@/components/ui/DataSourceBadge'
import type { FilterState, EnrichedPlayer } from '@/types'

type Category = 'sub23' | 'sub20' | 'sub17' | 'sub15'

const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'sub23', label: 'SUB-23' },
  { id: 'sub20', label: 'SUB-20' },
  { id: 'sub17', label: 'SUB-17' },
  { id: 'sub15', label: 'SUB-15' },
]

const DEFAULT_FILTERS: FilterState = {
  search: '',
  positions: [],
  leagues: [],
  teamSearch: '',
  minMinutes: 0,
  maxMinutes: 0,
  minMarketValue: 0,
  maxMarketValue: 0,
  minAge: 0,
  maxAge: 0,
  contractFrom: '',
  contractTo: '',
}

function applyFilters(players: EnrichedPlayer[], filters: FilterState): EnrichedPlayer[] {
  return players.filter(p => {
    if (filters.search && !p.Jugador.toLowerCase().includes(filters.search.toLowerCase())) return false
    if (filters.positions.length > 0) {
      const posKey = POSITION_MAP[(p['Posición'] ?? '').trim()] ?? ''
      if (!filters.positions.includes(posKey)) return false
    }
    if (filters.teamSearch && !p.Equipo.toLowerCase().includes(filters.teamSearch.toLowerCase())) return false
    if (filters.minAge > 0 && p.ageNum < filters.minAge) return false
    if (filters.maxAge > 0 && p.ageNum > filters.maxAge) return false
    if (filters.minMinutes > 0 && p.minutesPlayed < filters.minMinutes) return false
    return true
  })
}

export default function JuvenilesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategory = (searchParams.get('cat') ?? 'sub23') as Category

  const { sub23, sub20, sub17, sub15, loading, error } = useData()
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)
  const [exporting, setExporting] = useState(false)

  const playerMap: Record<Category, EnrichedPlayer[]> = { sub23, sub20, sub17, sub15 }
  const currentPlayers = playerMap[activeCategory] ?? []
  const filtered = useMemo(() => applyFilters(currentPlayers, filters), [currentPlayers, filters])
  const handleReset = useCallback(() => setFilters(DEFAULT_FILTERS), [])

  const handleCategoryChange = (cat: Category) => {
    setSearchParams({ cat })
    setFilters(DEFAULT_FILTERS)
  }

  const handleExport = async () => {
    setExporting(true)
    try { await exportTableToPdf(activeCategory) } finally { setExporting(false) }
  }

  if (loading) return <LoadingSpinner fullScreen message="Cargando juveniles..." />
  if (error) return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-8">
      <EmptyState title="Error al cargar datos" description={error} icon="error" />
    </div>
  )

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-apple-gray-800 dark:text-white tracking-tight">
              Juveniles AFA
            </h1>
            <DataSourceBadge />
          </div>
          <p className="text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-0.5">
            {filtered.length.toLocaleString('es')} de {currentPlayers.length.toLocaleString('es')} jugadores · {CATEGORIES.find(c => c.id === activeCategory)?.label}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-apple-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Buscar jugador..."
              value={filters.search}
              onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
              className="input-apple pl-9 pr-4 w-56"
            />
          </div>
          <button
            onClick={handleExport}
            disabled={exporting || filtered.length === 0}
            className="btn-apple-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {exporting ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            )}
            Exportar PDF
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Category sidebar */}
        <div className="w-52 flex-shrink-0">
          <div className="sticky top-[4rem] space-y-2">
            <p className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 uppercase tracking-wider px-2 mb-3">
              Categoría
            </p>
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-apple text-sm font-medium transition-all duration-200 ${
                  activeCategory === cat.id
                    ? 'bg-brand-blue text-white shadow-apple'
                    : 'bg-white dark:bg-apple-gray-800 text-apple-gray-700 dark:text-apple-gray-300 hover:bg-apple-gray-50 dark:hover:bg-apple-gray-700/50 border border-apple-gray-200 dark:border-apple-gray-700'
                }`}
              >
                <span>{cat.label}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  activeCategory === cat.id
                    ? 'bg-white/20 text-white'
                    : 'bg-apple-gray-100 dark:bg-apple-gray-700 text-apple-gray-500 dark:text-apple-gray-400'
                }`}>
                  {playerMap[cat.id].length}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Filters + Table */}
        <div className="flex-1 min-w-0 flex gap-6">
          <FilterSidebar
            players={currentPlayers}
            filters={filters}
            onChange={setFilters}
            onReset={handleReset}
            hideFinancialFilters
          />
          <div className="flex-1 min-w-0">
            <PlayerTable players={filtered} source={activeCategory} />
          </div>
        </div>
      </div>
    </div>
  )
}
