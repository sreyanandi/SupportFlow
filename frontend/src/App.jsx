import { StationSessionProvider } from './auth/StationSession'
import { useEffect } from 'react'

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom'

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from 'motion/react'


// Existing pages

import Home from './pages/Home'
import TicketPage from './pages/TicketPage'
import ArchivePage from './pages/ArchivePage'


// Phase 7 page

import IntegrationPage from './pages/IntegrationPage'
import CommunicationPage from './pages/CommunicationPage'
import MissionControlPage from './pages/MissionControlPage'


// ========================================
// SUPPORTFLOW
// ANIMATED PAGE TRANSITIONS
// ========================================

function PageTransition({ children }) {

  const reducedMotion = useReducedMotion()

  useEffect(() => {

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    })

  }, [])


  return (

    <motion.div

      initial={
        reducedMotion
          ? false
          : { opacity: 0 }
      }

      animate={{
        opacity: 1,
      }}

      exit={{
        opacity: 0,
      }}

      transition={{
        duration: reducedMotion ? 0 : 0.35,
        ease: 'easeInOut',
      }}

    >

      {children}

    </motion.div>
  )
}


// ========================================
// WEBSITE ROUTES
// ========================================

function AnimatedRoutes() {

  const location = useLocation()

  return (

    <AnimatePresence

      mode="wait"

      initial={false}

    >

      <PageTransition key={location.pathname}>

        <Routes location={location}>


          {/* Page 01 - Support Station */}

          <Route

            path="/"

            element={<Home />}

          />


          {/* Page 02 - Ticket Printer */}

          <Route

            path="/ticket/:ticketId"

            element={<TicketPage />}

          />


          {/* Page 03 - Ticket Archive */}

          <Route

            path="/archive"

            element={<ArchivePage />}

          />


          {/* Page 04 - Integration Engine */}

          <Route

            path="/integration"

            element={<IntegrationPage />}

          />


          {/* Pages 05 and 06 - Phase 8 */}

          <Route path="/communication" element={<CommunicationPage />} />
          <Route path="/mission-control" element={<MissionControlPage />} />

          {/* Unknown routes */}

          <Route

            path="*"

            element={<Navigate to="/" replace />}

          />

        </Routes>

      </PageTransition>

    </AnimatePresence>
  )
}


// ========================================
// MAIN APPLICATION
// ========================================

export default function App() {

  return (

    <BrowserRouter>

      <StationSessionProvider><AnimatedRoutes /></StationSessionProvider>

    </BrowserRouter>
  )
}
