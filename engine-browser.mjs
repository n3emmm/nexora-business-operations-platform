import {readFileSync} from 'node:fs'
import {chromium} from '@playwright/test'
import './lab.mjs'
export const editor='http://localhost:'+process.env.NX_EDITOR
export const openBrowser=()=>chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
export async function loginEditor(page){
 await page.goto(editor+'/signin')
 const email=page.locator('input[type=email],input[type=text]').first()
 await email.fill('owner@nexora.example')
 await page.locator('input[type=password]').first().fill(readFileSync(process.env.NX_STAGE+'/owner','utf8'))
 await page.locator('input[type=password]').first().press('Enter')
 await page.waitForURL(url=>!url.pathname.startsWith('/signin'),{timeout:15000})
 await page.waitForTimeout(2000)
}
export async function showFlow(page,id){
 await page.goto(editor+'/workflow/'+id)
 await page.locator('[data-test-id=canvas-node]').first().waitFor({timeout:17000})
 await page.waitForTimeout(1700)
}

