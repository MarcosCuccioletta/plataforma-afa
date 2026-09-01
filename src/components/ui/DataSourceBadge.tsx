export default function DataSourceBadge() {
  return (
    <span
      title="Esta sección todavía usa la planilla de scouting (Excel). Se migrará a la API de fútbol cuando el plan contratado cubra estas métricas."
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-medium bg-apple-gray-100 dark:bg-apple-gray-800 text-apple-gray-500 dark:text-apple-gray-400 border border-apple-gray-200 dark:border-apple-gray-700"
    >
      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      Datos de planilla — pendiente migrar a API
    </span>
  )
}
