import {test,expect} from '@playwright/test'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
process.env.NEXORA_TEST='1'
delete process.env.NEXORA_COMPOSE
delete process.env.DEMO_PASSWORD
delete process.env.GEMINI_ENABLED
const {server}=await import('../server.js')
const {dir,db,day}=await import('../db.js')
let origin
const secret=randomUUID(),other=randomUUID()
test.beforeAll(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening')
 origin='http://127.0.0.1:'+server.address().port
})
test.afterAll(()=>{server.close();db.close()})
test.describe.configure({mode:'serial'})
const a=(action,id)=>'[data-a="'+action+'"]'+(id?'[data-id="'+id+'"]':'')
function actions(p){
 const act=(action,id,root='')=>p.locator(root+' '+a(action,id)).first().click()
 const go=k=>act('go',k,'aside')
 const close=()=>act('close',null,'dialog')
 const fill=async values=>{for(const [name,value] of Object.entries(values))await p.locator('dialog [name="'+name+'"]').fill(value)}
 const save=async()=>{await p.locator('#edit button.primary').click();await expect(p.locator('dialog')).not.toBeVisible()}
 const first=()=>p.locator('#records tbody tr').first().click()
 const change=async v=>{await act('change',v,'dialog');await act('confirm',null,'dialog');await expect(p.locator('dialog')).not.toBeVisible()}
 const sign=async(name='admin',password=secret)=>{
 await p.goto(origin)
 await p.locator('#login [name=name]').fill(name)
 await p.locator('#login [name=password]').fill(password)
 await p.locator('#login button').click()
 }
 const download=async()=>{
 const received=p.waitForEvent('download');await act('export')
 return readFileSync(await (await received).path(),'utf8')
 }
 return {act,go,close,fill,save,first,change,sign,download}
}
test.beforeEach(async({page})=>{
 page.on('pageerror',error=>{throw error})
})
test('First login, required rotation, dashboard CSV, keyboard, date filters, theme and narrow RTL navigation',async({page:p})=>{
 const {sign,fill,act,close,download,go}=actions(p)
 await sign('admin',readFileSync(dir+'/bootstrap.key','utf8'))
 await fill({current:readFileSync(dir+'/bootstrap.key','utf8'),next:secret,confirm:secret})
 await p.locator('#password button').click()
 await expect(p.locator('#toast')).toContainText('Password changed')
 await sign()
 await expect(p.locator('.chart')).toBeVisible()
 await p.locator('.chart rect').first().focus()
 await expect(p.locator('#tip')).toBeVisible()
 await act('menu',null,'header')
 await expect(p.locator('body')).toHaveClass(/compact/)
 await act('menu',null,'header')
 await act('alerts');await act('detail',null,'dialog');await close()
 await p.keyboard.press('Control+k');await p.locator('#find').fill('Mira Lane')
 await act('detail',null,'#results');await p.keyboard.press('Escape')
 await act('search');await act('go','orders','#results')
 await expect(p.locator('h1')).toHaveText('Orders')
 await go('overview')
 await act('dates');await act('period','90')
 await expect(p.locator('.chart rect')).toHaveCount(90)
 await act('dates');await p.locator('[name=from]').fill(day(-6));await p.locator('#dates button').click()
 await expect(p.locator('.chart rect')).toHaveCount(7)
 const csv=await download()
 expect(csv).toContain('"shippingExpense"')
 expect(csv.split('\r\n')).toHaveLength(8)
 await act('theme');await act('lang')
 await expect(p.locator('html')).toHaveAttribute('dir','rtl')
 await expect(p.locator('body')).toHaveClass(/light/)
 await p.reload();await expect(p.locator('h1')).toContainText('الملخص')
 for(const width of [320,390,820,1024,1366]){
 await p.setViewportSize({width,height:850})
 expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 if(width<=900){await act('menu',null,'header');await go('customers')
 await act('tab','leads');await act('menu',null,'header');await p.keyboard.press('Escape')
 await expect(p.locator('aside')).not.toBeVisible()
 await act('menu',null,'header');await go('overview')}
 }
 await act('lang');await act('theme')
 await expect(p.locator('html')).toHaveAttribute('dir','ltr')
})
test('Profile actions, CRM, pipeline, tasks, product editing, order states, filtering, CSV safety and reports',async({page:p})=>{
 const {sign,act,close,fill,save,go,first,change,download}=actions(p)
 await sign()
 await act('go','customers','aside')
 await act('next');await act('prev');await act('sort','name');await act('sort','name')
 await act('add','customers')
 await fill({name:'=Demo',email:'test11@example.invalid',phone:'2025550123'});await save()
 await p.locator('#query').fill('test11@')
 await p.locator('#records tr[data-a]').press('Enter')
 await act('edit',null,'dialog');await fill({phone:'2025550124'});await save()
 await first();await act('child','customers:121:tasks','dialog');await fill({due:day(-1)});await save()
 await first();await act('child','customers:121:interactions','dialog');await fill({note:'Review synthetic account'});await save()
 await first();await act('child','customers:121:orders','dialog')
 await act('line');await act('remove',null,'.item:last-child')
 await act('line');await p.locator('.item select').last().selectOption('1')
 await fill({discount:'1.50',shipping:'4',shippingExpense:'5.50'});await save()
 await act('tab','tasks');await first();await change()
 await act('tab','interactions');await expect(p.locator('#records')).toContainText('Review synthetic account')
 await act('tab','leads');await act('add','leads');await save()
 await first();await change('leads:37:qualified');await first();await change('leads:37:won')
 await go('products');await act('add','products');await fill({name:'New stand',price:'26',cost:'10'});await save()
 await first();await act('edit',null,'dialog');await fill({cost:'11'});await save()
 await go('orders');await expect(p.locator('#records')).toContainText('=Demo')
 expect(await download()).toContain("'=Demo")
 await first();await change('orders:716:paid');await first();await change('orders:716:fulfilled')
 await first();await change('orders:716:refunded')
 await act('add','orders');await save();await first();await change('orders:717:cancelled')
 await p.locator('#filter').selectOption('cancelled')
 await expect(p.locator('#records tbody tr').first()).toContainText('cancelled')
 await go('reports')
 for(const k of ['customers','products','workflows','incidents','sales']){
 await act('tab',k);await expect(p.locator('#records table')).toBeVisible()
 expect((await download()).length).toBeGreaterThan(60)
 }
 const csv=await download()
 const sums=csv.split('\r\n').slice(1).reduce((a,line)=>line.replaceAll('"','').split(',').map((v,i)=>Number(v)+(a[i]||0)),[])
 const metrics=await p.evaluate(async()=> (await (await fetch('/api/v1/dashboard')).json()).metrics)
 for(const [i,k] of ['date','grossSales','discount','revenue','cogs','profit','shipping','shippingExpense','shippingNet'].entries())if(i)expect(sums[i]).toBe(metrics[k])
 await p.evaluate(()=>{window.print=()=>{window.printRows=document.querySelectorAll('#records tbody tr').length}})
 await act('print');expect(await p.evaluate(()=>window.printRows)).toBe(30)
 await p.emulateMedia({media:'print'});expect((await p.pdf({format:'A4'})).length).toBeGreaterThan(1000)
})
test('Automation controls, recovery, analyst questions and audit history',async({page:p})=>{
 const {sign,act,go,close,fill,save,first,change}=actions(p)
 await sign()
 await go('runs');await act('reload')
 for(const flow of ['sync','follow','daily']){
 await act('run',flow)
 if(flow==='sync')await p.locator('[name=fault]').selectOption('outage')
 await p.locator('#edit button.primary').click()
 await expect(p.locator('dialog')).toContainText('Attempts',{timeout:15000})
 if(flow==='sync'){
 await act('detail',null,'dialog');await act('detail',null,'dialog');await act('retry',null,'dialog')
 await p.locator('#edit button.primary').click();await expect(p.locator('dialog')).toContainText('success')
 }
 await close()
 }
 await act('tab','outbox');await expect(p.locator('#records')).toContainText('daily-')
 await go('incidents');await first();await change()
 await first();await act('edit',null,'dialog');await fill({notes:'Verified successful replay'});await save()
 await go('analyst')
 for(const k of ['overview','revenue','products','follow','workflows']){
 await act('ask',k);await expect(p.locator(a('ask',k))).toHaveClass(/primary/);await expect(p.locator('.facts').first()).toBeVisible()
 }
 await go('users');await act('add','users');await fill({name:'observer',password:other});await save()
 await p.locator('#records tr').filter({hasText:'observer'}).click();await act('edit',null,'dialog');await p.locator('[name=role]').selectOption('operator');await save()
 await p.locator('#records tr').filter({hasText:'observer'}).click();await act('edit',null,'dialog');await p.locator('[name=role]').selectOption('viewer');await save()
 await act('tab','audit');await expect(p.locator('#records')).toContainText('users')
 await act('profile');await act('password');await close()
 await act('profile');await act('logout');await sign('observer',other)
 await expect(p.locator('h1')).toBeVisible();await expect(p.locator('aside '+a('go','users'))).toHaveCount(0)
 await go('orders');await expect(p.locator(a('add'))).toHaveCount(0)
 await go('runs');await expect(p.locator(a('run'))).toHaveCount(0)
})
test('All overview links, mobile dark theme, command palette, empty states and optional provider UI with mocks',async({page:p})=>{
 const {act,sign,go,close}=actions(p)
 await p.route('**/api/v1/workspace',async route=>{
 const response=await route.fetch()
 const body=await response.json()
 await route.fulfill({response,json:{...body,gemini:true}})
 })
 await p.route('**/api/v1/analyst/gemini',async route=>{
 const result=await p.request.get(origin+'/api/v1/analyst?topic=overview')
 const body=await result.json()
 await route.fulfill({json:{...body,mode:'gemini',suggestion:{focus:'profit',value:body.rows[0].profit,action:'inspect'}}})
 })
 await sign()
 for(const k of ['orders','products','runs','incidents']){
 await act('go',k,'section');await expect(p.locator('#records')).toBeVisible();await go('overview')
 }
 await act('detail',null,'section .line');await close()
 await go('customers')
 await p.locator('#query').fill('Nothing Matches Here')
 await expect(p.locator('#records')).toContainText('No records')
 await act('tab','customers')
 await go('analyst');await act('ask','overview')
 await act('suggest');await expect(p.locator('section')).toContainText('Gemini · Verified metrics')
 for(const width of [360,768]){
 await p.setViewportSize({width,height:830})
 await act('lang')
 for(const k of ['overview','customers','orders','products','runs','incidents','reports','analyst','users']){
 await act('menu',null,'header');await go(k)
 expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),k).toBeLessThanOrEqual(1)
 }
 await act('theme')
 }
})
