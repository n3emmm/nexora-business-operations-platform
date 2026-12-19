import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {integrated,authorized,supplier,launch,worker} from './orchestration.js'
import {advise} from './provider.js'
import {migrate,one,run,check,tx,day,token,digest,login,changePassword,audit} from './db.js'
import {change,seed,str} from './business.js'
import {report,workspace,analyze} from './analytics.js'
import {feed,execute,recover} from './flows.js'
const port=Number(process.env.PORT||4318),internal=token()
const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css'],'/ar.js':['ar.js','text/javascript'],'/openapi.json':['openapi.json','application/json']}
const buckets=new Map()
async function body(req){
 check(/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''))
 let raw=''
 req.setEncoding('utf8')
 for await(const chunk of req){raw+=chunk;check(raw.length<32768)}
 try{const x=JSON.parse(raw);if(x&&typeof x==='object'&&!Array.isArray(x))return x}catch{}
 check(false)
}
export const server=createServer(async(req,res)=>{
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 function send(data,status=200){res.writeHead(status,{'content-type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
 try{
 const local='http://127.0.0.1:'+server.address().port
 const browser=integrated?'http://127.0.0.1:'+Number(process.env.PUBLIC_PORT||14318):local
 const machine=integrated&&req.headers.host==='dashboard:4318'
 check(req.headers.host===browser.slice(7)||machine||req.headers.host===local.slice(7)&&/^\/api\/v1\/(feed|ready|health)(\?|$)/.test(req.url),'Use 127.0.0.1',403)
 if(machine)check(authorized(req.headers['x-nexora-worker']),'Forbidden',403)
 const url=new URL(req.url,local),q=url.searchParams,path=url.pathname,post=req.method==='POST'
 if(machine){
 check(path.startsWith('/api/v1/worker/'),'Forbidden',403)
 const action=path.slice('/api/v1/worker/'.length)
 if(req.method==='GET'&&action==='supplier'){
 const [status,payload]=supplier(q)
 if(status===429)res.setHeader('Retry-After','1')
 return send(payload,status)
 }
 check(post,'Method',405)
 return send(worker(action,await body(req)))
 }
 check(post||req.method==='GET','Method',405)
 if(!post&&Object.hasOwn(files,path)){
 const [file,type]=files[path],data=readFileSync('public/'+file)
 res.writeHead(200,{'content-type':type+'; charset=utf-8'});return res.end(data)
 }
 check(path.startsWith('/api/v1/'),'Not found',404)
 const route=path.slice(8)
 if(!post&&['ready','health'].includes(route))return send({ok:!!one('SELECT id FROM users LIMIT 1')})
 if(!post&&route==='feed'){
 check(req.headers['x-internal']===internal,'Forbidden',403)
 const [status,data]=feed(Number(q.get('page')),q.get('fault'),Number(q.get('attempt')))
 if(status===429)res.setHeader('Retry-After','1')
 return send(data,status)
 }
 if(post&&route==='hook'){
 const secret=process.env.N8N_TOKEN
 check(secret?.length>=32&&req.headers.authorization==='Bearer '+secret,'Forbidden',403)
 const {flow,key}=await body(req)
 return send(await execute({flow,key:'hook-'+str(key,90)},'webhook',local,internal))
 }
 if(post)check(req.headers.origin===browser&&req.headers['x-nexora']==='1','Forbidden',403)
 const b=post?await body(req):{}
 const cookieName='nx11_'+browser.split(':').at(-1)
 const hash=digest(req.headers.cookie?.split(/; */).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'')
 const cookie=(value,time)=>res.setHeader('Set-Cookie',cookieName+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+time)
 if(post&&['login','password'].includes(route)){
 const ip=route+req.socket.remoteAddress
 const recent=(buckets.get(ip)||[]).filter(t=>Date.now()-t<60000)
 check(recent.length<12,'Please wait one minute',429)
 buckets.set(ip,[...recent,Date.now()])
 }
 if(post&&route==='login'){
 check(typeof b.password==='string'&&b.password.length<=128)
 const key=login(str(b.name,40),b.password)
 const mustChange=!!one('SELECT mustChange FROM users WHERE name=?',b.name.trim()).mustChange
 cookie(key,mustChange?600:28800);return send({ok:true,mustChange})
 }
 const user=one('SELECT u.id,u.name,u.role,u.mustChange FROM sessions s JOIN users u ON s.user=u.id WHERE token=? AND expires>?',hash,Date.now())
 check(user,'Sign in required',401)
 if(post&&route==='password'){
 changePassword(user,b.current,b.next)
 cookie('',0);return send({ok:true})
 }
 if(post&&route==='logout'){run('DELETE FROM sessions WHERE token=?',hash);cookie('',0);audit(user.name,'logout',user.id);return send({ok:true})}
 check(!user.mustChange,'Password change required',403)
 if(post&&route==='analyst/gemini'){
 check(process.env.GEMINI_ENABLED==='1'&&process.env.GEMINI_API_KEY,'Provider disabled',403)
 const calls=(buckets.get('gemini')||[]).filter(t=>Date.now()-t<60000)
 check(calls.length<5,'Please wait one minute',429)
 buckets.set('gemini',[...calls,Date.now()])
 const r=report(b.from,b.to),localAnswer=analyze(r,b.topic)
 audit(user.name,'analyst suggestion',b.topic)
 return send(await advise(localAnswer,r))
 }
 if(!post){
 if(['dashboard','reports','analyst'].includes(route)){
 const r=report(q.get('from')??day(-29),q.get('to')??day())
 return send(route==='analyst'?analyze(r,q.get('topic')):r)
 }
 const data=workspace(user)
 if(route==='workspace')return send({...data,integrated,gemini:process.env.GEMINI_ENABLED==='1'&&!!process.env.GEMINI_API_KEY})
 const list=data[route==='executions'?'runs':route==='automations'?'workflows':route]
 check(Array.isArray(list),'Unavailable',404)
 const page=Number(q.get('page')||1)
 check(Number.isSafeInteger(page)&&page>0)
 const rows=list.filter(row=>!q.has('status')||row.status===q.get('status'))
 return send({page,total:rows.length,rows:rows.slice((page-1)*50,page*50)})
 }
 check(['admin','operator'].includes(user.role),'Forbidden',403)
 if(route==='orchestrate')return send(await launch(b,user))
 if(route==='executions'){
 check(!/^(hook-|seed)/.test(str(b.key)),'Reserved key')
 return send(await execute(b,'local',local,internal,user.name))
 }
 return send(tx(()=>change(route,b,user)))
 }catch(e){
 const status=e.status||(/constraint failed/i.test(e.message)?409:500)
 if(status===500)console.error(JSON.stringify({event:'request_error',code:e.code||'internal'}))
 send({error:e.status?e.message:status===409?'Duplicate or invalid reference':'Operation failed'},status)
 }
})
server.once('listening',()=>{migrate(seed);recover();console.log('NEXORA V1.1 http://127.0.0.1:'+(integrated?process.env.PUBLIC_PORT:server.address().port))})
if(process.env.NEXORA_TEST!=='1')server.listen(port,integrated||process.env.CONTAINER==='1'?'0.0.0.0':'127.0.0.1')
