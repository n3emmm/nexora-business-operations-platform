import {privateDir} from './private.js'
import {DatabaseSync,backup} from 'node:sqlite'
import {existsSync,copyFileSync,constants,unlinkSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
export async function copy(source,target){
 if(existsSync(target))throw Error('Destination exists. Choose a new filename.')
 const stage=target+'.'+crypto.randomUUID()+'.tmp'
 const db=new DatabaseSync(source,{readOnly:true})
 const inspect=d=>{
 if(d.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||d.prepare('PRAGMA foreign_key_check').get()||![1,2].includes(d.prepare('PRAGMA user_version').get().user_version))throw Error('Invalid backup')
 if(d.prepare('PRAGMA user_version').get().user_version===2&&d.prepare("SELECT id FROM users WHERE name='admin' AND mustChange=1").get())throw Error('Complete administrator setup before backup')
 return d.prepare('SELECT count(*) orders FROM orders').get()
 }
 try{inspect(db);await backup(db,stage)}finally{db.close()}
 const restored=new DatabaseSync(stage)
 try{
 restored.exec('DELETE FROM sessions')
 inspect(restored)
 }finally{restored.close()}
 copyFileSync(stage,target,constants.COPYFILE_EXCL)
 unlinkSync(stage)
 return {verified:true,target}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [mode,file]=process.argv.slice(2)
 if(!['backup','restore'].includes(mode)||!/^\w+$/.test(file||''))throw Error('Use backup or restore and a simple name')
 privateDir('data')
 const paths=['data/demo.sqlite','data/'+file+'.sqlite']
 console.log(await copy(...(mode==='backup'?paths:paths.reverse())))
}
