import { useStationSession } from '../auth/sessionContext'
import { useLiveTickets } from '../hooks/useLiveRecords'
import { useLiveOperations } from '../hooks/useLiveOperations'
import { summarizeEvents } from '../services/liveOperations.mjs'
import { useEffect,
  useReducer,
  useRef,
  useState,
} from 'react'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import { Link } from 'react-router-dom'

import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowDown,
  BrainCircuit,
  CheckCircle2,
  Circle,
  Cloud,
  Cpu,
  Layers,
  LoaderCircle,
  Mail,
  MessageSquare,
  Pause,
  Play,
  Printer,
  Radio,
  RefreshCw,
  RotateCcw,
  Terminal,
  Workflow,
} from 'lucide-react'


// Original components

import Starfield from '../components/Starfield'
import Moon from '../components/Moon'
import Landscape from '../components/Landscape'
import Navbar from '../components/Navbar'
import Pixel from '../components/Pixel'


// Reuse Phase 6 ticket tracking

import TicketTracker from '../components/TicketTracker'
import useTickets from '../hooks/useTickets'


// Integration simulation service

import {
  INTEGRATION_STAGES,
  createIntegrationRun,
  integrationReducer,
  getStageStatus,
  getQueueStatistics,
} from '../services/integrationService'


// Styles

import '../styles/atmosphere.css'
import '../styles/pixel.css'
import '../styles/complaint.css'
import '../styles/archive.css'
import '../styles/ticket-page.css'
import '../styles/integration.css'


// ========================================
// SUPPORTFLOW
// PAGE 04 - THE INTEGRATION ENGINE
// ========================================


// 01. Integration stage icons

const STAGE_ICONS = {
  frontend: MessageSquare,
  mulesoft: Workflow,
  classification: BrainCircuit,
  salesforce: Cloud,
  jms: Layers,
  notification: Mail,
}


const STAGE_LABELS = {
  waiting: 'STANDBY',
  running: 'PROCESSING',
  complete: 'COMPLETED',
  paused: 'PAUSED',
  failed: 'FAILED',
}


const RUN_LABELS = {
  idle: 'AWAITING TRANSMISSION',
  running: 'TRANSMISSION ACTIVE',
  paused: 'TRANSMISSION PAUSED',
  failed: 'QUEUE FAILURE SIMULATED',
  complete: 'SIMULATION COMPLETE',
}


// 02. Individual integration node

function IntegrationNode({ stage, index, status, liveState, }) {

  const StageIcon = STAGE_ICONS[stage.id]

  return (

    <div className={`engine-node node-${status}`}>

      <span className="engine-node-number">

        {String(index + 1).padStart(2, '0')}

      </span>


      <div className="engine-node-icon">

        <StageIcon size={23} strokeWidth={1.5} />

      </div>


      <div className="engine-node-content">

        <h3>{stage.title}</h3>

        <p>{stage.technology}</p>

        <span>{stage.description}</span>

      </div>


      <div className="engine-node-status">

        {status === 'complete' ? (

          <CheckCircle2 size={17} />

        ) : status === 'failed' ? (

          <AlertTriangle size={17} />

        ) : status === 'running' ? (

          <LoaderCircle
            size={17}
            className="engine-spinner"
          />

        ) : status === 'paused' ? (

          <Pause size={16} />

        ) : (

          <Circle size={15} />

        )}

        <span>{liveState ? liveState.toUpperCase() : STAGE_LABELS[status]}</span>

      </div>

    </div>
  )
}


// 03. Animated data packet connection

function DataConnection({
  active,
  completed,
}) {

  return (

    <div

      className={
        `engine-connection ${
          completed ? 'connection-complete' : ''
        }`
      }

      aria-hidden="true"

    >

      <span className="engine-connection-line" />

      {active && (

        <span className="engine-data-packet" />

      )}

      <ArrowDown
        size={14}
        className="engine-connection-arrow"
      />

    </div>
  )
}


// 04. Complete integration pipeline

