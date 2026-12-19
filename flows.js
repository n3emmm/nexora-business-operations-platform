import {setTimeout as wait} from 'node:timers/promises'
import {all,one,run,tx,check,now,day,audit} from './db.js'
import {order,num,str} from './business.js'
import {summarize} from './analytics.js'
export const lookup=id=>one('SELECT * FROM runs WHERE id=?',id)
export function feed(page,fault,attempt){
 num(page,1,5)
 if(page===2){
 if(fault==='outage'||fault==='temporary'&&attempt===1)return [503,{}]
 if(fault==='limit'&&attempt===1)return [429,{}]
 if(fault==='invalid')return [200,[{}]]
 }
 return [200,Array.from({length:50},(_,i)=>{
 const n=(page-1)*50+i
 return {ref:'sync-'+(n+1),customer:n%120+1,product:n%40+1,qty:1+n%3}
 })]
}
export function finish(id,status,error=''){
 const r=lookup(id)
 run('UPDATE runs SET status=?,duration=?,error=? WHERE id=?',status,Date.now()-Date.parse(r.date),error,id)
 if(status!=='success')run("INSERT OR IGNORE INTO incidents(title,severity,execution,date) VALUES(?,'high',?,?)",r.flow+' • '+error,id,now())
 audit(r.source,'execution '+status,id)
 return lookup(id)
}
export function recover(){tx(()=>{for(const r of all("SELECT id FROM runs WHERE status='running'"))finish(r.id,'unknown','Interrupted')})}
export function out(ref,message){run('INSERT INTO outbox(ref,date,message) VALUES(?,?,?) ON CONFLICT(ref) DO UPDATE SET date=excluded.date,message=excluded.message WHERE excluded.ref LIKE \'daily-%\'',ref,now(),message)}
function local(flow){
 const overdue=all('SELECT t.id,c.name FROM tasks t JOIN customers c ON t.customer=c.id WHERE t.done=0 AND t.due<?',day())
 if(flow==='follow'){
 for(const t of overdue)out('task-'+t.id,'Hello '+t.name+', would you like help with your next order?')
 }else{
 const r=summarize(day(),day())
 out('daily-'+day(),JSON.stringify({...r.metrics,open:one("SELECT count(*) n FROM incidents WHERE status!='resolved'").n,overdue:overdue.length,failures:r.failures}))
 }
}
export async function execute(b,source,origin,internal,actor=source){
 const flow=str(b.flow,16),key=str(b.key,100),fault=b.fault??'normal'
 check(['sync','daily','follow'].includes(flow)&&['normal','temporary','limit','invalid','outage'].includes(fault))
 check(!key.startsWith('n8n-'),'Reserved key')
 const existing=one('SELECT * FROM runs WHERE correlation=?',key)
 if(existing){check(existing.flow===flow,'Key conflict',409);return existing}
 const parent=b.parent==null?null:lookup(num(b.parent))
 if(b.parent!=null)check(parent&&parent.source!=='seed'&&parent.flow===flow&&['unknown','failed'].includes(parent.status)&&!one("SELECT id FROM runs WHERE parent=? AND status='success'",parent.id))
 check(!one("SELECT id FROM runs WHERE flow=? AND status='running'",flow),'Already running',409)
 const id=tx(()=>{const id=run("INSERT INTO runs(flow,correlation,source,date,status,cursor,parent) VALUES(?,?,?,?,'running',?,?)",flow,key,source,now(),parent?.cursor||0,parent?.id??null);audit(actor,"run "+flow,id);return id})
 const log=(page,result)=>run('INSERT INTO attempts(execution,date,page,result) VALUES(?,?,?,?)',id,now(),page,result)
 try{
 if(flow!=='sync')return tx(()=>{local(flow);log(1,'OK');return finish(id,'success')})
 for(let page=lookup(id).cursor+1;page<=5;page++){
 for(let attempt=1;attempt<=3;attempt++){
 const res=await fetch(origin+'/api/v1/feed?page='+page+'&fault='+fault+'&attempt='+attempt,{headers:{'x-internal':internal},signal:AbortSignal.timeout(3000),redirect:'error'}).catch(()=>null)
 if(!res?.ok){
 const error=res?'HTTP '+res.status:'Transport error'
 log(page,error)
 if(attempt===3||res&&res.status<500&&res.status!==429)return tx(()=>finish(id,'failed',error))
 const delay=Number(res?.headers.get('retry-after'))*1000
 await wait(Math.max(200*2**(attempt-1),Math.min(3000,delay||0)))
 continue
 }
 const rows=await res.json()
 tx(()=>{
 check(Array.isArray(rows)&&rows.length===50)
 rows.forEach((r,i)=>{
 check(r?.ref==='sync-'+((page-1)*50+i+1))
 num(r.customer,1,120);num(r.product,1,40);num(r.qty,1,3)
 if(!one('SELECT id FROM orders WHERE ref=?',r.ref))
 order({customer:r.customer,items:[{product:r.product,qty:r.qty}],payment:'paid',discount:0,shipping:0,shippingExpense:0},r.ref,now(),'fulfilled')
 })
 run('UPDATE runs SET cursor=? WHERE id=?',page,id)
 log(page,'OK')
 })
 break
 }
 }
 return tx(()=>finish(id,'success'))
 }catch(e){
 const error=e.status===400?'Invalid payload':'Processing error'
 return tx(()=>{log(lookup(id).cursor+1,error);return finish(id,'failed',error)})
 }
}
