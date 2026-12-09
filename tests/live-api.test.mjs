import assert from 'node:assert/strict'
import { test } from 'node:test'
import { confirmedTicket, submitLiveTicket, fetchArchive, accountApi } from '../frontend/src/services/liveApi.mjs'
const sample = {id:'SF-0123456789ABCDEF',processingMode:'live',salesforceCaseId:'500000000000000AAA',priority:'High',status:'Open',history:[]}
const storage = () => { const m=new Map(); return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m} }
test('reject simulation and mismatched record IDs',()=>{
 assert.throws(()=>confirmedTicket({...sample,processingMode:'simulation'})); assert.throws(()=>confirmedTicket(sample,'SF-FFFFFFFFFFFFFFFF')); assert.equal(confirmedTicket(sample),sample)
})
test('uncertain live submission reuses key; success clears pending record',async()=>{
 const store=storage();const keys=[];let first=true
 const session={uid:'customer-1',role:'customer',client:{async createTicket(text,key){assert.equal(text,'Fictional billing complaint.');keys.push(key);if(first){first=false;throw new Error('503')}return sample}}}
 await assert.rejects(submitLiveTicket(session,'Fictional billing complaint.',undefined,store)); assert.equal(store.m.size,1); assert.ok(!JSON.stringify([...store.m]).includes('Fictional billing complaint'))
 assert.equal(await submitLiveTicket(session,'Fictional billing complaint.',undefined,store),sample);assert.equal(keys[0],keys[1]);assert.equal(store.m.size,0)
})
test('role changes cannot replay an uncertain request under a different Mule role',async()=>{
 const store=storage(); let count=0;const session={uid:'a',role:'customer',client:{async createTicket(){count++;throw Error('503')}}}
 await assert.rejects(submitLiveTicket(session,'fictional complaint',undefined,store)); await assert.rejects(submitLiveTicket({...session,role:'agent'},'fictional complaint',undefined,store),/different role/);assert.equal(count,1)
})
test('abort before submission never calls the server',async()=>{
 const a=new AbortController();a.abort();await assert.rejects(submitLiveTicket({uid:'a',role:'customer',client:{createTicket(){assert.fail()}}},'fictional complaint',a.signal,storage()),{name:'AbortError'})
})
test('archives use complete live pages and reject duplicate records',async()=>{
 const other={...sample,id:'SF-FFFFFFFFFFFFFFFF'};let n=0
 const client={async listTickets({offset}){return {items:[n++?other:sample],total:2,offset}}}; assert.deepEqual(await fetchArchive(client),[sample,other]);
 await assert.rejects(fetchArchive({async listTickets({offset}){return {items:[sample],total:2,offset}}}),/changed/)
})
test('live API rejects mismatched account before sending a request',async()=>{
 const client=accountApi({uid:'a',getIdToken(){assert.fail()}},{currentUser:{uid:'b'}});await assert.rejects(client.getTicket(sample.id),/Account changed/)
})
test('do not present a partial archive or exceed local cap',async()=>{
 await assert.rejects(fetchArchive({async listTickets(){return {items:[],total:1001,offset:0}}}),/limit/)
 await assert.rejects(fetchArchive({async listTickets(){return {items:[],total:3,offset:0}}}),/changed/)
})
