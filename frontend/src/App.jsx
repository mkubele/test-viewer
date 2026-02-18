import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ProjectDetail from './pages/ProjectDetail'
import RunDetail from './pages/RunDetail'
import Layout from './components/Layout'

function ProtectedRoute({ children }) {
  const user = localStorage.getItem('rv_user')
  const pass = localStorage.getItem('rv_pass')
  if (!user || !pass) {
    return <Navigate to="/login" replace />
  }
  return <Layout>{children}</Layout>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/:projectId"
        element={
          <ProtectedRoute>
            <ProjectDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/:projectId/runs/:runId"
        element={
          <ProtectedRoute>
            <RunDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="*"
        element={
          localStorage.getItem('rv_user') ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  )
}
