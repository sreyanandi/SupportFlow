import { StationAccountControl } from '../auth/StationSession'
import { motion } from 'motion/react'

import {
  Link,
  NavLink,
} from 'react-router-dom'

import {
  Archive,
  Workflow,
  MessagesSquare,
  Activity,
} from 'lucide-react'

import '../styles/archive.css'
import '../styles/integration.css'
import '../styles/operations.css'


export default function Navbar() {

  return (

    <motion.header

      className="station-navbar"

      initial={{
        opacity: 0,
        y: -15,
      }}

      animate={{
        opacity: 1,
        y: 0,
      }}

      transition={{
        duration: 0.7,
      }}

    >


      {/* Original brand */}

      <div className="brand-group">

        <Link

          to="/"

          className="station-brand"

        >

          support<span>/</span>flow

        </Link>


        <span className="brand-version">

          V.01

        </span>


        <span className="brand-description">

          the midnight support station

        </span>

      </div>


      {/* Navigation controls */}

      <div className="navbar-right phase-eight-nav">


        {/* Phase 6 - Ticket Archive */}

        <NavLink

          to="/archive"

          className={({ isActive }) =>
            `archive-nav-link ${
              isActive ? 'active' : ''
            }`
          }

        >

          <Archive

            size={14}

            strokeWidth={1.6}

          />

          archive

        </NavLink>


        {/* Phase 7 - Integration Engine */}

        <NavLink

          to="/integration"

          className={({ isActive }) =>
            `archive-nav-link engine-nav-link ${
              isActive ? 'active' : ''
            }`
          }

        >

          <Workflow

            size={14}

            strokeWidth={1.6}

          />

          engine

        </NavLink>


        {/* Phase 8 - Two separate pages */}

        <NavLink to="/communication" className={({ isActive }) =>
          `archive-nav-link ${isActive ? 'active' : ''}`}>
          <MessagesSquare size={14} strokeWidth={1.6} />
          comms
        </NavLink>

        <NavLink to="/mission-control" className={({ isActive }) =>
          `archive-nav-link ${isActive ? 'active' : ''}`}>
          <Activity size={14} strokeWidth={1.6} />
          mission
        </NavLink>

        {/* Original station indicator */}

        <StationAccountControl />
        <div className="station-status">

          <span className="status-dot" />

          <span>

            station ready

          </span>

        </div>

      </div>

    </motion.header>
  )
}
