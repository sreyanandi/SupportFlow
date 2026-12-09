import {
  useCallback,
  useEffect,
  useState,
} from 'react'

import {
  getTickets,
  updateTicketStatus,
  TICKET_STORAGE_KEY,
} from '../services/ticketService'


// 01. Read browser storage safely

function readTicketSnapshot() {

  try {

    return {
      tickets: getTickets(),
      error: '',
    }

  } catch {

    return {
      tickets: [],
      error:
        'Unable to read saved tickets from this browser.',
    }
  }
}


// 02. Reusable ticket management hook

export default function useTickets() {

  const [snapshot, setSnapshot] = useState(
    readTicketSnapshot
  )


  // Refresh tickets

  const refreshTickets = useCallback(() => {

    setSnapshot(readTicketSnapshot())

  }, [])


  // Detect changes from another browser tab

  useEffect(() => {

    function handleStorageChange(event) {

      if (
        event.key === TICKET_STORAGE_KEY ||
        event.key === null
      ) {

        refreshTickets()
      }
    }


    window.addEventListener(
      'storage',
      handleStorageChange
    )


    window.addEventListener(
      'focus',
      refreshTickets
    )


    return () => {

      window.removeEventListener(
        'storage',
        handleStorageChange
      )

      window.removeEventListener(
        'focus',
        refreshTickets
      )
    }

  }, [refreshTickets])


  // Update a ticket and refresh the interface

  function changeTicketStatus(
    ticketId,
    nextStatus
  ) {

    const updatedTicket =
      updateTicketStatus(
        ticketId,
        nextStatus
      )

    refreshTickets()

    return updatedTicket
  }


  return {

    tickets: snapshot.tickets,

    error: snapshot.error,

    refreshTickets,

    changeTicketStatus,
  }
}