import { useEffect, useRef, useState } from 'react'
import { useStationSession } from '../auth/sessionContext'
import { useLiveTickets } from '../hooks/useLiveRecords'
import { useLiveOperations } from '../hooks/useLiveOperations'
import { sendLiveMessage, markIncoming } from '../services/liveOperations.mjs'
import { Link, useSearchParams } from 'react-router-dom'
import { Radio, Headphones, Send, Bell, RefreshCw, Printer, ArrowLeft, Check } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import OperationsPage from '../components/OperationsPage'
import Pixel from '../components/Pixel'
import TicketTracker from '../components/TicketTracker'
import useTickets from '../hooks/useTickets'
import useMessages from '../hooks/useMessages'
import { formatTicketDate } from '../services/ticketService'
import { getUnreadCount, MAX_MESSAGE_LENGTH } from '../services/communicationService'

function Conversation({ ticket, role, messages, postMessage, readChannel, live = false, available = true, channelError = "" }) {
  const [busy, setBusy] = useState(false)
  const writeLock = useRef(false)
  const [draft, setDraft] = useState('')
  const [feedback, setFeedback] = useState({ text: '', error: false })
  const logRef = useRef(null)
  const reduced = useReducedMotion()
  const unread = getUnreadCount(messages, ticket.id, role)
  const closed = ticket.status === 'Closed'

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages.length])

  async function submit(event) { event.preventDefault(); if (writeLock.current || !available || closed) return; writeLock.current=true; setBusy(true); try { await postMessage(ticket.id, role, draft)
      setDraft('')
      setFeedback({ text: live ? 'Message confirmed by the backend.' : 'Message saved locally.', error: false })
    } catch (error) {
      setFeedback({ text: (error.message || 'Unable to save message.') + (live ? ' Retry the same message to reuse its pending request key.' : ''), error: true }) } finally { writeLock.current=false; setBusy(false) } }
  async function markRead() { if (writeLock.current || !available) return; writeLock.current=true; setBusy(true); try { await readChannel(ticket.id, role)
      setFeedback({ text: 'Incoming messages marked as read.', error: false })
    } catch (error) {
      setFeedback({ text: error.message || 'Unable to mark messages as read.', error: true }) } finally { writeLock.current=false; setBusy(false) } }
  const pixelState = feedback.error ? 'error' : feedback.text ? 'success' : unread ? 'processing' : 'idle'
  return (
    <>
      <div className="ops-communication-grid">
        <section className="ops-panel ops-radio">
          <header className="ops-panel-header">
            <Headphones size={21} />
            <div><h2>{ticket.department}</h2><p>{ticket.id} / {ticket.status}</p></div>
            <span className="ops-signal" aria-hidden="true"><i /><i /><i /><i /></span>
          </header>
          <div className="ops-complaint"><span>ORIGINAL COMPLAINT</span><p>{ticket.complaint}</p></div>
          <div className="ops-conversation" role="log" aria-label={live ? "Live ticket conversation" : "Local ticket conversation"} aria-live="polite" ref={logRef}>
            {!available ? <p className="ops-note" role={channelError?"alert":"status"}>{channelError||"Retrieving live messages…"}</p> : !messages.length && <p className="ops-empty">No messages yet. Start a little conversation.</p>}
            {messages.map(message => (
              <motion.article key={message.id} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`ops-bubble ${message.sender === role ? 'ops-bubble-own' : ''}`}>
                <span>{message.sender === 'agent' ? (live?'SUPPORT AGENT':'SUPPORT AGENT / DEMO') : (live?'CUSTOMER':'CUSTOMER / DEMO')}</span>
                <p>{message.text}</p>
                <small>{formatTicketDate(message.createdAt)}{message.sender === role ? (message.readAt ? (live?' · Read':' · Read locally') : (live?' · Confirmed':' · Saved locally')) : (!message.readAt ? ' · Unread' : '')}</small>
              </motion.article>
            ))}
          </div>
          {closed ? <p className="ops-note">This ticket is closed. Conversation history remains available.</p> : (
            <form className="ops-composer" onSubmit={submit}>
              <label htmlFor="ops-message">SEND A LITTLE MESSAGE AS {role.toUpperCase()}</label>
              <textarea id="ops-message" rows={3} value={draft} maxLength={MAX_MESSAGE_LENGTH} onChange={e => setDraft(e.target.value)} disabled={busy} placeholder="Type your update here..." />
              <div className="ops-actions ops-spread"><small>{draft.length} / {MAX_MESSAGE_LENGTH}</small><button type="submit" className="ops-button ops-primary" disabled={!draft.trim() || busy || !available}><Send size={15} /> SEND MESSAGE</button></div>
            </form>
          )}
          {feedback.text && <p className={feedback.error ? 'ops-error' : 'ops-success'} role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
        </section>
        <aside className="ops-aside">
          <Pixel state={pixelState} message={feedback.error ? 'oops! the signal needs attention.' : feedback.text ? 'your little update is saved!' : unread ? 'there is a little message for you.' : 'psst... every little message matters.'} statusLabel={feedback.error ? (live?'live communication error':'local communication error') : (live?'live communication channel':'local communication channel')} />
          <section className="ops-panel">
            <header className="ops-panel-header"><Bell size={19} /><div><h2>signal inbox.</h2><p>{live?'LIVE CHANNEL INBOX':'LOCAL NOTIFICATIONS'}</p></div></header>
            <strong className="ops-big-number">{available?String(unread).padStart(2, '0'):'—'}</strong><p className="ops-note">Unread incoming messages on this channel</p>
            <button type="button" className="ops-button" disabled={!unread || busy || !available} onClick={markRead}><Check size={15} /> MARK INCOMING AS READ</button>
            <div className="ops-notifications">
              {messages.filter(m => m.sender !== role && !m.readAt).slice(-5).reverse().map(m => <div key={m.id}><strong>{m.sender === 'agent' ? (live?'Agent update':'Demo agent update') : (live?'Customer message':'Customer demo message')}</strong><p>{m.text}</p><small>{formatTicketDate(m.createdAt)}</small></div>)}
            </div>
            <p className="ops-note">{live?'This inbox shows confirmed ticket messages, not SMTP delivery or push notifications.':'No external emails or push notifications are sent.'}</p>
          </section>
          <div className="ops-actions"><Link className="ops-button" to={`/ticket/${encodeURIComponent(ticket.id)}`}><Printer size={15} /> RECEIPT</Link><Link className="ops-button" to="/archive"><ArrowLeft size={15} /> ARCHIVE</Link></div>
        </aside>
      </div>
      <section className="ops-panel"><header className="ops-panel-header"><Radio size={19} /><div><h2>ticket updates.</h2><p>{live?'RECORDED LIVE TICKET ACTIVITY':'RECORDED PHASE 6 ACTIVITY'}</p></div></header><TicketTracker ticket={ticket} /></section>
    </>
  )
}