function IntegrationPipeline({ run, liveSummary }) {

  return (

    <section className="engine-pipeline">


      <header className="engine-section-header">

        <Workflow size={19} />

        <div>

          <h2>integration pipeline.</h2>

          <p>{liveSummary ? 'RECORDED LIVE SYSTEM EVENTS' : 'SIMULATED SYSTEM ARCHITECTURE'}</p>

        </div>

      </header>


      <div className="engine-network">

        {INTEGRATION_STAGES.map((stage, index) => (

          <div key={stage.id}>

            <IntegrationNode

              stage={stage}

              index={index}

              status={liveSummary ? liveSummary.status(stage.id) : getStageStatus(run, index)}
              liveState={liveSummary ? liveSummary.latest[stage.id] || 'not recorded' : undefined}

            />


            {index < INTEGRATION_STAGES.length - 1 && (

              <DataConnection

                active={
                  liveSummary ? liveSummary.status(INTEGRATION_STAGES[index+1].id) === 'running' && liveSummary.status(stage.id) !== 'waiting' : run.status === 'running' && run.completed === index + 1
                }

                completed={
                  liveSummary ? liveSummary.status(stage.id) === 'complete' : run.completed > index
                }

              />

            )}

          </div>

        ))}

      </div>

    </section>
  )
}


// 05. JMS queue monitor

function QueueMonitor({ run, liveSummary }) { const stats = liveSummary ? {pending:liveSummary.queue.queued,consumed:liveSummary.queue.completed,failed:liveSummary.queue.failed,retries:liveSummary.queue.retries} : getQueueStatistics(run)

  const items = [

    {
      label: liveSummary ? 'QUEUED EVENTS' : 'PENDING',
      value: stats.pending,
      color: 'amber',
    },

    {
      label: liveSummary ? 'JMS COMPLETE EVENTS' : 'CONSUMED',
      value: stats.consumed,
      color: 'green',
    },

    {
      label: liveSummary ? 'FAILURE EVENTS' : 'FAILED',
      value: stats.failed,
      color: 'red',
    },

    {
      label: liveSummary ? 'RETRY EVENTS' : 'RETRIES',
      value: stats.retries,
      color: 'paper',
    },

  ]

  return (

    <section className="engine-queue">


      <header className="engine-section-header">

        <Layers size={18} />

        <div>

          <h2>message queue.</h2>

          <p>{liveSummary ? 'ACTIVEMQ / RECORDED TICKET EVENTS' : 'ACTIVEMQ / SIMULATION ONLY'}</p>

        </div>

      </header>


      <div className="engine-queue-name">

        {liveSummary ? 'SUPPORTFLOW / TICKET MESSAGE EVENTS' : 'SUPPORTFLOW.NOTIFICATIONS.DEMO'}

      </div>


      <div className="engine-queue-track">

        {Array.from({ length: 5 }, (_, index) => (

          <div
            key={index}
            className="engine-queue-slot"
          >

            {index === 0 && (liveSummary ? ['queued','started','retrying'].includes(liveSummary.latest.jms) : stats.pending > 0) && (

              <motion.div

                className={
                  `engine-queue-packet ${
                    stats.failed ? 'queue-packet-failed' : ''
                  }`
                }

                initial={{ opacity: 0 }}

                animate={{ opacity: 1 }}

              >

                <Mail size={17} />

              </motion.div>

            )}

          </div>

        ))}

      </div>


      <div className="engine-queue-stats">

        {items.map((item) => (

          <div key={item.label}>

            <strong
              className={`engine-ink-${item.color}`}
            >

              {String(item.value).padStart(2, '0')}

            </strong>

            <span>{item.label}</span>

          </div>

        ))}

      </div>


      <p className="engine-small-note">

        {liveSummary ? 'Counts are recorded events for this ticket, not broker depth or unique job counts.' : 'Message counters belong to the current simulation, not a connected JMS broker.'}

      </p>

    </section>
  )
}


// 06. Format terminal timestamps

function formatEventTime(timestamp) {

  return new Intl.DateTimeFormat('en-IN', {

    hour: '2-digit',

    minute: '2-digit',

    second: '2-digit',

    hour12: false,

  }).format(new Date(timestamp))
}


