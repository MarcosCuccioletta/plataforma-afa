import type { Handler } from '@netlify/functions'

const API_BASE = 'https://v3.football.api-sports.io'

// Whitelist of endpoints the client is allowed to request through this proxy.
// Keeps the function from becoming an open relay to the whole API-Football surface.
const ALLOWED_ENDPOINTS = new Set([
  'status',
  'teams',
  'players',
  'players/squads',
  'players/topscorers',
  'fixtures',
  'fixtures/lineups',
  'fixtures/statistics',
  'standings',
  'teams/statistics',
  'leagues',
])

export const handler: Handler = async (event) => {
  const apiKey = process.env.FOOTBALL_API_KEY
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: 'FOOTBALL_API_KEY no configurada en Netlify' }) }
  }

  const params = new URLSearchParams(event.queryStringParameters as Record<string, string>)
  const endpoint = params.get('endpoint')
  params.delete('endpoint')

  if (!endpoint || !ALLOWED_ENDPOINTS.has(endpoint)) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Endpoint no permitido' }) }
  }

  try {
    const upstream = await fetch(`${API_BASE}/${endpoint}?${params.toString()}`, {
      headers: { 'x-apisports-key': apiKey },
    })
    const body = await upstream.text()

    return {
      statusCode: upstream.status,
      headers: {
        'Content-Type': 'application/json',
        // Short CDN cache: keeps us well under the daily/per-minute API quota
        // without serving stale fixtures/squad data for more than a few minutes.
        'Cache-Control': 'public, max-age=120, s-maxage=300',
      },
      body,
    }
  } catch {
    return { statusCode: 502, body: JSON.stringify({ error: 'No se pudo contactar la API de fútbol' }) }
  }
}