function DemoCommunicationPage() {
  const { tickets, error: ticketError, refreshTickets } = useTickets()
  const { messages, error: messageError, refreshMessages, postMessage, readChannel } = useMessages()
  const [params, setParams] = useSearchParams()
  const role = params.get('role') === 'agent' ? 'agent' : 'customer'
  const requestedId = params.get('ticket')
  const ticket = requestedId ? tickets.find(t => t.id === requestedId) : tickets[0]
  const error = ticketError || messageError
  function chooseTicket(id) { setParams({ ticket: id, role }, { replace: true }) }
  function chooseRole(nextRole) {
    setParams({ ...(ticket ? { ticket: ticket.id } : {}), role: nextRole }, { replace: true })
  }
  return (
    <OperationsPage number="05" name="COMMUNICATION STATION" heading="a little voice" accent="in the dark." description="Every little message matters." notice="Messages stay in this browser. Demo roles are not authenticated users.">
      <section className="ops-panel ops-hardware">
        <header className="ops-panel-header"><Radio size={21} /><div><h2>communication terminal.</h2><p>05-A / LOCAL DEMO CHANNEL</p></div></header>
        <p className="ops-warning">Switch roles to demonstrate both sides of a conversation. No real agent is connected.</p>
        <div className="ops-actions">
          {['customer', 'agent'].map(item => <button key={item} type="button" className={`ops-button ${role === item ? 'ops-primary' : ''}`} aria-pressed={role === item} onClick={() => chooseRole(item)}>{item.toUpperCase()} VIEW</button>)}
          <button type="button" className="ops-button" onClick={() => { refreshTickets(); refreshMessages() }}><RefreshCw size={14} /> REFRESH</button>
        </div>
        {tickets.length > 0 && <label className="ops-field">SELECT TICKET CHANNEL<select value={ticket?.id || ''} onChange={e => chooseTicket(e.target.value)}>{!ticket && <option value="" disabled>Choose an available ticket</option>}{tickets.map(t => <option key={t.id} value={t.id}>{t.id} — {t.category} ({getUnreadCount(messages, t.id, role)} unread)</option>)}</select></label>}
      </section>
      {error ? <section className="ops-panel ops-error" role="alert">{error}</section> : ticket ? <Conversation key={`${ticket.id}-${role}`} ticket={ticket} role={role} messages={messages.filter(m => m.ticketId === ticket.id)} postMessage={postMessage} readChannel={readChannel} /> : <section className="ops-panel ops-centered"><Pixel state="idle" message="we need a little ticket to begin!" statusLabel="awaiting ticket channel" /><h2>{tickets.length ? 'select an available ticket.' : 'no little messages yet.'}</h2><Link className="ops-button ops-primary" to="/">GO TO SUPPORT STATION</Link></section>}
    </OperationsPage>
  )
}


