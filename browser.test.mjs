import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
process.env.NEXORA_TEST='1'
process.env.DEMO_PASSWORD=crypto.randomUUID()
const {server}=await import('./server.js')
const {dir,db}=await import('./db.js')
server.listen(0,'127.0.0.1')
await once(server,'listening')
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--disable-background-networking','--disable-sync','--remote-debugging-pipe','--user-data-dir='+resolve(dir,'profile'),'about:blank'],{stdio:['ignore','ignore','inherit','pipe','pipe']})
let seq=0,sessionId,buffer=''
const pending=new Map(),errors=[]
browser.stdio[4].setEncoding('utf8').on('data',chunk=>{
 buffer+=chunk
 while(buffer.includes('\0')){
 const index=buffer.indexOf('\0'),msg=JSON.parse(buffer.slice(0,index))
 buffer=buffer.slice(index+1)
 if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description)
 pending.get(msg.id)?.(msg);pending.delete(msg.id)
 }
})
function cmd(method,params={},session=sessionId){
 return new Promise((ok,fail)=>{
 const id=++seq
 const timer=setTimeout(()=>fail(Error('Timeout '+method)),8000)
 pending.set(id,msg=>{clearTimeout(timer);msg.error?fail(Error(msg.error.message)):ok(msg.result)})
 browser.stdio[3].write(JSON.stringify({method,params,id,sessionId:session})+'\0')
 })
}
async function js(expression){
 const r=await cmd('Runtime.evaluate',{expression,returnByValue:true})
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description)
 return r.result.value
}
async function until(expr){
 for(let i=0;i<60;i++){if(await js(expr))return;await wait(100)}
 throw Error(expr+' '+errors+' '+await js('document.body.innerText.slice(-350)'))
}
const sel=s=>'document.querySelector('+JSON.stringify(s)+')'
async function click(s){await until('!!'+sel(s));await js(sel(s)+'.click()')}
const act=(a,v)=>'[data-a="'+a+'"]'+(v?'[data-id="'+v+'"]':'')
const go=k=>click('aside '+act('go',k))
const close=()=>click('dialog '+act('close'))
const submit=()=>click('#edit button.primary')
const size=(width,height)=>cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500})
async function shot(name){
 await wait(200)
 const overflow=await js('document.documentElement.scrollWidth-innerWidth')
 assert.ok(overflow<=1,name+' overflow '+overflow)
 const {data}=await cmd('Page.captureScreenshot',{format:'png'})
 writeFileSync('portfolio/'+name+'.png',Buffer.from(data,'base64'));console.log(name)
}
async function fill(values){
 for(const [key,value] of Object.entries(values))await js(sel('[name="'+key+'"]')+'.value='+JSON.stringify(value))
}
async function sync(fault){
 await click(act('run','sync'));await fill({fault});await submit()
 await until('document.querySelector("dialog[open]")?.innerText.includes("Attempts")')
}
try{
 mkdirSync('portfolio',{recursive:true})
 const {targetId}=await cmd('Target.createTarget',{url:'about:blank'})
 sessionId=(await cmd('Target.attachToTarget',{targetId,flatten:true})).sessionId
 await cmd('Runtime.enable');await size(1440,1000)
 await cmd('Page.navigate',{url:'http://127.0.0.1:'+server.address().port})
 await until('!!document.querySelector("#login")')
 await fill({password:process.env.DEMO_PASSWORD});await click('#login button')
 await until('!!document.querySelector(".chart")')
 await shot('dashboard')
 await size(390,844);await shot('mobile')
 await size(820,1000);await shot('tablet')
 await size(1440,1000);await click(act('lang'));await shot('arabic')
 await click(act('lang'));await click(act('theme'));await shot('light');await click(act('theme'))
 await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'k',modifiers:2})
 await until('!!document.querySelector("#find")');await close()
 await go('customers');await shot('crm');await click(act('add','customers'))
 await fill({name:'Synthetic Buyer',email:'qa@example.invalid',phone:'2025550198'})
 await submit();await until('document.body.innerText.includes("Synthetic Buyer")')
 await go('orders');await shot('orders');await click(act('add','orders'))
 await submit();await until('document.body.innerText.includes("#716")')
 await go('overview')
 const before=await js('document.querySelector(".kpi strong").textContent')
 await go('runs');await sync('normal');await close()
 await go('overview')
 const imported=await js('document.querySelector(".kpi strong").textContent')
 assert.notEqual(imported,before)
 await go('runs')
 await sync('normal');await close()
 await go('overview')
 assert.equal(await js('document.querySelector(".kpi strong").textContent'),imported)
 await go('runs');await sync('outage');await shot('execution')
 await close();await shot('automations')
 await click('tr[data-a="detail"]');await click('dialog '+act('retry'));await submit()
 await until('document.querySelector("dialog[open]")?.innerText.includes("success")')
 await close();await go('incidents');await shot('incidents')
 await click('tr[data-a="detail"]');await click('dialog '+act('change'));await click('dialog '+act('confirm'))
 await until('document.querySelector("tr[data-a] .acknowledged")!==null')
 await click('tr[data-a="detail"]');await click('dialog '+act('edit'));await fill({notes:'Recovered after successful retry'});await submit()
 await until('!document.querySelector("dialog[open]")')
 await go('analyst');await click(act('ask','overview'));await until('document.body.innerText.includes("Recommendation")');await shot('analyst')
 await go('reports');await shot('reports')
 await click(act('dates'));await click(act('period','7'))
 await until('document.querySelectorAll("tbody tr").length===7')
 await go('runs');await click(act('run','daily'));await submit()
 await until('document.querySelector("dialog[open]")?.innerText.includes("Attempts")');await close()
 await click(act('tab','outbox'));await until('document.body.innerText.includes("daily-")')
 assert.equal(db.prepare('SELECT count(*) n FROM orders').get().n,966)
 assert.equal(db.prepare('SELECT status FROM incidents ORDER BY id DESC').get().status,'resolved')
 assert.deepEqual(errors,[]);console.log('Browser scenario passed')
}finally{
 server.close();db.close()
 if(browser.exitCode===null){
 sessionId=undefined
 await cmd('Browser.close').catch(()=>{})
 browser.stdio[3].end()
 }
}
