// App.jsx — v3.4.4
// - Eliminado handleRedirectResult (ya no se necesita con plugin nativo)

import React, { useEffect, lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase/firebaseInit'
import notificationService from './firebase/notificationService'
import { isTauri, openExternal } from './platform'

import Navbar            from './components/Navbar'
import Footer, { CompactFooter } from './components/Footer'
import WelcomeModal      from './components/WelcomeModal'
import Loading           from './components/Loading'
import ScrollToTopButton from './components/ScrollToTopButton'

const Home         = lazy(() => import('./pages/Home'))
const Nacional     = lazy(() => import('./pages/Nacional'))
const INSA         = lazy(() => import('./pages/INSA'))
const Login        = lazy(() => import('./pages/Login'))
const Register     = lazy(() => import('./pages/Register'))
const Profile      = lazy(() => import('./pages/Profile'))
const Estadisticas = lazy(() => import('./pages/Estadisticas'))
const Privacy      = lazy(() => import('./pages/Privacy'))
const NotFound     = lazy(() => import('./pages/NotFound'))

import './styles/App.css'

function AppContent() {
  const location = useLocation()
  const isMapRoute =
    location.pathname === '/' ||
    location.pathname === '/nacional' ||
    location.pathname === '/insa'

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        notificationService.inicializar(user.uid)
      } else {
        notificationService.detenerDesktop()
      }
    })
    return () => {
      unsub()
      notificationService.detenerDesktop()
    }
  }, [])

  useEffect(() => {
    if (!isTauri()) return undefined

    const onDocumentClick = (event) => {
      if (event.defaultPrevented) return
      const anchor = event.target?.closest?.('a[href]')
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href) return
      if (/^(https?:\/\/|mailto:)/i.test(href)) {
        event.preventDefault()
        void openExternal(href)
      }
    }

    document.addEventListener('click', onDocumentClick)
    return () => document.removeEventListener('click', onDocumentClick)
  }, [])

  return (
    <div className="app-container">
      <Navbar />
      {location.pathname !== '/privacy' && <WelcomeModal />}

      <main className="main-content">
        <Suspense fallback={<Loading message="Cargando..." />}>
          <Routes>
            <Route path="/"             element={<Home />} />
            <Route path="/nacional"     element={<Nacional />} />
            <Route path="/insa"         element={<INSA />} />
            <Route path="/login"        element={<Login />} />
            <Route path="/register"     element={<Register />} />
            <Route path="/perfil"       element={<Profile />} />
            <Route path="/estadisticas" element={<Estadisticas />} />
            <Route path="/privacy"      element={<Privacy />} />
            <Route path="*"             element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      {isMapRoute ? <CompactFooter /> : <Footer />}
      <ScrollToTopButton />
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  )
}

export default App
