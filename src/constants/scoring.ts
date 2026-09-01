// ─── GOOGLE SHEETS CSV URLS ───────────────────────────────────────────────────

const SHEETS_BASE = import.meta.env.DEV
  ? '/sheets-proxy'
  : 'https://docs.google.com'

// AFA Spreadsheet ID
const AFA_ID = '2PACX-1vSvRsSAQN4bbUToT7e901ZIR_P841WOOEVvgY5GHoEoHWUWFcrZFwNuNXkbjLM51AmSFDHRhoBvlLw6'
const AFA_BASE = `${SHEETS_BASE}/spreadsheets/d/e/${AFA_ID}/pub?output=csv`

// Sheet GIDs discovered from published spreadsheet
export const SHEET_URLS = {
  mayor:       `${AFA_BASE}&gid=1826641633`,
  juveniles:   `${AFA_BASE}&gid=1234721543`,  // base youth sheet (sub15/sub17/sub20 + some sub23)
  sub23supp:   `${AFA_BASE}&gid=1364102845`,  // Hoja 5: supplemental SUB-23 players; age 24+ → monitoring
  seguimiento: `${AFA_BASE}&gid=936879278`,
  stats:       `${AFA_BASE}&gid=1908938553`,  // collective match stats
} as const

// ─── COLUMN ALIASES ───────────────────────────────────────────────────────────
// Maps from source CSV column name → canonical column name

export const COLUMN_ALIASES: Record<string, string> = {
  'Dribling completados/90': 'Gambetas completadas/90',
}

// ─── POSITION NORMALIZATION ───────────────────────────────────────────────────
// Maps raw CSV Posición string → scoring position key (canonical)

export const POSITION_MAP: Record<string, string> = {
  // Spanish Wyscout names
  'Portero': 'Arquero',
  'Arquero': 'Arquero',
  'Guardameta': 'Arquero',
  'Defensor central': 'Defensor Central',
  'Defensor Central': 'Defensor Central',
  'Defensa central': 'Defensor Central',
  'Lateral derecho': 'Lateral',
  'Lateral izquierdo': 'Lateral',
  'Lateral': 'Lateral',
  'Carrilero': 'Lateral',
  'Volante central': 'Volante central',
  'Mediocentro': 'Volante central',
  'Mediocentro defensivo': 'Volante central',
  'Pivote': 'Volante central',
  'Volante interno': 'Volante interno',
  'Mediapunta': 'Volante interno',
  'Interior': 'Volante interno',
  'Extremo derecho': 'Extremo',
  'Extremo izquierdo': 'Extremo',
  'Extremo': 'Extremo',
  'Delantero centro': 'Delantero',
  'Delantero': 'Delantero',
  'Segundo delantero': 'Delantero',
  'Ariete': 'Delantero',
}

// ─── SPECIFIC POSITION MAP (English Wyscout codes → canonical) ─────────────

export const SPECIFIC_POSITION_MAP: Record<string, string> = {
  'GK': 'Arquero',
  'CB': 'Defensor Central', 'LCB': 'Defensor Central', 'RCB': 'Defensor Central',
  'LB': 'Lateral', 'RB': 'Lateral', 'LB5': 'Lateral', 'RB5': 'Lateral',
  'DMF': 'Volante central', 'LDMF': 'Volante central', 'RDMF': 'Volante central',
  'LCMF': 'Volante central', 'RCMF': 'Volante central', 'CMF': 'Volante central',
  'AMF': 'Volante interno', 'LAMF': 'Volante interno', 'RAMF': 'Volante interno',
  'LW': 'Extremo', 'RW': 'Extremo', 'LWF': 'Extremo', 'RWF': 'Extremo', 'LMDF': 'Extremo',
  'CF': 'Delantero', 'SS': 'Delantero',
}

// ─── SCORING WEIGHTS ──────────────────────────────────────────────────────────
// All weights per position sum to 100

export interface MetricWeight {
  column: string
  weight: number
}

