import { useStationSession } from '../auth/sessionContext'
import { useLiveTickets } from '../hooks/useLiveRecords'
import {
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import { Link } from 'react-router-dom'

import {
  ArrowLeft,
  FileText,
} from 'lucide-react'


// Original atmospheric components

import Starfield from '../components/Starfield'

import Moon from '../components/Moon'

import Landscape from '../components/Landscape'

import Navbar from '../components/Navbar'

import Pixel from '../components/Pixel'


// Phase 6 components

import TicketArchive from '../components/TicketArchive'

import TicketDetails from '../components/TicketDetails'


// Ticket state management

import useTickets from '../hooks/useTickets'

import {
  isTicketOverdue,
} from '../services/ticketService'


// Styles

import '../styles/atmosphere.css'

import '../styles/pixel.css'

import '../styles/complaint.css'

import '../styles/ticket-page.css'

import '../styles/archive.css'


// ========================================
// SUPPORTFLOW
// PAGE 03 - THE TICKET ARCHIVE
// ========================================

function ArchiveView({ data, live = false, staff = false }) {
  const { tickets, error, loading = false, refreshTickets, changeTicketStatus } = data


  const [selectedId, setSelectedId] =
    useState(null)


  const [currentTime, setCurrentTime] =
    useState(() => Date.now())


  const detailsRef = useRef(null)

  const reducedMotion =
    useReducedMotion()


  // Refresh overdue indicators periodically

  useEffect(() => {

    const timer = setInterval(() => {

      setCurrentTime(Date.now())

    }, 30000)


    return () => clearInterval(timer)

  }, [])


  // Retrieve the latest selected ticket

  const selectedTicket =
    tickets.find(
      (ticket) => ticket.id === selectedId
    ) || null


  // Open the selected ticket inspection panel

  function handleSelect(ticketId) {

    setSelectedId(ticketId)

    detailsRef.current?.scrollIntoView({

      behavior: reducedMotion
        ? 'instant'
        : 'smooth',

      block: 'start',

    })
  }


  // Calculate Pixel's expression

  let pixelState = 'idle'

  let pixelMessage =
    'every little ticket has a story.'

  let pixelStatusLabel =
    'archive ready'


  if (error) {

    pixelState = 'error'

    pixelMessage =
      "oops! i couldn't open the archive."

    pixelStatusLabel =
      'archive unavailable'

  } else if (
    selectedTicket?.status === 'Resolved' ||
    selectedTicket?.status === 'Closed'
  ) {

    pixelState = 'success'

    pixelMessage =
      'another little problem solved!'

    pixelStatusLabel =
      'ticket resolved'

  } else if (
    selectedTicket &&
    (
      selectedTicket.status === 'Escalated' ||
      isTicketOverdue(
        selectedTicket,
        currentTime
      )
    )
  ) {

    pixelState = 'escalated'

    pixelMessage =
      'this needs some extra attention!'

    pixelStatusLabel =
      'attention recommended'

  } else if (
    selectedTicket?.status === 'In Progress'
  ) {

    pixelState = 'processing'

    pixelMessage =
      'a little progress is still progress.'

    pixelStatusLabel =
      'ticket in progress'

  } else if (selectedTicket) {

    pixelMessage =
      "i've kept your little ticket safe."

    pixelStatusLabel =
      live ? 'live ticket retrieved' : 'local ticket retrieved'

  } else if (tickets.length === 0) {

    pixelMessage =
      'no little tickets to look after yet.'
  }


  return (

    <main className="midnight-station pixel-home phase-four archive-page">


      {/* 01. Original cinematic atmosphere */}

      <Starfield />

      <Moon />

      <Landscape />


      {/* 02. Shared navigation */}

      <Navbar />


      {/* 03. Archive page content */}

      <section className="station-content">


        {/* Original typography and heading style */}

        <motion.div

          className="station-intro"

          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 25 }
          }

          animate={{
            opacity: 1,
            y: 0,
          }}

          transition={{
            duration: reducedMotion ? 0 : 0.8,
          }}

        >

          <p className="station-eyebrow">

            03 / THE TICKET ARCHIVE

          </p>


          <h1 className="station-heading">

            every complaint

            <br />

            <span>

              has a story.

            </span>

          </h1>


          <p className="station-description">

            Your little pieces of hope,
            all in one place.

            <br />

            Find, revisit and track your
            support tickets.

          </p>

        </motion.div>


        {/* 04. Pinned ticket archive */}

        <motion.div

          className="archive-page-board"

          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 20 }
          }

          animate={{
            opacity: 1,
            y: 0,
          }}

          transition={{
            duration: reducedMotion ? 0 : 0.6,
            delay: reducedMotion ? 0 : 0.2,
          }}

        >

          <TicketArchive

            tickets={tickets}

            selectedId={selectedId}

            onSelect={handleSelect}

            onRefresh={refreshTickets}

            error={error} loading={loading} currentTime={currentTime}

          />

        </motion.div>


        {/* 05. Pixel and ticket inspection workspace */}

        <div

          ref={detailsRef}

          className="station-workspace archive-inspection-workspace"

        >


          {/* Left side - Original Pixel */}

          <div className="station-pixel-area">

            <Pixel

              state={pixelState}

              message={pixelMessage}

              statusLabel={pixelStatusLabel}

            />


            <Link

              to="/"

              className="ticket-back-button"

            >

              <ArrowLeft size={16} />

              BACK TO SUPPORT STATION

            </Link>

          </div>


          {/* Right side - Selected ticket details */}

          <div className="archive-inspection-area">

            {selectedTicket ? (

              <motion.div

                key={selectedTicket.id}

                initial={
                  reducedMotion
                    ? false
                    : { opacity: 0, y: 12 }
                }

                animate={{
                  opacity: 1,
                  y: 0,
                }}

                transition={{
                  duration: reducedMotion ? 0 : 0.3,
                }}

              >

                <TicketDetails

                  ticket={selectedTicket}

                  onClose={() =>
                    setSelectedId(null)
                  }

                  onStatusChange={changeTicketStatus}
                  canChangeStatus={!live || staff}

                  currentTime={currentTime}

                />

              </motion.div>

            ) : (

              <div className="archive-select-ticket">

                <FileText size={38} />

                <h2>pick a little ticket.</h2>

                <p>

                  Select a paper ticket from the
                  archive board to view its details
                  and activity history.

                </p>

              </div>

            )}

          </div>

        </div>


        {/* 06. Local simulation notice */}

        <p className="station-demo-note">

          {live ? <>✦ LIVE ARCHIVE MODE<br />{staff ? 'Authorized staff records.' : 'Only tickets owned by this account.'}<br />Records are retrieved through the secure gateway.</> : <>✦ LOCAL ARCHIVE MODE<br />Tickets and status changes are saved in this browser.<br />No live support case is submitted yet.</>}

        </p>

      </section>


      {/* 07. Original footer style */}

      <footer className="station-footer">

        <span>

          03 / THE TICKET ARCHIVE

        </span>

        <span>

          BUILT FOR HUMANS ✦

        </span>

      </footer>

    </main>
  )
}

function DemoArchive() { const data=useTickets(); return <ArchiveView data={data} /> }
function LiveArchive({session}) { const data=useLiveTickets(session); return <ArchiveView data={data} live staff={session.role==='agent'||session.role==='admin'} /> }
export default function ArchivePage() { const {session}=useStationSession(); return session?<LiveArchive session={session}/>:<DemoArchive/> }
