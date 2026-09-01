import { ARGENTINA_TEAM_ID, FOOTBALL_API_PROXY, WORLD_CUP_LEAGUE_ID, WORLD_CUP_SEASON } from '@/constants/football'
import { decodeEntities } from '@/utils/text'
import type {
  Fixture, Lineup, SquadPlayer, StandingRow, TeamStatistics,
  FixtureStatisticsResponse, ParsedFixtureStats, PlayerWithStats, TopScorerEntry,
} from '@/types/football'

interface ApiEnvelope<T> {
  errors: unknown[] | Record<string, string>
  response: T
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function isRateLimitError(errors: unknown[] | Record<string, string>): boolean {
  const text = JSON.stringify(errors).toLowerCase()
  return text.includes('ratelimit') || text.includes('too many requests')
}

// The account's daily/per-minute quota has headroom — this is API-Sports' burst
// guard kicking in when several requests land at once. A short backoff clears it.
const RATE_LIMIT_RETRY_DELAYS_MS = [1200, 2500, 4000]

async function callFootballApi<T>(endpoint: string, params: Record<string, string | number> = {}): Promise<T> {
  const search = new URLSearchParams({ endpoint, ...toStringParams(params) })

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${FOOTBALL_API_PROXY}?${search.toString()}`)
    if (!res.ok) throw new Error(`Error ${res.status} consultando la API de fútbol`)

    const json: ApiEnvelope<T> = await res.json()
    const hasErrors = Array.isArray(json.errors) ? json.errors.length > 0 : Object.keys(json.errors ?? {}).length > 0

    if (hasErrors) {
      if (isRateLimitError(json.errors) && attempt < RATE_LIMIT_RETRY_DELAYS_MS.length) {
        await sleep(RATE_LIMIT_RETRY_DELAYS_MS[attempt])
        continue
      }
      throw new Error('La API de fútbol devolvió un error: ' + JSON.stringify(json.errors))
    }

    return json.response
  }
}

function toStringParams(params: Record<string, string | number>): Record<string, string> {
  return Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]))
}

export async function getArgentinaSquad(): Promise<SquadPlayer[]> {
  const response = await callFootballApi<{ team: unknown; players: SquadPlayer[] }[]>('players/squads', {
    team: ARGENTINA_TEAM_ID,
  })
  return (response[0]?.players ?? []).map(p => ({ ...p, name: decodeEntities(p.name) }))
}

export async function getLastFixtures(count = 5): Promise<Fixture[]> {
  return callFootballApi<Fixture[]>('fixtures', { team: ARGENTINA_TEAM_ID, last: count })
}

export async function getNextFixtures(count = 5): Promise<Fixture[]> {
  return callFootballApi<Fixture[]>('fixtures', { team: ARGENTINA_TEAM_ID, next: count })
}

export async function getFixtureLineups(fixtureId: number): Promise<Lineup[]> {
  const response = await callFootballApi<Lineup[]>('fixtures/lineups', { fixture: fixtureId })
  const decodePlayers = (players: Lineup['startXI']) =>
    players.map(p => ({ player: { ...p.player, name: decodeEntities(p.player.name) } }))
  return response.map(l => ({ ...l, startXI: decodePlayers(l.startXI), substitutes: decodePlayers(l.substitutes) }))
}

export async function getWorldCupStandings(): Promise<StandingRow[]> {
  const response = await callFootballApi<{ league: { standings: StandingRow[][] } }[]>('standings', {
    league: WORLD_CUP_LEAGUE_ID,
    season: WORLD_CUP_SEASON,
  })
  return response[0]?.league.standings.flat() ?? []
}

export async function getWorldCupFixtures(): Promise<Fixture[]> {
  return callFootballApi<Fixture[]>('fixtures', { league: WORLD_CUP_LEAGUE_ID, season: WORLD_CUP_SEASON })
}

export async function getArgentinaWorldCupStatistics(): Promise<TeamStatistics | null> {
  const response = await callFootballApi<TeamStatistics | []>('teams/statistics', {
    league: WORLD_CUP_LEAGUE_ID,
    season: WORLD_CUP_SEASON,
    team: ARGENTINA_TEAM_ID,
  })
  return Array.isArray(response) ? null : response
}

export async function getWorldCupTopScorers(): Promise<TopScorerEntry[]> {
  const response = await callFootballApi<TopScorerEntry[]>('players/topscorers', {
    league: WORLD_CUP_LEAGUE_ID,
    season: WORLD_CUP_SEASON,
  })
  return response.map(e => ({ ...e, player: { ...e.player, name: decodeEntities(e.player.name) } }))
}

// ─── Ficha individual de jugador ───────────────────────────────────────────
// El plan de estadísticas por jugador está organizado por temporada; probamos
// la más reciente completa y, si no hay datos, caemos a la temporada del Mundial.
export async function getPlayerStatistics(playerId: number): Promise<PlayerWithStats | null> {
  for (const season of [2025, 2026]) {
    const response = await callFootballApi<PlayerWithStats[]>('players', { id: playerId, season })
    const entry = response[0]
    if (entry && entry.statistics.length > 0) return { ...entry, player: { ...entry.player, name: decodeEntities(entry.player.name) } }
  }
  return null
}

// ─── Análisis colectivo (partidos + estadísticas 2025-2026) ───────────────
const FINISHED_STATUSES = new Set(['FT', 'AET', 'PEN'])

function findStat(entries: FixtureStatisticsResponse['statistics'], type: string): number | null {
  const entry = entries.find(e => e.type === type)
  if (!entry || entry.value === null) return null
  const num = typeof entry.value === 'string' ? parseFloat(entry.value.replace('%', '')) : entry.value
  return isNaN(num) ? null : num
}

// La API agrupa las eliminatorias 2023-2025 y el Mundial 2026 bajo season=2026,
// y los amistosos 2025 aparte bajo season=2025. Se combinan y filtran por fecha.
export async function getArgentinaFixturesSince(fromDate: string): Promise<Fixture[]> {
  const [season2025, season2026] = await Promise.all([
    callFootballApi<Fixture[]>('fixtures', { team: ARGENTINA_TEAM_ID, season: 2025 }),
    callFootballApi<Fixture[]>('fixtures', { team: ARGENTINA_TEAM_ID, season: 2026 }),
  ])

  const byId = new Map<number, Fixture>()
  for (const f of [...season2025, ...season2026]) byId.set(f.fixture.id, f)

  return [...byId.values()]
    .filter(f => f.fixture.date >= fromDate && FINISHED_STATUSES.has(f.fixture.status.short))
    .sort((a, b) => a.fixture.timestamp - b.fixture.timestamp)
}

export async function getFixtureStatistics(fixture: Fixture): Promise<ParsedFixtureStats | null> {
  const response = await callFootballApi<FixtureStatisticsResponse[]>('fixtures/statistics', {
    fixture: fixture.fixture.id,
    team: ARGENTINA_TEAM_ID,
  })
  const argStats = response[0]?.statistics
  if (!argStats || argStats.length === 0) return null

  const isHome = fixture.teams.home.id === ARGENTINA_TEAM_ID
  const goalsFor = (isHome ? fixture.goals.home : fixture.goals.away) ?? 0
  const goalsAgainst = (isHome ? fixture.goals.away : fixture.goals.home) ?? 0
  const rival = isHome ? fixture.teams.away.name : fixture.teams.home.name

  return {
    fixtureId: fixture.fixture.id,
    date: fixture.fixture.date,
    rival,
    round: fixture.league.round,
    result: goalsFor > goalsAgainst ? 'W' : goalsFor === goalsAgainst ? 'D' : 'L',
    goalsFor,
    goalsAgainst,
    possession: findStat(argStats, 'Ball Possession'),
    passesTotal: findStat(argStats, 'Total passes'),
    passesPct: findStat(argStats, 'Passes %'),
    shotsTotal: findStat(argStats, 'Total Shots'),
    shotsOnGoal: findStat(argStats, 'Shots on Goal'),
    xg: findStat(argStats, 'expected_goals'),
    corners: findStat(argStats, 'Corner Kicks'),
    fouls: findStat(argStats, 'Fouls'),
    yellowCards: findStat(argStats, 'Yellow Cards'),
    redCards: findStat(argStats, 'Red Cards'),
  }
}

// Runs `fn` over `items` with at most `limit` in flight, spaced by `staggerMs` —
// firing ~20 fixture statistics calls at once tripped the API's burst guard.
async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>, staggerMs = 250): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const i = next++
      if (i > 0) await sleep(staggerMs)
      results[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

// Cached by fromDate: dedupes React StrictMode's double-effect in dev and
// avoids re-fetching ~20 fixtures' worth of statistics on every remount.
const matchAnalysisCache = new Map<string, Promise<ParsedFixtureStats[]>>()

export function getArgentinaMatchAnalysis(fromDate: string): Promise<ParsedFixtureStats[]> {
  if (!matchAnalysisCache.has(fromDate)) {
    matchAnalysisCache.set(fromDate, (async () => {
      const fixtures = await getArgentinaFixturesSince(fromDate)
      const parsed = await mapWithConcurrency(fixtures, 2, f => getFixtureStatistics(f))
      return parsed.filter((p): p is ParsedFixtureStats => p !== null)
    })().catch(err => {
      matchAnalysisCache.delete(fromDate)
      throw err
    }))
  }
  return matchAnalysisCache.get(fromDate)!
}
