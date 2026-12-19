// Dedicated container only. Never invoke the host n8n executable.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,existsSync,unlinkSync,readdirSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
const require=createRequire('/usr/local/lib/node_modules/n8n/package.json')
const secret=name=>readFileSync('/run/secrets/'+name,'utf8').trim()
const env={...process.env,N8N_INSTANCE_OWNER_MANAGED_BY_ENV:'true',
 N8N_INSTANCE_OWNER_EMAIL:'owner@nexora.example',N8N_INSTANCE_OWNER_FIRST_NAME:'Nexora',N8N_INSTANCE_OWNER_LAST_NAME:'Demo',
 N8N_INSTANCE_OWNER_PASSWORD_HASH:require('bcryptjs').hashSync(secret('owner'),12),
 N8N_ENCRYPTION_KEY:secret('encryption')}
const marker='/home/node/.n8n/nexora-version'
const files=readdirSync('/opt/workflows').filter(n=>n.endsWith('.json')).sort().map(n=>readFileSync('/opt/workflows/'+n,'utf8'))
const fingerprint=createHash('sha256').update(files.join('')).digest('hex')
const cli=(...args)=>execFileSync('n8n',args,{env,stdio:'inherit'})
if(!existsSync(marker)||readFileSync(marker,'utf8')!==fingerprint){
 const credentials=['worker','trigger'].map(k=>({id:k==='worker'?'NexoraWorkerAuth':'NexoraTriggerKey',
 name:'NEXORA '+k,type:'httpHeaderAuth',data:{name:'X-Nexora-'+k,value:secret(k)}}))
 const tmp='/tmp/'+randomUUID()+'.json'
 writeFileSync(tmp,JSON.stringify(credentials),{mode:0o600,flag:'wx'})
 try{cli('import:credentials','--input='+tmp)}finally{unlinkSync(tmp)}
 cli('import:workflow','--separate','--input=/opt/workflows/')
 for(const text of files)cli('publish:workflow','--id='+JSON.parse(text).id)
 writeFileSync(marker,fingerprint,{mode:0o600})
}
const child=spawn('n8n',['start'],{env,stdio:'inherit'})
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal))
child.on('exit',code=>process.exit(code??1))
