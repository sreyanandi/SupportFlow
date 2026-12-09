// ========================================
// SUPPORTFLOW
// PHASE 5 - LOCAL TICKET MANAGEMENT
// PHASE 6 - TICKET ARCHIVE AND TRACKING
// ========================================


// 01. Browser storage configuration

export const TICKET_STORAGE_KEY =
  'supportflow.tickets.v1'


// 02. Retrieve saved tickets

export function getTickets() {

  const storedTickets =
    localStorage.getItem(TICKET_STORAGE_KEY)

  if (!storedTickets) {
    return []
  }

  const tickets = JSON.parse(storedTickets)

  if (
    !Array.isArray(tickets) ||
    tickets.some(
      (ticket) =>
        !ticket ||
        typeof ticket.id !== 'string'
    )
  ) {
    throw new Error('Invalid ticket storage.')
  }

  return tickets
}


// 03. Generate a unique local ticket ID

function generateTicketId(existingTickets) {

  let id

  do {

    const uniquePart = crypto
      .randomUUID()
      .replaceAll('-', '')
      .slice(0, 16)
      .toUpperCase()

    id = `SF-${uniquePart}`

  } while (
    existingTickets.some(
      (ticket) => ticket.id === id
    )
  )

  return id
}


// 04. Create and save a ticket

export function createTicket(analysis) {

  if (
    !analysis ||
    !analysis.complaint ||
    !analysis.category ||
    !analysis.priority ||
    !analysis.department ||
    !Number.isFinite(analysis.resolutionHours) ||
    analysis.resolutionHours <= 0
  ) {
    throw new Error('Invalid complaint analysis.')
  }

  const existingTickets = getTickets()

  const createdAt = new Date()

  const resolutionDueAt = new Date(
    createdAt.getTime() +
    analysis.resolutionHours * 60 * 60 * 1000
  )

  const ticket = {

    id: generateTicketId(existingTickets),

    complaint: analysis.complaint,

    category: analysis.category,

    priority: analysis.priority,

    department: analysis.department,

    estimatedResolution:
      analysis.estimatedResolution,

    resolutionHours:
      analysis.resolutionHours,

    escalationRequired:
      Boolean(analysis.escalationRequired),

    status: 'Open',

    createdAt: createdAt.toISOString(),

    updatedAt: createdAt.toISOString(),

    processedAt: analysis.processedAt,

    resolutionDueAt:
      resolutionDueAt.toISOString(),

    source: analysis.source || 'Web',

    processingMode: 'simulation',

    salesforceCaseId: null,
  }


  // Save newest ticket first

  const updatedTickets = [
    ticket,
    ...existingTickets,
  ]

  localStorage.setItem(
    TICKET_STORAGE_KEY,
    JSON.stringify(updatedTickets)
  )

  return ticket
}


// 05. Format ticket dates

export function formatTicketDate(value) {

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Unavailable'
  }

  return new Intl.DateTimeFormat('en-IN', {

    dateStyle: 'medium',

    timeStyle: 'short',

  }).format(date)
}


// 06. Generate a text receipt

export function formatTicketReceipt(ticket) {

  return [
    '========================================',
    '              SUPPORTFLOW',
    '       THE MIDNIGHT SUPPORT STATION',
    '========================================',
    '',
    'CUSTOMER SUPPORT TICKET',
    '',
    `Ticket ID: ${ticket.id}`,
    `Created: ${formatTicketDate(ticket.createdAt)}`,
    `Status: ${ticket.status}`,
    '',
    '----------------------------------------',
    `Category: ${ticket.category}`,
    `Priority: ${ticket.priority}`,
    `Department: ${ticket.department}`,
    `Resolution target: ${ticket.estimatedResolution}`,
    `Target due: ${formatTicketDate(ticket.resolutionDueAt)}`,
    `Priority attention: ${
      ticket.escalationRequired ? 'Yes' : 'No'
    }`,
    '----------------------------------------',
    '',
    'CUSTOMER COMPLAINT',
    '',
    ticket.complaint,
    '',
    '----------------------------------------',
    'Keep this ticket ID for future reference.',
    '',
    'Every problem deserves a solution.',
    '',
    ...(ticket.processingMode === 'live' ? ['LIVE SUPPORT TICKET', `Salesforce Case: ${ticket.salesforceCaseNumber || ticket.salesforceCaseId}`, 'Resolution target is not a guarantee.'] : ['LOCAL DEMO TICKET', 'No live support case has been submitted.', 'Resolution targets are simulated.']),
    '========================================',
  ].join('\n')
}


// 07. Download a text receipt

export function downloadTicket(ticket) {

  const content = formatTicketReceipt(ticket)

  const blob = new Blob(
    [content],
    {
      type: 'text/plain;charset=utf-8',
    }
  )

  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')

  link.href = url

  link.download = `${ticket.id}.txt`

  document.body.appendChild(link)

  link.click()

  link.remove()

  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)

}


