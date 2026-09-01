import { useState, useMemo } from 'react'
import type { FilterState, EnrichedPlayer } from '@/types'
import { POSITION_MAP } from '@/constants/scoring'
import { useTheme } from '@/context/ThemeContext'

interface FilterSidebarProps {
  players: EnrichedPlayer[]
  filters: FilterState
  onChange: (filters: FilterState) => void
  onReset: () => void
  hideFinancialFilters?: boolean
}

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-apple-gray-200/50 dark:border-apple-gray-800/50 last:border-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between py-3.5 text-sm font-medium text-apple-gray-700 dark:text-apple-gray-300 hover:text-apple-gray-900 dark:hover:text-white transition-colors duration-150"
      >
        {title}
        <svg
          className={`w-4 h-4 text-apple-gray-400 transition-transform duration-200 ease-apple ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div
        className={`overflow-hidden transition-all duration-200 ease-apple ${
          open ? 'max-h-96 opacity-100 pb-4' : 'max-h-0 opacity-0'
        }`}
      >
        {children}
      </div>
    </div>
  )
}

function SliderInput({ label, value, min, max, step = 1, onChange, formatFn }: {
  label: string; value: number; min: number; max: number; step?: number
  onChange: (v: number) => void; formatFn?: (v: number) => string
}) {
  const { theme } = useTheme()
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const display = formatFn ? formatFn(value) : String(value)
  const trackBg = theme === 'dark' ? '#374151' : '#E5E7EB'
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs">
        <span className="text-apple-gray-500 dark:text-apple-gray-400">{label}</span>
        <span className="font-medium text-apple-gray-700 dark:text-apple-gray-200 tabular-nums">{display}</span>
      </div>
      <div className="relative">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, #003DA5 0%, #003DA5 ${pct}%, ${trackBg} ${pct}%, ${trackBg} 100%)`
          }}
        />
      </div>
    </div>
  )
}

