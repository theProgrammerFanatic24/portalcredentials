import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Login from './Login.tsx'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import VerifiedLogin from './MainInterface.tsx'
import Register from './Register.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/maininterface" element={<VerifiedLogin />} />
        <Route path="/register" element={<Register/>} />
      </Routes>
    </BrowserRouter>

  </StrictMode>,
)
