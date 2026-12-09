// Browser-only adapter. No MuleSoft credentials or Firebase Admin keys belong here.
import { createSupportFlowClient } from './apiClient.mjs'
const baseUrl = '/api/v1'
export function accountApi(user, auth) {
  const getToken = async () => {
    if (auth.currentUser?.uid !== user.uid) throw new Error('Account changed. Sign in again.')
    return user.getIdToken()
  }
  return createSupportFlowClient({ baseUrl, getToken })
}
export async function accountIdentity(user, signal) {
  const token = await user.getIdToken()
  const response = await fetch(`${baseUrl}/me`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal,
  })
  if (!response.ok) throw new Error(`Account verification unavailable (HTTP ${response.status}).`)
  const identity = await response.json()
  if (identity.uid !== user.uid || !['customer','agent','admin'].includes(identity.role)) throw new Error('Unexpected account identity.')
  return identity
}
export function confirmedTicket(ticket, expectedId) {
  if (!ticket || !/^SF-[A-F0-9]{16}$/.test(ticket.id) || (expectedId && ticket.id !== expectedId) || ticket.processingMode !== 'live' || !/^[a-zA-Z0-9]{15}(?:[a-zA-Z0-9]{3})?$/.test(ticket.salesforceCaseId || '') || !Array.isArray(ticket.history) || !['Critical','High','Medium','Low'].includes(ticket.priority) || !['Open','In Progress','Escalated','Resolved','Closed'].includes(ticket.status)) throw new Error('Live ticket not confirmed. No local ticket was created.')
  return ticket
}
// Retain a request key for an uncertain POST. No complaint text, credentials or ticket data are saved here.
// A digest of the complaint is stored in tab session storage until the request succeeds.
export async function submitLiveTicket(session, complaint, signal, storage = globalThis.sessionStorage) {
  const text = complaint.trim()
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([session.uid,text])))
  const slot = 'supportflow.pending.v1.' + Array.from(new Uint8Array(bytes), b=>b.toString(16).padStart(2,'0')).join('')
  if (signal?.aborted) throw new DOMException('Cancelled','AbortError')
  const role = session.role === 'customer' ? 'customer' : 'agent'
  const saved = storage.getItem(slot)
  let pending = saved ? JSON.parse(saved) : null
  if (pending && pending.role !== role) throw new Error('A request is pending under a different role. Do not retry it under changed privileges; ask staff to reconcile the original request.')
  if (!pending) { pending = {role,key:'web-'+crypto.randomUUID()}; storage.setItem(slot,JSON.stringify(pending)) }
  const key = pending.key
  const ticket = confirmedTicket(await session.client.createTicket(text,key,signal))
  if (signal?.aborted) throw new DOMException('Cancelled','AbortError')
  storage.removeItem(slot)
  return ticket
}
export async function fetchArchive(client, signal) {
  const items = []
  const ids = new Set()
  // Preserve the original archive's client-side sorting, filtering and counters.
  // Refuse an incomplete archive rather than silently presenting partial statistics.
  for (let offset = 0; offset < 1000;) {
    const result = await client.listTickets({ limit:100,offset,sort:'newest' },signal)
    if (!Array.isArray(result?.items) || !Number.isInteger(result.total) || result.total < 0 || result.offset !== offset || result.items.length > 100 || result.total > 1000) throw new Error('Archive exceeds the local demo limit or returned an invalid page.')
    for (const row of result.items) {
      const ticket = confirmedTicket(row)
      if (ids.has(ticket.id)) throw new Error('Archive changed during retrieval. Refresh the archive.')
      ids.add(ticket.id); items.push(ticket)
    }
    if (items.length === result.total) return items
    if (items.length > result.total || !result.items.length) throw new Error('Archive changed during retrieval. Refresh the archive.')
    offset += result.items.length
  }
  throw new Error('Archive is larger than the supported local limit.')
}