// ========================================
// PHASE 6 - TICKET ARCHIVE AND TRACKING
// ========================================


// 08. Supported ticket statuses

export const TICKET_STATUSES = [
  'Open',
  'In Progress',
  'Escalated',
  'Resolved',
  'Closed',
]


// 09. Supported status transitions

const STATUS_TRANSITIONS = {

  Open: ['In Progress', 'Escalated'],

  'In Progress': ['Escalated', 'Resolved'],

  Escalated: ['In Progress', 'Resolved'],

  Resolved: ['In Progress', 'Closed'],

  Closed: [],

}


// 10. Retrieve a single ticket

export function getTicketById(id) {

  return getTickets().find(
    (ticket) => ticket.id === id
  ) || null
}


// 11. Get allowed next statuses

export function getAllowedStatuses(status) {

  return STATUS_TRANSITIONS[status] || []
}


// 12. Retrieve ticket activity history

export function getTicketHistory(ticket) {

  if (!ticket) {
    return []
  }

  if (
    Array.isArray(ticket.history) &&
    ticket.history.length > 0
  ) {

    return ticket.history
  }


  if (ticket.processingMode === 'live') return [] // Never fabricate history for live records.
  // Backward compatibility with Phase 5 tickets

  const history = [

    {

      id: `${ticket.id}-created`,

      type: 'created',

      title: 'Ticket created locally',

      description:
        `Complaint registered. Recommended department: ${ticket.department}.`,

      status: 'Open',

      timestamp: ticket.createdAt,

    },

  ]


  // Preserve an existing recorded status without
  // inventing intermediate processing events

  if (ticket.status !== 'Open') {

    history.push({

      id: `${ticket.id}-previous-status`,

      type: 'status',

      title: `Recorded status: ${ticket.status}`,

      description:
        'Previous status retained from browser storage.',

      status: ticket.status,

      timestamp:
        ticket.updatedAt || ticket.createdAt,

    })
  }

  return history
}


// 13. Status update descriptions

const STATUS_DESCRIPTIONS = {

  'In Progress':
    'Ticket marked as being worked on.',

  Escalated:
    'Ticket marked for additional attention.',

  Resolved:
    'Ticket marked as resolved.',

  Closed:
    'Ticket marked as closed.',

}


// 14. Update a ticket's status

export function updateTicketStatus(
  ticketId,
  nextStatus
) {

  if (!TICKET_STATUSES.includes(nextStatus)) {

    throw new Error('Invalid ticket status.')
  }


  const tickets = getTickets()

  const currentTicket = tickets.find(
    (ticket) => ticket.id === ticketId
  )


  if (!currentTicket) {

    throw new Error('Ticket not found.')
  }


  if (currentTicket.status === nextStatus) {

    return currentTicket
  }


  const allowedStatuses =
    getAllowedStatuses(currentTicket.status)


  if (!allowedStatuses.includes(nextStatus)) {

    throw new Error(
      'This status transition is not allowed.'
    )
  }


  const timestamp =
    new Date().toISOString()


  const activity = {

    id: crypto.randomUUID(),

    type: 'status',

    title: `Status changed to ${nextStatus}`,

    description:
      STATUS_DESCRIPTIONS[nextStatus],

    previousStatus: currentTicket.status,

    status: nextStatus,

    timestamp,

  }


  const updatedTicket = {

    ...currentTicket,

    status: nextStatus,

    updatedAt: timestamp,

    history: [
      ...getTicketHistory(currentTicket),
      activity,
    ],

  }


  const updatedTickets = tickets.map(
    (ticket) =>

      ticket.id === ticketId

        ? updatedTicket

        : ticket
  )


  localStorage.setItem(

    TICKET_STORAGE_KEY,

    JSON.stringify(updatedTickets)

  )


  return updatedTicket
}


// 15. Check ticket resolution deadline

export function isTicketOverdue(
  ticket,
  currentTime = Date.now()
) {

  if (
    ticket.status === 'Resolved' ||
    ticket.status === 'Closed'
  ) {

    return false
  }


  const dueTime = new Date(
    ticket.resolutionDueAt
  ).getTime()


  return (
    Number.isFinite(dueTime) &&
    currentTime > dueTime
  )
}


// 16. Calculate archive statistics

export function getTicketStatistics(
  tickets,
  currentTime = Date.now()
) {

  return {

    total: tickets.length,

    active: tickets.filter(
      (ticket) =>
        ticket.status !== 'Resolved' &&
        ticket.status !== 'Closed'
    ).length,

    escalated: tickets.filter(
      (ticket) =>
        ticket.status === 'Escalated'
    ).length,

    resolved: tickets.filter(
      (ticket) =>
        ticket.status === 'Resolved' ||
        ticket.status === 'Closed'
    ).length,

    overdue: tickets.filter(
      (ticket) =>
        isTicketOverdue(ticket, currentTime)
    ).length,

  }
}