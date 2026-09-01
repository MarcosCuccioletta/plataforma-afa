import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useFootballData } from '@/hooks/useFootballData'
import {
  getArgentinaSquad, getLastFixtures, getNextFixtures, getFixtureLineups,
} from '@/services/footballApiService'
import { POSITION_LABELS_ES } from '@/constants/football'
import PlayerPhoto from '@/components/football/PlayerPhoto'
import MiniPitch from '@/components/football/MiniPitch'
import EmptyState from '@/components/ui/EmptyState'
import type { Fixture, SquadPlayer } from '@/types/football'

const POSITION_ORDER = ['Goalkeeper', 'Defender', 'Midfielder', 'Attacker'] as const

function groupSquad(players: SquadPlayer[]) {
  const groups = new Map<string, SquadPlayer[]>()
  for (const pos of POSITION_ORDER) groups.set(pos, [])
  players.forEach(p => groups.get(p.position)?.push(p))
  groups.forEach(list => list.sort((a, b) => (a.number ?? 99) - (b.number ?? 99)))
  return groups
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function FixtureRow({ fixture }: { fixture: Fixture }) {
  const isHome = fixture.teams.home.id === 26
  const rival = isHome ? fixture.teams.away : fixture.teams.home
  const played = fixture.fixture.status.short !== 'NS' && fixture.fixture.status.short !== 'TBD'
  const argGoals = isHome ? fixture.goals.home : fixture.goals.away
  const rivalGoals = isHome ? fixture.goals.away : fixture.goals.home

  let resultColor = 'bg-apple-gray-400'
  if (played && argGoals !== null && rivalGoals !== null) {
    resultColor = argGoals > rivalGoals ? 'bg-green-500' : argGoals === rivalGoals ? 'bg-amber-500' : 'bg-red-500'
  }

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-apple-gray-50 dark:hover:bg-apple-gray-800/40 transition-colors">
      <img src={rival.logo} alt={rival.name} className="w-7 h-7 object-contain shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-apple-gray-800 dark:text-white truncate">
          {isHome ? `Argentina vs ${rival.name}` : `${rival.name} vs Argentina`}
        </p>
        <p className="text-2xs text-apple-gray-400 truncate">{fixture.league.round} · {formatDate(fixture.fixture.date)}</p>
      </div>
      {played ? (
        <div className={`shrink-0 px-2 py-1 rounded-md text-white text-xs font-bold ${resultColor}`}>
          {argGoals}-{rivalGoals}
        </div>
      ) : (
        <div className="shrink-0 text-xs text-apple-gray-500 font-medium">
          {new Date(fixture.fixture.date).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
        </div>
      )}
    </div>
  )
}

export default function SeleccionMayorPage() {
  const squad = useFootballData(getArgentinaSquad, [])
  const last = useFootballData(() => getLastFixtures(5), [])
  const next = useFootballData(() => getNextFixtures(5), [])

  const lastFixtureId = last.data?.[0]?.fixture.id ?? null
  const lineup = useFootballData(
    () => (lastFixtureId ? getFixtureLineups(lastFixtureId) : Promise.resolve([])),
    [lastFixtureId]
  )

  const argentinaLineup = useMemo(
    () => lineup.data?.find(l => l.team.id === 26) ?? null,
    [lineup.data]
  )

  const grouped = useMemo(() => (squad.data ? groupSquad(squad.data) : null), [squad.data])
  const loading = squad.loading || last.loading || next.loading
  const error = squad.error || last.error || next.error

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
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-apple-gray-800 dark:text-white tracking-tight">
          Selección Mayor
        </h1>
        <p className="text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-0.5">
          Datos en vivo — API-Football · {squad.data?.length ?? 0} jugadores convocados
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Plantel */}
        <div className="lg:col-span-2 space-y-5">
          {grouped && POSITION_ORDER.map(pos => {
            const players = grouped.get(pos) ?? []
            if (players.length === 0) return null
            return (
              <div key={pos} className="card-apple p-4">
                <h3 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">
                  {POSITION_LABELS_ES[pos]}es
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                  {players.map(p => (
                    <Link
                      key={p.id}
                      to={`/seleccion/jugador/${p.id}`}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-apple-gray-50 dark:bg-apple-gray-800/50 hover:bg-brand-blue/10 dark:hover:bg-brand-blue/15 transition-colors"
                    >
                      <PlayerPhoto src={p.photo} name={p.name} className="w-10 h-10 rounded-full shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-apple-gray-800 dark:text-white truncate">{p.name}</p>
                        <p className="text-2xs text-apple-gray-400">#{p.number ?? '-'} · {p.age} años</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Partidos + formación */}
        <div className="space-y-5">
          <div className="card-apple p-4">
            <h3 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-2">Últimos partidos</h3>
            {last.data && last.data.length > 0 ? (
              <div className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {last.data.map(f => <FixtureRow key={f.fixture.id} fixture={f} />)}
              </div>
            ) : (
              <p className="text-xs text-apple-gray-400 py-2">Sin partidos recientes.</p>
            )}
          </div>

          <div className="card-apple p-4">
            <h3 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-2">Próximos partidos</h3>
            {next.data && next.data.length > 0 ? (
              <div className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {next.data.map(f => <FixtureRow key={f.fixture.id} fixture={f} />)}
              </div>
            ) : (
              <p className="text-xs text-apple-gray-400 py-2">No hay partidos programados todavía.</p>
            )}
          </div>

          {argentinaLineup && (
            <div className="card-apple p-4">
              <h3 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-1">
                Formación último partido
              </h3>
              <p className="text-2xs text-apple-gray-400 mb-3">
                {argentinaLineup.formation} · DT {argentinaLineup.coach?.name}
              </p>
              <MiniPitch lineup={argentinaLineup} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
