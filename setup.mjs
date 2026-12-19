import {privateDir} from './private.js'
import {copyFileSync,cpSync,mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
const root=process.argv[2]==='--qa'?'.runtime-qa':process.argv[2]==='--film'?'.runtime-film':'.runtime'
privateDir(root)
for(const key of ['worker','trigger','owner','encryption']){
 const file=root+'/'+key
 if(!existsSync(file))writeFileSync(file,randomBytes(36).toString('base64url')+'8aZ',{mode:0o600,flag:'wx'})
 if(readFileSync(file,'utf8').length<40)throw Error('Invalid local secret')
}
const app=root+'/app'
mkdirSync(app,{recursive:true})
for(const file of ['package.json','db.js','business.js','server.js','analytics.js','flows.js','schema.sql','migration-2.sql','orchestration.js','provider.js','private.js','backup.js'])copyFileSync(file,app+'/'+file)
cpSync('public',app+'/public',{recursive:true})
console.log('Staged V1.1 code and private credentials in '+root)
