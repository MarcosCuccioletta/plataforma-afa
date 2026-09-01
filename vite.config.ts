import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig(({ mode }) => {
  // Loaded here (Node/server context) so the key never reaches import.meta.env / the client bundle.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      // Vite's default target ('baseline-widely-available') excludes older mobile
      // Safari/Android browsers still in real-world use — a syntax error there fails
      // to parse the whole bundle before React ever mounts, which shows as a blank
      // page with no console error the user can report. es2018 covers those devices.
      target: 'es2018',
    },
    server: {
      proxy: {
        '/sheets-proxy': {
          target: 'https://docs.google.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/sheets-proxy/, ''),
          followRedirects: true,
        },
        // Mirrors netlify/functions/football-api.ts so `npm run dev` works without the Netlify CLI.
        '/api/football': {
          target: 'https://v3.football.api-sports.io',
          changeOrigin: true,
          rewrite: (path) => {
            const url = new URL(path, 'http://localhost')
            const endpoint = url.searchParams.get('endpoint') ?? ''
            url.searchParams.delete('endpoint')
            return `/${endpoint}?${url.searchParams.toString()}`
          },
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('x-apisports-key', env.FOOTBALL_API_KEY ?? '')
            })
          },
        },
      },
    },
  }
})
