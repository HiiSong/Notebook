import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminHome from './pages/admin/AdminHome'
import AdminLayout from './pages/admin/AdminLayout'
import AdminNodePage from './pages/admin/AdminNode'
import Login from './pages/admin/Login'
import Reader from './pages/Reader'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Reader kind="public" />}>
          <Route index element={null} />
          <Route path="n/:id" element={null} />
        </Route>
        <Route path="/s/:token" element={<Reader kind="share" />}>
          <Route index element={null} />
          <Route path="n/:id" element={null} />
        </Route>
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminHome />} />
          <Route path="n/:id" element={<AdminNodePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
