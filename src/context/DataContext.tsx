import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { loadAFAData } from '@/services/csvService'
import { computeGGScores, normalizeName } from '@/utils/scoring'
import type { AppData, MonitoringPlayer, RawInternalPlayer } from '@/types'

// Players to move from Selección Mayor to Seguimiento
const MOVE_TO_MONITORING = ['lomonaco']

const DataContext = createContext<AppData | null>(null)

function deduplicateJuveniles(raw: {
  sub15: RawInternalPlayer[]
  sub17: RawInternalPlayer[]
  sub20: RawInternalPlayer[]
  sub23: RawInternalPlayer[]
}) {
  const taken = new Set<string>()

  // sub15: highest priority, no dedup needed
  const sub15 = raw.sub15
  sub15.forEach(p => taken.add(normalizeName(p.Jugador ?? '')))

  const sub17 = raw.sub17.filter(p => !taken.has(normalizeName(p.Jugador ?? '')))
  sub17.forEach(p => taken.add(normalizeName(p.Jugador ?? '')))

  const sub20 = raw.sub20.filter(p => !taken.has(normalizeName(p.Jugador ?? '')))
  sub20.forEach(p => taken.add(normalizeName(p.Jugador ?? '')))

  const sub23 = raw.sub23.filter(p => !taken.has(normalizeName(p.Jugador ?? '')))

  return { sub15, sub17, sub20, sub23 }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>({
    mayor: [],
    sub23: [],
    sub20: [],
    sub17: [],
    sub15: [],
    monitoring: [],
    external: [],
    internal: [],
    normalized: [],
    evolution: [],
    subjectiveMetrics: [],
    loading: true,
    error: null,
    lastUpdated: null,
  })

  useEffect(() => {
    let cancelled = false

    loadAFAData()
      .then(raw => {
        if (cancelled) return

        // Deduplicate juvenile sheets
        const deduped = deduplicateJuveniles({
          sub15: raw.sub15,
          sub17: raw.sub17,
          sub20: raw.sub20,
          sub23: raw.sub23,
        })

        // Score each array with appropriate source label
        const mayorFull = computeGGScores(raw.mayor, 'mayor')

        // Move excluded players (e.g. Lomonaco) from mayor → monitoring
        const mayor = mayorFull.filter(p =>
          !MOVE_TO_MONITORING.some(name => normalizeName(p.Jugador).includes(name))
        )
        const movedToMonitoring: MonitoringPlayer[] = mayorFull
          .filter(p => MOVE_TO_MONITORING.some(name => normalizeName(p.Jugador).includes(name)))
          .map(p => ({
            Jugador: p.Jugador,
            'Nombre jugador': p.Jugador,
            Club: p.Equipo,
            Liga: p.Liga,
            Nacionalidad: String(p['País de nacimiento'] ?? ''),
            Pasaporte: '',
            'Fecha de nacimiento': '',
            Edad: p.Edad,
            'Posición': p['Posición'],
            Rol: '',
            Repre: '',
            Datos: '',
            'Ficha técnica': String(p.Transfermkt ?? ''),
            source: 'seguimiento' as const,
          }))

        const sub23   = computeGGScores(deduped.sub23,    'sub23')
        const sub20   = computeGGScores(deduped.sub20,    'sub20')
        const sub17   = computeGGScores(deduped.sub17,    'sub17')
        const sub15   = computeGGScores(deduped.sub15,    'sub15')

        setData({
          mayor,
          sub23,
          sub20,
          sub17,
          sub15,
          monitoring: [...movedToMonitoring, ...raw.monitoring],
          external: [],
          internal: [],
          normalized: [],
          evolution: [],
          subjectiveMetrics: [],
          loading: false,
          error: null,
          lastUpdated: new Date(),
        })
      })
      .catch(err => {
        if (cancelled) return
        console.error('Error loading AFA data:', err)
        setData(prev => ({
          ...prev,
          loading: false,
          error: err instanceof Error ? err.message : 'Error desconocido al cargar los datos',
        }))
      })

    return () => { cancelled = true }
  }, [])

  return (
    <DataContext.Provider value={data}>
      {children}
    </DataContext.Provider>
  )
}

export function useData(): AppData {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
