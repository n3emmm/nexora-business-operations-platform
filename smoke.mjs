import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,copyFileSync,cpSync,readFileSync,renameSync} from 'node:fs'
import assert from 'node:assert/strict'
const cwd=mkdtempSync('.test-release-')
for(const file of ['package.json','db.js','business.js','server.js','analytics.js','flows.js','schema.sql','migration-2.sql','private.js','orchestration.js','provider.js','backup.js'])copyFileSync(file,cwd+'/'+file)
cpSync('public',cwd+'/public',{recursive:true})
let password=crypto.randomUUID()
const env={NEXORA_COMPOSE:'0',...process.env,PORT:'0',NEXORA_TEST:'0',DEMO_PASSWORD:'',CONTAINER:'0',N8N_TOKEN:''}
async function launch(first=false){
 const child=spawn(process.execPath,['server.js'],{cwd,env,stdio:['ignore','pipe','inherit']})
 try{
 const [chunk]=await once(child.stdout,'data')
 const origin=String(chunk).trim().split(' ').at(-1)
 assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
 for(const url of ['/','/app.js','/style.css','/ar.js','/openapi.json','/api/v1/ready'])assert.equal((await fetch(origin+url)).status,200)
 const res=await fetch(origin+'/api/v1/login',{method:'POST',headers:{origin,'x-nexora':'1','content-type':'application/json'},body:JSON.stringify({name:'admin',password:first?readFileSync(cwd+'/data/bootstrap.key','utf8'):password})})
 assert.equal(res.status,200)
 if(first){
 const changed=await fetch(origin+'/api/v1/password',{method:'POST',headers:{cookie:res.headers.get('set-cookie').split(';')[0],origin,'x-nexora':'1','content-type':'application/json'},body:JSON.stringify({current:readFileSync(cwd+'/data/bootstrap.key','utf8'),next:password})})
 assert.equal(changed.status,200)
 assert.throws(()=>readFileSync(cwd+'/data/bootstrap.key'))
 return
 }
 const w=await fetch(origin+'/api/v1/workspace',{headers:{cookie:res.headers.get('set-cookie').split(';')[0]}})
 assert.equal((await w.json()).orders.length,715)
 }finally{if(child.exitCode===null){child.kill();await once(child,'exit')}}
}
await launch(true)
await launch()
const cli=mode=>execFileSync(process.execPath,['backup.js',mode,'snapshot'],{cwd,env,stdio:'inherit'})
cli('backup')
for(const suffix of ['','-wal','-shm']){
 try{renameSync(cwd+'/data/demo.sqlite'+suffix,cwd+'/data/old.sqlite'+suffix)}catch(e){if(e.code!=='ENOENT')throw e}
}
cli('restore')
await launch()
console.log('Clean startup, generated login, assets, CLI restore and second login passed')
