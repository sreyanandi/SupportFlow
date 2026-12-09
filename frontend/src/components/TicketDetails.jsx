import { useState } from 'react'

import { Link } from 'react-router-dom'

import {
  X,
  Printer,
  Download,
  Copy,
  Check,
  Clock3,
  AlertTriangle,
} from 'lucide-react'

import TicketTracker from './TicketTracker'

import {
  formatTicketDate,
  getAllowedStatuses,
  isTicketOverdue,
  downloadTicket,
} from '../services/ticketService'


// 01. Reusable detail field

function DetailField({
  label,
  value,
}) {

  return (

    <div className="archive-detail-field">

      <dt>{label}</dt>

      <dd>{value}</dd>

    </div>
  )
}


// 02. Main ticket inspection terminal

export default function TicketDetails({

  ticket,

  onClose,

  onStatusChange, currentTime, canChangeStatus = true, }) {
  const [updating, setUpdating] = useState(false)

  const [actionMessage, setActionMessage] =
    useState('')

  const [actionError, setActionError] =
    useState('')


  const overdue = isTicketOverdue(
    ticket,
    currentTime
  )


  const allowedStatuses =
    getAllowedStatuses(ticket.status)


  // Copy ticket ID

  async function handleCopy() {

    setActionError('')
    setActionMessage('')

    try {

      await navigator.clipboard.writeText(
        ticket.id
      )

      setActionMessage(
        'Ticket ID copied successfully.'
      )

    } catch {

      setActionError(
        'Unable to copy automatically. Select the ticket ID and copy it manually.'
      )
    }
  }


  // Download existing ticket receipt

  function handleDownload() {

    setActionError('')
    setActionMessage('')

    try {

      downloadTicket(ticket)

      setActionMessage(
        'Ticket download requested.'
      )

    } catch {

      setActionError(
        'Unable to download this ticket.'
      )
    }
  }


  // Update local ticket status

  async function handleStatusChange(nextStatus) {
    if (!canChangeStatus || updating) return
    setUpdating(true)

    setActionError('')
    setActionMessage('')

    try {

      await onStatusChange(ticket.id, nextStatus)

      setActionMessage(
        `Ticket marked as ${nextStatus}.`
      )

    } catch (error) {

      setActionError(
        error.message || 'Unable to update ticket status.' ) } finally { setUpdating(false) } }


  return (

    <div className="archive-details">


      {/* Inspection terminal header */}

      <header className="archive-details-header">

        <div>

          <span className="archive-details-eyebrow">

            03-B / TICKET INSPECTION TERMINAL

          </span>

          <h2>ticket details.</h2>

        </div>


        <button

          type="button"

          className="archive-close-button"

          onClick={onClose}

          aria-label="Close ticket details"

        >

          <X size={19} />

        </button>

      </header>


      {/* Ticket ID and status */}

      <div className="archive-detail-identity">

        <strong>{ticket.id}</strong>

        <span
          className={
            `archive-detail-status status-${
              ticket.status
                .toLowerCase()
                .replaceAll(' ', '-')
            }`
          }
        >

          {ticket.status}

        </span>

      </div>


      {/* Ticket metadata */}

      <dl className="archive-detail-grid">

        <DetailField

          label="CATEGORY"

          value={ticket.category}

        />


        <DetailField

          label="PRIORITY"

          value={ticket.priority}

        />


        <DetailField

          label="RECOMMENDED DEPARTMENT"

          value={ticket.department}

        />


        <DetailField

          label="RESOLUTION TARGET"

          value={ticket.estimatedResolution}

        />


        <DetailField

          label="CREATED"

          value={formatTicketDate(
            ticket.createdAt
          )}

        />


        <DetailField

          label="LAST UPDATED"

          value={formatTicketDate(
            ticket.updatedAt
          )}

        />

      </dl>


      {/* Resolution deadline */}

      <div
        className={
          `archive-deadline ${
            overdue ? 'archive-deadline-overdue' : ''
          }`
        }
      >

        <Clock3 size={17} />

        <div>

          <strong>

            {overdue

              ? 'Resolution target overdue'

              : 'Resolution deadline'

            }

          </strong>

          <p>

            {formatTicketDate(
              ticket.resolutionDueAt
            )}

          </p>

        </div>

      </div>


      {/* Complete original complaint */}

      <section className="archive-full-complaint">

        <h3>CUSTOMER COMPLAINT</h3>

        <p>{ticket.complaint}</p>

      </section>


      {/* Original priority recommendation */}

      {ticket.escalationRequired && (

        <div className="archive-priority-notice">

          <AlertTriangle size={16} />

          Original analysis recommended
          priority attention.

        </div>

      )}


      {/* Recorded ticket tracking history */}

      <TicketTracker ticket={ticket} />


      {/* Temporary demonstration status controls */}

      {canChangeStatus ? <section className="archive-status-controls">

        <h3>{ticket.processingMode === 'live' ? 'LIVE STATUS CONTROL' : 'LOCAL STATUS CONTROL'}</h3>

        <p>

          {ticket.processingMode === 'live' ? 'Status updates are authorized and confirmed by the backend.' : 'Demo controls only. Real status updates will be restricted to authorized users in later phases.'}

        </p>


        {allowedStatuses.length > 0 ? (

          <div className="archive-status-buttons">

            {allowedStatuses.map((nextStatus) => (

              <button

                key={nextStatus}

                type="button"

                className="archive-small-button"

                disabled={updating}
                onClick={() => handleStatusChange(nextStatus)}

              >

                {ticket.status === 'Resolved' &&
                 nextStatus === 'In Progress'

                  ? 'Reopen ticket'

                  : `Mark ${nextStatus}`

                }

              </button>

            ))}

          </div>

        ) : (

          <p className="archive-closed-message">

            <Check size={15} />

            Ticket lifecycle completed.

          </p>

        )}

      </section> : <p className="tracker-note">Only authorized staff can change the status of a live ticket.</p>}
      {/* Existing Phase 5 receipt controls */}

      <div className="archive-detail-actions">

        <button

          type="button"

          className="archive-small-button"

          onClick={handleCopy}

        >

          <Copy size={15} />

          Copy ID

        </button>


        <button

          type="button"

          className="archive-small-button"

          onClick={handleDownload}

        >

          <Download size={15} />

          Download

        </button>


        <Link

          className="archive-small-button archive-primary-button"

          to={`/ticket/${encodeURIComponent(ticket.id)}`}

        >

          <Printer size={15} />

          Open receipt

        </Link>

      </div>


      {/* Action feedback */}

      {actionMessage && (

        <p
          className="archive-action-success"
          role="status"
        >

          {actionMessage}

        </p>

      )}


      {actionError && (

        <p
          className="archive-action-error"
          role="alert"
        >

          {actionError}

        </p>

      )}

    </div>
  )
}