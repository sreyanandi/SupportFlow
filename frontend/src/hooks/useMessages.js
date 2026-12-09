import { useCallback, useEffect, useState } from 'react'
import { getMessages, sendMessage, markMessagesRead, MESSAGE_STORAGE_KEY } from '../services/communicationService'

function readSnapshot() {
  try { return { messages: getMessages(), error: '' } }
  catch { return { messages: [], error: 'Unable to read local conversations.' } }
}

export default function useMessages() {
  const [snapshot, setSnapshot] = useState(readSnapshot)
  const refreshMessages = useCallback(() => setSnapshot(readSnapshot()), [])
  useEffect(() => {
    function onStorage(event) {
      if (event.key === MESSAGE_STORAGE_KEY || event.key === null) refreshMessages()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', refreshMessages)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', refreshMessages)
    }
  }, [refreshMessages])
  function postMessage(ticketId, sender, text) {
    const message = sendMessage(ticketId, sender, text)
    refreshMessages()
    return message
  }
  function readChannel(ticketId, viewer) {
    markMessagesRead(ticketId, viewer)
    refreshMessages()
  }
  return { ...snapshot, refreshMessages, postMessage, readChannel }
}
