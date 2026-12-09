import { getTicketStatistics, getTicketHistory, isTicketOverdue } from './ticketService.js'

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low']
const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 }
export function isActive(ticket) {
  return !['Resolved', 'Closed'].includes(ticket.status)
}

export function sortWorkQueue(tickets, now) {
  return [...tickets].sort((a, b) =>
    Number(isActive(b)) - Number(isActive(a)) ||
    Number(isTicketOverdue(b, now)) - Number(isTicketOverdue(a, now)) ||
    (PRIORITY_RANK[a.priority] ?? 99) - (PRIORITY_RANK[b.priority] ?? 99) ||
    Date.parse(a.createdAt) - Date.parse(b.createdAt))
}

export function getMissionMetrics(tickets, now) {
  const totals = getTicketStatistics(tickets, now)
  return { ...totals, resolvedShare: totals.total ? Math.round(totals.resolved / totals.total * 100) : null }
}

export function getPriorityData(tickets) {
  return PRIORITIES.map(priority => ({ name: priority, count: tickets.filter(t => t.priority === priority).length }))
}

export function getDepartmentData(tickets, now) {
  return [...new Set(tickets.map(t => t.department))].sort().map(department => {
    const group = tickets.filter(t => t.department === department)
    const stats = getTicketStatistics(group, now)
    return { department, total: stats.total, active: stats.active, resolved: stats.resolved, overdue: stats.overdue }
  })
}

// Group by browser-local calendar day (not UTC date slicing).
function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

export function getSignalData(tickets, now = Date.now(), days = 7) {
  const rows = Array.from({ length: days }, (_, i) => {
    const date = new Date(now)
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (days - 1 - i))
    return { key: dayKey(date), day: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), incoming: 0, resolutions: 0 }
  })
  const byDay = new Map(rows.map(row => [row.key, row]))
  function count(timestamp, field) {
    const date = new Date(timestamp)
    if (!Number.isFinite(date.getTime()) || date.getTime() > now) return
    const row = byDay.get(dayKey(date))
    if (row) row[field] += 1
  }
  for (const ticket of tickets) {
    count(ticket.createdAt, 'incoming')
    // Count actual recorded transition events, not Closed or reconstructed records.
    for (const event of getTicketHistory(ticket)) {
      if (event.type === 'status' && event.previousStatus && event.status === 'Resolved' && event.previousStatus !== 'Resolved') {
        count(event.timestamp, 'resolutions')
      }
    }
  }
  return rows
}

export function getDeadlineLabel(ticket, now) {
  if (!isActive(ticket)) return 'Inactive / completed'
  const due = Date.parse(ticket.resolutionDueAt)
  if (!Number.isFinite(due)) return 'Target unavailable'
  const minutes = Math.ceil(Math.abs(due - now) / 60000)
  const duration = `${Math.floor(minutes / 60)}h ${minutes % 60}m`
  return due < now ? `${duration} overdue` : `${duration} remaining`
}
