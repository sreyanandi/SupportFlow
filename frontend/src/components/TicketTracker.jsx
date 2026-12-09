import {
  CheckCircle2,
  Clock3,
  FilePlus2,
  Activity,
  AlertTriangle,
} from 'lucide-react'

import {
  getTicketHistory,
  formatTicketDate,
} from '../services/ticketService'


function getEventIcon(event) {

  if (event.type === 'created') {
    return FilePlus2
  }

  if (event.status === 'Escalated') {
    return AlertTriangle
  }

  if (
    event.status === 'Resolved' ||
    event.status === 'Closed'
  ) {
    return CheckCircle2
  }

  return Activity
}


export default function TicketTracker({
  ticket,
}) {

  const history = getTicketHistory(ticket)


  return (

    <section className="ticket-tracker">


      <header className="tracker-header">

        <Clock3 size={18} />

        <div>

          <h3>ticket transmission log.</h3>

          <p>{ticket.processingMode === 'live' ? 'RECORDED LIVE ACTIVITY' : 'RECORDED LOCAL ACTIVITY'}</p>

        </div>

      </header>


      <ol className="tracker-timeline">

        {history.map((event, index) => {

          const EventIcon =
            getEventIcon(event)

          const isLatest =
            index === history.length - 1


          return (

            <li

              key={event.id}

              className={
                `tracker-event ${
                  isLatest ? 'tracker-current' : ''
                }`
              }

            >

              <div className="tracker-event-icon">

                <EventIcon size={16} />

              </div>


              <div className="tracker-event-content">

                <div className="tracker-event-heading">

                  <h4>{event.title}</h4>

                  {isLatest && (

                    <span>

                      LATEST

                    </span>

                  )}

                </div>


                <p>{event.description}</p>


                <time dateTime={event.timestamp}>

                  {formatTicketDate(
                    event.timestamp
                  )}

                </time>

              </div>

            </li>
          )
        })}

      </ol>


      <p className="tracker-note">

        {ticket.processingMode === 'live' ? 'Lifecycle history confirmed by the backend. Integration events are separate.' : 'Activity shown here is recorded locally. Live integration events will be available after the backend is connected.'}

      </p>

    </section>
  )
}