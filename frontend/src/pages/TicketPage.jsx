import { useStationSession } from '../auth/sessionContext'
import { useLiveTicket } from '../hooks/useLiveRecords'
import {
  useEffect,
  useState,
} from 'react'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import {
  Link,
  useParams,
  useLocation,
  useNavigate,
} from 'react-router-dom'

import {
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react'


// Original atmospheric components

import Starfield from '../components/Starfield'
import Moon from '../components/Moon'
import Landscape from '../components/Landscape'
import Navbar from '../components/Navbar'


// Interactive components

import Pixel from '../components/Pixel'

import TicketPrinter
  from '../components/TicketPrinter'


// Ticket service

import {
  getTickets,
} from '../services/ticketService'


// Styles

import '../styles/atmosphere.css'
import '../styles/pixel.css'
import '../styles/complaint.css'
import '../styles/ticket.css'
import '../styles/ticket-page.css'


// ========================================
// SUPPORTFLOW
// PAGE 02 - THE TICKET PRINTER
// ========================================


export default function TicketPage() {
  const { session } = useStationSession()


  // 01. Read ticket ID from URL

  const { ticketId } = useParams()

  const location = useLocation()

  const navigate = useNavigate()

  const reducedMotion = useReducedMotion()


  // 02. Retrieve existing ticket

  const [localRecord] = useState(() => {
    if (session) return { ticket:null,error:'' }

    try {

      const tickets = getTickets()

      const savedTicket = tickets.find(

        (item) => item.id === ticketId

      )


      return {

        ticket: savedTicket || null,

        error: savedTicket

          ? ''

          : 'This ticket could not be found in your browser.',

      }

    } catch {

      return {

        ticket: null,

        error: 'Unable to retrieve your saved tickets.',

      }
    }

  })


  const liveRecord = useLiveTicket(session, ticketId)
  const { ticket, error, loading } = session ? liveRecord : localRecord


  // 03. Animate newly generated tickets only

  const [isPrinting, setIsPrinting] =
    useState(() =>

      Boolean( (session || ticket) && location.state?.animatePrint )

    )


  // 04. Complete the printing animation

  useEffect(() => {

    if (!ticket || !isPrinting) {
      return
    }


    const timer = setTimeout(() => {


      setIsPrinting(false)


      // Remove animation instruction from
      // the browser's current history entry

      navigate(

        location.pathname,

        {

          replace: true,

          state: null,

        }

      )

    }, reducedMotion ? 0 : 1800)


    return () => {

      clearTimeout(timer)

    }

  }, [

    ticket,

    isPrinting,

    reducedMotion,

    navigate,

    location.pathname,

  ])


  // 05. Calculate Pixel's expression

  let pixelState = 'idle'

  let pixelMessage

  let pixelStatusLabel


  if (loading) { pixelState = 'processing'; pixelMessage = 'retrieving your little ticket...'; pixelStatusLabel = 'checking live record' } else if (error) { pixelState = 'error'

    pixelMessage =
      "oops! i couldn't find that ticket."

    pixelStatusLabel =
      'ticket unavailable'

  } else if (isPrinting) {

    pixelState = 'processing'

    pixelMessage =
      'hold on... printing your little ticket!'

    pixelStatusLabel =
      'printing support ticket'

  } else if (ticket) {

    pixelState = 'success'

    pixelMessage =
      "ticket delivered! you're in good hands."

    pixelStatusLabel =
      session ? 'live ticket confirmed' : 'local ticket created'

  }


  return (

    <main

      className="midnight-station pixel-home phase-four ticket-page"

    >


      {/* 01. Original cinematic background */}

      <Starfield />

      <Moon />

      <Landscape />


      {/* 02. Original navigation */}

      <Navbar />


      {/* 03. Page content */}

      <section className="station-content">


        {/* Ticket page introduction */}

        <motion.div

          className="station-intro"

          initial={
            reducedMotion
              ? false
              : {
                  opacity: 0,
                  y: 25,
                }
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

            02 / THE TICKET PRINTER

          </p>


          <h1 className="station-heading">

            a little ticket,

            <br />

            <span>

              a little hope.

            </span>

          </h1>


          <p className="station-description">

            Every problem deserves a solution.

            <br />

            Keep this little piece of hope for reference.

          </p>

        </motion.div>


        {/* Two-column workspace */}

        <div className="station-workspace ticket-page-workspace">


          {/* Left side - Pixel */}

          <motion.div

            className="station-pixel-area"

            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    x: -20,
                  }
            }

            animate={{
              opacity: 1,
              x: 0,
            }}

            transition={{
              duration: reducedMotion ? 0 : 0.8,
              delay: reducedMotion ? 0 : 0.2,
            }}

          >

            <Pixel

              state={pixelState}

              message={pixelMessage}

              statusLabel={pixelStatusLabel}

            />


            {/* Supporting message */}

            {ticket && !isPrinting && (

              <motion.div

                className="ticket-page-message"

                initial={{ opacity: 0 }}

                animate={{ opacity: 1 }}

              >

                <span className="ticket-page-star">

                  ✦

                </span>

                <p>

                  one little step closer
                  to a solution.

                </p>

                <span>

                  {session ? 'Your ticket is confirmed in Salesforce.' : 'Your ticket is safely stored in this browser.'}

                </span>

              </motion.div>

            )}


            {/* Return to homepage */}

            <Link

              to="/"

              className="ticket-back-button"

            >

              <ArrowLeft size={16} />

              BACK TO SUPPORT STATION

            </Link>

          </motion.div>


          {/* Right side - Vintage printer */}

          <motion.div

            className="station-printer-area"

            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    x: 20,
                  }
            }

            animate={{
              opacity: 1,
              x: 0,
            }}

            transition={{
              duration: reducedMotion ? 0 : 0.8,
              delay: reducedMotion ? 0 : 0.2,
            }}

          >

            {ticket ? (

              <TicketPrinter

                key={ticket.id}

                ticket={ticket}

                status={
                  isPrinting
                    ? 'printing'
                    : 'complete'
                }

              />

            ) : (

              <div className="ticket-not-found">

                <AlertTriangle size={32} />

                <h2>

                  {loading ? 'retrieving ticket...' : 'ticket unavailable.'}

                </h2>

                <p>

                  {loading ? 'Waiting for a confirmed live record.' : error} </p>

                <Link

                  to="/"

                  className="ticket-back-button"

                >

                  <ArrowLeft size={15} />

                  RETURN TO STATION

                </Link>

              </div>

            )}

          </motion.div>

        </div>


        {/* Local simulation notice */}

        <p className="station-demo-note">

          {session ? <>✦ LIVE TICKET MODE<br />Confirmed records are retrieved through the secure gateway.</> : <>✦ LOCAL TICKET MODE<br />No live support case has been submitted.</>}

        </p>

      </section>


      {/* 04. Page footer */}

      <footer className="station-footer">

        <span>

          02 / THE TICKET PRINTER

        </span>

        <span>

          BUILT FOR HUMANS ✦

        </span>

      </footer>

    </main>
  )
}