/** Rutas principales de la aplicación. */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { HomePage } from '@/pages/HomePage'
import { LabsPage } from '@/pages/labs/LabsPage'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { ConfigPage } from '@/pages/ConfigPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/labs" element={<LabsPage />} />
        <Route path="/labs/:projectId" element={<LabsPage />} />
        <Route path="/editor" element={<Navigate to="/labs" replace />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/config" element={<ConfigPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
