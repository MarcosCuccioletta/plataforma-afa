import Papa from 'papaparse'
import { SHEET_URLS, COLUMN_ALIASES, SPECIFIC_POSITION_MAP } from '@/constants/scoring'
import type {
  RawRow, RawExternalPlayer, RawInternalPlayer,
  MonitoringPlayer, NormalizedPlayer, EvolutionEntry, SubjectiveMetric,
} from '@/types'

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function trimHeaders(row: RawRow): RawRow {
  const trimmed: RawRow = {}
  for (const [key, value] of Object.entries(row)) {
    trimmed[key.trim()] = value
  }
  return trimmed
}

function resolveAliases(rows: RawRow[]): RawRow[] {
  if (rows.length === 0) return rows
  const headers = Object.keys(rows[0])
  const aliasMap: Record<string, string> = {}
  for (const [original, canonical] of Object.entries(COLUMN_ALIASES)) {
    if (headers.includes(original)) {
      aliasMap[original] = canonical
    }
  }
  if (Object.keys(aliasMap).length === 0) return rows
  return rows.map(row => {
    const resolved: RawRow = {}
    for (const [key, value] of Object.entries(row)) {
      resolved[aliasMap[key] ?? key] = value
    }
    return resolved
  })
}

async function fetchCSV(url: string): Promise<RawRow[]> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Error al cargar datos (HTTP ${response.status})`)
  }
  const text = await response.text()
  const result = Papa.parse<RawRow>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  })
  return result.data.map(trimHeaders)
}

// ─── POSITION MAPPING HELPER ─────────────────────────────────────────────────

/** Resolves an English Wyscout position code string (comma-separated) to a canonical Spanish position */
export function mapSpecificPosition(raw: string): string {
  const codes = raw.split(',').map(s => s.trim()).filter(Boolean)
  for (const code of codes) {
    const mapped = SPECIFIC_POSITION_MAP[code]
    if (mapped) return mapped
  }
  return ''
}

// ─── AFA DATA LOADER ─────────────────────────────────────────────────────────

export interface AFARawData {
  mayor: RawInternalPlayer[]
  sub23: RawInternalPlayer[]
  sub20: RawInternalPlayer[]
  sub17: RawInternalPlayer[]
  sub15: RawInternalPlayer[]
  monitoring: MonitoringPlayer[]
}

async function fetchAndParseAFA(url: string): Promise<RawInternalPlayer[]> {
  try {
    const rows = await fetchCSV(url)
    return resolveAliases(rows)
      .filter(r => r['Jugador']?.trim())
      .map(r => r as RawInternalPlayer)
  } catch {
    return []
  }
}

export async function loadAFAData(): Promise<AFARawData> {
  const [mayorRaw, juvenilesRaw, sub23SuppRaw, segRaw] = await Promise.all([
    fetchAndParseAFA(SHEET_URLS.mayor),
    fetchAndParseAFA(SHEET_URLS.juveniles),
    fetchAndParseAFA(SHEET_URLS.sub23supp),
    fetchCSV(SHEET_URLS.seguimiento).catch(() => [] as RawRow[]),
  ])

  // Merge supplemental SUB-23 players into base juveniles (dedup by name)
  const baseNames = new Set(juvenilesRaw.map(p => (p.Jugador ?? '').trim().toLowerCase()))
  const sub23Unique = sub23SuppRaw.filter(p => !baseNames.has((p.Jugador ?? '').trim().toLowerCase()))
  const allJuveniles = [...juvenilesRaw, ...sub23Unique]

  // Split juveniles by age (non-overlapping buckets)
  function ageOf(p: RawInternalPlayer): number {
    return parseInt((p.Edad ?? '').trim(), 10)
  }
  const sub15 = allJuveniles.filter(p => { const a = ageOf(p); return !isNaN(a) && a <= 15 })
  const sub17 = allJuveniles.filter(p => { const a = ageOf(p); return !isNaN(a) && a > 15 && a <= 17 })
  const sub20 = allJuveniles.filter(p => { const a = ageOf(p); return !isNaN(a) && a > 17 && a <= 20 })
  const sub23 = allJuveniles.filter(p => { const a = ageOf(p); return !isNaN(a) && a > 20 && a <= 23 })

  // Players aged 24+ from the SUPPLEMENTAL sheet → appear in monitoring (not in youth categories)
  const over23 = sub23SuppRaw.filter(p => { const a = ageOf(p); return !isNaN(a) && a >= 24 })
  const over23AsMonitoring: MonitoringPlayer[] = over23.map(p => ({
    Jugador: p.Jugador ?? '',
    'Nombre jugador': p.Jugador ?? '',
    Club: p.Equipo ?? '',
    Liga: '',
    Nacionalidad: p['País de nacimiento'] ?? 'Argentina',
    Pasaporte: '',
    'Fecha de nacimiento': '',
    Edad: p.Edad ?? '',
    'Posición': mapSpecificPosition(p['Posición específica'] ?? '') || p['Posición'] || '',
    Rol: '',
    Repre: '',
    Datos: '',
    'Ficha técnica': '',
    source: 'sub23_mayor',
  }))

  // Seguimiento sheet monitoring
  const segMonitoring: MonitoringPlayer[] = segRaw
    .filter(r => r['Jugador']?.trim() || r['Nombre jugador']?.trim())
    .map(r => ({
      Jugador: r['Jugador'] ?? '',
      'Nombre jugador': r['Nombre jugador'] ?? '',
      Club: r['Club'] ?? '',
      Liga: r['Liga'] ?? '',
      Nacionalidad: r['Nacionalidad'] ?? '',
      Pasaporte: r['Pasaporte'] ?? r['2° Nacionalidad'] ?? r['Segunda nacionalidad'] ?? '',
      'Fecha de nacimiento': r['Fecha de nacimiento'] ?? '',
      Edad: r['Edad'] ?? '',
      'Posición': r['Posición'] ?? '',
      Rol: r['Rol'] ?? '',
      Repre: r['Repre (Transfermkt)'] ?? r['Repre'] ?? '',
      Datos: r['Datos'] ?? '',
      'Ficha técnica': r['Ficha técnica'] ?? '',
      source: 'seguimiento',
    }))

  const monitoring = [...segMonitoring, ...over23AsMonitoring]

  return { mayor: mayorRaw, sub23, sub20, sub17, sub15, monitoring }
}

// ─── LEGACY LOADER (kept for compatibility) ───────────────────────────────────

function parseSubjectiveRating(row: RawRow): number {
  const ratingCols = ['MALO', 'REGULAR', 'BUENO', 'MUY BUENO', 'EXCELENTE']
  for (let i = 0; i < ratingCols.length; i++) {
    const val = (row[ratingCols[i]] ?? '').trim().toLowerCase()
    if (val === 'x' || val === 'si' || val === '1') return i + 1
  }
  const num = parseInt(row['numero'] ?? '', 10)
  if (!isNaN(num) && num >= 1 && num <= 5) return num
  return 0
}

export interface AllRawData {
  external: RawExternalPlayer[]
  internal: RawInternalPlayer[]
  monitoring: MonitoringPlayer[]
  normalized: NormalizedPlayer[]
  evolution: EvolutionEntry[]
  subjectiveMetrics: SubjectiveMetric[]
}

export async function loadAllData(): Promise<AllRawData> {
  return {
    external: [],
    internal: [],
    monitoring: [],
    normalized: [],
    evolution: [],
    subjectiveMetrics: [],
  }
}
