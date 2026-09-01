// ─── Tipos de las respuestas de API-Football (v3.football.api-sports.io) ───
// Solo se tipan los campos que la plataforma efectivamente usa.

export interface SquadPlayer {
  id: number
  name: string
  age: number
  number: number | null
  position: 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Attacker'
  photo: string
}

export interface FixtureTeam {
  id: number
  name: string
  logo: string
  winner: boolean | null
}

export interface Fixture {
  fixture: {
    id: number
    date: string
    timestamp: number
    venue: { id: number | null; name: string | null; city: string | null }
    status: { long: string; short: string; elapsed: number | null }
  }
  league: {
    id: number
    name: string
    country: string
    logo: string
    season: number
    round: string
  }
  teams: { home: FixtureTeam; away: FixtureTeam }
  goals: { home: number | null; away: number | null }
}

export interface LineupPlayer {
  player: {
    id: number
    name: string
    number: number
    pos: string
    grid: string | null
  }
}

export interface Lineup {
  team: { id: number; name: string; logo: string }
  coach: { id: number; name: string; photo: string }
  formation: string
  startXI: LineupPlayer[]
  substitutes: LineupPlayer[]
}

export interface StandingRow {
  rank: number
  team: { id: number; name: string; logo: string }
  points: number
  goalsDiff: number
  group: string
  form: string
  status: string
  description: string | null
  all: { played: number; win: number; draw: number; lose: number; goals: { for: number; against: number } }
}

export interface TeamStatistics {
  league: { id: number; name: string; season: number }
  team: { id: number; name: string; logo: string }
  form: string
  fixtures: {
    played: { home: number; away: number; total: number }
    wins: { home: number; away: number; total: number }
    draws: { home: number; away: number; total: number }
    loses: { home: number; away: number; total: number }
  }
  goals: {
    for: { total: { total: number }; average: { total: string } }
    against: { total: { total: number }; average: { total: string } }
  }
}

// ─── Fixture statistics ("type"/"value" pairs, team-scoped) ───

export interface FixtureStatEntry {
  type: string
  value: string | number | null
}

export interface FixtureStatisticsResponse {
  team: { id: number; name: string; logo: string }
  statistics: FixtureStatEntry[]
}

// Parsed, typed shape used by the app after reading FixtureStatEntry[]
export interface ParsedFixtureStats {
  fixtureId: number
  date: string
  rival: string
  round: string
  result: 'W' | 'D' | 'L'
  goalsFor: number
  goalsAgainst: number
  possession: number | null
  passesTotal: number | null
  passesPct: number | null
  shotsTotal: number | null
  shotsOnGoal: number | null
  xg: number | null
  corners: number | null
  fouls: number | null
  yellowCards: number | null
  redCards: number | null
}

// ─── Player profile + per-competition statistics ───

export interface PlayerProfile {
  id: number
  name: string
  firstname: string
  lastname: string
  age: number
  birth: { date: string; place: string; country: string }
  nationality: string
  height: string | null
  weight: string | null
  injured: boolean
  photo: string
}

export interface PlayerCompetitionStats {
  team: { id: number; name: string; logo: string }
  league: { id: number; name: string; country: string; logo: string; season: number }
  games: { appearences: number | null; lineups: number | null; minutes: number | null; number: number | null; position: string; rating: string | null }
  goals: { total: number | null; assists: number | null; conceded: number | null; saves: number | null }
  shots: { total: number | null; on: number | null }
  passes: { total: number | null; key: number | null; accuracy: number | null }
  tackles: { total: number | null; blocks: number | null; interceptions: number | null }
  duels: { total: number | null; won: number | null }
  dribbles: { attempts: number | null; success: number | null }
  cards: { yellow: number | null; red: number | null }
}

export interface PlayerWithStats {
  player: PlayerProfile
  statistics: PlayerCompetitionStats[]
}

export interface TopScorerEntry {
  player: PlayerProfile
  statistics: PlayerCompetitionStats[]
}