// 07. Integration event terminal

function EventTerminal({ run, live = false }) {

  const terminalRef = useRef(null)

  useEffect(() => {

    const terminal = terminalRef.current

    if (terminal) {

      terminal.scrollTop = terminal.scrollHeight

    }

  }, [run.events])


  return (

    <section className="engine-terminal">


      <header className="engine-terminal-header">

        <div>

          <Terminal size={15} />

          <span>INTEGRATION EVENT TERMINAL</span>

        </div>

        <span>{live ? 'LIVE / LOG' : 'SIM / LOG'}</span>

      </header>


      <div

        ref={terminalRef}

        className="engine-terminal-body"

        role="log"

        aria-live="polite"

        aria-label={live ? "Recorded integration events" : "Simulated integration events"}

      >

        <p className="engine-log-muted">

          &gt; {live ? 'SupportFlow recorded integration events' : 'SupportFlow integration simulator v.01'}

        </p>

        <p className="engine-log-muted">

          &gt; {live ? 'Read-only confirmed events; no generated logs.' : 'External connections disabled.'}

        </p>


        {run.events.map((event) => (

          <div

            key={event.id}

            className={`engine-log engine-log-${event.level}`}

          >

            <time dateTime={event.timestamp}>

              [{formatEventTime(event.timestamp)}]

            </time>

            <span>

              {live ? `[LIVE / ${event.stage} / ${event.state}]` : '[SIM]'} {event.message}

            </span>

          </div>

        ))}


        {!live && run.status === 'idle' && ( <p className="engine-log-muted">

            &gt; Awaiting transmission...

          </p>

        )}


        {!live && run.status === 'running' && ( <p className="engine-log-warning">

            &gt; Processing {

              INTEGRATION_STAGES[run.completed]?.title

            }...

            <span className="engine-terminal-cursor">

              _

            </span>

          </p>

        )}

      </div>

    </section>
  )
}


// 08. Individual ticket simulation

