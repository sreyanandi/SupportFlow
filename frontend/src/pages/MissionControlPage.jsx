import { useEffect, useState } from 'react'
import { useStationSession } from '../auth/sessionContext'
import { useLiveTickets } from '../hooks/useLiveRecords'
import { useLiveOperations } from '../hooks/useLiveOperations'
import { Link } from 'react-router-dom'
import { Activity, BarChart3, Clock3, Headphones, Radio, RefreshCw, MessagesSquare, AlertTriangle } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell, CartesianGrid, XAxis, YAxis, Tooltip, Legend } from 'recharts'
import OperationsPage from '../components/OperationsPage'
import Pixel from '../components/Pixel'
import TicketDetails from '../components/TicketDetails'
import useTickets from '../hooks/useTickets'
import { TICKET_STATUSES, isTicketOverdue, formatTicketDate } from '../services/ticketService'
import { PRIORITIES, isActive, sortWorkQueue, getMissionMetrics, getPriorityData, getDepartmentData, getSignalData, getDeadlineLabel } from '../services/missionService'

const CHART_COLORS = ['#c75c69', '#efb45e', '#c5b6d9', '#83d6ac']
const TOOLTIP_STYLE = { backgroundColor: '#1c1924', border: '1px solid #65546c', borderRadius: 6, color: '#f0e8d6', fontSize: 11 }

function Metrics({ tickets, now }) {
  const stats = getMissionMetrics(tickets, now)
  const items = [
    ['TOTAL TICKETS', stats.total, 'amber'], ['ACTIVE', stats.active, 'paper'],
    ['RESOLVED / CLOSED', stats.resolved, 'green'], ['OVERDUE', stats.overdue, 'red'],
    ['ESCALATED', stats.escalated, 'red'], ['RESOLVED SHARE', stats.resolvedShare === null ? '—' : `${stats.resolvedShare}%`, 'green'],
  ]
  return <div className="ops-metrics">{items.map(([label, value, color]) => <div key={label}><strong className={`ops-ink-${color}`}>{typeof value === 'number' ? String(value).padStart(2, '0') : value}</strong><span>{label}</span></div>)}</div>
}

