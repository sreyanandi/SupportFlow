const stages=['frontend','mulesoft','classification','salesforce','jms','notification']
const states=['queued','started','completed','failed','retrying']
const count=n=>Number.isInteger(n)&&n>=0
const date=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))
export function validateRow(row,id,kind){
 if(!row||row.ticketId!==id||row.mode!=='live'||typeof row.id!=='string'||!row.id)throw new Error('Unexpected live record.')
 if(kind==='events'&&(!stages.includes(row.stage)||!states.includes(row.state)||!['info','success','warning','error'].includes(row.level)||!date(row.timestamp)||typeof row.message!=='string'))throw new Error('Invalid integration event.')
 if(kind==='messages'&&(!['customer','agent'].includes(row.sender)||typeof row.text!=='string'||!date(row.createdAt)||(row.readAt!==null&&!date(row.readAt))))throw new Error('Invalid conversation record.')
 return row
}
export async function fetchChannel(client,id,kind,signal){
 if(!['events','messages'].includes(kind))throw new Error('Unknown channel.')
 const items=[],seen=new Set();let total,unreadCount
 for(let offset=0;offset<=1000;){
  const p=await client[kind](id,{limit:100,offset},signal)
  if(!Array.isArray(p?.items)||!count(p.total)||p.total>1000||p.offset!==offset||p.items.length>100||(total!==undefined&&total!==p.total))throw new Error('Channel changed or exceeded its local limit. Refresh.')
  total=p.total
  if(kind==='messages'){if(!count(p.unreadCount))throw new Error('Invalid unread count.');unreadCount=p.unreadCount}
  for(const row of p.items){validateRow(row,id,kind);if(seen.has(row.id))throw new Error('Duplicate channel record. Refresh.');seen.add(row.id);items.push(row)}
  if(items.length===total)return {items,unreadCount}
  if(items.length>total||!p.items.length)throw new Error('Incomplete channel. Refresh.')
  offset+=p.items.length
 }
 throw new Error('Channel too large.')
}
export function summarizeEvents(events){
 const latest={};for(const e of [...events].sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp)))latest[e.stage]=e.state
 const status=stage=>({completed:'complete',failed:'failed',started:'running',retrying:'running',queued:'running'}[latest[stage]]||'waiting')
 return {latest,status,completed:stages.filter(s=>latest[s]==='completed').length,failed:stages.some(s=>latest[s]==='failed'),running:stages.some(s=>['started','queued','retrying'].includes(latest[s])),queue:{queued:events.filter(e=>e.stage==='jms'&&e.state==='queued').length,completed:events.filter(e=>e.stage==='jms'&&e.state==='completed').length,failed:events.filter(e=>['jms','notification'].includes(e.stage)&&e.state==='failed').length,retries:events.filter(e=>['jms','notification'].includes(e.stage)&&e.state==='retrying').length}}
}
export async function sendLiveMessage(session,id,text,signal,storage=globalThis.sessionStorage){
 const draft=text.trim();if(!draft||draft.length>1000)throw new Error('Enter a message of 1–1000 characters.')
 const role=session.role==='customer'?'customer':'agent'
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([session.uid,id,draft])))
 const slot='supportflow.message.pending.v1.'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
 let pending=JSON.parse(storage.getItem(slot)||'null');if(pending&&pending.role!==role)throw new Error('Pending message belongs to a different role.')
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
 if(!pending){pending={role,key:'web-message-'+crypto.randomUUID()};storage.setItem(slot,JSON.stringify(pending))}
 const result=validateRow(await session.client.sendMessage(id,draft,pending.key,signal),id,'messages')
 if(result.sender!==role||result.text!==draft)throw new Error('Message confirmation did not match.')
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
 storage.removeItem(slot);return result
}
export async function markIncoming(session,id,messages,signal){
 const role=session.role==='customer'?'customer':'agent'
 const ids=[...new Set(messages.filter(m=>m.ticketId===id&&m.mode==='live'&&m.sender!==role&&!m.readAt).map(m=>m.id))]
 for(let i=0;i<ids.length;i+=100)await session.client.markRead(id,ids.slice(i,i+100),signal)
}
export async function fetchAnalytics(client,days,signal){
 const a=await client.analytics({days,timeZone:'Asia/Kolkata'},signal)
 if(!a||a.days!==days||a.timeZone!=='Asia/Kolkata'||!date(a.asOf)||!a.metrics||!['total','active','escalated','resolved','overdue'].every(k=>count(a.metrics[k]))||!(a.metrics.resolvedShare===null||(count(a.metrics.resolvedShare)&&a.metrics.resolvedShare<=100))||!Array.isArray(a.priorityData)||!a.priorityData.every(r=>['Critical','High','Medium','Low'].includes(r.name)&&count(r.count))||!Array.isArray(a.departmentData)||!a.departmentData.every(r=>typeof r.department==='string'&&['total','active','resolved','overdue'].every(k=>count(r[k])))||!Array.isArray(a.signalData)||a.signalData.length!==days||!a.signalData.every(r=>typeof r.key==='string'&&typeof r.day==='string'&&count(r.incoming)&&count(r.resolutions)))throw new Error('Invalid live analytics response.')
 return a
}
