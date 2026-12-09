import {
  useEffect,
  useRef,
} from 'react'

import JsBarcode from 'jsbarcode'

import {
  formatTicketDate,
} from '../services/ticketService'

import '../styles/ticket.css'


// 01. Reusable receipt field

function ReceiptField({
  label,
  value,
  className = '',
}) {

  return (

    <div className="receipt-field">

      <dt>
        {label}
      </dt>

      <dd className={className}>
        {value}
      </dd>

    </div>
  )
}


// 02. Vintage ticket receipt

export default function TicketReceipt({
  ticket,
}) {

  const barcodeRef = useRef(null)


  // Generate a real barcode

  useEffect(() => {

    if (
      !ticket?.id ||
      !barcodeRef.current
    ) {
      return
    }

    JsBarcode(
      barcodeRef.current,
      ticket.id,
      {
        format: 'CODE128',

        lineColor: '#282139',

        background: '#f0e8d6',

        width: 1.3,

        height: 48,

        displayValue: false,

        margin: 10,
      }
    )

  }, [ticket?.id])


  if (!ticket) {
    return null
  }


  return (

    <article
      className="ticket-receipt"
      aria-label={`Support ticket ${ticket.id}`}
    >

      {/* Receipt branding */}

      <header className="receipt-header">

        <div className="receipt-emblem">
          ✦
        </div>

        <h2 className="receipt-brand">

          support<span>/</span>flow

        </h2>

        <p className="receipt-subtitle">

          THE MIDNIGHT SUPPORT STATION

        </p>

      </header>


      <div className="receipt-divider" />


      {/* Ticket identification */}

      <section className="receipt-identification">

        <p className="receipt-type">

          CUSTOMER SUPPORT TICKET

        </p>

        <h3 className="receipt-id">

          {ticket.id}

        </h3>

        <p className="receipt-date">

          {formatTicketDate(ticket.createdAt)}

        </p>

      </section>


      <div className="receipt-divider" />


      {/* Ticket information */}

      <dl className="receipt-information">

        <ReceiptField

          label="CATEGORY"

          value={ticket.category}

        />

        <ReceiptField

          label="PRIORITY"

          value={ticket.priority}

          className={
            `receipt-priority priority-ink-${
              ticket.priority.toLowerCase()
            }`
          }

        />

        <ReceiptField

          label="DEPARTMENT"

          value={ticket.department}

        />

        <ReceiptField

          label="EST. RESOLUTION"

          value={ticket.estimatedResolution}

        />

        <ReceiptField

          label="STATUS"

          value={ticket.status}

        />

      </dl>


      {/* Estimated resolution deadline */}

      <div className="receipt-deadline">

        <p>
          RESOLUTION TARGET
        </p>

        <strong>

          {formatTicketDate(
            ticket.resolutionDueAt
          )}

        </strong>

      </div>


      <div className="receipt-divider" />


      {/* Customer complaint */}

      <section className="receipt-complaint">

        <h4>

          CUSTOMER COMPLAINT

        </h4>

        <p>

          {ticket.complaint}

        </p>

      </section>


      {/* Priority attention notice */}

      {ticket.escalationRequired && (

        <div className="receipt-escalation">

          ! PRIORITY ATTENTION RECOMMENDED

        </div>

      )}


      {/* Vintage ink stamps */}

      <div className="receipt-stamps">

        <div
          className={
            `receipt-priority-stamp stamp-${
              ticket.priority.toLowerCase()
            }`
          }
        >

          {ticket.priority.toUpperCase()}

        </div>


        <div className="receipt-status-stamp">

          CREATED

        </div>

      </div>


      <div className="receipt-divider" />


      {/* Scannable CODE128 barcode */}

      <div className="receipt-barcode">

        <svg

          ref={barcodeRef}

          role="img"

          aria-label={
            `Barcode for ticket ${ticket.id}`
          }

        />

        <p className="barcode-number">

          {ticket.id}

        </p>

      </div>


      {/* Receipt footer */}

      <footer className="receipt-footer">

        <p>

          KEEP THIS RECEIPT FOR REFERENCE

        </p>

        <p className="receipt-thank-you">

          Every problem deserves a solution.

        </p>

        <span className="receipt-footer-star">
          ✦
        </span>

        <p className="receipt-demo-note">

          {ticket.processingMode === 'live' ? <>LIVE SUPPORT TICKET<br />{ticket.salesforceCaseNumber ? `Salesforce Case ${ticket.salesforceCaseNumber}` : 'Salesforce Case confirmed'}<br />Resolution target is not a guarantee.</> : <>LOCAL DEMO TICKET<br />No live support case submitted.<br />Resolution targets are simulated.</>}

        </p>

      </footer>

    </article>
  )
}