// QA fixture. Explicitly rejects the normal Compose project.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
export const env=process.env
const film=env.COMPOSE_PROJECT_NAME==='nexora11film'
if(!['nexora11qa','nexora11film'].includes(env.COMPOSE_PROJECT_NAME)||env.NX_STAGE!==(film?'./.runtime-film':'./.runtime-qa')||env.NX_PORT!==(film?'14338':'14328')||env.NX_EDITOR!==(film?'15709':'15699'))throw Error('Set the isolated QA variables from qa.ps1')
export const origin='http://127.0.0.1:'+env.NX_PORT
const keyFile=env.NX_STAGE+'/qa.key'
export const compose=(...args)=>execFileSync('docker',['compose',...args],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()
export let loginSecret
let cookie=''
export async function api(route,b,expected=200){
 const res=await fetch(origin+'/api/v1/'+route,{method:b?'POST':'GET',body:b?JSON.stringify(b):undefined,
 headers:{cookie,origin,'X-Nexora':'1','Content-Type':'application/json'},signal:AbortSignal.timeout(70000)})
 const obj=await res.json()
 assert.equal(res.status,expected,route+' '+(obj.error||res.status))
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
 return obj
}
export async function init(){
 assert.equal((await api('ready')).ok,true)
 if(!existsSync(keyFile)){
 const current=compose('exec','-T','dashboard','cat','/home/node/data/bootstrap.key')
 const result=await api('login',{name:'admin',password:current})
 assert.ok(result.mustChange)
 const next=randomUUID()
 await api('password',{current,next})
 writeFileSync(keyFile,next,{flag:'wx',mode:0o600})
 }
 loginSecret=readFileSync(keyFile,'utf8')
 await api('login',{name:'admin',password:loginSecret})
}
export async function launch(flow,fault='normal',parent=null,key=randomUUID()){
 const result=await api('orchestrate',{flow,key,fault,parent})
 assert.equal(result.source,'n8n');assert.match(result.engineId,/^\d+$/)
 console.log(flow,fault,'run',result.id,'n8n',result.engineId,result.status,'page',result.cursor,result.error)
 return result
}
