import {execFileSync} from 'node:child_process'
import {lstatSync,mkdirSync,chmodSync} from 'node:fs'
import {userInfo} from 'node:os'

process.umask(0o077)
// Restrict a newly created project directory before putting secrets inside it.
export function privateDir(path){
 const created=mkdirSync(path,{mode:0o700,recursive:true})
 const stat=lstatSync(path)
 if(stat.isSymbolicLink()||!stat.isDirectory())throw Error('Expected a private local directory')
 if(process.platform!=='win32'){chmodSync(path,0o700);return}
 if(created){
 const name=process.env.USERDOMAIN+'\\'+userInfo().username
 execFileSync('icacls.exe',[path,'/inheritance:r','/grant:r',name+':(OI)(CI)F'],{windowsHide:true,stdio:'pipe'})
 }
}
