import { useStationSession } from '../auth/sessionContext'
import { submitLiveTicket } from '../services/liveApi.mjs'
import {
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import { useNavigate } from 'react-router-dom'


// Background components

import Starfield from '../components/Starfield'
import Moon from '../components/Moon'
import Landscape from '../components/Landscape'
import Navbar from '../components/Navbar'


// Interactive components

import Pixel from '../components/Pixel'

import ComplaintMachine
  from '../components/ComplaintMachine'


// Services

import {
  processComplaint,
  validateComplaint,
  PROCESSING_STAGES,
  MAX_COMPLAINT_LENGTH,
} from '../services/complaintService'

import {
  createTicket,
} from '../services/ticketService'


// Styles

import '../styles/atmosphere.css'
import '../styles/pixel.css'
import '../styles/complaint.css'
import '../styles/ticket.css'


// ========================================
// SUPPORTFLOW
// PAGE 01 - THE SUPPORT STATION
// ========================================


export default function Home() {
  const { session } = useStationSession()


  // 01. Complaint states

  const [complaint, setComplaint] =
    useState('')

  const [status, setStatus] =
    useState('idle')

  const [currentStage, setCurrentStage] =
    useState(0)

  const [result, setResult] =
    useState(null)

  const [error, setError] =
    useState('')


  // 02. Ticket preparation states

  const [preparingTicket, setPreparingTicket] =
    useState(false)

  const [ticketError, setTicketError] =
    useState('')


  // 03. Navigation and animations

  const navigate = useNavigate()

  const reducedMotion = useReducedMotion()


  // 04. Prevent duplicate processing

  const processingRef = useRef(null)


  // 05. Cleanup when leaving the page

  useEffect(() => {

    return () => {

      processingRef.current?.abort()

    }

  }, [])


  // 06. Clear existing output

  function clearOutput() {

    setStatus('idle')

    setCurrentStage(0)

    setResult(null)

    setError('')

    setPreparingTicket(false)

    setTicketError('')
  }


  // 07. Update complaint

  function handleComplaintChange(text) {

    if (processingRef.current) {
      return
    }

    setComplaint(
      text.slice(0, MAX_COMPLAINT_LENGTH)
    )

    clearOutput()
  }


  // 08. Reset complaint machine

  function handleReset() {

    if (processingRef.current) {
      return
    }

    setComplaint('')

    clearOutput()
  }


  // 09. Process complaint

  async function handleProcessComplaint() {


    // Prevent duplicate submissions

    if (processingRef.current) {
      return
    }


    // Clear previous results

    setError('')

    setTicketError('')

    setResult(null)

    setCurrentStage(0)

    setPreparingTicket(false)


    // Validate complaint input

    const validationError =
      validateComplaint(complaint)


    if (validationError) {

      setError(validationError)

      setStatus('error')

      return
    }


    // Create cancellation controller

    const controller =
      new AbortController()

    processingRef.current = controller

    let navigationStarted = false


    // Begin complaint analysis

    setStatus('processing')


    try {


      // In live mode wait for a confirmed server ticket, never run the local simulator.
      if (session) {
        const generatedTicket = await submitLiveTicket(session, complaint, controller.signal)
        if (controller.signal.aborted) return
        setResult(generatedTicket)
        setCurrentStage(PROCESSING_STAGES.length)
        setStatus('ready')
        setPreparingTicket(true)
        await new Promise(resolve => setTimeout(resolve, reducedMotion ? 0 : 1200))
        if (controller.signal.aborted) return
        navigate(`/ticket/${generatedTicket.id}`, { state: { animatePrint: true } })
        navigationStarted = true
        return
      }
      // Stage A - Analyze the complaint

      const analysis =
        await processComplaint(

          complaint,

          {

            signal: controller.signal,

            onStage: (stage) => {

              if (!controller.signal.aborted) {

                setCurrentStage(stage)

              }
            },

          }
        )


      if (controller.signal.aborted) {
        return
      }


      // Stage B - Display analysis result

      setResult(analysis)

      setCurrentStage(
        PROCESSING_STAGES.length
      )

      setStatus('ready')

      setPreparingTicket(true)


      // Allow the analysis result and
      // Pixel's expression to appear

      await new Promise((resolve) => {

        setTimeout(
          resolve,
          reducedMotion ? 0 : 1200
        )

      })


      if (controller.signal.aborted) {
        return
      }


      // Stage C - Create and save ticket

      let generatedTicket

      try {

        generatedTicket =
          createTicket(analysis)

      } catch (creationError) {

        console.error(
          'Ticket creation failed:',
          creationError
        )

        setTicketError(
          'Unable to save your ticket locally. Please check browser storage and try again.'
        )

        return
      }


      // Stage D - Navigate to Page 02

      navigate(

        `/ticket/${generatedTicket.id}`,

        {

          state: {

            animatePrint: true,

          },

        }

      )


      // Keep the current machine locked
      // until the outgoing page unmounts

      navigationStarted = true


    } catch (processingError) {


      // Ignore cancelled operations

      if (

        controller.signal.aborted ||

        processingError?.name === 'AbortError'

      ) {
        return
      }


      console.error(
        'Complaint processing failed:',
        processingError
      )


      setError(
        session ? `${processingError.message || 'Live request failed.'} Retry the same complaint to reuse its pending request key. No demo ticket was created.` : 'Something went wrong while processing your complaint. Please try again.'
      )

      setStatus('error')


    } finally {


      if (!navigationStarted) {

        if (
          processingRef.current === controller
        ) {

          processingRef.current = null

        }

        if (!controller.signal.aborted) {

          setPreparingTicket(false)

        }
      }

    }
  }


  // 10. Calculate Pixel's expression

  let pixelState = 'idle'

  let pixelMessage

  let pixelStatusLabel


  // Analyzing complaint

  if (status === 'processing') {

    pixelState = 'processing'

    pixelMessage =
      session ? 'waiting for the station to confirm your ticket...' : PROCESSING_STAGES[currentStage]?.message

    pixelStatusLabel =
      'processing complaint'
  }


  // Validation or processing error

  if (status === 'error') {

    pixelState = 'error'

    pixelMessage =
      "oops! something went wrong. let's retry."

    pixelStatusLabel =
      'needs attention'
  }


  // Complaint analysis complete

  if (status === 'ready' && result) {

    if (result.escalationRequired) {

      pixelState = 'escalated'

      pixelMessage =
        'this needs some extra attention!'

      pixelStatusLabel =
        'priority attention recommended'

    } else {

      pixelState = 'success'

      pixelMessage =
        session ? 'your ticket is confirmed!' : 'your complaint is ready to become a ticket!'

      pixelStatusLabel =
        'analysis complete'

    }
  }


  // Ticket creation failed

  if (ticketError) {

    pixelState = 'error'

    pixelMessage =
      "oops! i couldn't save your ticket."

    pixelStatusLabel =
      'ticket creation failed'
  }


  return (

    <main
      className="midnight-station pixel-home phase-four"
    >


      {/* 01. Original background */}

      <Starfield />

      <Moon />

      <Landscape />


      {/* 02. Navigation */}

      <Navbar />


      {/* 03. Main station content */}

      <section className="station-content">


        {/* Original welcome section */}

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

            WELCOME TO

          </p>


          <h1 className="station-heading">

            the midnight

            <br />

            <span>

              support station.

            </span>

          </h1>


          <p className="station-description">

            A little light in the dark.

            <br />

            Every problem deserves a solution.

          </p>

        </motion.div>


        {/* Original two-column workspace */}

        <div className="station-workspace">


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

          </motion.div>


          {/* Right side - Complaint processor */}

          <motion.div

            className="station-machine-area"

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
              delay: reducedMotion ? 0 : 0.4,
            }}

          >

            <ComplaintMachine

              complaint={complaint}

              onComplaintChange={
                handleComplaintChange
              }

              onProcess={
                handleProcessComplaint
              }

              onReset={handleReset}

              status={status}

              currentStage={currentStage}

              result={result}

              error={error}

              locked={preparingTicket}
              ticketCreated={Boolean(session && result)}
              live={Boolean(session)}

            />


            {/* Preparing next page */}

            {preparingTicket && (

              <motion.p

                className="ticket-transition-message"

                role="status"

                initial={{ opacity: 0 }}

                animate={{ opacity: 1 }}

              >

                ✦ preparing your ticket...

              </motion.p>

            )}


            {/* Ticket creation error */}

            {ticketError && (

              <p

                className="ticket-transition-error"

                role="alert"

              >

                {ticketError}

              </p>

            )}

          </motion.div>

        </div>


        {/* Simulation notice */}

        <p className="station-demo-note">

          {session ? <>✦ LIVE PROCESSING MODE<br />A real Salesforce Case will be registered through the secure gateway.</> : <>✦ LOCAL PROCESSING MODE<br />Demo tickets are stored in this browser.<br />No live support case is submitted yet.</>}

        </p>

      </section>


      {/* 04. Original footer */}

      <footer className="station-footer">

        <span>

          01 / THE SUPPORT STATION

        </span>

        <span>

          BUILT FOR HUMANS ✦

        </span>

      </footer>

    </main>
  )
}