function formatMV(v: number): string {
  if (v >= 1_000_000) return `€${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `€${Math.round(v / 1_000)}K`
  return v === 0 ? 'Todos' : `€${v}`
}

export default function FilterSidebar({ players, filters, onChange, onReset, hideFinancialFilters = false }: FilterSidebarProps) {
  const update = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    onChange({ ...filters, [key]: value })
  }

  const toggleArrayItem = (key: 'positions' | 'leagues', item: string) => {
    const current = filters[key]
    const next = current.includes(item) ? current.filter(x => x !== item) : [...current, item]
    onChange({ ...filters, [key]: next })
  }

  const { leagues, positions, maxMinutes, maxMarketValue, minAge, maxAge, hasMarketData, hasContractData } = useMemo(() => {
    const leagueSet = new Set<string>()
    const posSet = new Set<string>()
    let maxMin = 0
    let maxMV = 0
    let minA = 99
    let maxA = 0
    let hasMV = false
    let hasContr = false

    for (const p of players) {
      if (p.Liga) leagueSet.add(p.Liga)
      const posKey = POSITION_MAP[(p['Posición'] ?? '').trim()]
      if (posKey) posSet.add(posKey)
      if (p.minutesPlayed > maxMin) maxMin = p.minutesPlayed
      if (p.marketValueRaw > 0) { hasMV = true; if (p.marketValueRaw > maxMV) maxMV = p.marketValueRaw }
      if (p.ageNum > 0 && p.ageNum < minA) minA = p.ageNum
      if (p.ageNum > maxA) maxA = p.ageNum
      if (p.monthsRemaining !== null) hasContr = true
    }

    const mvCeil = Math.ceil(maxMV / 1_000_000) * 1_000_000

    return {
      leagues: [...leagueSet].sort(),
      positions: [...posSet].sort(),
      maxMinutes: Math.ceil(maxMin / 100) * 100,
      maxMarketValue: mvCeil || 50_000_000,
      minAge: minA === 99 ? 15 : minA,
      maxAge: maxA || 45,
      hasMarketData: hasMV,
      hasContractData: hasContr,
    }
  }, [players])

  const activeFiltersCount = [
    filters.search,
    filters.positions.length > 0,
    filters.leagues.length > 0,
    filters.teamSearch,
    filters.minAge > 0 && filters.minAge > minAge,
    filters.maxAge > 0 && filters.maxAge < maxAge,
    filters.minMinutes > 0,
    filters.minMarketValue > 0,
    filters.maxMarketValue > 0 && filters.maxMarketValue < maxMarketValue,
    filters.contractFrom,
    filters.contractTo,
  ].filter(Boolean).length

  const showFinancials = !hideFinancialFilters

  return (
    <aside className="w-60 flex-shrink-0">
      <div className="sticky top-[4rem] card-apple overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-apple-gray-200/50 dark:border-apple-gray-700/50 bg-apple-gray-50 dark:bg-apple-gray-800/50">
          <span className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 uppercase tracking-wider flex items-center gap-2">
            Filtros
            {activeFiltersCount > 0 && (
              <span className="px-1.5 py-0.5 bg-brand-blue text-white rounded-full text-2xs font-bold">
                {activeFiltersCount}
              </span>
            )}
          </span>
          {activeFiltersCount > 0 && (
            <button
              onClick={onReset}
              className="text-xs font-medium text-brand-blue hover:text-blue-400 transition-colors"
            >
              Limpiar
            </button>
          )}
        </div>

        <div className="px-4 divide-y divide-apple-gray-200/50 dark:divide-apple-gray-800/50">
          {/* Position */}
          <Section title="Posición">
            <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin pr-1">
              {positions.map(pos => (
                <label key={pos} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={filters.positions.includes(pos)}
                    onChange={() => toggleArrayItem('positions', pos)}
                    className="w-4 h-4 rounded border-apple-gray-300 dark:border-apple-gray-600 text-brand-blue focus:ring-brand-blue"
                  />
                  <span className="text-sm text-apple-gray-700 dark:text-apple-gray-300 truncate group-hover:text-apple-gray-900 dark:group-hover:text-white transition-colors">
                    {pos}
                  </span>
                </label>
              ))}
            </div>
          </Section>

          {/* Liga (only if data has leagues) */}
          {leagues.length > 0 && (
            <Section title="Liga">
              <div className="space-y-2 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                {leagues.map(lg => (
                  <label key={lg} className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={filters.leagues.includes(lg)}
                      onChange={() => toggleArrayItem('leagues', lg)}
                      className="w-4 h-4 rounded border-apple-gray-300 dark:border-apple-gray-600 text-brand-blue focus:ring-brand-blue"
                    />
                    <span className="text-xs text-apple-gray-700 dark:text-apple-gray-300 truncate group-hover:text-apple-gray-900 dark:group-hover:text-white transition-colors" title={lg}>
                      {lg}
                    </span>
                  </label>
                ))}
              </div>
            </Section>
          )}

          {/* Equipo search */}
          <Section title="Equipo" defaultOpen={false}>
            <input
              type="text"
              placeholder="Buscar equipo..."
              value={filters.teamSearch}
              onChange={e => update('teamSearch', e.target.value)}
              className="input-apple text-sm"
            />
          </Section>

          {/* Edad */}
          <Section title="Edad" defaultOpen={false}>
            <div className="space-y-4">
              <SliderInput
                label="Mínima"
                value={filters.minAge || minAge}
                min={minAge}
                max={maxAge}
                step={1}
                onChange={v => update('minAge', v)}
                formatFn={v => v === minAge ? 'Sin mín' : `${v} años`}
              />
              <SliderInput
                label="Máxima"
                value={filters.maxAge || maxAge}
                min={minAge}
                max={maxAge}
                step={1}
                onChange={v => update('maxAge', v)}
                formatFn={v => v === maxAge ? 'Sin máx' : `${v} años`}
              />
            </div>
          </Section>

          {/* Minutos jugados */}
          <Section title="Minutos mín." defaultOpen={false}>
            <SliderInput
              label="Mínimo"
              value={filters.minMinutes}
              min={0}
              max={maxMinutes || 3000}
              step={90}
              onChange={v => update('minMinutes', v)}
              formatFn={v => v === 0 ? 'Todos' : `${v} min`}
            />
          </Section>

          {/* Valor de mercado (only if players have market value data) */}
          {showFinancials && hasMarketData && (
            <Section title="Valor mercado" defaultOpen={false}>
              <div className="space-y-4">
                <SliderInput
                  label="Mínimo"
                  value={filters.minMarketValue}
                  min={0}
                  max={maxMarketValue}
                  step={250_000}
                  onChange={v => update('minMarketValue', v)}
                  formatFn={formatMV}
                />
                <SliderInput
                  label="Máximo"
                  value={filters.maxMarketValue || maxMarketValue}
                  min={0}
                  max={maxMarketValue}
                  step={250_000}
                  onChange={v => update('maxMarketValue', v)}
                  formatFn={v => v === 0 || v >= maxMarketValue ? 'Sin máx' : formatMV(v)}
                />
              </div>
            </Section>
          )}

          {/* Fin de contrato (only if players have contract data) */}
          {showFinancials && hasContractData && (
            <Section title="Fin contrato" defaultOpen={false}>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-apple-gray-500 dark:text-apple-gray-400 block mb-1.5">Desde</label>
                  <input
                    type="date"
                    value={filters.contractFrom}
                    onChange={e => update('contractFrom', e.target.value)}
                    className="input-apple text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs text-apple-gray-500 dark:text-apple-gray-400 block mb-1.5">Hasta</label>
                  <input
                    type="date"
                    value={filters.contractTo}
                    onChange={e => update('contractTo', e.target.value)}
                    className="input-apple text-xs"
                  />
                </div>
              </div>
            </Section>
          )}
        </div>
      </div>
    </aside>
  )
}