function AgentWorkstation({ tickets, now, changeTicketStatus, live = false }) {
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('All')
  const [priority, setPriority] = useState('All')
  const [status, setStatus] = useState('All')
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const departments = [...new Set(tickets.map(t => t.department))].sort()
  const query = search.trim().toLowerCase()
  const visible = sortWorkQueue(tickets.filter(t =>
    [t.id, t.complaint, t.category, t.department].join(' ').toLowerCase().includes(query) &&
    (department === 'All' || t.department === department) &&
    (priority === 'All' || t.priority === priority) &&
    (status === 'All' || t.status === status) && (!overdueOnly || isTicketOverdue(t, now))), now)
  const selected = tickets.find(t => t.id === selectedId)
  function reset() { setSearch(''); setDepartment('All'); setPriority('All'); setStatus('All'); setOverdueOnly(false) }
  return <>
    <section className="ops-panel ops-hardware">
      <header className="ops-panel-header"><Headphones size={20} /><div><h2>agent workstation.</h2><p>06-B / SUPPORT QUEUE</p></div></header>
      <p className="ops-note">Active and overdue tickets are prioritized, then sorted by priority and creation time. {live?'Department names are from confirmed live tickets.':'Department names are recommendations from Phase 4, not real agent assignments.'}</p>
      <label className="ops-field">SEARCH SUPPORT TICKETS<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Find a ticket, complaint or department..." /></label>
      <div className="ops-filter-grid">
        <label className="ops-field">DEPARTMENT<select value={department} onChange={e => setDepartment(e.target.value)}>{['All', ...departments].map(d => <option key={d}>{d}</option>)}</select></label>
        <label className="ops-field">PRIORITY<select value={priority} onChange={e => setPriority(e.target.value)}>{['All', ...PRIORITIES].map(p => <option key={p}>{p}</option>)}</select></label>
        <label className="ops-field">STATUS<select value={status} onChange={e => setStatus(e.target.value)}>{['All', ...TICKET_STATUSES].map(s => <option key={s}>{s}</option>)}</select></label>
      </div>
      <div className="ops-actions ops-spread"><label className="ops-check"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} /> Overdue only</label><button className="ops-button" type="button" onClick={reset}>RESET FILTERS</button></div>
      <p className="ops-note" aria-live="polite">{visible.length} / {tickets.length} TICKETS</p>
      <div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Ticket ID</th><th>Department</th><th>Priority</th><th>Status</th><th>Resolution target</th><th>Action</th></tr></thead><tbody>{visible.map(t => <tr key={t.id} className={selectedId === t.id ? 'ops-row-selected' : ''}><td>{t.id}</td><td>{t.department}</td><td><span className={`ops-priority-${t.priority.toLowerCase()}`}>{t.priority}</span></td><td>{t.status}</td><td><span className={isTicketOverdue(t, now) ? 'ops-ink-red' : 'ops-muted'}>{getDeadlineLabel(t, now)}</span><small>{formatTicketDate(t.resolutionDueAt)}</small></td><td><button className="ops-button" type="button" aria-pressed={selectedId === t.id} onClick={() => setSelectedId(t.id)}>INSPECT</button></td></tr>)}</tbody></table></div>
      {!visible.length && <p className="ops-empty">No tickets match these filters.</p>}
    </section>
    <div className="ops-communication-grid ops-inspection">
      <div className="ops-aside"><Pixel state={selected && isTicketOverdue(selected, now) ? 'escalated' : selected && !isActive(selected) ? 'success' : 'idle'} message={selected && isTicketOverdue(selected, now) ? 'this needs some extra attention!' : selected && !isActive(selected) ? 'another little problem solved!' : 'every support signal matters.'} statusLabel={live?"live agent workstation":"local agent workstation"} />
        {selected && <Link className="ops-button ops-primary" to={`/communication?ticket=${encodeURIComponent(selected.id)}&role=agent`}><MessagesSquare size={15} /> OPEN AGENT CONVERSATION</Link>}
      </div>
      {selected ? <TicketDetails key={selected.id} ticket={selected} onClose={() => setSelectedId('')} onStatusChange={changeTicketStatus} currentTime={now} /> : <section className="ops-panel ops-centered"><Radio size={30} /><h2>inspect a support signal.</h2><p className="ops-note">Select a ticket above to view details, update its status, and see its recorded activity history.</p></section>}
    </div>
  </>
}

