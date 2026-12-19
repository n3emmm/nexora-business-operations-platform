import {readFileSync} from 'node:fs'
import {timingSafeEqual} from 'node:crypto'
import {one,run,check,tx,now,day,audit,digest} from './db.js'
import {num,str,order,change} from './business.js'
import {lookup,finish,feed,out} from './flows.js'
import {summarize} from './analytics.js'

export const integrated=process.env.NEXORA_COMPOSE==='1'
const secret=name=>integrated?readFileSync('/run/secrets/'+name,'utf8').trim():''
const workerSecret=secret('worker'),triggerSecret=secret('trigger')
if(integrated)check(workerSecret.length>=40&&triggerSecret.length>=40&&workerSecret!==triggerSecret)
export const authorized=value=>integrated&&typeof value==='string'&&timingSafeEqual(Buffer.from(digest(value)),Buffer.from(digest(workerSecret)))
const flows=['sync','follow','daily','recovery']
function params(b){
 check(flows.includes(b.flow))
 const key=str(b.key,90)
 check(/^[a-z0-9_-]{1,90}$/i.test(key))
 const fault=b.fault??'normal'
 check(fault==='normal'||b.flow==='sync'&&['limit','temporary','outage','invalid'].includes(fault))
 const parent=b.parent==null?null:num(b.parent)
 check(parent===null||['sync','recovery'].includes(b.flow))
 if(b.flow==='recovery')check(parent!==null)
 return {flow:b.flow,key,fault,parent}
}
export async function launch(b,user){
 check(integrated,'n8n is unavailable',503)
 const job=params(b)
 const previous=one('SELECT * FROM runs WHERE correlation=?','n8n-'+job.key)
 if(previous)check(previous.flow===job.flow&&previous.fault===job.fault&&(previous.parent??previous.recoveryTarget)===job.parent,'Key conflict',409)
 if(!previous&&one("SELECT id FROM runs WHERE flow=? AND status='running'",job.flow))check(false,'Already running',409)
 audit(user.name,'requested n8n '+job.flow,job.key)
 const url='http://n8n:5678/webhook/nexora-'+job.flow
 try{
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-Nexora-Trigger':triggerSecret},
 body:JSON.stringify(job),redirect:'error',signal:AbortSignal.timeout(60000)})
 if(res.ok){
 const {id}=await res.json()
 const row=Number.isSafeInteger(id)&&lookup(id)
 if(row&&row.source==='n8n'&&row.correlation==='n8n-'+job.key&&row.flow===job.flow)return row
 }
 }catch{}
 const existing=one('SELECT * FROM runs WHERE correlation=? AND flow=?','n8n-'+job.key,job.flow)
 if(existing)return existing
 check(false,'n8n did not confirm the request. Refresh history.',502)
}
const attemptCount=(id,page)=>one('SELECT count(*) n FROM attempts WHERE execution=? AND page=?',id,page).n
const log=(id,page,result)=>run('INSERT INTO attempts(execution,date,page,result) VALUES(?,?,?,?)',id,now(),page,result)
const incident=id=>one('SELECT * FROM incidents WHERE execution=?',id)
const successfulChild=id=>one("SELECT id FROM runs WHERE parent=? AND flow='sync' AND source='n8n' AND status='success' AND cursor=5 ORDER BY id DESC",id)
function state(r){
 return {id:r.id,status:r.status,cursor:r.cursor,page:r.cursor+1,attempt:attemptCount(r.id,r.cursor+1)+1,
 target:r.recoveryTarget,claimed:false}
}
function begin(b){
 const {flow,key,fault,parent}=params(b)
 const engineId=str(b.engineId,30)
 check(/^\d+$/.test(engineId))
 const existing=one('SELECT * FROM runs WHERE correlation=?','n8n-'+key)
 if(existing){
 check(existing.flow===flow&&existing.fault===fault&&(existing.recoveryTarget??existing.parent)===parent,'Key conflict',409)
 return state(existing)
 }
 const p=parent&&lookup(parent)
 if(parent){
 check(p&&p.flow==='sync'&&p.source==='n8n'&&['failed','unknown'].includes(p.status),'Invalid recovery target')
 check(incident(parent)?.status!=='resolved','Already resolved',409)
 if(flow==='sync')check(!successfulChild(parent),'Already recovered',409)
 }
 const link=flow==='sync'?parent:null
 const id=run(`INSERT INTO runs(flow,correlation,source,date,status,parent,cursor,engineId,fault,recoveryTarget)
 VALUES(?,?,'n8n',?,'running',?,?,?,?,?)`,flow,'n8n-'+key,now(),link,link?p.cursor:0,engineId,fault,flow==='recovery'?parent:null)
 audit('n8n','started '+flow,id)
 return {...state(lookup(id)),claimed:true}
}
// The engine selects the page, retry delay and branch. The ledger enforces bounds independently.
export function supplier(q){
 const id=num(Number(q.get('id'))),page=num(Number(q.get('page')),1,5),attempt=num(Number(q.get('attempt')),1,3)
 return tx(()=>{
 const r=lookup(id)
 check(r?.source==='n8n'&&r.flow==='sync'&&r.status==='running'&&page===r.cursor+1,'Checkpoint mismatch',409)
 const seen=attemptCount(id,page)
 check(attempt<=seen+1,'Attempt mismatch',409)
 const [status,rows]=feed(page,r.fault,attempt)
 if(attempt===seen+1)log(id,page,status===200?'Received':'HTTP '+status)
 return [status,{id,page,attempt,rows}]
 })
}
function pageCommit(r,b){
 const page=num(b.page,1,5)
 check(r.flow==='sync')
 if(page<=r.cursor)return state(r)
 check(page===r.cursor+1&&b.attempt===attemptCount(r.id,page))
 const [status,expected]=feed(page,r.fault,num(b.attempt,1,3))
 const valid=status===200&&Array.isArray(b.rows)&&b.rows.length===50&&b.rows.every((row,i)=>
 row&&['ref','product','customer','qty'].every(k=>row[k]===expected[i]?.[k]))
 if(!valid){
 log(r.id,page,'Invalid payload')
 return state(finish(r.id,'failed','Invalid payload'))
 }
 for(const row of b.rows){
 if(!one('SELECT id FROM orders WHERE ref=?',row.ref))
 order({customer:row.customer,items:[{product:row.product,qty:row.qty}],payment:'paid',discount:0,shipping:0,shippingExpense:0},row.ref,now(),'fulfilled')
 }
 run("UPDATE attempts SET result='OK' WHERE execution=? AND page=? AND result='Received'",r.id,page)
 run('UPDATE runs SET cursor=? WHERE id=?',page,r.id)
 return state(lookup(r.id))
}
const nextTask=r=>one('SELECT t.id,c.name FROM tasks t JOIN customers c ON t.customer=c.id WHERE t.id>? AND t.done=0 AND t.due<? ORDER BY t.id LIMIT 1',r.cursor,r.date.slice(0,10))
function snapshot(r){
 const date=r.date.slice(0,10)
 const summary=summarize(date,date)
 return {...summary.metrics,open:one("SELECT count(*) n FROM incidents WHERE status!='resolved'").n,
 overdue:one('SELECT count(*) n FROM tasks WHERE done=0 AND due<?',date).n,failures:summary.failures}
}
function step(action,b){
 if(action==='begin')return begin(b)
 if(action==='expire'){
 const stale=one("SELECT id FROM runs WHERE status='running' AND source='n8n' AND date<? ORDER BY id LIMIT 1",new Date(Date.now()-300000).toISOString())
 if(stale)finish(stale.id,'unknown','Worker interrupted')
 return {expired:!!stale}
 }
 const r=lookup(num(b.id))
 check(r?.source==='n8n','Unknown execution',404)
 if(r.status!=='running')return state(r)
 const id=r.id
 switch(action){
 case 'commit':return pageCommit(r,b)
 case 'fail':{
 const last=one('SELECT result FROM attempts WHERE execution=? ORDER BY id DESC',id)
 const reason=last?.result?.startsWith('HTTP ')?last.result:'Worker error'
 if(reason==='Worker error')log(id,r.cursor+1,reason)
 return state(finish(id,'failed',reason))
 }
 case 'next':
 check(r.flow==='follow')
 return {id,task:nextTask(r)?.id??0}
 case 'draft':{
 check(r.flow==='follow')
 const task=nextTask(r)
 if(num(b.task)<=r.cursor)return {id}
 check(task?.id===b.task,'Task changed',409)
 out('task-'+task.id,'Hello '+task.name+', would you like help with your next order?')
 run('UPDATE runs SET cursor=? WHERE id=?',task.id,id)
 log(id,task.id,'Drafted')
 return {id}
 }
 case 'summary':{
 check(r.flow==='daily')
 const {open,failures,overdue}=snapshot(r)
 return {id,open,failures,overdue}
 }
 case 'store':{
 check(r.flow==='daily'&&typeof b.attention==='boolean')
 const metrics=snapshot(r)
 out('daily-'+r.date.slice(0,10),JSON.stringify(metrics))
 log(id,1,b.attention?'Review requested':'Snapshot ready')
 return state(finish(id,'success'))
 }
 case 'ack':{
 check(r.flow==='recovery')
 const i=incident(r.recoveryTarget)
 if(i.status==='open')change('incidents',{id:i.id,status:'acknowledged'},{name:'n8n'})
 log(id,1,'Acknowledged')
 return {id,parent:r.recoveryTarget,restored:!!successfulChild(r.recoveryTarget)}
 }
 case 'resolve':{
 check(r.flow==='recovery')
 const child=successfulChild(r.recoveryTarget),i=incident(r.recoveryTarget)
 check(child&&i.status==='acknowledged','Recovery not verified',409)
 change('incidents',{id:i.id,status:'resolved',notes:'Verified n8n synchronization #'+child.id+' through page 5.'},{name:'n8n'})
 log(id,2,'Verified and resolved')
 return state(finish(id,'success'))
 }
 case 'complete':
 check(r.flow==='sync'&&r.cursor===5||r.flow==='follow'&&!nextTask(r),'Incomplete run',409)
 if(r.flow==='follow'&&!r.cursor)log(id,0,'No overdue tasks')
 return state(finish(id,'success'))
 default:check(false,'Unknown worker operation',404)
 }
}
export const worker=(action,b)=>tx(()=>step(action,b))
