// Phase 8: local demo conversations. No external transport or authorization.
import { getTicketById } from './ticketService.js'

export const MESSAGE_STORAGE_KEY = 'supportflow.messages.v1'
export const MAX_MESSAGE_LENGTH = 1000
const ROLES = ['customer', 'agent']

export function getMessages() {
  const raw = localStorage.getItem(MESSAGE_STORAGE_KEY)
  if (raw === null) return []
  const messages = JSON.parse(raw)
  if (!Array.isArray(messages) || messages.some(m =>
    !m || typeof m.id !== 'string' || typeof m.ticketId !== 'string' ||
    !ROLES.includes(m.sender) || typeof m.text !== 'string' ||
    !Number.isFinite(Date.parse(m.createdAt)))) {
    throw new Error('Invalid local message storage.')
  }
  return messages
}

function saveMessages(messages) {
  localStorage.setItem(MESSAGE_STORAGE_KEY, JSON.stringify(messages))
}

export function sendMessage(ticketId, sender, text) {
  if (!ROLES.includes(sender)) throw new Error('Invalid demo role.')
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_MESSAGE_LENGTH) {
    throw new Error('Enter a message of 1–1000 characters.')
  }
  const ticket = getTicketById(ticketId)
  if (!ticket) throw new Error('Ticket not found.')
  if (ticket.status === 'Closed') throw new Error('Closed ticket channels are read-only.')
  const message = {
    id: crypto.randomUUID(), ticketId, sender, text: text.trim(),
    createdAt: new Date().toISOString(), readAt: null, mode: 'local-demo',
  }
  saveMessages([...getMessages(), message])
  return message
}

export function markMessagesRead(ticketId, viewer) {
  if (!ROLES.includes(viewer)) throw new Error('Invalid demo role.')
  const messages = getMessages()
  const timestamp = new Date().toISOString()
  let changed = false
  const updated = messages.map(m => {
    if (m.ticketId === ticketId && m.sender !== viewer && !m.readAt) {
      changed = true
      return { ...m, readAt: timestamp }
    }
    return m
  })
  if (changed) saveMessages(updated)
  return updated
}

export function getUnreadCount(messages, ticketId, viewer) {
  return messages.filter(m => m.ticketId === ticketId && m.sender !== viewer && !m.readAt).length
}
