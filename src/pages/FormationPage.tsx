import { useState, useMemo, useRef, useEffect } from 'react'
import { useData } from '@/context/DataContext'
import DataSourceBadge from '@/components/ui/DataSourceBadge'
import type { EnrichedPlayer } from '@/types'

type FormationName = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2' | '5-3-2'
type Squad = 'mayor' | 'sub23' | 'sub20' | 'sub17' | 'sub15'

interface FieldSlot {
  id: string
  label: string
  xPct: number
  yPct: number
  posKey: string
}

const FORMATIONS: Record<FormationName, FieldSlot[]> = {
  '4-3-3': [
    { id: 'gk',  label: 'GK',  xPct: 50, yPct: 87, posKey: 'Arquero' },
    { id: 'rb',  label: 'LD',  xPct: 80, yPct: 70, posKey: 'Lateral' },
    { id: 'cb1', label: 'DC',  xPct: 62, yPct: 73, posKey: 'Defensor Central' },
    { id: 'cb2', label: 'DC',  xPct: 38, yPct: 73, posKey: 'Defensor Central' },
    { id: 'lb',  label: 'LI',  xPct: 20, yPct: 70, posKey: 'Lateral' },
    { id: 'cm1', label: 'MC',  xPct: 68, yPct: 50, posKey: 'Volante central' },
    { id: 'cm2', label: 'MC',  xPct: 50, yPct: 47, posKey: 'Volante central' },
    { id: 'cm3', label: 'MC',  xPct: 32, yPct: 50, posKey: 'Volante central' },
    { id: 'rw',  label: 'EX',  xPct: 81, yPct: 25, posKey: 'Extremo' },
    { id: 'cf',  label: 'DC',  xPct: 50, yPct: 17, posKey: 'Delantero' },
    { id: 'lw',  label: 'EX',  xPct: 19, yPct: 25, posKey: 'Extremo' },
  ],
  '4-4-2': [
    { id: 'gk',  label: 'GK',  xPct: 50, yPct: 87, posKey: 'Arquero' },
    { id: 'rb',  label: 'LD',  xPct: 80, yPct: 70, posKey: 'Lateral' },
    { id: 'cb1', label: 'DC',  xPct: 62, yPct: 73, posKey: 'Defensor Central' },
    { id: 'cb2', label: 'DC',  xPct: 38, yPct: 73, posKey: 'Defensor Central' },
    { id: 'lb',  label: 'LI',  xPct: 20, yPct: 70, posKey: 'Lateral' },
    { id: 'rm',  label: 'EX',  xPct: 81, yPct: 49, posKey: 'Extremo' },
    { id: 'cm1', label: 'MC',  xPct: 62, yPct: 51, posKey: 'Volante central' },
    { id: 'cm2', label: 'MC',  xPct: 38, yPct: 51, posKey: 'Volante central' },
    { id: 'lm',  label: 'EX',  xPct: 19, yPct: 49, posKey: 'Extremo' },
    { id: 'cf1', label: 'DC',  xPct: 63, yPct: 22, posKey: 'Delantero' },
    { id: 'cf2', label: 'DC',  xPct: 37, yPct: 22, posKey: 'Delantero' },
  ],
  '4-2-3-1': [
    { id: 'gk',  label: 'GK',  xPct: 50, yPct: 87, posKey: 'Arquero' },
    { id: 'rb',  label: 'LD',  xPct: 80, yPct: 70, posKey: 'Lateral' },
    { id: 'cb1', label: 'DC',  xPct: 62, yPct: 73, posKey: 'Defensor Central' },
    { id: 'cb2', label: 'DC',  xPct: 38, yPct: 73, posKey: 'Defensor Central' },
    { id: 'lb',  label: 'LI',  xPct: 20, yPct: 70, posKey: 'Lateral' },
    { id: 'dm1', label: 'MCD', xPct: 62, yPct: 56, posKey: 'Volante central' },
    { id: 'dm2', label: 'MCD', xPct: 38, yPct: 56, posKey: 'Volante central' },
    { id: 'ram', label: 'MC',  xPct: 74, yPct: 36, posKey: 'Volante interno' },
    { id: 'cam', label: 'MC',  xPct: 50, yPct: 33, posKey: 'Volante interno' },
    { id: 'lam', label: 'MC',  xPct: 26, yPct: 36, posKey: 'Volante interno' },
    { id: 'cf',  label: 'DC',  xPct: 50, yPct: 15, posKey: 'Delantero' },
  ],
  '3-5-2': [
    { id: 'gk',  label: 'GK',  xPct: 50, yPct: 87, posKey: 'Arquero' },
    { id: 'cb1', label: 'DC',  xPct: 68, yPct: 72, posKey: 'Defensor Central' },
    { id: 'cb2', label: 'DC',  xPct: 50, yPct: 74, posKey: 'Defensor Central' },
    { id: 'cb3', label: 'DC',  xPct: 32, yPct: 72, posKey: 'Defensor Central' },
    { id: 'rm',  label: 'EX',  xPct: 87, yPct: 50, posKey: 'Extremo' },
    { id: 'cm1', label: 'MC',  xPct: 66, yPct: 50, posKey: 'Volante central' },
    { id: 'cm2', label: 'MC',  xPct: 50, yPct: 48, posKey: 'Volante central' },
    { id: 'cm3', label: 'MC',  xPct: 34, yPct: 50, posKey: 'Volante central' },
    { id: 'lm',  label: 'EX',  xPct: 13, yPct: 50, posKey: 'Extremo' },
    { id: 'cf1', label: 'DC',  xPct: 62, yPct: 22, posKey: 'Delantero' },
    { id: 'cf2', label: 'DC',  xPct: 38, yPct: 22, posKey: 'Delantero' },
  ],
  '5-3-2': [
    { id: 'gk',  label: 'GK',  xPct: 50, yPct: 87, posKey: 'Arquero' },
    { id: 'rb',  label: 'LD',  xPct: 84, yPct: 68, posKey: 'Lateral' },
    { id: 'cb1', label: 'DC',  xPct: 67, yPct: 73, posKey: 'Defensor Central' },
    { id: 'cb2', label: 'DC',  xPct: 50, yPct: 75, posKey: 'Defensor Central' },
    { id: 'cb3', label: 'DC',  xPct: 33, yPct: 73, posKey: 'Defensor Central' },
    { id: 'lb',  label: 'LI',  xPct: 16, yPct: 68, posKey: 'Lateral' },
    { id: 'cm1', label: 'MC',  xPct: 65, yPct: 50, posKey: 'Volante central' },
    { id: 'cm2', label: 'MC',  xPct: 50, yPct: 48, posKey: 'Volante central' },
    { id: 'cm3', label: 'MC',  xPct: 35, yPct: 50, posKey: 'Volante central' },
    { id: 'cf1', label: 'DC',  xPct: 63, yPct: 22, posKey: 'Delantero' },
    { id: 'cf2', label: 'DC',  xPct: 37, yPct: 22, posKey: 'Delantero' },
  ],
}