export const SCORING_CONFIG: Record<string, MetricWeight[]> = {
  'Arquero': [
    { column: 'Duelos aéreos ganados, %',         weight: 25 },
    { column: 'Duelos ganados, %',                weight: 20 },
    { column: 'Pases progresivos/90',    weight: 15 },
    { column: 'Precisión pases largos, %',        weight: 15 },
    { column: 'Pases/90',                         weight: 10 },
    { column: 'Carreras en progresión/90',        weight: 10 },
    { column: 'Interceptaciones/90',              weight: 5  },
  ],
  'Defensor Central': [
    { column: 'Duelos ganados, %',                    weight: 17 },
    { column: 'Duelos defensivos ganados, %',         weight: 18 },
    { column: 'Duelos aéreos ganados, %',             weight: 18 },
    { column: 'Interceptaciones/90',                  weight: 4  },
    { column: 'Precisión pases largos, %',            weight: 7  },
    { column: 'Carreras en progresión/90',            weight: 12 },
    { column: 'Pases hacia adelante/90',              weight: 4  },
    { column: 'Precisión pases hacia adelante, %',    weight: 6  },
    { column: 'Pases progresivos/90',        weight: 14 },
  ],
  'Lateral': [
    { column: 'Acciones de ataque exitosas/90',       weight: 8  },
    { column: 'Duelos ganados, %',                    weight: 9  },
    { column: 'Duelos defensivos ganados, %',         weight: 7  },
    { column: 'Duelos aéreos ganados, %',             weight: 5  },
    { column: 'Pases progresivos/90',        weight: 4  },
    { column: 'Remates/90',                           weight: 5  },
    { column: 'Carreras en progresión/90',            weight: 6  },
    { column: 'xA/90',                                weight: 9  },
    { column: 'Centros precisos/90',                  weight: 7  },
    { column: 'Gambetas completadas/90',              weight: 8  },
    { column: 'Duelos atacantes ganados/90',          weight: 9  },
    { column: 'Toques en el área de penalti/90',      weight: 6  },
    { column: 'Faltas recibidas/90',                  weight: 2  },
    { column: 'Jugadas claves/90',                    weight: 9  },
    { column: 'Ataque en profundidad/90',             weight: 6  },
  ],
  'Volante central': [
    { column: 'Duelos ganados, %',                    weight: 12 },
    { column: 'Duelos defensivos ganados, %',         weight: 12 },
    { column: 'Duelos aéreos ganados, %',             weight: 6  },
    { column: 'Pases progresivos/90',        weight: 18 },
    { column: 'Pases hacia adelante/90',              weight: 13 },
    { column: 'Precisión pases hacia adelante, %',    weight: 13 },
    { column: 'Interceptaciones/90',                  weight: 5  },
    { column: 'Acciones defensivas realizadas/90',    weight: 6  },
    { column: 'Precisión pases largos, %',            weight: 7  },
    { column: 'Entradas/90',                          weight: 8  },
  ],
  'Volante interno': [
    { column: 'Duelos ganados, %',                    weight: 6  },
    { column: 'Duelos defensivos ganados, %',         weight: 4  },
    { column: 'Pases progresivos/90',        weight: 6  },
    { column: 'Pases hacia adelante/90',              weight: 4  },
    { column: 'Precisión pases hacia adelante, %',    weight: 5  },
    { column: 'Interceptaciones/90',                  weight: 2  },
    { column: 'Acciones defensivas realizadas/90',    weight: 7  },
    { column: 'Precisión pases largos, %',            weight: 4  },
    { column: 'Entradas/90',                          weight: 5  },
    { column: 'Carreras en progresión/90',            weight: 4  },
    { column: 'xA/90',                                weight: 7  },
    { column: 'Gambetas completadas/90',              weight: 6  },
    { column: 'Duelos atacantes ganados/90',          weight: 6  },
    { column: 'Toques en el área de penalti/90',      weight: 5  },
    { column: 'Faltas recibidas/90',                  weight: 2  },
    { column: 'Jugadas claves/90',                    weight: 7  },
    { column: 'Ataque en profundidad/90',             weight: 5  },
    { column: 'Acciones de ataque exitosas/90',       weight: 7  },
    { column: 'xG',                                   weight: 8  },
  ],
  'Extremo': [
    { column: 'Duelos ganados, %',                    weight: 8  },
    { column: 'Pases progresivos/90',        weight: 4  },
    { column: 'Carreras en progresión/90',            weight: 8  },
    { column: 'xA/90',                                weight: 12 },
    { column: 'Gambetas completadas/90',              weight: 12 },
    { column: 'Duelos atacantes ganados/90',          weight: 12 },
    { column: 'Toques en el área de penalti/90',      weight: 4  },
    { column: 'Faltas recibidas/90',                  weight: 3  },
    { column: 'Jugadas claves/90',                    weight: 10 },
    { column: 'Ataque en profundidad/90',             weight: 4  },
    { column: 'Acciones de ataque exitosas/90',       weight: 7  },
    { column: 'xG',                                   weight: 5  },
    { column: 'Goles',                                weight: 11 },
  ],
  'Delantero': [
    { column: 'Duelos ganados, %',                    weight: 9  },
    { column: 'xA/90',                                weight: 7  },
    { column: 'Gambetas completadas/90',              weight: 8  },
    { column: 'Duelos atacantes ganados/90',          weight: 8  },
    { column: 'Acciones de ataque exitosas/90',       weight: 8  },
    { column: 'Goles',                                weight: 42 },
    { column: 'Duelos aéreos ganados, %',             weight: 18 },
  ],
}