function TicketSimulation({ ticket }) {

  const [scenario, setScenario] =
    useState('success')

  const [run, dispatch] = useReducer(
    integrationReducer,
    undefined,
    createIntegrationRun
  )

  const reducedMotion = useReducedMotion()


  // Advance automatically during transmission

  useEffect(() => {

    if (run.status !== 'running') {
      return
    }

    const stage =
      INTEGRATION_STAGES[run.completed]

    if (!stage) {
      return
    }

    const timer = setTimeout(() => {

      dispatch({

        type: 'ADVANCE',

        timestamp: new Date().toISOString(),

      })

    }, reducedMotion ? 150 : stage.duration)


    return () => clearTimeout(timer)

  }, [

    run.status,

    run.completed,

    run.retryCount,

    reducedMotion,

  ])


  // Dispatch simulation controls

  function handleAction(type) {

    dispatch({

      type,

      ticketId: ticket.id,

      scenario,

      timestamp: new Date().toISOString(),

    })
  }


  // Calculate pipeline progress

  const progress = Math.round(

    run.completed /
    INTEGRATION_STAGES.length * 100

  )


  // Calculate Pixel's expression

  let pixelState = 'idle'

  let pixelMessage =
    'wanna see where your ticket goes?'

  let pixelStatusLabel =
    'integration engine ready'


  if (run.status === 'running') {

    pixelState = 'processing'

    pixelMessage =
      'sending your little ticket along...'

    pixelStatusLabel =
      'simulated transmission active'

  } else if (run.status === 'paused') {

    pixelMessage =
      'taking a little break in our journey.'

    pixelStatusLabel =
      'simulation paused'

  } else if (run.status === 'failed') {

    pixelState = 'error'

    pixelMessage =
      "oops! the queue needs a little attention."

    pixelStatusLabel =
      'simulated queue failure'

  } else if (run.status === 'complete') {

    pixelState = 'success'

    pixelMessage =
      'little ticket, successful journey!'

    pixelStatusLabel =
      'simulation complete'

  }


  return (

    <>


      {/* Actual locally saved ticket information */}

      <section className="engine-ticket-data">

        <div>

          <span>SELECTED LOCAL TICKET</span>

          <strong>{ticket.id}</strong>

        </div>

        <div>

          <span>CATEGORY</span>

          <strong>{ticket.category}</strong>

        </div>

        <div>

          <span>PRIORITY</span>

          <strong>{ticket.priority}</strong>

        </div>

        <div>

          <span>DEPARTMENT</span>

          <strong>{ticket.department}</strong>

        </div>

      </section>


      {/* Simulation controls */}

      <section className="engine-controls">

        <label className="engine-select-label">

          <span>TRANSMISSION SCENARIO</span>

          <select

            value={scenario}

            disabled={
              run.status !== 'idle' &&
              run.status !== 'complete'
            }

            onChange={(event) =>
              setScenario(event.target.value)
            }

          >

            <option value="success">

              Normal successful transmission

            </option>

            <option value="failure">

              Simulated JMS failure and retry

            </option>

          </select>

        </label>


        <div className="engine-actions">

          {(
            run.status === 'idle' ||
            run.status === 'complete'
          ) && (

            <button

              type="button"

              className="engine-button engine-primary"

              onClick={() => handleAction('START')}

            >

              <Play size={16} />

              {run.status === 'complete'
                ? 'REPLAY TRANSMISSION'
                : 'START TRANSMISSION'}

            </button>

          )}


          {run.status === 'running' && (

            <button

              type="button"

              className="engine-button"

              onClick={() => handleAction('PAUSE')}

            >

              <Pause size={16} />

              PAUSE

            </button>

          )}


          {run.status === 'paused' && (

            <button

              type="button"

              className="engine-button engine-primary"

              onClick={() => handleAction('RESUME')}

            >

              <Play size={16} />

              RESUME

            </button>

          )}


          {run.status === 'failed' && (

            <button

              type="button"

              className="engine-button engine-primary"

              onClick={() => handleAction('RETRY')}

            >

              <RefreshCw size={16} />

              RETRY QUEUE MESSAGE

            </button>

          )}


          <button

            type="button"

            className="engine-button"

            onClick={() => handleAction('RESET')}

            disabled={run.status === 'idle'}

          >

            <RotateCcw size={16} />

            RESET

          </button>

        </div>

      </section>


      {/* Transmission progress */}

      <section className="engine-progress">

        <div className="engine-progress-label">

          <span>

            <Radio size={14} />

            {RUN_LABELS[run.status]}

          </span>

          <strong>{progress}%</strong>

        </div>

        <div

          className="engine-progress-track"

          role="progressbar"

          aria-label="Simulated transmission progress"

          aria-valuemin={0}

          aria-valuemax={100}

          aria-valuenow={progress}

        >

          <motion.div

            className={
              `engine-progress-fill progress-${run.status}`
            }

            animate={{ width: `${progress}%` }}

            transition={{
              duration: reducedMotion ? 0 : 0.3,
            }}

          />

        </div>

        <p>

          {run.completed} / {INTEGRATION_STAGES.length}
          {' '}stages completed

        </p>

      </section>


      {/* Animated backend visualization */}

      <div className="engine-workspace">


        {/* Left side - Integration network */}

        <IntegrationPipeline run={run} />


        {/* Right side - Pixel and monitoring */}

        <div className="engine-monitor-area">

          <Pixel

            state={pixelState}

            message={pixelMessage}

            statusLabel={pixelStatusLabel}

          />


          <QueueMonitor run={run} />


          <EventTerminal run={run} />

        </div>

      </div>


      {/* Actual history from Phase 6 */}

      <section className="engine-local-history">

        <header className="engine-section-header">

          <Activity size={19} />

          <div>

            <h2>the real local record.</h2>

            <p>RECORDED TICKET ACTIVITY / NOT SIMULATED LOGS</p>

          </div>

        </header>


        <TicketTracker ticket={ticket} />


        <div className="engine-actions">

          <Link

            to={`/ticket/${encodeURIComponent(ticket.id)}`}

            className="engine-button"

          >

            <Printer size={15} />

            OPEN RECEIPT

          </Link>


          <Link

            to="/archive"

            className="engine-button"

          >

            <ArrowLeft size={15} />

            BACK TO ARCHIVE

          </Link>

        </div>

      </section>

    </>
  )
}


