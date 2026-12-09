import {
  ArrowUpRight,
  Clock3,
} from 'lucide-react'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import {
  formatTicketDate,
  isTicketOverdue,
} from '../services/ticketService'


// Convert a status into a CSS class suffix

function statusClass(status) {

  return status
    .toLowerCase()
    .replaceAll(' ', '-')
}


export default function ArchiveCard({

  ticket,

  selected = false,

  onSelect,

  index = 0,

  currentTime,

}) {

  const reducedMotion =
    useReducedMotion()

  const overdue =
    isTicketOverdue(ticket, currentTime)


  return (

    <motion.button

      type="button"

      className={
        `archive-paper ${
          selected ? 'archive-paper-selected' : ''
        }`
      }

      style={{

        '--paper-rotation':
          `${[-1.5, 1.2, -0.8, 1.5][index % 4]}deg`,

      }}

      aria-pressed={selected}

      onClick={() => onSelect(ticket.id)}

      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 15 }
      }

      animate={{
        opacity: 1,
        y: 0,
      }}

      transition={{
        duration: reducedMotion ? 0 : 0.35,
        delay: reducedMotion
          ? 0
          : Math.min(index * 0.05, 0.25),
      }}

    >


      {/* Metallic pin */}

      <span
        className="archive-pin"
        aria-hidden="true"
      />


      {/* Paper branding */}

      <span className="archive-paper-brand">

        support<span>/</span>flow

      </span>

      <span className="archive-paper-subtitle">

        CUSTOMER SUPPORT RECORD

      </span>


      <span className="archive-paper-divider" />


      {/* Full ticket ID */}

      <span className="archive-paper-id">

        {ticket.id}

      </span>

      <span className="archive-paper-date">

        {formatTicketDate(ticket.createdAt)}

      </span>


      <span className="archive-paper-divider" />


      {/* Ticket information */}

      <span className="archive-paper-field">

        <span>CATEGORY</span>

        <strong>{ticket.category}</strong>

      </span>


      <span className="archive-paper-field">

        <span>PRIORITY</span>

        <strong
          className={
            `archive-ink-${ticket.priority.toLowerCase()}`
          }
        >

          {ticket.priority}

        </strong>

      </span>


      <span className="archive-paper-field">

        <span>DEPARTMENT</span>

        <strong>{ticket.department}</strong>

      </span>


      {/* Complaint preview */}

      <span className="archive-paper-complaint">

        {ticket.complaint}

      </span>


      {/* Overdue indicator */}

      {overdue && (

        <span className="archive-paper-overdue">

          <Clock3 size={12} />

          TARGET OVERDUE

        </span>

      )}


      {/* Vintage status stamp */}

      <span

        className={
          `archive-status-stamp status-${
            statusClass(ticket.status)
          }`
        }

      >

        {ticket.status.toUpperCase()}

      </span>


      <span className="archive-paper-divider" />


      {/* Open details */}

      <span className="archive-paper-action">

        VIEW TICKET

        <ArrowUpRight size={14} />

      </span>

    </motion.button>
  )
}