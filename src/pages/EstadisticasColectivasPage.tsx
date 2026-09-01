import { useMemo } from 'react'
import { useFootballData } from '@/hooks/useFootballData'
import { getWorldCupStandings, getWorldCupFixtures, getArgentinaWorldCupStatistics, getWorldCupTopScorers } from '@/services/footballApiService'
import { ARGENTINA_TEAM_ID, WORLD_CUP_LOGO, WORLD_CUP_DATES } from '@/constants/football'
import PlayerPhoto from '@/components/football/PlayerPhoto'
import EmptyState from '@/components/ui/EmptyState'

function StatPill({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex-1 min-w-[110px] text-center px-3 py-3 rounded-xl bg-white/5 border border-white/10">
      <p className={`text-2xl font-bold leading-tight ${accent ? 'text-amber-300' : 'text-white'}`}>{value}</p>
      <p className="text-2xs text-white/60 uppercase tracking-wider mt-0.5">{label}</p>
    </div>
  )
}

const FORM_STYLES: Record<string, string> = { W: 'bg-green-400 text-green-950', D: 'bg-amber-400 text-amber-950', L: 'bg-red-400 text-red-950' }

function FormPill({ form }: { form: string }) {
  return (
    <div className="flex-1 min-w-[110px] px-3 py-3 rounded-xl bg-white/5 border border-white/10">
      <div className="flex items-center justify-center gap-1">
        {form.split('').map((r, i) => (
          <span key={i} className={`w-5 h-5 rounded-full flex items-center justify-center text-2xs font-bold ${FORM_STYLES[r] ?? 'bg-white/20 text-white'}`}>
            {r}
          </span>
        ))}
      </div>
      <p className="text-2xs text-white/60 uppercase tracking-wider mt-1.5 text-center">Racha</p>
    </div>
  )
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })
}