// ─── RADAR CHART METRICS ──────────────────────────────────────────────────────
// 8 representative metrics per position for radar visualization

export const RADAR_METRICS: Record<string, string[]> = {
  'Arquero': [
    'Duelos aéreos ganados, %',
    'Duelos ganados, %',
    'Pases progresivos/90',
    'Precisión pases largos, %',
    'Pases/90',
    'Carreras en progresión/90',
    'Interceptaciones/90',
    'Acciones defensivas realizadas/90',
  ],
  'Defensor Central': [
    'Duelos ganados, %',
    'Duelos defensivos ganados, %',
    'Duelos aéreos ganados, %',
    'Interceptaciones/90',
    'Precisión pases largos, %',
    'Carreras en progresión/90',
    'Pases progresivos/90',
    'Precisión pases hacia adelante, %',
  ],
  'Lateral': [
    'Acciones de ataque exitosas/90',
    'xA/90',
    'Centros precisos/90',
    'Gambetas completadas/90',
    'Duelos atacantes ganados/90',
    'Duelos defensivos ganados, %',
    'Pases progresivos/90',
    'Jugadas claves/90',
  ],
  'Volante central': [
    'Duelos ganados, %',
    'Duelos defensivos ganados, %',
    'Pases progresivos/90',
    'Pases hacia adelante/90',
    'Precisión pases hacia adelante, %',
    'Interceptaciones/90',
    'Entradas/90',
    'Precisión pases largos, %',
  ],
  'Volante interno': [
    'Duelos ganados, %',
    'Pases progresivos/90',
    'xA/90',
    'Gambetas completadas/90',
    'Duelos atacantes ganados/90',
    'Jugadas claves/90',
    'Acciones de ataque exitosas/90',
    'Interceptaciones/90',
  ],
  'Extremo': [
    'Gambetas completadas/90',
    'xA/90',
    'Duelos atacantes ganados/90',
    'Jugadas claves/90',
    'Carreras en progresión/90',
    'Toques en el área de penalti/90',
    'Acciones de ataque exitosas/90',
    'Duelos ganados, %',
  ],
  'Delantero': [
    'Goles',
    'xA/90',
    'Gambetas completadas/90',
    'Duelos atacantes ganados/90',
    'Acciones de ataque exitosas/90',
    'Duelos ganados, %',
    'Duelos aéreos ganados, %',
    'Toques en el área de penalti/90',
  ],
}

// ─── METRIC LABEL ABBREVIATIONS ──────────────────────────────────────────────

