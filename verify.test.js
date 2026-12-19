import {spawnSync} from 'node:child_process'
import {copyFileSync,mkdirSync} from 'node:fs'
import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {once} from 'node:events'
import {copy} from './backup.js'
process.env.NEXORA_TEST='1'
process.env.DEMO_PASSWORD=crypto.randomUUID()
process.env.N8N_TOKEN=crypto.randomUUID()
const {server}=await import('./server.js')
const {db,one,run,dir,day}=await import('./db.js')
const {recover}=await import('./flows.js')
server.listen(0,'127.0.0.1')
await once(server,'listening')
after(()=>{server.close();db.close()})
const origin='http://127.0.0.1:'+server.address().port
let cookie=''
async function api(path,b,status=200,headers={}){
 const res=await fetch(origin+'/api/v1/'+path,{method:b?'POST':'GET',body:b?JSON.stringify(b):undefined,headers:{cookie,origin,'x-nexora':'1','content-type':'application/json',...headers}})
 const data=await res.json()
 assert.equal(res.status,status,path+' '+data.error)
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
 return data
}
const admin={name:'admin',password:process.env.DEMO_PASSWORD}
const sync=(key,fault='normal',parent)=>api('executions',{flow:'sync',key,fault,parent})
const count=()=>one("SELECT count(*) n FROM orders WHERE ref LIKE 'sync-%'").n
test('Clean migration, authentication, expiration, permissions and origin',async()=>{
 assert.ok((await api('ready')).ok)
 await api('workspace',null,401);await api('analyst?topic=overview',null,401)
 await api('login',{...admin,password:crypto.randomUUID()},401)
 await api('login',admin,403,{origin:'http://other.invalid'})
 await api('login',admin)
 const original=cookie
 for(const role of ['viewer','operator']){
 const b={...admin,name:role,role}
 await api('users',b);await api('login',b)
 await api('users',b,403)
 assert.equal((await api('workspace')).users,undefined)
 if(role==='viewer'){await api('orders',{},403);await api('executions',{},403)}
 await api('logout',{});await api('workspace',null,401)
 cookie=original
 }
 run('UPDATE sessions SET expires=0')
 await api('workspace',null,401);await api('login',admin)
})
test('CRM validation, uniqueness, lead transitions',async()=>{
 const c={name:'Example',phone:'+12025550111',email:'bad'}
 await api('customers',c,400);c.email='example@example.invalid'
 const {id}=await api('customers',c);await api('customers',c,409)
 const lead=await api('leads',{customer:id})
 await api('leads',{...lead,stage:'won'},400)
 await api('leads',{...lead,stage:'qualified'})
})
test('Ledger rollback, discount split, payment, snapshots and refunds',async()=>{
 const b={key:'test',customer:1,payment:'unpaid',items:[{product:1,qty:2},{product:1,qty:1}],discount:133,shipping:888}
 await api('orders',b,409);assert.ok(!one("SELECT * FROM orders WHERE ref='web-test'"))
 b.items[1].product=2
 const pre=(await api('dashboard')).metrics
 const {id}=await api('orders',b)
 const p=one('SELECT * FROM products WHERE id=1'),q=one('SELECT * FROM products WHERE id=2')
 await api('products',{...p,price:100,cost:0})
 await api('orders',{id,status:'fulfilled'},400)
 for(const status of ['paid','fulfilled'])await api('orders',{id,status})
 const post=(await api('dashboard')).metrics
 const delta=2*p.price+q.price-133
 assert.equal(post.revenue-pre.revenue,delta);assert.equal(post.profit-pre.profit,delta-2*p.cost-q.cost)
 await api('orders',{id,status:'refunded'});assert.equal((await api('dashboard')).metrics.revenue,pre.revenue)
 await api('products',p)
})
test('Malformed page, persistent checkpoint, 429, concurrent exclusion and replay',async()=>{
 const initial=(await api('dashboard')).metrics.revenue
 let expected=0
 for(let i=0;i<250;i++)expected+=one('SELECT price FROM products WHERE id=?',1+i%40).price*(1+i%3)
 const a=await sync('invalid','invalid')
 assert.equal(a.status,'failed');assert.equal(count(),50)
 const [r]=await Promise.all([sync('limited','limit',a.id),new Promise(resolve=>setTimeout(resolve,100)).then(()=>api('executions',{flow:'sync',key:'busy'},409))])
 assert.equal(r.cursor,5);assert.equal(count(),250)
 assert.ok(one("SELECT id FROM attempts WHERE result='HTTP 429'"))
 const before=(await api('reports')).metrics
 assert.equal(before.revenue-initial,expected)
 const t=await sync('again','temporary')
 assert.equal(t.status,'success');assert.equal(count(),250)
 assert.equal((await api('dashboard')).metrics.revenue,before.revenue)
})
test('Exhaustion, repeated callback, incident handling, restart recovery',async()=>{
 const r=await sync('broken','outage')
 assert.equal(r.status,'failed');assert.equal((await sync('broken')).id,r.id)
 assert.equal(one('SELECT count(*) n FROM attempts WHERE execution=?',r.id).n,4)
 assert.equal(one('SELECT count(*) n FROM incidents WHERE execution=?',r.id).n,1)
 const i=one('SELECT id FROM incidents WHERE execution=?',r.id)
 await api('incidents',{...i,status:'resolved'},400)
 await api('incidents',{...i,status:'acknowledged'})
 assert.equal((await sync('retry','normal',r.id)).status,'success')
 await api('incidents',{...i,status:'resolved',notes:'Recovered'})
 run("UPDATE runs SET status='running' WHERE id=?",r.id)
 recover();recover()
 assert.equal(one('SELECT status FROM runs WHERE id=?',r.id).status,'unknown')
 assert.equal(count(),250)
})
test('Authenticated webhook, duplicate suppression, local outbox, analyst allowlist',async()=>{
 await api('hook',{flow:'daily',key:'1'},403)
 for(const flow of ['daily','follow'])for(const key of ['1','1','2']){
 const r=await api('hook',{flow,key:flow+key},200,{authorization:'Bearer '+process.env.N8N_TOKEN})
 assert.equal(r.status,'success')
 }
 assert.equal(one('SELECT count(*) n FROM outbox').n,8)
 await api('analyst?topic=DROP%20TABLE%20orders',null,400)
 assert.equal((await api('analyst?topic=overview')).mode,'local')
})
test('Backup integrity, isolated restore and reopen',async()=>{
 await copy(dir+'/demo.sqlite',dir+'/copy.sqlite')
 await copy(dir+'/copy.sqlite',dir+'/restore.sqlite')
 const d=new DatabaseSync(dir+'/restore.sqlite')
 assert.equal(d.prepare('SELECT count(*) n FROM orders').get().n,966)
 assert.equal(d.prepare('SELECT count(*) n FROM sessions').get().n,0)
 assert.deepEqual(d.prepare('PRAGMA foreign_key_check').all(),[])
 d.close()
 await assert.rejects(copy(dir+'/demo.sqlite',dir+'/copy.sqlite'))
})
test('Independent processes reopen committed page after controlled interruption',()=>{
 mkdirSync(dir+'/restart')
 for(const file of ['schema.sql','migration-2.sql'])copyFileSync(file,dir+'/restart/'+file)
 const fixture=code=>{
 const js="import {db,migrate,one,run} from '"+new URL('./db.js',import.meta.url).href+"';import {seed} from '"+new URL('./business.js',import.meta.url).href+"';import {recover} from '"+new URL('./flows.js',import.meta.url).href+"';migrate(seed);"+code
 const child=spawnSync(process.execPath,['--input-type=module','-e',js],{cwd:dir+'/restart',env:{...process.env,NEXORA_TEST:'0'},encoding:'utf8'})
 assert.equal(child.status,0,child.stderr)
 }
 fixture(`run("INSERT INTO runs(flow,source,correlation,date,status,cursor) VALUES('sync','local','restart',?,'running',1)",new Date().toISOString());process.exit(0)`)
 fixture(`recover();const r=one("SELECT * FROM runs WHERE correlation='restart'");if(r.status!=='unknown'||r.cursor!==1||!one('SELECT id FROM incidents WHERE execution=?',r.id))throw Error('lost state');db.close()`)
})
