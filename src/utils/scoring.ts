import { POSITION_MAP, SCORING_CONFIG, SPECIFIC_POSITION_MAP } from '@/constants/scoring'
import type { RawExternalPlayer, RawInternalPlayer, EnrichedPlayer } from '@/types'

// ─── HELPERS ─────────────────────────────────────────────────────────────────

export function parseMarketValue(raw: string): number {
  if (!raw || raw === '-' || raw === '') return 0
  const cleaned = raw.replace(/[€\s]/g, '').replace(/\./g, '').replace(/,/g, '.')
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

export function formatMarketValue(value: number): string {
  if (!value || value === 0) return '-'
  if (value >= 1_000_000) return `€${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `€${Math.round(value / 1_000)}K`
  return `€${value}`
}

export function parseContractDate(raw: string): Date | null {
  if (!raw || raw === '-' || raw === '') return null
  const ddmmyyyy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (ddmmyyyy) {
    return new Date(parseInt(ddmmyyyy[3]), parseInt(ddmmyyyy[2]) - 1, parseInt(ddmmyyyy[1]))
  }
  const yyyymmdd = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (yyyymmdd) {
    return new Date(parseInt(yyyymmdd[1]), parseInt(yyyymmdd[2]) - 1, parseInt(yyyymmdd[3]))
  }
  return null
}

export function monthsBetween(from: Date, to: Date): number {
  return (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth())
}

export function getNumericValue(player: Record<string, string>, column: string): number {
  const raw = player[column] ?? ''
  if (!raw || raw === '-') return 0
  const num = parseFloat(raw.replace(',', '.'))
  return isNaN(num) ? 0 : num
}

export function normalizeName(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

// ─── POSITION RESOLUTION ─────────────────────────────────────────────────────

/**
 * Resolves the canonical position for a player, checking both Spanish POSITION_MAP
 * and English SPECIFIC_POSITION_MAP. Returns the canonical position string or null.
 */
export function resolvePositionKey(posGeneral: string, posEspecifica: string): string | null {
  // 1. Try general position via Spanish POSITION_MAP
  if (posGeneral && POSITION_MAP[posGeneral.trim()]) return POSITION_MAP[posGeneral.trim()]

  // 2. Try specific position via Spanish POSITION_MAP
  if (posEspecifica && POSITION_MAP[posEspecifica.trim()]) return POSITION_MAP[posEspecifica.trim()]

  // 3. Try English codes from posEspecifica via SPECIFIC_POSITION_MAP
  if (posEspecifica) {
    const codes = posEspecifica.split(',').map(s => s.trim())
    for (const code of codes) {
      if (SPECIFIC_POSITION_MAP[code]) return SPECIFIC_POSITION_MAP[code]
    }
  }

  return null
}

// ─── ENRICHMENT ───────────────────────────────────────────────────────────────

function enrichPlayer(
  player: Record<string, string>,
  ggScore: number | null,
  source: EnrichedPlayer['source']
): EnrichedPlayer {
  const rawValue = player['Valor de mercado (Transfermarkt)'] ?? ''
  const marketValueRaw = parseMarketValue(rawValue)
  const contractDate = parseContractDate(player['Vencimiento contrato'] ?? '')
  const now = new Date()
  const monthsRemaining = contractDate ? monthsBetween(now, contractDate) : null

  const posEspecifica = (player['Posición específica'] ?? '').trim()
  const posGeneral = (player['Posición'] ?? '').trim()

  // Resolve canonical position for consistent display and lookup
  const canonicalPos = resolvePositionKey(posGeneral, posEspecifica) ?? (posEspecifica || posGeneral)

  return {
    Jugador: player['Jugador'] ?? '',
    Liga: player['Liga'] ?? '',
    Equipo: player['Equipo'] ?? '',
    Edad: player['Edad'] ?? '',
    'País de nacimiento': player['País de nacimiento'] ?? '',
    Pie: player['Pie'] ?? '',
    Altura: player['Altura'] ?? '',
    'Valor de mercado (Transfermarkt)': rawValue,
    'Vencimiento contrato': player['Vencimiento contrato'] ?? '',
    'Partidos jugados': player['Partidos jugados'] ?? '',
    'Minutos jugados': player['Minutos jugados'] ?? '',
    Goles: player['Goles'] ?? '',
    xG: player['xG'] ?? '',
    Asistencias: player['Asistencias'] ?? '',
    xA: player['xA'] ?? '',
    'Posición específica': player['Posición específica'] ?? '',
    id: player['id'] ?? '',
    Transfermkt: player['Transfermkt'] ?? '',
    ggScore,
    source,
    contractStatus:
      monthsRemaining === null ? 'ok'
      : monthsRemaining < 7   ? 'critical'
      : monthsRemaining < 13  ? 'warning'
      : 'ok',
    monthsRemaining,
    marketValueFormatted: formatMarketValue(marketValueRaw),
    marketValueRaw,
    minutesPlayed: getNumericValue(player, 'Minutos jugados'),
    ageNum: parseInt(player['Edad'] ?? '0', 10) || 0,
    // Spread all raw columns for stat access
    ...player,
    // Override Posición with canonical after spread
    'Posición': canonicalPos,
  }
}

// ─── MAIN SCORING FUNCTION ────────────────────────────────────────────────────

function getPositionKey(player: Record<string, string>): string | null {
  const rawGeneral = (player['Posición'] ?? '').trim()
  const rawSpecific = (player['Posición específica'] ?? '').trim()
  return resolvePositionKey(rawGeneral, rawSpecific)
}

export function computeGGScores(
  players: (RawExternalPlayer | RawInternalPlayer)[],
  source: EnrichedPlayer['source'],
  precomputedScores?: Map<string, number | null>
): EnrichedPlayer[] {
  if (precomputedScores) {
    return players.map(player => {
      const key = (player['Jugador'] ?? '') + '|' + (player['Equipo'] ?? '')
      const score = precomputedScores.get(key) ?? null
      return enrichPlayer(player as Record<string, string>, score, source)
    })
  }

  // Group players by normalized position key
  const byPosition = new Map<string, (RawExternalPlayer | RawInternalPlayer)[]>()

  for (const p of players) {
    const posKey = getPositionKey(p as Record<string, string>)
    if (!posKey) continue
    if (!byPosition.has(posKey)) byPosition.set(posKey, [])
    byPosition.get(posKey)!.push(p)
  }

  // Compute min/max per metric per position group
  const positionStats = new Map<string, Map<string, { min: number; max: number }>>()

  for (const [posKey, group] of byPosition) {
    const config = SCORING_CONFIG[posKey]
    if (!config) continue
    const stats = new Map<string, { min: number; max: number }>()

    for (const { column } of config) {
      const values = group.map(p => getNumericValue(p as Record<string, string>, column))
      stats.set(column, { min: Math.min(...values), max: Math.max(...values) })
    }
    positionStats.set(posKey, stats)
  }

  // Score each player
  return players.map(player => {
    const posKey = getPositionKey(player as Record<string, string>)

    if (!posKey || !SCORING_CONFIG[posKey]) {
      return enrichPlayer(player as Record<string, string>, null, source)
    }

    const config = SCORING_CONFIG[posKey]
    const stats = positionStats.get(posKey)!
    let score = 0

    for (const { column, weight } of config) {
      const raw = getNumericValue(player as Record<string, string>, column)
      const { min, max } = stats.get(column)!
      const normalized = max > min ? ((raw - min) / (max - min)) * 100 : 50
      score += normalized * (weight / 100)
    }

    return enrichPlayer(player as Record<string, string>, Math.round(score * 10) / 10, source)
  })
}

// ─── NORMALIZATION FOR RADAR ───────────────────────────────────────────────────

export interface PositionMinMax {
  [column: string]: { min: number; max: number }
}

export function computePositionMinMax(
  players: EnrichedPlayer[],
  posKey: string,
  metrics: string[]
): PositionMinMax {
  // player['Posición'] is canonical after enrichment, so POSITION_MAP lookup works directly
  const posPlayers = players.filter(p => {
    const pk = POSITION_MAP[(p['Posición'] ?? '').trim()] ?? ''
    return pk === posKey
  })

  const result: PositionMinMax = {}
  for (const metric of metrics) {
    const values = posPlayers.map(p => {
      const v = p[metric]
      if (typeof v === 'number') return v
      const num = parseFloat(String(v ?? '').replace(',', '.'))
      return isNaN(num) ? 0 : num
    })
    result[metric] = {
      min: values.length ? Math.min(...values) : 0,
      max: values.length ? Math.max(...values) : 1,
    }
  }
  return result
}