function AdminAnalytics({ tickets, now, session, refreshVersion = 0 }) {
 const [range,setRange]=useState(7)
 const reduced=useReducedMotion()
 const analytics=useLiveOperations(session,'analytics',range)
 const {refresh:refreshAnalytics}=analytics
 useEffect(()=>{if(session&&refreshVersion)refreshAnalytics()},[session,refreshVersion,refreshAnalytics])
 const live=Boolean(session)
 const signals=live?(analytics.data?.signalData||[]):getSignalData(tickets,now,range)
 const priorityData=live?(analytics.data?.priorityData||[]):getPriorityData(tickets)
 const departments=live?(analytics.data?.departmentData||[]):getDepartmentData(tickets,now)
  const deadlines = sortWorkQueue(tickets.filter(isActive), now)
  return <>
    <section className="ops-panel">
      <header className="ops-panel-header"><Activity size={20} /><div><h2>support signal analytics.</h2><p>{live?'SERVER DATA / ASIA/KOLKATA':'RECORDED LOCAL DATA / DAILY ACTIVITY'}</p></div></header>
      <div className="ops-actions">{[7, 14, 30].map(days => <button className={`ops-button ${range === days ? 'ops-primary' : ''}`} aria-pressed={range === days} key={days} type="button" onClick={() => setRange(days)}>{days} DAYS</button>)}</div>
      {live&&!analytics.data?<p className={analytics.error?"ops-error":"ops-note"} role={analytics.error?"alert":"status"}>{analytics.error||"Retrieving server analytics…"} <button type="button" className="ops-button" onClick={refreshAnalytics}>REFRESH ANALYTICS</button></p>:<><div className="ops-chart" role="img" aria-label="Daily ticket creations and recorded resolution events"><ResponsiveContainer width="100%" height="100%"><AreaChart data={signals} margin={{ top: 15, right: 12, bottom: 6, left: 0 }}><CartesianGrid stroke="#44394e" strokeDasharray="3 4" /><XAxis dataKey="day" tick={{ fill: '#a49bab', fontSize: 10 }} minTickGap={20} /><YAxis allowDecimals={false} width={32} tick={{ fill: '#a49bab', fontSize: 10 }} /><Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ color: '#f0e8d6' }} /><Legend wrapperStyle={{ fontSize: 11 }} /><Area type="monotone" dataKey="incoming" name="Incoming tickets" stroke="#efb45e" fill="#efb45e" fillOpacity={0.12} isAnimationActive={!reduced} /><Area type="monotone" dataKey="resolutions" name="Resolution events" stroke="#83d6ac" fill="#83d6ac" fillOpacity={0.08} isAnimationActive={!reduced} /></AreaChart></ResponsiveContainer></div>
      <p className="ops-note">Based on saved creation times and recorded transitions to Resolved. A reopened ticket may contribute more than one resolution event. Reconstructed events are excluded.</p>
      <details className="ops-data"><summary>View chart data</summary><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Date</th><th>Incoming</th><th>Resolution events</th></tr></thead><tbody>{signals.map(row => <tr key={row.key}><td>{row.day}</td><td>{row.incoming}</td><td>{row.resolutions}</td></tr>)}</tbody></table></div></details>{live&&<p className="ops-note">Server snapshot: {formatTicketDate(analytics.data.asOf)}</p>}</>} </section> {(!live||analytics.data)&&<div className="ops-analytics-grid">
      <section className="ops-panel"><header className="ops-panel-header"><BarChart3 size={20} /><div><h2>priority spectrum.</h2><p>{live?'ALL AUTHORIZED LIVE TICKETS':'ALL SAVED TICKETS'}</p></div></header>
        <div className="ops-chart ops-chart-small" role="img" aria-label="Ticket count by priority"><ResponsiveContainer width="100%" height="100%"><BarChart data={priorityData} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}><CartesianGrid stroke="#44394e" strokeDasharray="3 4" /><XAxis dataKey="name" tick={{ fill: '#a49bab', fontSize: 10 }} /><YAxis allowDecimals={false} width={30} tick={{ fill: '#a49bab', fontSize: 10 }} /><Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ color: '#f0e8d6' }} cursor={{ fill: '#282139' }} /><Bar dataKey="count" name="Tickets" radius={[4, 4, 0, 0]} isAnimationActive={!reduced}>{priorityData.map((row, i) => <Cell key={row.name} fill={CHART_COLORS[i]} />)}</Bar></BarChart></ResponsiveContainer></div>
        <div className="ops-actions">{priorityData.map(row => <span key={row.name} className="ops-note">{row.name}: {row.count}</span>)}</div>
      </section>
      <section className="ops-panel"><header className="ops-panel-header"><Radio size={20} /><div><h2>department signals.</h2><p>{live?'CONFIRMED DEPARTMENT WORKLOAD':'RECOMMENDED TEAM WORKLOAD'}</p></div></header>
        {!departments.length && <p className="ops-empty">No department data yet.</p>}
        {departments.map(row => <div className="ops-department" key={row.department}><div className="ops-spread"><strong>{row.department}</strong><span>{row.active} active / {row.total} total</span></div><div className="ops-load-track"><div style={{ width: `${row.total ? row.active / row.total * 100 : 0}%` }} /></div><small>{row.resolved} resolved / closed · {row.overdue} overdue</small></div>)}
      </section> </div>} <section className="ops-panel"><header className="ops-panel-header"><Clock3 size={20} /><div><h2>resolution target monitor.</h2><p>{live?'LIVE RESOLUTION TARGETS / NOT GUARANTEES':'LOCAL DEADLINES / NOT CONTRACTUAL SLAS'}</p></div></header>
      {!deadlines.length && <p className="ops-empty">No active tickets to monitor.</p>}
      <div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Ticket</th><th>Department</th><th>Due time</th><th>Countdown</th></tr></thead><tbody>{deadlines.map(t => <tr key={t.id}><td><Link className="ops-text-link" to={`/ticket/${encodeURIComponent(t.id)}`}>{t.id}</Link></td><td>{t.department}</td><td>{formatTicketDate(t.resolutionDueAt)}</td><td className={isTicketOverdue(t, now) ? 'ops-ink-red' : 'ops-ink-amber'}>{getDeadlineLabel(t, now)}</td></tr>)}</tbody></table></div>
      <p className="ops-note">{live?'Uses server-confirmed deadlines; countdown updates every 30 seconds. No automatic escalation or historical SLA compliance is inferred.':'Uses Phase 5 demo resolution targets; updates every 30 seconds. No automatic escalation or historical SLA compliance is inferred.'}</p>
    </section>
  </>
}

