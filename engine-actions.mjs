import {init,origin,loginSecret,api} from './lab.mjs'
import {openBrowser} from './engine-browser.mjs'
import {expect} from '@playwright/test'
import assert from 'node:assert/strict'
await init()
const browser=await openBrowser()
const p=await browser.newPage({viewport:{width:1440,height:980}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const click=(name,id,scope='')=>p.locator(scope+' [data-a="'+name+'"]'+(id?'[data-id="'+id+'"]':'')).first().click({timeout:8000})
const close=()=>click('close',null,'dialog')
const submit=async()=>{
 await p.locator('#edit button.primary').click()
 await expect(p.locator('dialog[open]')).toContainText('Attempts',{timeout:60000})
 await expect(p.locator('dialog[open] .tag.good')).toHaveText('n8n')
}
try{
 await p.goto(origin)
 await p.locator('#login [name=password]').fill(loginSecret)
 await p.locator('#login button').click()
 await click('go','runs','aside')
 await click('go','incidents','.flows');await click('go','runs','aside')
 for(const id of ['follow','daily','sync']){
 await click('engine',id)
 if(id==='sync')await p.locator('select[name=fault]').selectOption('outage')
 await submit()
 if(id!=='sync')await close()
 }
 await expect(p.locator('dialog .tag.failed')).toBeVisible()
 await click('recover',null,'dialog');await submit()
 await expect(p.locator('dialog .tag.success')).toBeVisible()
 await click('detail',null,'dialog')
 await expect(p.locator('dialog .tag.failed')).toBeVisible()
 await p.locator('dialog button.link').last().click()
 await expect(p.locator('dialog .tag.success')).toBeVisible()
 await close();await click('reload')
 await click('go','incidents','aside')
 await expect(p.locator('#records tbody tr').first()).toContainText('resolved')
 const work=await api('workspace')
 assert.equal(work.runs[0].status,'success')
 assert.equal(work.orders.filter(x=>x.ref.startsWith('sync-')).length,250)
 assert.deepEqual(errors,[])
 console.log('Playwright → Compose → n8n → SQLite verified, including execution detail recovery links')
}finally{await browser.close()}
