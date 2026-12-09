// Future opt-in service adapter. Do not replace any existing services yet.
// The token provider is a development-only in-memory callback, later Firebase getIdToken().
// Never pass Salesforce OAuth tokens or secrets to this client.
export function createSupportFlowClient({baseUrl='/api/v1', getToken, fetchImpl=globalThis.fetch} = {}) {
  const base = baseUrl.replace(/\/$/, '')
  function qs(params) {
    const p = new URLSearchParams()
    for (const [k,v] of Object.entries(params || {})) if(v !== undefined && v !== null && v !== '') p.set(k,String(v))
    return p.size ? `?${p}` : ''
  }
  function path(id) {
    if (!/^SF-[A-F0-9]{16}$/.test(id)) throw new Error('Invalid live ticket ID.')
    return `/tickets/${encodeURIComponent(id)}`
  }
  async function request(method, url, {body, key, signal, publicRequest=false}={}) {
    const headers = {Accept:'application/json'}
    if (!publicRequest) {
      const token = await getToken?.()
      if (!token) throw new Error('SupportFlow API authentication required.')
      headers.Authorization = `Bearer ${token}`
    }
    if(body !== undefined) headers['Content-Type']='application/json'
    if(key !== undefined) {
      if(typeof key !== 'string' || key.length<8 || key.length>100) throw new Error('Idempotency-Key must contain 8–100 characters.')
      headers['Idempotency-Key']=key
    }
    const response = await fetchImpl(`${base}${url}`, {method,headers,body:body===undefined?undefined:JSON.stringify(body),signal,cache:'no-store',credentials:'omit',redirect:'error'})
    const data = await response.json().catch(()=>null)
    if (!response.ok) {
      const error = new Error(data?.message || `API request failed (${response.status}).`)
      error.status=response.status; error.code=data?.code; error.correlationId=data?.correlationId
      throw error
    }
    if (data===null) throw new Error('Invalid JSON response from SupportFlow.')
    return data
  }
  function requiredKey(key) { if (!key) throw new Error('Use a stable idempotency key for every POST; reuse it on retry.'); return key }
  return {
    health: (signal)=>request('GET','/health',{signal,publicRequest:true}),
    createTicket: (complaint,key,signal)=>request('POST','/tickets',{body:{complaint},key:requiredKey(key),signal}),
    listTickets: (query,signal)=>request('GET',`/tickets${qs(query)}`,{signal}),
    getTicket: (id,signal)=>request('GET',path(id),{signal}),
    updateStatus: (id,status,signal)=>request('PATCH',`${path(id)}/status`,{body:{status},signal}),
    events: (id,query,signal)=>request('GET',`${path(id)}/events${qs(query)}`,{signal}),
    messages: (id,query,signal)=>request('GET',`${path(id)}/messages${qs(query)}`,{signal}),
    sendMessage: (id,text,key,signal)=>request('POST',`${path(id)}/messages`,{body:{text},key:requiredKey(key),signal}),
    markRead: (id,messageIds,signal)=>request('PATCH',`${path(id)}/messages/read`,{body:{messageIds},signal}),
    analytics: (query,signal)=>request('GET',`/analytics${qs(query)}`,{signal})
  }
}