function MissionView({ data, session }) {
 const {tickets,error,loading,refreshTickets,changeTicketStatus}=data
 const live=Boolean(session)
 const [refreshVersion,setRefreshVersion]=useState(0)
  const [mode, setMode] = useState('agent')
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  return <OperationsPage live={live} number="06" name="MISSION CONTROL" heading="keeping the" accent="station alive." description="Every signal counts. Every problem matters." notice={live?'Authorized staff operations. Server analytics and confirmed deadlines; no simulated figures.':'Agent and admin modes are local demonstrations. Real authorization and enterprise SLAs are not connected.'}>
    <section className="ops-panel ops-hardware"><header className="ops-panel-header"><Activity size={21} /><div><h2>mission control terminal.</h2><p>{live?'06-A / LIVE OPERATIONS':'06-A / DEMO OPERATIONS'}</p></div></header>
      <p className="ops-warning">{live?'Authenticated staff access. Both views use server-authorized records.':'Demo view selector only — not a login or permission check.'}</p>
      <div className="ops-actions"><button type="button" className={`ops-button ${mode === 'agent' ? 'ops-primary' : ''}`} aria-pressed={mode === 'agent'} onClick={() => setMode('agent')}><Headphones size={15} /> AGENT WORKSTATION</button><button type="button" className={`ops-button ${mode === 'admin' ? 'ops-primary' : ''}`} aria-pressed={mode === 'admin'} onClick={() => setMode('admin')}><BarChart3 size={15} /> ADMIN ANALYTICS</button><button type="button" className="ops-button" onClick={() => { refreshTickets(); setNow(Date.now()); setRefreshVersion(v=>v+1) }}><RefreshCw size={15} /> REFRESH</button></div>
    </section>
    {loading?<section className="ops-panel" role="status">Retrieving confirmed live tickets…</section>:error ? <section className="ops-panel ops-error" role="alert"><AlertTriangle size={19} /> {error}</section> : <>
      {live&&<p className="ops-note">Summary counts use the retrieved authorized ticket list; refresh to update. Analytics charts use the server snapshot.</p>}<Metrics tickets={tickets} now={now} />
      {!tickets.length && <section className="ops-panel ops-centered"><p>{live?'No authorized live tickets yet.':'No local tickets yet. Generate one to populate Mission Control.'}</p><Link className="ops-button ops-primary" to="/">GO TO SUPPORT STATION</Link></section>}
      {mode === 'agent' ? <AgentWorkstation tickets={tickets} now={now} changeTicketStatus={changeTicketStatus} live={live}/> : <AdminAnalytics tickets={tickets} now={now} session={session} refreshVersion={refreshVersion}/>}
    </>}
  </OperationsPage>
}


function DemoMission(){const data=useTickets();return <MissionView data={data}/>}
function LiveMission({session}){const data=useLiveTickets(session);return <MissionView data={data} session={session}/>}
export default function MissionControlPage(){
 const {session}=useStationSession()
 if(!session)return <DemoMission/>
 if(!['agent','admin'].includes(session.role))return <OperationsPage live number="06" name="MISSION CONTROL" heading="keeping the" accent="station alive." description="Every signal counts. Every problem matters." notice="Live staff station."><section className="ops-panel ops-centered"><Pixel state="idle" message="this little station is for our support team."/><h2>staff access required.</h2><p>Your customer account can access your own tickets and conversations.</p><Link to="/archive" className="ops-button ops-primary">OPEN YOUR ARCHIVE</Link></section></OperationsPage>
 return <LiveMission session={session}/>
}
