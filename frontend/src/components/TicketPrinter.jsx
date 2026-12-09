import { useState } from 'react'

import { createPortal } from 'react-dom'

import {
  Printer,
  Download,
  Copy,
  Check,
  LoaderCircle,
  AlertTriangle,
} from 'lucide-react'

import TicketReceipt from './TicketReceipt'

import {
  downloadTicket,
} from '../services/ticketService'

import '../styles/ticket.css'


// 01. Printer terminal messages

const PRINTER_MESSAGES = {

  idle: 'AWAITING TICKET DATA...',

  printing: 'PRINTING RECEIPT...',

  complete: 'TICKET GENERATED',

  error: 'TICKET CREATION FAILED',
}


// 02. Main ticket printer

export default function TicketPrinter({

  ticket = null,

  status = 'idle',

  error = '',

}) {

  const [copied, setCopied] =
    useState(false)

  const [actionMessage, setActionMessage] =
    useState('')


  const isPrinting =
    status === 'printing'

  const isComplete =
    status === 'complete' && Boolean(ticket)


  // 03. Copy ticket ID

  async function handleCopy() {

    if (!ticket) return

    try {

      await navigator.clipboard.writeText(
        ticket.id
      )

      setCopied(true)

      setActionMessage(
        'Ticket ID copied successfully.'
      )

    } catch {

      setActionMessage(
        'Unable to copy automatically. Please select and copy the ticket ID manually.'
      )
    }
  }


  // 04. Download ticket receipt

  function handleDownload() {

    if (!ticket) return

    try {

      downloadTicket(ticket)

      setActionMessage(
        'Ticket receipt download requested.'
      )

    } catch {

      setActionMessage(
        'Unable to download ticket. Please try again.'
      )
    }
  }


  // 05. Print ticket or save as PDF

  function handlePrint() {

    if (!ticket) return

    window.print()
  }


  return (

    <section className="ticket-printer-wrapper">


      {/* Printer section heading */}

      <div className="printer-section-title">

        <span>
          02 / THE TICKET PRINTER
        </span>

        <span className="printer-title-line" />

      </div>


      {/* Physical printer body */}

      <div

        className={
          `ticket-printer printer-${status}`
        }

      >

        <span className="machine-screw screw-tl" />

        <span className="machine-screw screw-tr" />

        <span className="machine-screw screw-bl" />

        <span className="machine-screw screw-br" />


        {/* Printer header */}

        <header className="printer-header">

          <div className="printer-brand">

            <Printer

              size={19}

              strokeWidth={1.5}

            />

            <div>

              <h2>
                TICKET PRINTER
              </h2>

              <p>
                SUPPORTFLOW INDUSTRIES
              </p>

            </div>

          </div>


          <span className="printer-model">
            01-B
          </span>

        </header>


        {/* Electronic printer display */}

        <div className="printer-display">

          <div
            className="printer-terminal"
            role="status"
          >

            {isPrinting ? (

              <LoaderCircle

                size={13}

                className="machine-spinner"

              />

            ) : (

              <span className="printer-indicator" />

            )}

            <span>

              &gt; {

                PRINTER_MESSAGES[status] ||
                PRINTER_MESSAGES.idle

              }

            </span>

          </div>


          <div className="printer-lights">

            <span className="printer-light printer-light-green" />

            <span className="printer-light printer-light-amber" />

            <span className="printer-light printer-light-red" />

          </div>

        </div>


        {/* Paper output slot */}

        <div className="printer-slot-container">

          <p>
            PAPER OUTPUT
          </p>

          <div className="printer-slot">

            <div className="printer-slot-inner" />

          </div>

        </div>


        {/* Printer serial number */}

        <div className="printer-serial">

          <span>
            SF / PRINTING UNIT
          </span>

          <span>
            NO. 0002
          </span>

        </div>

      </div>


      {/* Animated paper receipt */}

      {ticket && (

        <div

          key={ticket.id}

          className={
            `ticket-feed ${
              status === 'printing'
                ? 'ticket-feed-active'
                : ''
            }`
          }

          aria-busy={isPrinting}

        >

          <div className="ticket-feed-inner">

            <TicketReceipt ticket={ticket} />

          </div>

        </div>

      )}


      {/* Waiting message */}

      {status === 'idle' && (

        <p className="printer-waiting-message">

          Process a complaint to generate
          your support ticket.

        </p>

      )}


      {/* Printer error */}

      {error && (

        <div
          className="printer-error-message"
          role="alert"
        >

          <AlertTriangle size={16} />

          <span>
            {error}
          </span>

        </div>

      )}


      {/* Ticket controls */}

      {isComplete && (

        <>

          <div className="ticket-completion-message">

            <Check size={14} />

            <span>
              {ticket.processingMode === 'live' ? 'Salesforce ticket confirmed' : 'Ticket created and saved locally'}
            </span>

          </div>


          <div className="ticket-actions">

            <button

              type="button"

              className="ticket-action-button"

              onClick={handleCopy}

            >

              {copied

                ? <Check size={15} />

                : <Copy size={15} />

              }

              {copied
                ? 'Copied'
                : 'Copy ID'}

            </button>


            <button

              type="button"

              className="ticket-action-button"

              onClick={handleDownload}

            >

              <Download size={15} />

              Download

            </button>


            <button

              type="button"

              className="ticket-action-button ticket-print-button"

              onClick={handlePrint}

            >

              <Printer size={15} />

              Print / PDF

            </button>

          </div>


          <p
            className="ticket-action-message"
            role="status"
          >

            {actionMessage}

          </p>


          {/* Separate print-only receipt */}

          {createPortal(

            <div className="sf-print-root">

              <TicketReceipt ticket={ticket} />

            </div>,

            document.body

          )}

        </>

      )}

    </section>
  )
}