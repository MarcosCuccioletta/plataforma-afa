import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import SeleccionMayorPage from '@/pages/SeleccionMayorPage'
import CollectiveAnalysisPage from '@/pages/CollectiveAnalysisPage'
import SquadPlayerDetailPage from '@/pages/SquadPlayerDetailPage'
import JuvenilesPage from '@/pages/JuvenilesPage'
import MonitoringPage from '@/pages/MonitoringPage'
import PlayerDetailPage from '@/pages/PlayerDetailPage'
import ComparisonPage from '@/pages/ComparisonPage'
import EstadisticasColectivasPage from '@/pages/EstadisticasColectivasPage'
import FormationPage from '@/pages/FormationPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<SeleccionMayorPage />} />
          <Route path="/seleccion/jugador/:id" element={<SquadPlayerDetailPage />} />
          <Route path="/analisis-colectivo" element={<CollectiveAnalysisPage />} />
          <Route path="/juveniles" element={<JuvenilesPage />} />
          <Route path="/seguimiento" element={<MonitoringPage />} />
          <Route path="/estadisticas" element={<EstadisticasColectivasPage />} />
          <Route path="/comparacion" element={<ComparisonPage />} />
          <Route path="/formacion" element={<FormationPage />} />
          <Route path="/jugador/:id" element={<PlayerDetailPage />} />
          {/* Cualquier ruta vieja/desconocida (ej. links o accesos directos guardados
              de una versión anterior, como /plantel) redirige a Selección Mayor en
              vez de quedar en blanco: React Router no renderiza nada si ninguna
              <Route> matchea. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
