import { useState, useMemo } from 'react'
import { useData } from '@/context/DataContext'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import ComparisonView from '@/components/comparison/ComparisonView'
import { exportComparisonToPdf } from '@/utils/pdfExport'
import DataSourceBadge from '@/components/ui/DataSourceBadge'
import type { EnrichedPlayer } from '@/types'

const PLAYER_COLORS = ['#003DA5', '#C9A84C', '#6B7280']

interface PlayerSearchProps {
  players: EnrichedPlayer[]
  selected: EnrichedPlayer | null
  onSelect: (p: EnrichedPlayer | null) => void
  color: string
  label: string
}

function PlayerSearch({ players, selected, onSelect, color, label }: PlayerSearchProps) {
  const [posFilter, setPosFilter] = useState('')
  const [teamFilter, setTeamFilter] = useState('')
  const [nameFilter, setNameFilter] = useState('')

  const positions = useMemo(() => {
    const set = new Set<string>()
    players.forEach(p => { if (p['Posición']) set.add(p['Posición']) })
    return [...set].sort()
  }, [players])

  const teams = useMemo(() => {
    const set = new Set<string>()
    players
      .filter(p => !posFilter || p['Posición'] === posFilter)
      .forEach(p => { if (p.Equipo) set.add(p.Equipo) })
    return [...set].sort()
  }, [players, posFilter])

  const filteredPlayers = useMemo(() => {
    return players.filter(p => {
      if (posFilter && p['Posición'] !== posFilter) return false
      if (teamFilter && p.Equipo !== teamFilter) return false
      if (nameFilter && !p.Jugador.toLowerCase().includes(nameFilter.toLowerCase())) return false
      return true
    }).sort((a, b) => (b.ggScore ?? 0) - (a.ggScore ?? 0))
  }, [players, posFilter, teamFilter, nameFilter])

  if (selected) {
    return (
      <div
        className="flex items-center justify-between p-4 rounded-apple-lg border-2 bg-white dark:bg-apple-gray-800 shadow-apple dark:shadow-apple-dark"
        style={{ borderColor: color + '60' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ backgroundColor: color }}
          >
            {selected.Jugador.split(' ').map(w => w[0]).slice(0, 2).join('')}
          </div>
          <div>
            <p className="font-semibold text-apple-gray-800 dark:text-white text-sm">{selected.Jugador}</p>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400">{selected.Equipo} · {selected['Posición']}</p>
          </div>
        </div>
        <button
          onClick={() => onSelect(null)}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-apple-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-semibold uppercase tracking-wider" style={{ color }}>{label}</label>
      <select
        value={posFilter}
        onChange={e => { setPosFilter(e.target.value); setTeamFilter(''); setNameFilter('') }}
        className="input-apple text-sm"
      >
        <option value="">1. Todas las posiciones</option>
        {positions.map(p => <option key={p} value={p}>{p}</option>)}
      </select>
      <select
        value={teamFilter}
        onChange={e => { setTeamFilter(e.target.value); setNameFilter('') }}
        className="input-apple text-sm"
      >
        <option value="">2. Todos los equipos</option>
        {teams.map(t => <option key={t} value={t}>{t}</option>)}
      </select>
      <input
        type="text"
        placeholder="Buscar jugador..."
        value={nameFilter}
        onChange={e => setNameFilter(e.target.value)}
        className="input-apple text-sm"
      />
      {(posFilter || teamFilter || nameFilter) && (
        <select
          value=""
          onChange={e => {
            const player = filteredPlayers.find(p => p.Jugador === e.target.value)
            if (player) onSelect(player)
          }}
          className="w-full px-3.5 py-3 text-sm bg-white dark:bg-apple-gray-800 border-2 rounded-apple-lg font-medium dark:text-white transition-all focus:outline-none"
          style={{ borderColor: color }}
        >
          <option value="">Seleccionar ({filteredPlayers.length} encontrados)</option>
          {filteredPlayers.slice(0, 60).map((p, i) => (
            <option key={`${p.Jugador}-${i}`} value={p.Jugador}>
              {p.Jugador} ({p.ggScore?.toFixed(1) ?? '—'}) — {p.Equipo}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

export default function ComparisonPage() {
  const { mayor, sub23, sub20, sub17, sub15, normalized, loading } = useData()
  const allPlayers = useMemo(() => [...mayor, ...sub23, ...sub20, ...sub17, ...sub15], [mayor, sub23, sub20, sub17, sub15])

  const [playerA, setPlayerA] = useState<EnrichedPlayer | null>(null)
  const [playerB, setPlayerB] = useState<EnrichedPlayer | null>(null)
  const [playerC, setPlayerC] = useState<EnrichedPlayer | null>(null)
  const [showC, setShowC] = useState(false)
  const [exporting, setExporting] = useState(false)

  const activePlayers = [playerA, playerB, ...(showC && playerC ? [playerC] : [])].filter(Boolean) as EnrichedPlayer[]
  const canCompare = activePlayers.length >= 2

  const handleExport = async () => {
    setExporting(true)
    try {
      await exportComparisonToPdf(activePlayers.map(p => p.Jugador))
    } finally {
      setExporting(false)
    }
  }

  if (loading) return <LoadingSpinner fullScreen message="Cargando datos para comparación..." />

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-apple-gray-800 dark:text-white tracking-tight">
              Comparación de Jugadores
            </h1>
            <DataSourceBadge />
          </div>
          <p className="text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-0.5">
            Selecciona 2 o 3 jugadores para comparar
          </p>
        </div>
        {canCompare && (
          <button
            onClick={handleExport}
            disabled={exporting}
            className="btn-apple-primary disabled:opacity-50"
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
        )}
      </div>

      {/* Player selectors */}
      <div className="card-apple p-6 mb-6">
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex-1 min-w-[240px]">
            <PlayerSearch
              players={allPlayers}
              selected={playerA}
              onSelect={setPlayerA}
              color={PLAYER_COLORS[0]}
              label="Jugador A"
            />
          </div>
          <div className="flex-shrink-0 text-2xl font-bold text-apple-gray-300 dark:text-apple-gray-600 pt-8">VS</div>
          <div className="flex-1 min-w-[240px]">
            <PlayerSearch
              players={allPlayers}
              selected={playerB}
              onSelect={setPlayerB}
              color={PLAYER_COLORS[1]}
              label="Jugador B"
            />
          </div>
          {showC && (
            <>
              <div className="flex-shrink-0 text-2xl font-bold text-apple-gray-300 dark:text-apple-gray-600 pt-8">VS</div>
              <div className="flex-1 min-w-[240px]">
                <PlayerSearch
                  players={allPlayers}
                  selected={playerC}
                  onSelect={setPlayerC}
                  color={PLAYER_COLORS[2]}
                  label="Jugador C"
                />
              </div>
            </>
          )}
          <div className="flex flex-col gap-2 pt-8">
            {!showC && (
              <button
                onClick={() => setShowC(true)}
                className="btn-apple-secondary text-brand-blue border border-brand-blue hover:bg-brand-blue/10"
              >
                + 3er jugador
              </button>
            )}
            {showC && !playerC && (
              <button
                onClick={() => { setShowC(false); setPlayerC(null) }}
                className="text-sm text-apple-gray-400 hover:text-red-500 transition-colors"
              >
                Quitar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Comparison content */}
      {canCompare ? (
        <div id="comparison-content" className="animate-fade-in">
          <ComparisonView
            players={activePlayers}
            allNormalized={normalized}
            allPlayers={allPlayers}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
          <div className="w-20 h-20 bg-apple-gray-100 dark:bg-apple-gray-800 rounded-2xl flex items-center justify-center mb-5 shadow-apple dark:shadow-apple-dark">
            <svg className="w-10 h-10 text-apple-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-apple-gray-800 dark:text-white mb-1.5">
            Selecciona al menos 2 jugadores
          </h3>
          <p className="text-sm text-apple-gray-500 dark:text-apple-gray-400 max-w-sm leading-relaxed">
            Busca y selecciona jugadores usando los filtros de posición, equipo o nombre.
          </p>
        </div>
      )}
    </div>
  )
}
