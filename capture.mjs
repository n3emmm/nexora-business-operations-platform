// Record real, signed-in browser activity. No authentication screens or request bodies.
import {writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {openBrowser,loginEditor,showFlow} from './engine-browser.mjs'
import {init,api,origin,loginSecret} from './lab.mjs'
if(process.env.COMPOSE_PROJECT_NAME!=='nexora11film')throw Error('Use the film fixture only')
const dir='.runtime-film/shots/'
mkdirSync(dir,{recursive:true})
await init()
const browser=await openBrowser()
const ctx=await browser.newContext({viewport:{width:1440,height:800},colorScheme:'dark',locale:'en-US'})
const page=await ctx.newPage(),editor=await ctx.newPage()
const a=(action,id)=>'[data-a="'+action+'"]'+(id?'[data-id="'+id+'"]':'')
const position={}
async function aim(locator,click=true){
 const l=locator.first();await l.waitFor({state:'visible',timeout:15000})
 await l.scrollIntoViewIfNeeded()
 const rect=await l.boundingBox()
 const x=rect.x+rect.width/2,y=rect.y+rect.height/2
 const old=position[page.url()]||[700,420]
 for(let i=1;i<=12;i++){
 const u=(1-Math.cos(Math.PI*i/12))/2
 await page.mouse.move(old[0]+(x-old[0])*u,old[1]+(y-old[1])*u)
 await wait(18)
 }
 position[page.url()]=[x,y]
 if(click){await wait(120);await l.click();await wait(330)}
}
const click=(k,v,root='')=>aim(page.locator(root+' '+a(k,v)))
const go=k=>click('go',k,'aside')
const close=()=>click('close',null,'dialog')
const submit=()=>aim(page.locator('#edit button.primary'))
const overview=()=>page.locator('.chart').waitFor()
async function ensureSafe(p){
 assert.equal(await p.locator('input[type=password]:visible').count(),0)
 const text=await p.locator('body').innerText()
 if(/owner@nexora|authorization:|bootstrap.key|api[_ ]key|sign in to|change password/i.test(text)||text.includes(loginSecret))throw Error('Sensitive screen excluded')
}
async function scene(id,action,p=page){
 const manifest=dir+id+'.json'
 if(existsSync(manifest))return
 await p.bringToFront()
 await wait(350);await ensureSafe(p)
 const session=await ctx.newCDPSession(p)
 const entries=[]
 const start=Date.now()
 function frame(bytes){
 const name=id+'-'+entries.length+'.jpg'
 writeFileSync(dir+name,bytes)
 entries.push({name,ms:Date.now()-start})
 }
 session.on('Page.screencastFrame',({data,sessionId})=>{
 session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
 frame(Buffer.from(data,'base64'))
 })
 frame(await p.screenshot({type:'jpeg',quality:96}))
 await session.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1440,maxHeight:800,everyNthFrame:1})
 await wait(490);await action();await wait(700)
 await session.send('Page.stopScreencast')
 await session.detach()
 await ensureSafe(p)
 frame(await p.screenshot({type:'jpeg',quality:97}))
 await p.screenshot({path:'portfolio/live-'+id+'.png'})
 writeFileSync(manifest,JSON.stringify(entries))
 console.log(id,entries.length,'captured frames',Date.now()-start,'ms')
}
async function filmEngine(id,workflow){
 if(existsSync(dir+id+'.json'))return
 await editor.bringToFront()
 await showFlow(editor,workflow)
 await scene(id,async()=>{
 const nodes=editor.locator('[data-test-id=canvas-node]')
 for(const i of [0,2,Math.min(await nodes.count()-1,6)]){
 await nodes.nth(i).hover({timeout:3500}).catch(()=>{})
 await wait(500)
 }
 },editor)
}
async function run(flow,fault){
 await click('engine',flow)
 if(fault)await page.locator('dialog [name=fault]').selectOption(fault)
 await wait(500);await submit()
 await page.locator('dialog[open] h3').filter({hasText:'Attempts'}).waitFor({timeout:30000})
 await wait(400)
}
try{
 await loginEditor(editor)
 for(const [id,workflow] of Object.entries({pipeline:'Nexora11SyncFlow',response:'Nexora11Recovery',followflow:'Nexora11FollowUp',reportflow:'Nexora11DailyJob'}))await filmEngine(id,workflow)
 await page.bringToFront()
 await page.goto(origin)
 await page.locator('#login input[type=password]').fill(loginSecret)
 await page.locator('#login button').click()
 await overview()
 const points=page.locator('.chart rect')
 await scene('overview',async()=>{
 for(const i of [5,10,15,21,26]){await points.nth(i).hover();await wait(300)}
 await page.mouse.move(1300,125)
 })
 await scene('crm',async()=>{await go('customers');await aim(page.locator('#records tbody tr'));await wait(600);await close()})
 await go('customers')
 await scene('leads',async()=>{await click('tab','leads');await wait(600);await click('tab','tasks')})
 await scene('orders',async()=>{await go('orders');await aim(page.locator('#records tbody tr'));await wait(600)})
 if(await page.locator('dialog[open]').count())await close()
 await scene('center',async()=>{await go('runs');await aim(page.locator(a('engine','sync')),false)})
 await go('runs')
 const count=async()=> (await api('workspace')).orders.filter(o=>o.ref.startsWith('sync-')).length
 const metrics=async()=> (await api('dashboard')).metrics
 const before=await metrics()
 if(!existsSync(dir+'import.json')){
 assert.equal(await count(),0)
 await scene('import',()=>run('sync','normal'))
 assert.equal((await metrics()).revenue-before.revenue,4888800)
 }
 assert.equal(await count(),250)
 const imported=await metrics()
 console.log('Verified after import',imported.orders,imported.revenue,imported.profit)
 if(await page.locator('dialog[open]').count())await close()
 await scene('updated',async()=>{await go('overview');await overview();await points.last().hover();await wait(650);await page.mouse.move(1320,137)})
 await scene('ledger',async()=>{await go('orders');await page.locator('#query').pressSequentially('sync-',{delay:120});await aim(page.locator('#records tbody tr'))})
 if(await page.locator('dialog[open]').count())await close()
 await go('runs')
 await scene('replay',async()=>{await run('sync','normal');await wait(600);await close()})
 assert.equal(await count(),250);assert.equal((await metrics()).revenue,imported.revenue)
 await scene('same',async()=>{await go('overview');await overview();await aim(page.locator('.kpi').nth(2),false)})
 await go('runs')
 await scene('limit',async()=>{await run('sync','limit')})
 if(await page.locator('dialog[open]').count())await close()
 await scene('outage',async()=>{await run('sync','outage')})
 const bad=(await api('workspace')).runs.find(r=>r.flow==='sync'&&r.fault==='outage')
 assert.equal(bad.status,'failed')
 if(!await page.locator('dialog[open]').count())await click('detail','runs:'+bad.id)
 await scene('incident',async()=>{await click('detail',null,'dialog');await wait(600);await close();await go('incidents')})
 if(await page.locator('dialog[open]').count())await close()
 await go('incidents')
 if(!existsSync(dir+'recover.json')){
 await aim(page.locator('#records tbody tr'))
 await scene('recover',async()=>{
 await click('recover',null,'dialog');await wait(1000);await submit()
 await page.locator('dialog[open] h3').filter({hasText:'Attempts'}).waitFor({timeout:20000})
 })
 }
 if(await page.locator('dialog[open]').count())await close()
 const latest=await api('workspace')
 const fixed=latest.incidents.find(i=>i.execution===bad.id)
 assert.equal(fixed.status,'resolved')
 const child=latest.runs.find(x=>x.parent===bad.id&&x.status==='success')
 assert.equal(child.cursor,5)
 await scene('resolved',async()=>{await click('detail','incidents:'+fixed.id);await wait(800);await close()})
 await go('runs')
 await scene('resumed',async()=>{await click('detail','runs:'+child.id);await wait(800)})
 if(await page.locator('dialog[open]').count())await close()
 await scene('drafts',async()=>{await run('follow');await close();await click('tab','outbox')})
 await go('runs')
 await scene('daily',async()=>{await run('daily');await close();await click('tab','outbox')})
 await scene('totals',async()=>{await go('reports');await aim(page.locator('.facts .line').nth(4),false)})
 await go('reports')
 await scene('report',async()=>{await click('tab','products');await wait(700);await click('sort','profit');await click('sort','profit')})
 await scene('intel',async()=>{await go('analyst');await click('ask','overview');await page.locator('.facts').first().waitFor()})
 await go('analyst')
 await scene('profit',async()=>{await click('ask','products');await wait(650);await click('ask','revenue')})
 await go('overview')
 await scene('language',async()=>{await click('lang');await wait(900);await click('theme');await wait(650)})
 if(await page.locator('html[dir=rtl]').count())await click('lang')
 if(await page.locator('body.light').count())await click('theme')
 await scene('close',async()=>{await points.last().hover();await wait(700);await page.mouse.move(1000,100)})
 assert.equal(await count(),250);assert.equal((await metrics()).revenue,imported.revenue)
 await go('runs')
 for(const [label,target] of [['throttle-log',latest.runs.find(x=>x.fault==='limit')],['failure-log',bad],['child-log',child]]){
 if(existsSync(dir+label+'.json'))continue
 await click('detail','runs:'+target.id)
 await scene(label,async()=>{
 await page.mouse.move(710,545)
 for(let i=0;i<24;i++){await page.mouse.wheel(0,18);await wait(45)}
 await wait(1100)
 })
 await close()
 }
 console.log('Verified captured ledger and recovery')
}finally{await browser.close()}
