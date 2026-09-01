// API-Football (api-football.com) — IDs verificados contra la API en vivo

export const ARGENTINA_TEAM_ID = 26
export const WORLD_CUP_LEAGUE_ID = 1
export const WORLD_CUP_SEASON = 2026

// Un único punto de entrada: en dev lo resuelve el proxy de Vite,
// en producción el redirect de Netlify hacia la función serverless.
export const FOOTBALL_API_PROXY = '/api/football'

export const WORLD_CUP_LOGO = 'https://media.api-sports.io/football/leagues/1.png'
export const WORLD_CUP_DATES = { start: '2026-06-11', end: '2026-07-19' }

export const POSITION_LABELS_ES: Record<string, string> = {
  Goalkeeper: 'Arquero',
  Defender: 'Defensor',
  Midfielder: 'Mediocampista',
  Attacker: 'Delantero',
}