function LiveChannel({ticket,session,role}) {
 const {data,error,loading,asOf,refresh}=useLiveOperations(session,'messages',ticket.id)
 const controller=useRef(null)
 useEffect(()=>{const current=new AbortController();controller.current=current;return()=>current.abort()},[])
 const messages=data?.items||[]
 async function postMessage(id,viewer,draft){
  if(id!==ticket.id||viewer!==role||!controller.current||controller.current.signal.aborted)throw new Error('Channel changed.')
  await sendLiveMessage(session,id,draft,controller.current.signal);refresh()
 }
 async function readChannel(id,viewer){
  if(id!==ticket.id||viewer!==role||!controller.current||controller.current.signal.aborted)throw new Error('Channel changed.')
  await markIncoming(session,id,messages,controller.current.signal);refresh()
 }
 return <><section className="ops-panel"><div className="ops-actions"><button className="ops-button" type="button" onClick={refresh}><RefreshCw size={14}/> REFRESH MESSAGES</button></div><p className="ops-note">{error?'Channel unavailable. Refresh to reconnect.':loading?'Retrieving live messages…':asOf?`Last retrieved ${new Date(asOf).toLocaleTimeString('en-IN')}`:'Waiting for records.'} Polling every 15 seconds after successful retrieval.</p></section><Conversation ticket={ticket} role={role} messages={messages} postMessage={postMessage} readChannel={readChannel} live available={Boolean(data)} channelError={error}/></>
}
function LiveCommunicationPage({session}) {
 const {tickets,error,loading,refreshTickets}=useLiveTickets(session)
 const [params,setParams]=useSearchParams()
 const role=session.role==='customer'?'customer':'agent'
 const requestedId=params.get('ticket')
 const ticket=requestedId?tickets.find(t=>t.id===requestedId):tickets[0]
 return <OperationsPage live number="05" name="COMMUNICATION STATION" heading="a little voice" accent="in the dark." description="Every little message matters." notice="Authenticated ticket messages through the secure gateway. Local demo conversations remain separate.">
  <section className="ops-panel ops-hardware"><header className="ops-panel-header"><Radio size={21}/><div><h2>communication terminal.</h2><p>05-A / LIVE CHANNEL</p></div></header><p className="ops-warning">Authenticated {role.toUpperCase()} view. Sender identity is assigned by the backend; no demo role switching.</p><div className="ops-actions"><button type="button" className="ops-button" onClick={refreshTickets}><RefreshCw size={14}/> REFRESH TICKETS</button></div>{tickets.length>0&&<label className="ops-field">SELECT TICKET CHANNEL<select value={ticket?.id||''} onChange={e=>setParams({ticket:e.target.value},{replace:true})}>{!ticket&&<option value="" disabled>Choose an authorized ticket</option>}{tickets.map(t=><option key={t.id} value={t.id}>{t.id} — {t.category}</option>)}</select></label>}</section>
  {error?<section className="ops-panel ops-error" role="alert">{error}</section>:loading?<section className="ops-panel" role="status">Retrieving authorized tickets…</section>:ticket?<LiveChannel key={ticket.id} ticket={ticket} session={session} role={role}/>:<section className="ops-panel ops-centered"><Pixel state="idle" message="we need a little ticket to begin!" statusLabel="awaiting ticket channel"/><h2>{requestedId?'ticket unavailable to this account.':'no little messages yet.'}</h2><Link className="ops-button ops-primary" to="/archive">OPEN ARCHIVE</Link></section>}
 </OperationsPage>
}
export default function CommunicationPage(){const {session}=useStationSession();return session?<LiveCommunicationPage session={session}/>:<DemoCommunicationPage/>}
