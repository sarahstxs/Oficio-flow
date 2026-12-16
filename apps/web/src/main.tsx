import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import LoginPage from './features/auth/pages/LoginPage'
import PasswordRecoveryCodePage from './features/auth/pages/PasswordRecoveryCodePage'
import PasswordRecoveryEmailPage from './features/auth/pages/PasswordRecoveryEmailPage'
import WelcomePage1 from './features/auth/pages/WelcomePage1'
import WelcomePage2 from './features/auth/pages/WelcomePage2'
import WelcomePage3 from './features/auth/pages/WelcomePage3'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/password-recovery/email" element={<PasswordRecoveryEmailPage />} />
        <Route path="/password-recovery/code" element={<PasswordRecoveryCodePage />} />
        <Route path="/welcome/1" element={<WelcomePage1 />} />
        <Route path="/welcome/2" element={<WelcomePage2 />} />
        <Route path="/welcome/3" element={<WelcomePage3 />} />
        <Route path="*" element={<Navigate to="/welcome/1" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
