import { useMemo, useState, type ReactNode } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip,
} from 'recharts'
import { useFootballData } from '@/hooks/useFootballData'
import { getPlayerStatistics } from '@/services/footballApiService'
import { POSITION_LABELS_ES } from '@/constants/football'
import PlayerPhoto from '@/components/football/PlayerPhoto'
import Speedometer from '@/components/charts/Speedometer'
import EmptyState from '@/components/ui/EmptyState'
import type { PlayerCompetitionStats } from '@/types/football'

// ─── Icons (small, consistent stroke set) ──────────────────────────────────
function Icon({ path, className }: { path: string; className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={path} />
    </svg>
  )
}
const ICONS = {
  general: 'M4 6h16M4 12h16M4 18h7',
  metricas: 'M7 20V10m5 10V4m5 16v-7',
  fisico: 'M13 10V3L4 14h7v7l9-11h-7z',
  nutricion: 'M12 21C7 17 4 13.5 4 9.5 4 6.5 6.2 4 9 4c1.5 0 2.6.7 3 1.7C12.4 4.7 13.5 4 15 4c2.8 0 5 2.5 5 5.5 0 4-3 7.5-8 11z',
  medicina: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3zM12 8v6M9 11h6',
  psicologia: 'M9.5 3a4.5 4.5 0 00-4.4 5.5A4 4 0 007 16v2a2 2 0 002 2h1v-3M14.5 3a4.5 4.5 0 014.4 5.5A4 4 0 0117 16v2a2 2 0 01-2 2h-1v-3M9.5 3c1 0 1.8.6 2 1.5M14.5 3c-1 0-1.8.6-2 1.5v13',
  neurociencia: 'M12 2a5 5 0 015 5c0 1.6-.8 2.7-1.6 3.6M12 2a5 5 0 00-5 5c0 1.6.8 2.7 1.6 3.6M6.4 10.6C5 11.4 4 12.8 4 14.5 4 17 6 19 8.5 19c.7 0 1.3-.2 1.9-.4M17.6 10.6c1.4.8 2.4 2.2 2.4 3.9 0 2.5-2 4.5-4.5 4.5-.7 0-1.3-.2-1.9-.4M9.5 18.6V21h5v-2.4',
  coach: 'M9 17V7a3 3 0 016 0v10M4 21h16M6 21v-4a2 2 0 012-2h8a2 2 0 012 2v4',
  lock: 'M12 15v2m-5 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H7a2 2 0 00-2 2v6a2 2 0 002 2zm1-10V7a4 4 0 118 0v4H8z',
}

interface Section { id: string; label: string; icon: string }
const SECTIONS: Section[] = [
  { id: 'general', label: 'General', icon: ICONS.general },
  { id: 'metricas', label: 'Métricas', icon: ICONS.metricas },
  { id: 'fisico', label: 'Físico', icon: ICONS.fisico },
  { id: 'nutricion', label: 'Nutrición', icon: ICONS.nutricion },
  { id: 'medicina', label: 'Medicina', icon: ICONS.medicina },
  { id: 'psicologia', label: 'Psicología', icon: ICONS.psicologia },
  { id: 'neurociencia', label: 'Neurociencia', icon: ICONS.neurociencia },
  { id: 'coach', label: 'Cuerpo técnico', icon: ICONS.coach },
]

const VISION_CONTENT: Record<string, { title: string; blurb: string; rows: string[] }> = {
  fisico: {
    title: 'Físico / GPS',
    blurb: 'Se completaría integrando chalecos GPS (Catapult, StatSports) en entrenamientos y partidos.',
    rows: ['Velocidad máxima y distancia recorrida', 'Sprints y aceleraciones por sesión', 'Carga aguda:crónica y riesgo de lesión'],
  },
  nutricion: {
    title: 'Nutrición',
    blurb: 'Se completaría con el plan de trabajo del nutricionista del cuerpo médico.',
    rows: ['Composición corporal (% grasa, masa magra)', 'Plan nutricional e hidratación', 'Evolución de peso e IMC en el tiempo'],
  },
  medicina: {
    title: 'Medicina',
    blurb: 'Se completaría con el prontuario médico y los partes de cada convocatoria.',
    rows: ['Historial de lesiones y tiempos de recuperación', 'Estado físico actual (apto / en seguimiento)', 'Estudios y controles periódicos'],
  },
  psicologia: {
    title: 'Psicología',
    blurb: 'Se completaría con evaluaciones del departamento de psicología deportiva.',
    rows: ['Perfil motivacional y manejo de presión', 'Nivel de estrés competitivo', 'Cohesión grupal y liderazgo'],
  },
  neurociencia: {
    title: 'Neurociencia',
    blurb: 'Se completaría con testing cognitivo especializado (ej. plataformas de neurotracking).',
    rows: ['Tiempo de reacción y anticipación', 'Toma de decisiones bajo presión', 'Carga cognitiva en partido'],
  },
  coach: {
    title: 'Cuerpo técnico',
    blurb: 'Espacio para que el cuerpo técnico registre seguimiento cualitativo del jugador.',
    rows: ['Notas y objetivos de desarrollo', 'Minutos por rol / esquema táctico', 'Feedback de cada convocatoria'],
  },
}

