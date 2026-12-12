import { Routes, Route, Navigate } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Clients from './pages/Clients.jsx'
import RawMaterials from './pages/RawMaterials.jsx'
import Stocks from './pages/Stocks.jsx'
import StockMovements from './pages/StockMovements.jsx'
import Deliveries from './pages/Deliveries.jsx'
import NouvelleLivraison from './pages/NouvelleLivraison.jsx'
import DetailLivraison from './pages/DetailLivraison.jsx'
import EditLivraison from './pages/EditLivraison.jsx'
import QRCodePage from './pages/QRCodePage.jsx'
import Traceability from './pages/Traceability.jsx'
import Notifications from './pages/Notifications.jsx'
import Settings from './pages/Settings.jsx'

// Toutes les routes de l'application. Une page = une ligne ici.
export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Login />} />
      <Route element={<MainLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/clients" element={<Clients />} />
        <Route path="/matieres-premieres" element={<RawMaterials />} />
        <Route path="/stocks" element={<Stocks />} />
        <Route path="/mouvements-stock" element={<StockMovements />} />
        <Route path="/livraisons" element={<Deliveries />} />
        <Route path="/livraisons/nouvelle" element={<NouvelleLivraison />} />
        <Route path="/livraisons/:id" element={<DetailLivraison />} />
        <Route path="/livraisons/:id/edit" element={<EditLivraison />} />
        <Route path="/qr-code" element={<QRCodePage />} />
        <Route path="/tracabilite" element={<Traceability />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/parametres" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