// 09. Main Integration Engine page

function IntegrationView({data,session}) { const {tickets,error,loading,refreshTickets}=data


  const [selectedId, setSelectedId] =
    useState('')


  const selectedTicket =

    tickets.find(
      (ticket) => ticket.id === selectedId
    ) ||

    tickets[0] ||

    null


  const reducedMotion = useReducedMotion()


  return (

    <main className="midnight-station pixel-home phase-four integration-page">


      {/* Original cinematic environment */}

      <Starfield />

      <Moon />

      <Landscape />

      <Navbar />


      <section className="station-content">


        {/* Original typography */}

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

            04 / THE INTEGRATION ENGINE

          </p>


          <h1 className="station-heading">

            behind the

            <br />

            <span>little ticket.</span>

          </h1>


          <p className="station-description">

            Follow the journey of a complaint.

            <br />

            A little glimpse into the machinery
            behind every solution.

          </p>

        </motion.div>


        <motion.div

          className="engine-page-content"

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
          }}

        >


          {/* Simulation mode notice */}

          <section className="engine-control-panel">

            <header className="engine-control-heading">

              <div>

                <Cpu size={19} />

                <span>

                  INTEGRATION CONTROL TERMINAL

                </span>

              </div>

              <span>04-A</span>

            </header>


            <div className="engine-mode-notice">

              <span className="engine-mode-light" />

              {session ? 'LIVE MODE — RECORDED BACKEND EVENTS' : 'SIMULATION MODE — BACKEND NOT CONNECTED'}

            </div>


            {/* Select actual saved ticket */}

            {!error && tickets.length > 0 && (

              <label className="engine-select-label">

                <span>SELECT SUPPORT TICKET</span>

                <select

                  value={selectedTicket?.id || ''}

                  onChange={(event) =>
                    setSelectedId(event.target.value)
                  }

                >

                  {tickets.map((ticket) => (

                    <option

                      key={ticket.id}

                      value={ticket.id}

                    >

                      {ticket.id} — {ticket.category}

                    </option>

                  ))}

                </select>

              </label>

            )}


            <button

              type="button"

              className="engine-button engine-refresh"

              onClick={refreshTickets}

            >

              <RefreshCw size={14} />

              REFRESH TICKETS

            </button>

          </section>


          {/* Main ticket simulation */}

          {loading ? <div className="engine-empty" role="status">Retrieving live tickets…</div> : error ? ( <div className="engine-empty">

              <AlertTriangle size={36} />

              <h2>engine unavailable.</h2>

              <p>{error}</p>

            </div>

          ) : selectedTicket ? ( session ? <LiveTransmission key={selectedTicket.id} ticket={selectedTicket} session={session}/> : <TicketSimulation key={selectedTicket.id} ticket={selectedTicket} />

          ) : (

            <div className="engine-empty">

              <Pixel

                state="idle"

                message="we need a little ticket to begin!"

                statusLabel="awaiting first ticket"

              />


              <h2>no tickets to transmit yet.</h2>


              <p>

                Generate a complaint ticket at the
                Support Station, then return here
                to explore its integration journey.

              </p>


              <Link

                to="/"

                className="engine-button engine-primary"

              >

                <ArrowLeft size={16} />

                GO TO SUPPORT STATION

              </Link>

            </div>

          )}

        </motion.div>


        <p className="station-demo-note">

          {session ? <>✦ LIVE INTEGRATION MODE<br />Recorded backend events only. Refreshing does not send or retry a message.</> : <>✦ INTEGRATION SIMULATION MODE<br />All enterprise integration stages are simulated. No live Salesforce Case, JMS message or email is created.</>}

        </p>

      </section>


      {/* Original footer */}

      <footer className="station-footer">

        <span>

          04 / THE INTEGRATION ENGINE

        </span>

        <span>

          BUILT FOR HUMANS ✦

        </span>

      </footer>

    </main>
  )
}