export const METRIC_ABBREVIATIONS: Record<string, string> = {
  'Duelos ganados, %': 'Duelos %',
  'Duelos defensivos ganados, %': 'Def. %',
  'Duelos aéreos ganados, %': 'Aéreos %',
  'Interceptaciones/90': 'Interc.',
  'Precisión pases largos, %': 'Pases L.',
  'Carreras en progresión/90': 'Carreras',
  'Pases hacia adelante/90': 'Pases Adel.',
  'Precisión pases hacia adelante, %': 'Prec. Adel.',
  'Pases progresivos/90': 'Pases Prog.',
  'Precisión pases progresivos, %': 'Prec. Prog.',
  'Acciones de ataque exitosas/90': 'Ataque',
  'Remates/90': 'Remates',
  'xA/90': 'xA',
  'Centros precisos/90': 'Centros',
  'Gambetas completadas/90': 'Gambetas',
  'Duelos atacantes ganados/90': 'At. Gan.',
  'Toques en el área de penalti/90': 'Toques AP',
  'Faltas recibidas/90': 'Faltas R.',
  'Jugadas claves/90': 'J. Claves',
  'Ataque en profundidad/90': 'Profund.',
  'Acciones defensivas realizadas/90': 'Def. Real.',
  'Entradas/90': 'Entradas',
  'xG': 'xG',
  'Goles': 'Goles',
  'Pases/90': 'Pases',
}

// ─── KEY DISPLAY METRICS BY POSITION (General Tab) ───────────────────────────

export const DISPLAY_METRICS: Record<string, string[]> = {
  'Arquero': [
    'Partidos jugados', 'Minutos jugados',
    'Duelos aéreos ganados, %', 'Duelos ganados, %',
    'Pases progresivos/90', 'Precisión pases largos, %',
    'Pases/90', 'Carreras en progresión/90',
    'Interceptaciones/90', 'Acciones defensivas realizadas/90',
  ],
  'Defensor Central': [
    'Partidos jugados', 'Minutos jugados',
    'Duelos ganados, %', 'Duelos defensivos ganados, %', 'Duelos aéreos ganados, %',
    'Interceptaciones/90', 'Pases progresivos/90', 'Carreras en progresión/90',
    'Precisión pases largos, %', 'Precisión pases hacia adelante, %',
  ],
  'Lateral': [
    'Partidos jugados', 'Minutos jugados',
    'Acciones de ataque exitosas/90', 'xA/90', 'Centros precisos/90',
    'Gambetas completadas/90', 'Duelos atacantes ganados/90', 'Jugadas claves/90',
    'Duelos defensivos ganados, %', 'Pases progresivos/90',
  ],
  'Volante central': [
    'Partidos jugados', 'Minutos jugados',
    'Pases progresivos/90', 'Pases hacia adelante/90',
    'Precisión pases hacia adelante, %', 'Duelos ganados, %',
    'Duelos defensivos ganados, %', 'Interceptaciones/90',
    'Entradas/90', 'Precisión pases largos, %',
  ],
  'Volante interno': [
    'Partidos jugados', 'Minutos jugados',
    'Pases progresivos/90', 'xA/90', 'Gambetas completadas/90',
    'Jugadas claves/90', 'Acciones de ataque exitosas/90',
    'Duelos atacantes ganados/90', 'Entradas/90', 'Interceptaciones/90',
  ],
  'Extremo': [
    'Partidos jugados', 'Minutos jugados', 'Goles', 'Asistencias',
    'Gambetas completadas/90', 'xA/90', 'Duelos atacantes ganados/90',
    'Jugadas claves/90', 'Carreras en progresión/90', 'xG',
  ],
  'Delantero': [
    'Partidos jugados', 'Minutos jugados', 'Goles', 'Asistencias',
    'xG', 'xA/90', 'Duelos aéreos ganados, %',
    'Gambetas completadas/90', 'Duelos atacantes ganados/90',
    'Acciones de ataque exitosas/90',
  ],
  '_default': [
    'Partidos jugados', 'Minutos jugados', 'Goles', 'Asistencias',
    'xG', 'xA/90', 'Duelos ganados, %', 'Pases progresivos/90',
    'Carreras en progresión/90', 'Interceptaciones/90',
  ],
}