const KNOCKOUT_ROUNDS = ['Round of 32', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final']
const KNOCKOUT_LABELS: Record<string, string> = {
  'Round of 32': 'Dieciseisavos',
  'Round of 16': 'Octavos',
  'Quarter-finals': 'Cuartos de final',
  'Semi-finals': 'Semifinal',
  'Final': 'Final',
}

export default function EstadisticasColectivasPage() {
  const standings = useFootballData(getWorldCupStandings, [])
  const fixtures = useFootballData(getWorldCupFixtures, [])
  const stats = useFootballData(getArgentinaWorldCupStatistics, [])
  const topScorers = useFootballData(getWorldCupTopScorers, [])

  const argentinaRow = useMemo(
    () => standings.data?.find(s => s.team.id === ARGENTINA_TEAM_ID) ?? null,
    [standings.data]
  )

  const argentinaFixtures = useMemo(
    () => (fixtures.data ?? [])
      .filter(f => f.teams.home.id === ARGENTINA_TEAM_ID || f.teams.away.id === ARGENTINA_TEAM_ID)
      .sort((a, b) => a.fixture.timestamp - b.fixture.timestamp),
    [fixtures.data]
  )

  const groupStageFixtures = useMemo(
    () => argentinaFixtures.filter(f => f.league.round.toLowerCase().includes('group')),
    [argentinaFixtures]
  )

  const knockoutFixtures = useMemo(
    () => KNOCKOUT_ROUNDS
      .map(round => argentinaFixtures.find(f => f.league.round === round))
      .filter((f): f is NonNullable<typeof f> => !!f),
    [argentinaFixtures]
  )

  const finalResult = useMemo(() => {
    const final = argentinaFixtures.find(f => f.league.round === 'Final')
    if (!final) return null
    const isHome = final.teams.home.id === ARGENTINA_TEAM_ID
    const forGoals = isHome ? final.goals.home : final.goals.away
    const againstGoals = isHome ? final.goals.away : final.goals.home
    if (forGoals === null || againstGoals === null) return null
    return forGoals > againstGoals ? 'campeón' : 'subcampeón'
  }, [argentinaFixtures])

  const groupTable = useMemo(() => {
    if (!argentinaRow) return []
    return (standings.data ?? []).filter(s => s.group === argentinaRow.group).sort((a, b) => a.rank - b.rank)
  }, [standings.data, argentinaRow])

  const loading = standings.loading || fixtures.loading || stats.loading || topScorers.loading
  const error = standings.error || fixtures.error || stats.error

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

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8"
        style={{ background: 'linear-gradient(135deg, #003DA5 0%, #002a73 60%, #001a4d 100%)' }}
      >
        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
          backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 80% 60%, white 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }} />
        <div className="relative flex flex-wrap items-center gap-5">
          <img src={WORLD_CUP_LOGO} alt="Mundial 2026" className="w-16 h-16 object-contain drop-shadow-lg" />
          <div className="flex-1 min-w-[220px]">
            <h1 className="text-2xl font-bold text-white tracking-tight">Copa Mundial 2026</h1>
            <p className="text-sm text-white/70 mt-0.5">
              {formatDate(WORLD_CUP_DATES.start)} — {formatDate(WORLD_CUP_DATES.end)} · Selección Argentina
            </p>
          </div>
          {finalResult && (
            <div className={`px-4 py-2 rounded-xl font-bold text-sm ${finalResult === 'campeón' ? 'bg-amber-300 text-amber-950' : 'bg-white/15 text-white'}`}>
              {finalResult === 'campeón' ? '🏆 Campeón' : '🥈 Subcampeón'}
            </div>
          )}
        </div>

        {stats.data && (
          <div className="relative flex flex-wrap gap-3 mt-6">
            <StatPill label="Partidos" value={String(stats.data.fixtures.played.total)} />
            <StatPill label="Ganados" value={String(stats.data.fixtures.wins.total)} accent />
            <StatPill label="Empatados" value={String(stats.data.fixtures.draws.total)} />
            <StatPill label="Perdidos" value={String(stats.data.fixtures.loses.total)} />
            <StatPill label="Goles a favor" value={String(stats.data.goals.for.total.total)} accent />
            <StatPill label="Goles en contra" value={String(stats.data.goals.against.total.total)} />
            {stats.data.form ? <FormPill form={stats.data.form} /> : <StatPill label="Racha" value="—" />}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Group standings */}
        <div className="card-apple overflow-hidden lg:col-span-1">
          <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 px-4 pt-4 pb-2">
            Fase de grupos — {argentinaRow ? argentinaRow.group : ''}
          </h4>
          {groupTable.length === 0 ? (
            <p className="text-sm text-apple-gray-400 px-4 pb-4">Sin datos de posiciones disponibles.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-apple-gray-50 dark:bg-apple-gray-800/50 border-b border-apple-gray-200 dark:border-apple-gray-700">
                    <th className="text-left px-3 py-2 text-apple-gray-500 font-semibold">#</th>
                    <th className="text-left px-3 py-2 text-apple-gray-500 font-semibold">Equipo</th>
                    <th className="text-center px-3 py-2 text-apple-gray-500 font-semibold">PJ</th>
                    <th className="text-center px-3 py-2 text-apple-gray-500 font-semibold">Pts</th>
                    <th className="text-center px-3 py-2 text-apple-gray-500 font-semibold">DG</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                  {groupTable.map(row => (
                    <tr key={row.team.id} className={row.team.id === ARGENTINA_TEAM_ID ? 'bg-brand-blue/5' : ''}>
                      <td className="px-3 py-2 text-apple-gray-500">{row.rank}</td>
                      <td className="px-3 py-2 font-medium text-apple-gray-800 dark:text-white">
                        <div className="flex items-center gap-2">
                          <img src={row.team.logo} alt={row.team.name} className="w-4 h-4 object-contain" />
                          {row.team.name}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center">{row.all.played}</td>
                      <td className="px-3 py-2 text-center font-bold text-brand-blue">{row.points}</td>
                      <td className="px-3 py-2 text-center">{row.goalsDiff > 0 ? `+${row.goalsDiff}` : row.goalsDiff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {groupStageFixtures.length > 0 && (
            <div className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800 border-t border-apple-gray-100 dark:border-apple-gray-800">
              {groupStageFixtures.map(f => {
                const isHome = f.teams.home.id === ARGENTINA_TEAM_ID
                const rival = isHome ? f.teams.away : f.teams.home
                return (
                  <div key={f.fixture.id} className="flex items-center gap-2.5 px-4 py-2">
                    <img src={rival.logo} alt={rival.name} className="w-5 h-5 object-contain shrink-0" />
                    <p className="text-xs text-apple-gray-600 dark:text-apple-gray-300 flex-1 truncate">vs {rival.name}</p>
                    <span className="text-xs font-bold text-apple-gray-800 dark:text-white">
                      {isHome ? f.goals.home : f.goals.away}-{isHome ? f.goals.away : f.goals.home}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Knockout bracket (stepped) */}
        <div className="card-apple p-4 lg:col-span-1">
          <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">Fase eliminatoria</h4>
          {knockoutFixtures.length === 0 ? (
            <p className="text-sm text-apple-gray-400">Argentina no llegó a instancias eliminatorias.</p>
          ) : (
            <div className="space-y-2">
              {knockoutFixtures.map(f => {
                const isHome = f.teams.home.id === ARGENTINA_TEAM_ID
                const rival = isHome ? f.teams.away : f.teams.home
                const forGoals = isHome ? f.goals.home : f.goals.away
                const againstGoals = isHome ? f.goals.away : f.goals.home
                const won = forGoals !== null && againstGoals !== null && forGoals > againstGoals
                return (
                  <div
                    key={f.fixture.id}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border ${
                      won ? 'border-green-400/30 bg-green-500/5' : 'border-red-400/30 bg-red-500/5'
                    }`}
                  >
                    <div className="w-16 shrink-0">
                      <p className="text-2xs font-semibold text-apple-gray-500 uppercase tracking-wide">
                        {KNOCKOUT_LABELS[f.league.round] ?? f.league.round}
                      </p>
                    </div>
                    <img src={rival.logo} alt={rival.name} className="w-6 h-6 object-contain shrink-0" />
                    <p className="text-xs font-medium text-apple-gray-800 dark:text-white flex-1 truncate">vs {rival.name}</p>
                    <span className={`text-sm font-bold ${won ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                      {forGoals}-{againstGoals}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Top scorers */}
        <div className="card-apple p-4 lg:col-span-1">
          <h4 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">Goleadores del Mundial</h4>
          {!topScorers.data || topScorers.data.length === 0 ? (
            <p className="text-sm text-apple-gray-400">Sin datos de goleadores disponibles.</p>
          ) : (
            <div className="space-y-1">
              {topScorers.data.slice(0, 8).map((entry, i) => {
                const s = entry.statistics[0]
                const isArgentina = s?.team.id === ARGENTINA_TEAM_ID
                return (
                  <div
                    key={entry.player.id}
                    className={`flex items-center gap-2.5 px-2 py-1.5 rounded-lg ${isArgentina ? 'bg-brand-blue/10' : ''}`}
                  >
                    <span className="text-2xs text-apple-gray-400 w-4 text-center">{i + 1}</span>
                    <PlayerPhoto src={entry.player.photo} name={entry.player.name} className="w-7 h-7 rounded-full text-2xs shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-apple-gray-800 dark:text-white truncate">{entry.player.name}</p>
                      <p className="text-2xs text-apple-gray-400 truncate">{s?.team.name}</p>
                    </div>
                    <span className="text-sm font-bold text-brand-blue">{s?.goals.total ?? 0}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