function VisionPanel({ id }: { id: string }) {
  const content = VISION_CONTENT[id]
  return (
    <div className="card-apple p-6 relative overflow-hidden">
      <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-brand-gold/15 text-brand-gold text-2xs font-bold tracking-wide uppercase">
        Próximamente
      </div>
      <h3 className="text-base font-semibold text-apple-gray-800 dark:text-white mb-1">{content.title}</h3>
      <p className="text-sm text-apple-gray-500 dark:text-apple-gray-400 max-w-lg mb-5">{content.blurb}</p>
      <div className="grid sm:grid-cols-3 gap-3">
        {content.rows.map(row => (
          <div key={row} className="flex items-start gap-2.5 p-3 rounded-xl bg-apple-gray-50 dark:bg-apple-gray-800/60 border border-dashed border-apple-gray-300 dark:border-apple-gray-700">
            <Icon path={ICONS.lock} className="w-4 h-4 text-apple-gray-400 shrink-0 mt-0.5" />
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 leading-snug">{row}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="text-center">
      <p className="text-lg font-bold text-apple-gray-800 dark:text-white leading-tight">{value ?? '—'}</p>
      <p className="text-2xs text-apple-gray-400 uppercase tracking-wide">{label}</p>
    </div>
  )
}

function pctOf(part: number | null, total: number | null): number | null {
  if (!part || !total) return null
  return Math.round((part / total) * 100)
}

function CompetitionCard({ s }: { s: PlayerCompetitionStats }) {
  return (
    <div className="card-apple p-4">
      <div className="flex items-center gap-2 mb-3">
        <img src={s.league.logo} alt={s.league.name} className="w-5 h-5 object-contain" />
        <p className="text-sm font-semibold text-apple-gray-800 dark:text-white">{s.league.name}</p>
        <span className="text-xs text-apple-gray-400">· {s.team.name} · {s.league.season}</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        <StatBox label="Partidos" value={s.games.appearences} />
        <StatBox label="Minutos" value={s.games.minutes} />
        <StatBox label="Goles" value={s.goals.total ?? 0} />
        <StatBox label="Asist." value={s.goals.assists ?? 0} />
        <StatBox label="Rating" value={s.games.rating ? Number(s.games.rating).toFixed(1) : null} />
        <StatBox label="Amarillas" value={s.cards.yellow ?? 0} />
        <StatBox label="Tiros" value={s.shots.total} />
        <StatBox label="Tiros al arco" value={s.shots.on} />
        <StatBox label="Pases" value={s.passes.total} />
        <StatBox label="Precisión pases" value={s.passes.accuracy !== null ? `${s.passes.accuracy}%` : null} />
        <StatBox label="Duelos ganados" value={s.duels.won} />
        <StatBox label="Regates" value={s.dribbles.success} />
      </div>
    </div>
  )
}

function TabButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: string; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
        active
          ? 'bg-brand-blue text-white shadow-apple'
          : 'text-apple-gray-600 dark:text-apple-gray-400 hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800'
      }`}
    >
      <Icon path={icon} className="w-4 h-4 shrink-0" />
      {children}
    </button>
  )
}

export default function SquadPlayerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const playerId = Number(id)
  const [section, setSection] = useState('general')

  const { data, loading, error } = useFootballData(() => getPlayerStatistics(playerId), [playerId])
  const latest = useMemo(() => data?.statistics[0] ?? null, [data])

  const score = useMemo(() => {
    if (!latest?.games.rating) return 50
    return Math.max(0, Math.min(100, Number(latest.games.rating) * 10))
  }, [latest])

  const radarData = useMemo(() => {
    if (!latest) return []
    return [
      { subject: 'Duelos', value: pctOf(latest.duels.won, latest.duels.total) ?? 0 },
      { subject: 'Pases', value: latest.passes.accuracy ?? 0 },
      { subject: 'Tiros', value: pctOf(latest.shots.on, latest.shots.total) ?? 0 },
      { subject: 'Regates', value: pctOf(latest.dribbles.success, latest.dribbles.attempts) ?? 0 },
      { subject: 'Minutos/PJ', value: latest.games.appearences ? Math.min(100, Math.round(((latest.games.minutes ?? 0) / latest.games.appearences / 90) * 100)) : 0 },
    ]
  }, [latest])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-brand-blue border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="max-w-screen-lg mx-auto px-4 sm:px-6 py-8 space-y-3">
        <EmptyState
          title="Sin datos para este jugador"
          description={error ?? 'La API no devolvió estadísticas para este jugador en las últimas temporadas.'}
          icon="error"
        />
        <Link to="/" className="text-sm text-brand-blue hover:underline">← Volver a Selección Mayor</Link>
      </div>
    )
  }

  const { player, statistics } = data

  return (
    <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <Link to="/" className="text-xs text-apple-gray-500 hover:text-brand-blue transition-colors">← Selección Mayor</Link>

      {/* Hero */}
      <div
        className="relative overflow-hidden rounded-2xl p-6 sm:p-7"
        style={{ background: 'linear-gradient(135deg, #003DA5 0%, #002a73 55%, #0D0D0D 100%)' }}
      >
        <div className="absolute inset-0 opacity-[0.08] pointer-events-none" style={{
          backgroundImage: 'radial-gradient(circle at 15% 25%, white 1px, transparent 1px), radial-gradient(circle at 85% 70%, white 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }} />
        <div className="relative flex flex-wrap items-center gap-5">
          <PlayerPhoto
            src={player.photo}
            name={player.name}
            className="w-24 h-24 rounded-2xl text-2xl shrink-0 ring-2 ring-white/20 shadow-apple-lg"
          />
          <div className="flex-1 min-w-[220px]">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-white tracking-tight">{player.name}</h1>
              {latest?.games.number && (
                <span className="px-2 py-0.5 rounded-md bg-white/15 text-white text-xs font-bold">#{latest.games.number}</span>
              )}
            </div>
            <p className="text-sm text-white/70 mt-0.5">
              {latest ? POSITION_LABELS_ES[latest.games.position] ?? latest.games.position : ''} · {player.age} años · {latest?.team.name}
            </p>
            <p className="text-xs text-white/50 mt-1">
              {player.birth.place}, {player.birth.country} · {player.height ?? '?'} cm · {player.weight ?? '?'} kg
              {player.injured && <span className="ml-2 text-red-300 font-medium">● Lesionado</span>}
            </p>
          </div>
          <div className="bg-white/10 rounded-xl px-3 py-2">
            <Speedometer value={score} label="Score" />
          </div>
        </div>
      </div>

      {/* Body: sidebar + content */}
      <div className="flex flex-col lg:flex-row gap-5">
        <div className="lg:w-56 shrink-0 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1">
          {SECTIONS.map(s => (
            <div key={s.id} className="shrink-0 lg:shrink lg:w-full">
              <TabButton active={section === s.id} onClick={() => setSection(s.id)} icon={s.icon}>
                {s.label}
              </TabButton>
            </div>
          ))}
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          {section === 'general' && (
            <div className="space-y-4">
              {latest && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 card-apple p-4">
                    <h3 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-3">
                      Temporada actual — {latest.league.name}
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                      <StatBox label="Partidos" value={latest.games.appearences} />
                      <StatBox label="Minutos" value={latest.games.minutes} />
                      <StatBox label="Goles" value={latest.goals.total ?? 0} />
                      <StatBox label="Asistencias" value={latest.goals.assists ?? 0} />
                    </div>
                  </div>
                  <div className="card-apple p-4">
                    <h3 className="text-sm font-semibold text-apple-gray-700 dark:text-apple-gray-300 mb-1">Rendimiento</h3>
                    <ResponsiveContainer width="100%" height={160}>
                      <RadarChart data={radarData} margin={{ top: 5, right: 15, bottom: 5, left: 15 }}>
                        <PolarGrid stroke="#374151" strokeOpacity={0.4} />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9, fill: '#9CA3AF' }} tickLine={false} />
                        <Radar dataKey="value" stroke="#74ACDF" fill="#74ACDF" fillOpacity={0.3} strokeWidth={2} />
                        <Tooltip contentStyle={{ backgroundColor: '#1D1D1F', border: '1px solid rgba(110,110,115,0.3)', borderRadius: 8, fontSize: 11 }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
              <div className="rounded-lg border border-amber-300/40 bg-amber-50 dark:bg-amber-900/15 dark:border-amber-800/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                Datos de club y competición según API-Football. Con un plan superior sumaríamos xA, pases progresivos y mapas de calor por jugador.
              </div>
            </div>
          )}

          {section === 'metricas' && (
            <div className="space-y-3">
              {statistics.length === 0 && <p className="text-sm text-apple-gray-400">Sin estadísticas de competición disponibles.</p>}
              {statistics.map((s, i) => <CompetitionCard key={i} s={s} />)}
            </div>
          )}

          {['fisico', 'nutricion', 'medicina', 'psicologia', 'neurociencia', 'coach'].includes(section) && (
            <VisionPanel id={section} />
          )}
        </div>
      </div>
    </div>
  )
}