function LiveTransmission({ticket,session}) {
 const [paused,setPaused]=useState(false)
 const {data,error,loading,asOf,refresh}=useLiveOperations(session,'events',ticket.id,paused)
 const events=data?.items||[]
 const summary=summarizeEvents(events)
 const reduced=useReducedMotion()
 const progress=Math.round(summary.completed/INTEGRATION_STAGES.length*100)
 const run={events,status:'idle',completed:summary.completed,retryCount:summary.queue.retries}
 const pixelState=error||summary.failed?'error':loading?'processing':summary.latest.notification==='completed'?'success':summary.running?'processing':'idle'
 return <>
  <section className="engine-ticket-data">{[['SELECTED LIVE TICKET',ticket.id],['CATEGORY',ticket.category],['PRIORITY',ticket.priority],['DEPARTMENT',ticket.department]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>
  <section className="engine-controls"><div className="engine-actions"><button className="engine-button engine-primary" type="button" disabled={paused} onClick={refresh}><RefreshCw size={16}/> REFRESH EVENTS</button><button type="button" className="engine-button" onClick={()=>setPaused(v=>!v)}>{paused?<Play size={16}/>:<Pause size={16}/>} {paused?'RESUME MONITOR':'PAUSE MONITOR'}</button></div><p className="engine-small-note">{paused?'Monitoring paused; backend continues.': 'Polls every 15 seconds after successful retrieval. No backend retry or replay is triggered.'}</p></section>
  {error?<div className="engine-empty" role="alert"><AlertTriangle size={25}/><p>{error}</p><p>Refresh events to retry the read. No local simulation was started.</p></div>:data?<>
   <section className="engine-progress"><div className="engine-progress-label"><span><Radio size={14}/> RECORDED STAGE COMPLETIONS</span><strong>{progress}%</strong></div><div className="engine-progress-track" role="progressbar" aria-label="Stages with latest completed event" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><motion.div className="engine-progress-fill progress-complete" animate={{width:`${progress}%`}} transition={{duration:reduced?0:0.3}}/></div><p>{summary.completed} / {INTEGRATION_STAGES.length} stages have a latest completed event. Queued is not consumed; unrecorded stages remain unknown.</p><p className="engine-small-note">Last retrieved {new Date(asOf).toLocaleTimeString('en-IN')}</p></section>
   <div className="engine-workspace"><IntegrationPipeline run={run} liveSummary={summary}/><div className="engine-monitor-area"><Pixel state={pixelState} statusLabel="recorded live events" message={summary.failed?'oops! a recorded event needs attention.':summary.latest.notification==='completed'?'a notification was accepted!':'watching your little ticket.'}/><QueueMonitor run={run} liveSummary={summary}/><EventTerminal run={run} live/></div></div>
  </>:<div className="engine-empty" role="status"><Pixel state={loading?'processing':'idle'}/><p>{paused?'Monitoring paused. Resume to retrieve events.':'Retrieving recorded events…'}</p></div>}
  <section className="engine-local-history"><header className="engine-section-header"><Activity size={19}/><div><h2>the real ticket record.</h2><p>CONFIRMED TICKET ACTIVITY</p></div></header><TicketTracker ticket={ticket}/><div className="engine-actions"><Link to={`/ticket/${encodeURIComponent(ticket.id)}`} className="engine-button"><Printer size={15}/> OPEN RECEIPT</Link><Link to="/archive" className="engine-button"><ArrowLeft size={15}/> BACK TO ARCHIVE</Link></div></section>
 </>
}
function DemoEngine(){const data=useTickets();return <IntegrationView data={data}/>}
function LiveEngine({session}){const data=useLiveTickets(session);return <IntegrationView data={data} session={session}/>}
export default function IntegrationPage(){const {session}=useStationSession();return session?<LiveEngine session={session}/>:<DemoEngine/>}
