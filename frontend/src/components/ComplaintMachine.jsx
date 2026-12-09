import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Cpu,
  LoaderCircle,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react'

import SampleComplaints from './SampleComplaints'

import {
  MAX_COMPLAINT_LENGTH,
  PROCESSING_STAGES,
} from '../services/complaintService'

import '../styles/complaint.css'


// 01. Terminal status messages

const TERMINAL_MESSAGES = {

  idle: 'AWAITING CUSTOMER INPUT...',

  processing: 'PROCESSING COMPLAINT...',

  ready: 'ANALYSIS COMPLETE',

  error: 'INPUT OR PROCESSING ERROR',
}


// 02. Processing progress component

function ProcessingProgress({ status, currentStage, live = false, }) {

  if (
    status !== 'processing' &&
    status !== 'ready'
  ) {
    return null
  }


  if (live && status === 'processing') return <div className="machine-processing" role="status"><LoaderCircle size={17} className="machine-spinner" /> WAITING FOR CONFIRMED BACKEND RESPONSE…</div>
  const progress = status === 'ready' 
    ? 100
    : (
        currentStage /
        PROCESSING_STAGES.length
      ) * 100


  return (

    <div className="machine-processing">

      <div className="processing-heading">

        <span>
          PROCESSING SEQUENCE
        </span>

        <span>
          {Math.round(progress)}%
        </span>

      </div>


      <div
        className="machine-progress-track"

        role="progressbar"

        aria-label="Complaint processing progress"

        aria-valuemin={0}

        aria-valuemax={100}

        aria-valuenow={Math.round(progress)}
      >

        <div

          className="machine-progress-fill"

          style={{
            width: `${progress}%`,
          }}

        />

      </div>


      <div className="processing-stages">

        {PROCESSING_STAGES.map(
          (stage, index) => {

            const completed =
              status === 'ready' ||
              index < currentStage

            const active =
              status === 'processing' &&
              index === currentStage


            const StageIcon = completed

              ? CheckCircle2

              : active

                ? LoaderCircle

                : Circle


            return (

              <div

                key={stage.id}

                className={
                  `processing-stage ${
                    completed
                      ? 'completed'
                      : active
                        ? 'active'
                        : 'pending'
                  }`
                }

              >

                <StageIcon

                  size={14}

                  strokeWidth={1.7}

                  className={
                    active
                      ? 'machine-spinner'
                      : ''
                  }

                />


                <span>
                  {stage.label}
                </span>


                <span className="stage-state">

                  {completed
                    ? 'DONE'
                    : active
                      ? 'RUNNING'
                      : 'WAITING'}

                </span>

              </div>
            )
          }
        )}

      </div>

    </div>
  )
}


// 03. Complaint analysis result

function ComplaintResult({
  result,
  ticketCreated = false, }) { if (!result) return null


  return (

    <section
      className="complaint-result"
      aria-label="Complaint analysis result"
    >

      <div className="result-heading">

        <CheckCircle2 size={17} />

        <div>

          <h3>
            Analysis complete
          </h3>

          <p>

  {ticketCreated

    ? 'SUPPORT TICKET CREATED'

    : 'READY FOR TICKET GENERATION'

  }

</p>

        </div>

      </div>


      <dl className="result-grid">

        <div className="result-field">

          <dt>Category</dt>

          <dd>
            {result.category}
          </dd>

        </div>


        <div className="result-field">

          <dt>Priority</dt>

          <dd>

            <span
              className={
                `priority-label priority-${
                  result.priority.toLowerCase()
                }`
              }
            >

              <span className="priority-dot" />

              {result.priority}

            </span>

          </dd>

        </div>


        <div className="result-field">

          <dt>Assigned department</dt>

          <dd>
            {result.department}
          </dd>

        </div>


        <div className="result-field">

          <dt>Estimated resolution</dt>

          <dd>
            {result.estimatedResolution}
          </dd>

        </div>

      </dl>


      {result.escalationRequired && (

        <div className="result-escalation">

          <AlertTriangle size={15} />

          <span>

            Priority attention recommended.

          </span>

        </div>

      )}


      <div className="result-footer">

        <Check size={13} />

        <span>
          Complaint data prepared successfully.
        </span>

      </div>


      <p className="result-disclaimer">

  {result.processingMode === 'live' ? 'Salesforce Case confirmed. Resolution target is an SLA target, not a guarantee.' : <>{ticketCreated ? 'Your local demo ticket has been saved. No live support case has been submitted.' : 'Complaint analysis complete. Waiting for local ticket creation.'} {' '}Resolution targets are simulated.</>}

</p>

    </section>
  )
}


// 04. Main complaint machine

