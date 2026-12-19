import {api,init,compose,origin,launch} from './lab.mjs'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
async function ready(url){
 for(let i=0;i<90;i++){
 try{if((await fetch(url,{signal:AbortSignal.timeout(1200)})).ok)return}catch{}
 await wait(1000)
 }
 throw Error('Service unavailable')
}
await init()
const before=await api('dashboard')
const count=ws=>ws.orders.filter(o=>o.ref.startsWith('sync-')).length
assert.equal(count(await api('workspace')),250)
const key=randomUUID()
const started=launch('sync','outage',null,key).catch(()=>null)
let partial
for(let i=0;i<65;i++){
 const ws=await api('workspace')
 const job=ws.runs.find(r=>r.correlation==='n8n-'+key)
 if(job?.cursor===1&&job.status==='running'&&ws.attempts.some(a=>a.execution===job.id&&a.result==='HTTP 503')){partial=job;break}
 await wait(40)
}
assert.ok(partial)
console.log('Committed page 1, retry pending in run',partial.id)
compose('restart','-t','1','dashboard')
await started
await ready(origin+'/api/v1/ready')
const persisted=await api('workspace')
assert.equal(persisted.runs.find(r=>r.id===partial.id).status,'unknown')
assert.equal(count(persisted),250)
assert.equal(persisted.incidents.find(i=>i.execution===partial.id).status,'open')
compose('restart','-t','10','n8n')
await ready('http://127.0.0.1:15699/healthz/readiness')
await wait(3500)
assert.equal((await launch('recovery','normal',partial.id)).status,'success')
const final=await api('workspace')
assert.equal(final.incidents.find(i=>i.execution===partial.id).status,'resolved')
assert.equal(count(final),250)
assert.equal((await api('dashboard')).metrics.revenue,before.metrics.revenue)
console.log('Both services restarted, interrupted run marked unknown, stored sessions and workflows persisted, ledger unchanged and incident resolved.')
