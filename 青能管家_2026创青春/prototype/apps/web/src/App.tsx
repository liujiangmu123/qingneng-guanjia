import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { AppFooter } from './components/AppFooter'
import { AppHeader } from './components/AppHeader'
import { RequireRole } from './components/RequireRole'
import { RouteSkeleton } from './components/RouteSkeleton'
import { ScrollToTop } from './components/ScrollToTop'
import { AppStateProvider } from './state/AppStateProvider'
import { ToastProvider } from './state/ToastProvider'
import { useAppState } from './state/app-state'

const HomePage = lazy(() => import('./pages/HomePage'))
const StudentPage = lazy(() => import('./pages/StudentPage'))
const SchoolPage = lazy(() => import('./pages/SchoolPage'))
const DataPage = lazy(() => import('./pages/DataPage'))
const WelcomePage = lazy(() => import('./pages/WelcomePage'))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'))
const ReportPage = lazy(() => import('./pages/ReportPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function AppShell() {
  const { role, reducedMotion } = useAppState()
  const location = useLocation()
  const isWelcome = location.pathname === '/welcome'

  if (!role && !isWelcome) {
    return <Navigate to="/welcome" replace state={{ from: location.pathname }} />
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        跳到主要内容
      </a>
      <ScrollToTop />
      {!isWelcome && <AppHeader />}
      <main id="main-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.24 }}
          >
            <Suspense fallback={<RouteSkeleton />}>
              <Routes location={location}>
                <Route path="/welcome" element={<WelcomePage />} />
                <Route path="/" element={<HomePage />} />
                <Route
                  path="/student"
                  element={
                    <RequireRole allow={['student']}>
                      <StudentPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/school"
                  element={
                    <RequireRole allow={['dorm-manager', 'logistics-admin']}>
                      <SchoolPage />
                    </RequireRole>
                  }
                />
                <Route path="/data" element={<DataPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/report" element={<ReportPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      {!isWelcome && <AppFooter />}
    </div>
  )
}

function App() {
  return (
    <AppStateProvider>
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </AppStateProvider>
  )
}

export default App
