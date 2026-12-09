import { useEffect, useState, useCallback, useRef } from 'react'
import { confirmedTicket, fetchArchive } from '../services/liveApi.mjs'
export function useLiveTicket(session,id) {
  const [record,setRecord]=useState({id:null,ticket:null,error:'',loading:Boolean(session)})
  useEffect(()=>{
    if(!session)return
    const controller=new AbortController()
    session.client.getTicket(id,controller.signal).then(t=>{
      if(!controller.signal.aborted)setRecord({id,ticket:confirmedTicket(t,id),error:'',loading:false})
    }).catch(e=>{
      if(!controller.signal.aborted)setRecord({id,ticket:null,error:e.message||'Ticket unavailable.',loading:false})
    })
    return ()=>controller.abort()
  },[session,id])
  return record.id===id ? record : {ticket:null,error:'',loading:Boolean(session)}
}
export function useLiveTickets(session) {
  const [snapshot,setSnapshot]=useState({tickets:[],error:'',loading:true,revision:-1})
  const [revision,setRevision]=useState(0)
  const refreshTickets=useCallback(()=>setRevision(n=>n+1),[])
  const writes=useRef(new Set())
  useEffect(()=>{
    const controller=new AbortController()
    fetchArchive(session.client,controller.signal).then(tickets=>{
      if(!controller.signal.aborted)setSnapshot({tickets,error:'',loading:false,revision})
    }).catch(e=>{
      if(!controller.signal.aborted)setSnapshot({tickets:[],error:e.message||'Archive unavailable.',loading:false,revision})
    })
    return ()=>controller.abort()
  },[session,revision])
  async function changeTicketStatus(id,status) {
    if(!['agent','admin'].includes(session.role))throw new Error('Agent access required.')
    if(writes.current.has(id))throw new Error('An update is already pending.')
    writes.current.add(id)
    try { const ticket=confirmedTicket(await session.client.updateStatus(id,status),id); refreshTickets(); return ticket }
    finally {writes.current.delete(id)}
  }
  return {...(snapshot.revision===revision?snapshot:{tickets:[],error:'',loading:true}),refreshTickets,changeTicketStatus}
}
