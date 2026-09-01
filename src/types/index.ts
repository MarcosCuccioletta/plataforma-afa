// ─── RAW CSV ROW TYPES ────────────────────────────────────────────────────────

export type RawRow = Record<string, string>

export interface RawPlayer {
  Jugador: string
  Equipo: string
  'Posición': string
  Edad: string
  'Valor de mercado (Transfermarkt)': string
  'Vencimiento contrato': string
  'Partidos jugados': string
  'Minutos jugados': string
  Goles: string
  xG: string
  Asistencias: string
  xA: string
  [key: string]: string
}

export interface RawExternalPlayer extends RawPlayer {
  Liga: string
  'País de nacimiento': string
  Pie: string
  Altura: string
}

export interface RawInternalPlayer extends RawPlayer {
  'Posición específica': string
  id: string
  Transfermkt: string
  'País de nacimiento': string
  Pie: string
  Altura: string
}

export interface MonitoringPlayer {
  Jugador: string
  'Nombre jugador': string
  Club: string
  Liga: string
  Nacionalidad: string
  Pasaporte: string  // Argentine passport / 2nd nationality indicator
  'Fecha de nacimiento': string
  Edad: string
  'Posición': string
  Rol: string
  Repre: string
  Datos: string
  'Ficha técnica': string
  source?: 'seguimiento' | 'sub23_mayor'  // how the player entered monitoring
}

export interface NormalizedPlayer {
  Jugador: string
  Liga: string
  Equipo: string
  'Posición': string
  'Posición específica'?: string
  [key: string]: string | number | undefined
}

export interface EvolutionEntry {
  JugadorNombre: string
  JugadorSK: string
  PosicionSK: string
  PosicionGeneral: string
  Date: string
  Partido: string
  Competition: string
  Posicion_Principal: string
  Minutos_jugados: string
  imagen: string
  [key: string]: string
}

export interface SubjectiveMetric {
  JugadorSK: string
  'Nº Atributo': string
  Atributo: string
  'Tipo Atributo': string
  'Posicion Jugador': string
  numero: string
}

// ─── AFA SHEET NAMES ──────────────────────────────────────────────────────────

export type SheetName = 'mayor' | 'sub23' | 'sub20' | 'sub17' | 'sub15' | 'seguimiento'

// ─── ENRICHED PLAYER ─────────────────────────────────────────────────────────

export interface EnrichedPlayer {
  // Identity
  Jugador: string
  Liga: string
  Equipo: string
  'Posición': string
  Edad: string
  'País de nacimiento': string
  Pie: string
  Altura: string
  'Valor de mercado (Transfermarkt)': string
  'Vencimiento contrato': string
  'Partidos jugados': string
  'Minutos jugados': string
  Goles: string
  xG: string
  Asistencias: string
  xA: string
  // Internal/AFA-only fields (empty string for external)
  'Posición específica': string
  id: string
  Transfermkt: string
  // Enrichment
  ggScore: number | null
  source: 'mayor' | 'sub23' | 'sub20' | 'sub17' | 'sub15' | 'externo' | 'interno'
  contractStatus: 'ok' | 'warning' | 'critical'
  monthsRemaining: number | null
  marketValueFormatted: string
  marketValueRaw: number
  minutesPlayed: number
  ageNum: number
  // All raw stats accessible by key
  [key: string]: string | number | null
}

// ─── FILTER STATE ─────────────────────────────────────────────────────────────

export interface FilterState {
  search: string
  positions: string[]
  leagues: string[]
  teamSearch: string
  minMinutes: number
  maxMinutes: number
  minMarketValue: number
  maxMarketValue: number
  minAge: number
  maxAge: number
  contractFrom: string
  contractTo: string
}

// ─── SORT STATE ──────────────────────────────────────────────────────────────

export interface SortState {
  column: string
  direction: 'asc' | 'desc'
}

// ─── APP DATA CONTEXT ─────────────────────────────────────────────────────────

export interface AppData {
  // AFA arrays
  mayor: EnrichedPlayer[]
  sub23: EnrichedPlayer[]
  sub20: EnrichedPlayer[]
  sub17: EnrichedPlayer[]
  sub15: EnrichedPlayer[]
  monitoring: MonitoringPlayer[]
  // Legacy arrays (kept for compatibility, always empty in AFA mode)
  external: EnrichedPlayer[]
  internal: EnrichedPlayer[]
  normalized: NormalizedPlayer[]
  evolution: EvolutionEntry[]
  subjectiveMetrics: SubjectiveMetric[]
  loading: boolean
  error: string | null
  lastUpdated: Date | null
}

// ─── RADAR / CHART TYPES ─────────────────────────────────────────────────────

export interface RadarDataPoint {
  subject: string
  fullMetric: string
  player: number
  average: number
  fullMark: number
}

export interface ComparisonPlayer {
  player: EnrichedPlayer
  color: string
  label: string
}
