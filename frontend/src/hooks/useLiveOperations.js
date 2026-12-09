import { useState,useEffect,useCallback } from 'react'
import { fetchChannel,fetchAnalytics } from '../services/liveOperations.mjs'
// One request at a time; stop on error, retry explicitly. Abort on account/channel changes.
export function useLiveOperations(session,kind,id,paused=false){
 const [revision,setRevision]=useState(0)
 const [record,setRecord]=useState(null)
 const refresh=useCallback(()=>setRevision(n=>n+1),[])
 useEffect(()=>{
  if(!session||!id||paused)return
  const controller=new AbortController();let timer
  async function load(){
   try{
    const data=kind==='analytics'?await fetchAnalytics(session.client,id,controller.signal):await fetchChannel(session.client,id,kind,controller.signal)
    if(controller.signal.aborted)return
    setRecord({session,kind,id,revision,data,error:'',asOf:new Date().toISOString()})
    if(kind!=='analytics')timer=setTimeout(load,15000)
   }catch(e){if(!controller.signal.aborted)setRecord({session,kind,id,revision,data:null,error:e.message||'Live service unavailable.'})}
  }
  load();return()=>{controller.abort();clearTimeout(timer)}
 },[session,kind,id,revision,paused])
 const current=record&&record.session===session&&record.kind===kind&&record.id===id&&(record.revision===revision||paused)?record:null
 return {data:current?.data||null,error:current?.error||'',asOf:current?.asOf,loading:!!session&&!!id&&!current&&!paused,refresh}
}
