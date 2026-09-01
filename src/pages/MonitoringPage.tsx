import { useState, useMemo } from 'react'
import { useData } from '@/context/DataContext'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import EmptyState from '@/components/ui/EmptyState'
import DataSourceBadge from '@/components/ui/DataSourceBadge'
import type { MonitoringPlayer } from '@/types'

function FilterSection({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-apple-gray-200/50 dark:border-apple-gray-800/50 last:border-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between py-3.5 text-sm font-medium text-apple-gray-700 dark:text-apple-gray-300 hover:text-apple-gray-900 dark:hover:text-white transition-colors"
      >
        {title}
        <svg className={`w-4 h-4 text-apple-gray-400 transition-transform duration-200 ease-apple ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div className={`overflow-hidden transition-all duration-200 ease-apple ${open ? 'max-h-96 opacity-100 pb-4' : 'max-h-0 opacity-0'}`}>
        {children}
      </div>
    </div>
  )
}

/** Descendencia mode: shows ONLY players whose first nationality is NOT Argentine
 *  but who hold an Argentine passport or have Argentine as 2nd nationality.
 *  Argentine players are excluded entirely.
 */
function isDescendencia(p: MonitoringPlayer): boolean {
  const nat = (p.Nacionalidad ?? '').toLowerCase()
  // Exclude players whose primary nationality is Argentine
  if (nat.includes('argentina')) return false
  // Include non-Argentines who have Argentine passport / 2nd nationality
  const pasaporte = (p.Pasaporte ?? '').toLowerCase()
  return pasaporte.includes('argentina') || pasaporte.includes('arg')
}

export default function MonitoringPage() {
  const { monitoring, loading, error } = useData()
  const [search, setSearch] = useState('')
  const [posFilters, setPosFilters] = useState<string[]>([])
  const [ligaFilters, setLigaFilters] = useState<string[]>([])
  const [clubSearch, setClubSearch] = useState('')
  const [rolFilter, setRolFilter] = useState('')
  const [descendenciaMode, setDescendenciaMode] = useState(false)

  const { positions, ligas, roles } = useMemo(() => {
    const posSet = new Set<string>()
    const ligaSet = new Set<string>()
    const rolSet = new Set<string>()
    monitoring.forEach(p => {
      if (p['Posición']) posSet.add(p['Posición'])
      if (p.Liga) ligaSet.add(p.Liga)
      if (p.Rol) rolSet.add(p.Rol)
    })
    return { positions: [...posSet].sort(), ligas: [...ligaSet].sort(), roles: [...rolSet].sort() }
  }, [monitoring])

  const toggleFilter = (arr: string[], setArr: (v: string[]) => void, item: string) => {
    setArr(arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item])
  }

  const filtered = useMemo(() => {
    return monitoring.filter(p => {
      // Descendencia mode: only Argentine players or those with Argentine passport
      if (descendenciaMode && !isDescendencia(p)) return false

      if (search) {
        const s = search.toLowerCase()
        if (
          !p.Jugador.toLowerCase().includes(s) &&
          !p['Nombre jugador'].toLowerCase().includes(s) &&
          !(p.Club?.toLowerCase().includes(s))
        ) return false
      }
      if (posFilters.length > 0 && !posFilters.includes(p['Posición'])) return false
      if (ligaFilters.length > 0 && !ligaFilters.includes(p.Liga)) return false
      if (clubSearch && !p.Club?.toLowerCase().includes(clubSearch.toLowerCase())) return false
      if (rolFilter && p.Rol !== rolFilter) return false
      return true
    })
  }, [monitoring, search, posFilters, ligaFilters, clubSearch, rolFilter, descendenciaMode])

  const activeFilters = posFilters.length + ligaFilters.length + (clubSearch ? 1 : 0) + (rolFilter ? 1 : 0) + (descendenciaMode ? 1 : 0)
  const resetFilters = () => { setPosFilters([]); setLigaFilters([]); setClubSearch(''); setRolFilter(''); setDescendenciaMode(false) }

  if (loading) return <LoadingSpinner fullScreen message="Cargando jugadores en seguimiento..." />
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
              Jugadores en Seguimiento
            </h1>
            <DataSourceBadge />
          </div>
          <p className="text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-0.5">
            {filtered.length.toLocaleString('es')} de {monitoring.length.toLocaleString('es')} jugadores monitoreados
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Descendencia toggle */}
          <button
            onClick={() => setDescendenciaMode(m => !m)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border transition-all ${
              descendenciaMode
                ? 'bg-brand-blue text-white border-brand-blue shadow-md'
                : 'bg-white dark:bg-apple-gray-800 text-apple-gray-600 dark:text-apple-gray-300 border-apple-gray-200 dark:border-apple-gray-700 hover:border-brand-blue hover:text-brand-blue'
            }`}
            title="Muestra argentinos y jugadores con pasaporte/2° nacionalidad argentina"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
            </svg>
            Descendencia
            {descendenciaMode && (
              <span className="ml-1 px-1.5 py-0.5 bg-white/20 rounded text-xs font-bold">
                {filtered.length}
              </span>
            )}
          </button>

          {/* Search */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-apple-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Buscar jugador..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-apple pl-9 pr-4 w-56"
            />
          </div>
        </div>
      </div>

      {/* Descendencia mode banner */}
      {descendenciaMode && (
        <div className="mb-4 px-4 py-2.5 bg-brand-blue/10 border border-brand-blue/20 rounded-lg flex items-center gap-2 text-sm text-brand-blue dark:text-blue-400">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Jugadores no argentinos con pasaporte o 2° nacionalidad argentina
        </div>
      )}

      <div className="flex gap-6">
        {/* Sidebar */}
        <aside className="w-60 flex-shrink-0">
          <div className="sticky top-[4rem] card-apple overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-apple-gray-200/50 dark:border-apple-gray-700/50 bg-apple-gray-50 dark:bg-apple-gray-800/50">
              <span className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 uppercase tracking-wider flex items-center gap-2">
                Filtros
                {activeFilters > 0 && (
                  <span className="px-1.5 py-0.5 bg-brand-blue text-white rounded-full text-2xs font-bold">{activeFilters}</span>
                )}
              </span>
              {activeFilters > 0 && (
                <button onClick={resetFilters} className="text-xs font-medium text-brand-blue hover:text-blue-400 transition-colors">
                  Limpiar
                </button>
              )}
            </div>
            <div className="px-4 divide-y divide-apple-gray-200/50 dark:divide-apple-gray-800/50">
              {/* Descendencia toggle in sidebar */}
              <div className="py-3.5">
                <label className="flex items-center gap-2.5 cursor-pointer group">
                  <button
                    role="switch"
                    aria-checked={descendenciaMode}
                    onClick={() => setDescendenciaMode(m => !m)}
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 ${
                      descendenciaMode ? 'bg-brand-blue' : 'bg-apple-gray-200 dark:bg-apple-gray-700'
                    }`}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${descendenciaMode ? 'translate-x-4' : 'translate-x-0'}`} />
                  </button>
                  <span className="text-sm font-medium text-apple-gray-700 dark:text-apple-gray-300 group-hover:text-apple-gray-900 dark:group-hover:text-white transition-colors">
                    Descendencia
                  </span>
                </label>
                {descendenciaMode && (
                  <p className="mt-1 text-2xs text-apple-gray-400 leading-tight pl-11">
                    No argentinos con pasaporte ARG
                  </p>
                )}
              </div>
              <FilterSection title="Posición">
                <div className="space-y-2 max-h-40 overflow-y-auto scrollbar-thin pr-1">
                  {positions.map(pos => (
                    <label key={pos} className="flex items-center gap-2.5 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={posFilters.includes(pos)}
                        onChange={() => toggleFilter(posFilters, setPosFilters, pos)}
                        className="w-4 h-4 rounded border-apple-gray-300 dark:border-apple-gray-600 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-sm text-apple-gray-700 dark:text-apple-gray-300 group-hover:text-apple-gray-900 dark:group-hover:text-white transition-colors">{pos}</span>
                    </label>
                  ))}
                </div>
              </FilterSection>
              <FilterSection title="Liga">
                <div className="space-y-2 max-h-40 overflow-y-auto scrollbar-thin pr-1">
                  {ligas.map(lg => (
                    <label key={lg} className="flex items-center gap-2.5 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={ligaFilters.includes(lg)}
                        onChange={() => toggleFilter(ligaFilters, setLigaFilters, lg)}
                        className="w-4 h-4 rounded border-apple-gray-300 dark:border-apple-gray-600 text-brand-blue focus:ring-brand-blue"
                      />
                      <span className="text-xs text-apple-gray-700 dark:text-apple-gray-300 truncate group-hover:text-apple-gray-900 dark:group-hover:text-white transition-colors" title={lg}>{lg}</span>
                    </label>
                  ))}
                </div>
              </FilterSection>
              <FilterSection title="Club" defaultOpen={false}>
                <input
                  type="text"
                  placeholder="Buscar club..."
                  value={clubSearch}
                  onChange={e => setClubSearch(e.target.value)}
                  className="input-apple text-sm"
                />
              </FilterSection>
              <FilterSection title="Rol" defaultOpen={false}>
                <select
                  value={rolFilter}
                  onChange={e => setRolFilter(e.target.value)}
                  className="input-apple text-sm"
                >
                  <option value="">Todos</option>
                  {roles.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </FilterSection>
            </div>
          </div>
        </aside>

        {/* Table */}
        <div className="flex-1 min-w-0">
          {filtered.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="card-apple overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-apple-gray-200/50 dark:border-apple-gray-700/50 bg-apple-gray-50/80 dark:bg-apple-gray-800/50">
                      {['Jugador', 'Club', 'Liga', 'Posición', 'Rol', 'Edad', 'Repre', 'Ficha'].map(col => (
                        <th key={col} className="px-4 py-3 text-left text-2xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 uppercase tracking-wider">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800/50">
                    {filtered.map((player: MonitoringPlayer, idx) => {
                      const isArgentine = (player.Nacionalidad ?? '').toLowerCase().includes('argentina')
                      const hasPassport = (player.Pasaporte ?? '').toLowerCase().includes('arg')
                      return (
                        <tr key={idx} className="hover:bg-brand-blue/5 dark:hover:bg-brand-blue/10 transition-colors duration-150">
                          <td className="px-4 py-3.5">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-apple-gray-800 dark:text-white">{player['Nombre jugador'] || player.Jugador}</p>
                                {player.source === 'sub23_mayor' && (
                                  <span className="shrink-0 px-1.5 py-0.5 bg-brand-blue/10 text-brand-blue rounded text-2xs font-semibold">SUB-23</span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <p className="text-xs text-apple-gray-500 dark:text-apple-gray-500">{player.Nacionalidad || '—'}</p>
                                {!isArgentine && hasPassport && (
                                  <span className="px-1 py-0.5 bg-sky-100 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400 rounded text-2xs font-medium">
                                    🇦🇷 Pasaporte
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-apple-gray-600 dark:text-apple-gray-400 text-xs">{player.Club || '—'}</td>
                          <td className="px-4 py-3.5 text-apple-gray-500 dark:text-apple-gray-400 text-xs">{player.Liga || '—'}</td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex px-2 py-0.5 bg-apple-gray-100 dark:bg-apple-gray-700 rounded text-xs text-apple-gray-600 dark:text-apple-gray-300">
                              {player['Posición'] || '—'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-apple-gray-500 dark:text-apple-gray-500 text-xs">{player.Rol || '—'}</td>
                          <td className="px-4 py-3.5 text-center text-apple-gray-700 dark:text-apple-gray-300 tabular-nums">{player.Edad || '—'}</td>
                          <td className="px-4 py-3.5 text-xs text-apple-gray-500 dark:text-apple-gray-500">{player.Repre || '—'}</td>
                          <td className="px-4 py-3.5">
                            {player['Ficha técnica'] && player['Ficha técnica'] !== '-' ? (
                              <a
                                href={player['Ficha técnica']}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-brand-blue hover:text-blue-400 text-xs font-medium transition-colors"
                              >
                                Transfermarkt
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                              </a>
                            ) : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