export default function ComplaintMachine({

  complaint,

  onComplaintChange,

  onProcess,

  onReset,

  status = 'idle',

  currentStage = 0,

  result = null,

  error = '',

  locked = false, ticketCreated = false, live = false, }) {


  const isProcessing =
    status === 'processing'

    const isLocked =
    isProcessing || locked
  const characterCount =
    complaint.length


  const terminalMessage = isProcessing && live ? 'AWAITING BACKEND CONFIRMATION...' : isProcessing ? `${
        PROCESSING_STAGES[currentStage]
          ?.label.toUpperCase() ||
        'PROCESSING COMPLAINT'
      }...`

    : (
        TERMINAL_MESSAGES[status] ||
        TERMINAL_MESSAGES.idle
      )


  function handleSubmit(event) {

  event.preventDefault()

  if (isLocked || ticketCreated) {
    return
  }

  onProcess()
}


  return (

    <div className="complaint-machine-wrapper">

      <div
        className={
          `complaint-machine machine-${status}`
        }
      >

        {/* Decorative screws */}

        <span className="machine-screw screw-tl" />

        <span className="machine-screw screw-tr" />

        <span className="machine-screw screw-bl" />

        <span className="machine-screw screw-br" />


        {/* Machine header */}

        <header className="machine-header">

          <div className="machine-brand">

            <Cpu

              size={19}

              strokeWidth={1.5}

            />

            <div>

              <h2>
                COMPLAINT PROCESSOR
              </h2>

              <p>
                SUPPORTFLOW INDUSTRIES
              </p>

            </div>

          </div>


          <span className="machine-model">

            01-A

          </span>

        </header>


        {/* Main complaint form */}

        <form
          onSubmit={handleSubmit}
          noValidate
        >

          <div className="machine-screen">

            {/* Terminal header */}

            <div className="terminal-header">

              <span className="terminal-indicator" />

              <span>
                TERMINAL / CUSTOMER_INPUT
              </span>

              <span className="terminal-version">

                V.01

              </span>

            </div>


            {/* Terminal status */}

            <div
              className="terminal-status"
              role="status"
            >

              <span>&gt;</span>

              <span>
                {terminalMessage}
              </span>

              <span className="terminal-cursor">

                _

              </span>

            </div>


            {/* Complaint input */}

            <div className="complaint-input-container">

              <label

                htmlFor="customer-complaint"

                className="complaint-label"

              >

                TELL PIXEL WHAT HAPPENED

              </label>


              <textarea

                id="customer-complaint"

                className={
                  `complaint-input ${
                    error ? 'input-error' : ''
                  }`
                }

                placeholder={
                  "hey pixel... here's what's troubling me."
                }

                value={complaint}

                onChange={(event) =>
                  onComplaintChange(
                    event.target.value
                  )
                }

                maxLength={
                  MAX_COMPLAINT_LENGTH
                }

                disabled={isLocked}

                aria-invalid={Boolean(error)}

                aria-describedby={
                  error
                    ? 'complaint-error complaint-counter'
                    : 'complaint-counter'
                }

                rows={5}

              />


              <div className="input-footer">

                <span>

                  INPUT CHANNEL: CUSTOMER

                </span>


                <span

                  id="complaint-counter"

                  className={
                    characterCount >=
                    MAX_COMPLAINT_LENGTH - 100

                      ? 'counter-warning'

                      : ''
                  }

                >

                  {characterCount}
                  {' / '}
                  {MAX_COMPLAINT_LENGTH}

                </span>

              </div>

            </div>


            {/* Validation error */}

            {error && (

              <div

                className="machine-error"

                id="complaint-error"

                role="alert"

              >

                <AlertTriangle size={15} />

                <span>
                  {error}
                </span>

              </div>

            )}


            {/* Animated processing stages */}

            <ProcessingProgress status={status} currentStage={currentStage} live={live}

            />

          </div>


          {/* Machine action buttons */}

          <div className="machine-actions">

            <button

  type="submit"

  className={
    `process-button ${
      ticketCreated && !locked
        ? 'ticket-created-button'
        : ''
    }`
  }

  disabled={
    isLocked || ticketCreated
  }

>

  {isProcessing ? (

    <>

      <LoaderCircle

        size={17}

        className="machine-spinner"

      />

      PROCESSING...

    </>

  ) : locked ? (

    <>

      <LoaderCircle

        size={17}

        className="machine-spinner"

      />

      PREPARING TICKET...

    </>

  ) : ticketCreated ? (

    <>

      <CheckCircle2 size={17} />

      TICKET CREATED

    </>

  ) : (

    <>

      {

        status === 'ready'

          ? 'TRY AGAIN'

          : 'PROCESS COMPLAINT'

      }

      <ArrowRight size={17} />

    </>

  )}

</button>


            <button

              type="button"

              className="machine-reset-button"

              onClick={onReset}

              disabled={isLocked}

              aria-label="Reset complaint machine"

              title="Reset complaint machine"

            >

              <RotateCcw size={18} />

            </button>

          </div>

        </form>


        {/* Machine hardware decoration */}

        <div
          className="machine-hardware"
          aria-hidden="true"
        >

          <div className="machine-vents">

            {Array.from(
              { length: 13 },
              (_, index) => (

                <span key={index} />

              )
            )}

          </div>


          <div className="machine-lights">

            <span
              className="hardware-light light-green"
            />

            <span
              className="hardware-light light-amber"
            />

            <span
              className="hardware-light light-red"
            />

          </div>

        </div>


        {/* Machine identification */}

        <div className="machine-serial">

          <span>
            SF / PROCESSING UNIT
          </span>

          <span>
            NO. 0001
          </span>

        </div>

      </div>


      {/* Sample complaints */}

      <SampleComplaints

        onSelect={onComplaintChange}

        disabled={isLocked}

      />


      {/* Structured analysis result */}

      <ComplaintResult

  result={result}

  ticketCreated={ticketCreated}

/>

    </div>
  )
}