const SQUAD_LABELS: Record<Squad, string> = {
  mayor: 'Mayor', sub23: 'SUB-23', sub20: 'SUB-20', sub17: 'SUB-17', sub15: 'SUB-15',
}

export default function FormationPage() {
  const data = useData()
  const [formation, setFormation] = useState<FormationName>('4-3-3')
  const [squad, setSquad] = useState<Squad>('mayor')
  const [lineup, setLineup] = useState<Record<string, string>>({})
  const [activeSlot, setActiveSlot] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const slots = FORMATIONS[formation]
  const allPlayers: EnrichedPlayer[] = data[squad] ?? []

  // Close picker when clicking outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveSlot(null)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const activeSlotDef = activeSlot ? slots.find(s => s.id === activeSlot) : null
  const activeSlotPosKey = activeSlotDef?.posKey ?? ''

  // Players sorted: matching position first, then others; all by ggScore desc
  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase()
    const pool = q
      ? allPlayers.filter(p =>
          p.Jugador.toLowerCase().includes(q) ||
          (p['Posición'] ?? '').toLowerCase().includes(q) ||
          (p.Equipo ?? '').toLowerCase().includes(q)
        )
      : allPlayers

    const withPos = pool
      .filter(p => (p['Posición'] ?? '') === activeSlotPosKey)
      .sort((a, b) => (b.ggScore ?? 0) - (a.ggScore ?? 0))

    const withoutPos = pool
      .filter(p => (p['Posición'] ?? '') !== activeSlotPosKey)
      .sort((a, b) => (b.ggScore ?? 0) - (a.ggScore ?? 0))

    return [...withPos, ...withoutPos].slice(0, 20)
  }, [allPlayers, search, activeSlotPosKey])

  const assignedNames = new Set(Object.values(lineup).filter(Boolean))

  function getPlayer(slotId: string): EnrichedPlayer | undefined {
    const name = lineup[slotId]
    return name ? allPlayers.find(p => p.Jugador === name) : undefined
  }

  function selectPlayer(player: EnrichedPlayer) {
    if (!activeSlot) return
    setLineup(prev => ({ ...prev, [activeSlot]: player.Jugador }))
    setActiveSlot(null)
    setSearch('')
  }

  function removePlayer(slotId: string) {
    setLineup(prev => { const n = { ...prev }; delete n[slotId]; return n })
  }

  const filledCount = Object.keys(lineup).length

  const avgScore = useMemo(() => {
    const scores = slots
      .map(s => getPlayer(s.id)?.ggScore)
      .filter((s): s is number => s !== null && s !== undefined)
    return scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineup, slots, allPlayers])

  if (data.loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-brand-blue border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div ref={containerRef} className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-apple-gray-900 dark:text-white tracking-tight">
              Armado de Equipo
            </h1>
            <DataSourceBadge />
          </div>
          <p className="text-sm text-apple-gray-500 mt-0.5">
            Hacé clic en una posición para ver recomendaciones
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Squad selector */}
          <div className="flex rounded-lg overflow-hidden border border-apple-gray-200 dark:border-apple-gray-700 text-xs">
            {(Object.keys(SQUAD_LABELS) as Squad[]).map(s => (
              <button
                key={s}
                onClick={() => { setSquad(s); setLineup({}); setActiveSlot(null) }}
                className={`px-2.5 py-1.5 font-medium transition-colors ${
                  squad === s
                    ? 'bg-brand-blue text-white'
                    : 'bg-white dark:bg-apple-gray-800 text-apple-gray-600 dark:text-apple-gray-400 hover:bg-apple-gray-50 dark:hover:bg-apple-gray-700'
                }`}
              >
                {SQUAD_LABELS[s]}
              </button>
            ))}
          </div>

          {/* Formation selector */}
          <select
            className="input-apple text-xs w-auto"
            value={formation}
            onChange={e => { setFormation(e.target.value as FormationName); setLineup({}); setActiveSlot(null) }}
          >
            {(Object.keys(FORMATIONS) as FormationName[]).map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>

          {filledCount > 0 && (
            <button
              onClick={() => { setLineup({}); setActiveSlot(null) }}
              className="px-3 py-1.5 text-xs font-medium text-apple-gray-600 dark:text-apple-gray-400 border border-apple-gray-200 dark:border-apple-gray-700 rounded-lg hover:bg-apple-gray-50 dark:hover:bg-apple-gray-800 transition-colors"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Main layout: field (left) + summary (right) */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* LEFT: Field + picker below */}
        <div className="flex-1 space-y-4">
          {/* Soccer Field */}
          <div className="flex justify-center lg:justify-start">
            <div
              className="relative rounded-2xl overflow-hidden shadow-xl"
              style={{ width: 'min(100%, 480px)', aspectRatio: '0.65', background: '#2d7a2d' }}
            >
              {/* Field markings SVG */}
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 100 154"
                preserveAspectRatio="none"
              >
                {[0,1,2,3,4,5,6,7].map(i => (
                  <rect key={i} x="0" y={i * 19.25} width="100" height="9.625" fill={i % 2 === 0 ? '#2d7a2d' : '#2a7228'} />
                ))}
                <rect x="3" y="3" width="94" height="148" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.6" />
                <line x1="3" y1="77" x2="97" y2="77" stroke="rgba(255,255,255,0.7)" strokeWidth="0.5" />
                <circle cx="50" cy="77" r="12" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.5" />
                <circle cx="50" cy="77" r="0.8" fill="rgba(255,255,255,0.7)" />
                <rect x="24" y="3" width="52" height="22" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.5" />
                <rect x="37" y="3" width="26" height="9" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.5" />
                <circle cx="50" cy="17.5" r="0.8" fill="rgba(255,255,255,0.7)" />
                <path d="M 36 25 A 12 12 0 0 1 64 25" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.5" />
                <rect x="41" y="1" width="18" height="3.5" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.6)" strokeWidth="0.5" />
                <rect x="24" y="129" width="52" height="22" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.5" />
                <rect x="37" y="142" width="26" height="9" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.5" />
                <circle cx="50" cy="136.5" r="0.8" fill="rgba(255,255,255,0.7)" />
                <path d="M 36 129 A 12 12 0 0 0 64 129" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.5" />
                <rect x="41" y="149.5" width="18" height="3.5" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.6)" strokeWidth="0.5" />
              </svg>

              {/* Player Slots */}
              {slots.map(slot => {
                const player = getPlayer(slot.id)
                const isActive = activeSlot === slot.id
                return (
                  <div
                    key={slot.id}
                    className="absolute"
                    style={{ left: `${slot.xPct}%`, top: `${slot.yPct}%`, transform: 'translate(-50%,-50%)', zIndex: isActive ? 20 : 10 }}
                  >
                    <button
                      onClick={() => { setActiveSlot(isActive ? null : slot.id); setSearch('') }}
                      className="group relative flex flex-col items-center gap-0.5 transition-transform hover:scale-110 active:scale-95"
                    >
                      <div className={`
                        w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-md transition-all
                        ${player ? 'bg-brand-blue border-white' : 'bg-black/30 border-white/70 hover:bg-black/45 hover:border-white'}
                        ${isActive ? 'ring-2 ring-yellow-300 ring-offset-1 ring-offset-transparent' : ''}
                      `}>
                        {player ? (
                          <span className="text-white font-black text-center px-0.5 leading-none" style={{ fontSize: '8px' }}>
                            {player.Jugador.split(' ').slice(-1)[0].slice(0, 8).toUpperCase()}
                          </span>
                        ) : (
                          <span className="text-white/90 font-bold leading-none" style={{ fontSize: '9px' }}>{slot.label}</span>
                        )}
                      </div>
                      {player && (
                        <div className="flex flex-col items-center -mt-0.5">
                          <span className="text-white font-semibold leading-none" style={{ fontSize: '8px', textShadow: '0 1px 3px rgba(0,0,0,0.9)', maxWidth: '58px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                            {player.Jugador.split(' ').slice(0, 2).join(' ')}
                          </span>
                          {player.ggScore !== null && (
                            <span className="text-yellow-300 font-bold leading-none" style={{ fontSize: '8px', textShadow: '0 1px 2px rgba(0,0,0,0.9)' }}>
                              {player.ggScore.toFixed(0)}
                            </span>
                          )}
                        </div>
                      )}
                      {player && (
                        <button
                          onClick={e => { e.stopPropagation(); removePlayer(slot.id) }}
                          className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow"
                          style={{ fontSize: '11px', lineHeight: 1 }}
                        >×</button>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Player Picker — appears BELOW the field when a slot is active */}
          {activeSlot && (
            <div className="card-apple shadow-xl p-4 space-y-3" style={{ maxWidth: '480px' }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300">
                    {activeSlotDef?.label} — <span className="text-brand-blue">{activeSlotPosKey}</span>
                  </p>
                  <p className="text-xs text-apple-gray-400">Sugerido primero por Scoring AFA</p>
                </div>
                <button
                  onClick={() => { setActiveSlot(null); setSearch('') }}
                  className="text-apple-gray-400 hover:text-apple-gray-700 dark:hover:text-white text-xl leading-none ml-2"
                >×</button>
              </div>
              <input
                autoFocus
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar jugador…"
                className="input-apple text-sm w-full"
              />
              <div className="max-h-60 overflow-y-auto divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {filteredPlayers.length === 0 ? (
                  <p className="text-sm text-apple-gray-400 text-center py-4">Sin resultados</p>
                ) : (
                  filteredPlayers.map((player, idx) => {
                    const taken = assignedNames.has(player.Jugador)
                    const isMatchingPos = (player['Posición'] ?? '') === activeSlotPosKey
                    const isRecommended = idx === 0 && isMatchingPos && !taken
                    return (
                      <button
                        key={player.Jugador}
                        onClick={() => !taken && selectPlayer(player)}
                        disabled={taken}
                        className={`w-full text-left px-3 py-2 transition-colors ${
                          taken ? 'opacity-35 cursor-not-allowed' : 'hover:bg-brand-blue/10 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-medium text-apple-gray-800 dark:text-white truncate leading-tight">
                                {player.Jugador}
                              </p>
                              {isRecommended && (
                                <span className="shrink-0 px-1.5 py-0.5 bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400 rounded text-2xs font-semibold leading-none">
                                  ★ Sugerido
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-apple-gray-400 truncate leading-tight mt-0.5">
                              {player['Posición']} · {player.Equipo}
                            </p>
                          </div>
                          {player.ggScore !== null && (
                            <span className={`text-sm font-bold shrink-0 ${
                              isMatchingPos ? 'text-brand-blue' : 'text-apple-gray-400'
                            }`}>
                              {player.ggScore.toFixed(0)}
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Lineup Summary */}
        <div className="w-full lg:w-72 shrink-0 card-apple p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300">
              {SQUAD_LABELS[squad]} — {formation}
            </h3>
            <span className="text-xs text-apple-gray-400">{filledCount}/{slots.length}</span>
          </div>

          {avgScore !== null && (
            <div className="p-2.5 rounded-lg bg-brand-blue/10 border border-brand-blue/20">
              <p className="text-2xs text-apple-gray-500 uppercase tracking-wider">Scoring AFA prom.</p>
              <p className="text-2xl font-bold text-brand-blue leading-tight">{avgScore.toFixed(1)}</p>
            </div>
          )}

          <div className="space-y-1 max-h-[500px] overflow-y-auto">
            {slots.map(slot => {
              const player = getPlayer(slot.id)
              return (
                <div
                  key={slot.id}
                  onClick={() => { setActiveSlot(activeSlot === slot.id ? null : slot.id); setSearch('') }}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                    activeSlot === slot.id
                      ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-300/40'
                      : player
                        ? 'bg-apple-gray-50 dark:bg-apple-gray-800/50 hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800'
                        : 'hover:bg-apple-gray-50 dark:hover:bg-apple-gray-800/30'
                  }`}
                >
                  <div className="w-6 h-6 rounded-full bg-brand-blue/15 flex items-center justify-center shrink-0">
                    <span className="text-brand-blue font-bold leading-none" style={{ fontSize: '7px' }}>{slot.label}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    {player ? (
                      <>
                        <p className="text-xs font-medium text-apple-gray-800 dark:text-white truncate leading-tight">{player.Jugador}</p>
                        <p className="text-2xs text-apple-gray-400 truncate leading-none mt-0.5">{player.Equipo}</p>
                      </>
                    ) : (
                      <p className="text-xs text-apple-gray-400 italic">Sin asignar</p>
                    )}
                  </div>
                  {player?.ggScore !== null && player?.ggScore !== undefined && (
                    <span className="text-xs font-bold text-brand-blue shrink-0">{player.ggScore.toFixed(0)}</span>
                  )}
                  {player && (
                    <button
                      onClick={e => { e.stopPropagation(); removePlayer(slot.id) }}
                      className="text-apple-gray-300 hover:text-red-400 transition-colors shrink-0 text-sm leading-none"
                    >×</button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
