import {DatabaseSync} from 'node:sqlite'
import {readFileSync,mkdtempSync,writeFileSync,existsSync,unlinkSync} from 'node:fs'
import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto'
import {privateDir} from './private.js'
export const dir=process.env.NEXORA_TEST==='1'?mkdtempSync('.test-'):process.env.NEXORA_COMPOSE==='1'?'/home/node/data':'data'
privateDir(dir)
if(existsSync(dir+'/initial.key'))throw Error('V1 directory detected. Restore a database-only copy in a new V1.1 directory.')
export const db=new DatabaseSync(dir+'/demo.sqlite')
db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL')
export const one=(sql,...p)=>db.prepare(sql).get(...p)
export const all=(sql,...p)=>db.prepare(sql).all(...p)
export const run=(sql,...p)=>db.prepare(sql).run(...p).lastInsertRowid
export function tx(fn){
 db.exec('BEGIN IMMEDIATE')
 try{const result=fn();db.exec('COMMIT');return result}
 catch(e){db.exec('ROLLBACK');throw e}
}
export function check(ok,message='Invalid input',status=400){if(!ok)throw Object.assign(Error(message),{status})}
export const now=()=>new Date().toISOString()
export const day=(offset=0,base=now())=>new Date(Date.parse(base)+offset*86400000).toISOString().slice(0,10)
export const audit=(actor,action,target)=>run('INSERT INTO audit(date,actor,action,target) VALUES(?,?,?,?)',now(),actor,action,String(target))
export const token=()=>randomBytes(32).toString('hex')
export const digest=s=>createHash('sha256').update(s).digest('hex')
export function password(s,salt=token()){
 check(typeof s==='string'&&s.trim().length>=12&&s.length<=128,'Use 12–128 characters')
 return salt+':'+scryptSync(s,salt,64,{N:32768,maxmem:67108864}).toString('hex')
}
function matches(pass,expected){
 const valid=typeof pass==='string'&&pass.length>=12&&pass.length<=128
 // Accept legacy hashes even if their original whitespace would fail today's policy.
 const salt=expected.split(':')[0]
 const actual=salt+':'+scryptSync(valid?pass:'',salt,64,{N:32768,maxmem:67108864}).toString('hex')
 return timingSafeEqual(Buffer.from(expected),Buffer.from(actual))&&valid
}
export function login(name,pass){
 const u=one('SELECT * FROM users WHERE name=?',name)
 const expected=u?.password||one('SELECT password FROM users LIMIT 1').password
 if(!matches(pass,expected)||!u){
 if(u)audit(u.name,'login denied',u.id)
 check(false,'Invalid login',401)
 }
 const key=token()
 run('DELETE FROM sessions WHERE expires<=?',Date.now())
 run('INSERT INTO sessions VALUES(?,?,?)',digest(key),u.id,Date.now()+(u.mustChange?600000:28800000))
 audit(name,'login',u.id)
 return key
}
export function changePassword(user,current,next){
 const u=one('SELECT * FROM users WHERE id=?',user.id)
 if(!matches(current,u.password)){
 audit(user.name,'password denied',user.id)
 check(false,'Current password is incorrect',403)
 }
 check(next!==current,'Choose a different password')
 const hash=password(next)
 tx(()=>{
 run('UPDATE users SET password=?,mustChange=0 WHERE id=?',hash,user.id)
 run('DELETE FROM sessions WHERE user=?',user.id)
 audit(user.name,'password changed',user.id)
 })
 if(u.mustChange&&u.name==='admin'&&existsSync(dir+'/bootstrap.key'))unlinkSync(dir+'/bootstrap.key')
}
export function migrate(seed){
 const version=one('PRAGMA user_version').user_version
 check([0,1,2].includes(version),'Unknown database version')
 if(version===2)return
 const configured=version===0&&process.env.NEXORA_TEST==='1'&&process.env.DEMO_PASSWORD
 const secret=configured||token()
 tx(()=>{
 if(version===0)db.exec(readFileSync('schema.sql','utf8'))
 db.exec(readFileSync('migration-2.sql','utf8'))
 if(version===0){
 run("INSERT INTO users(name,role,password,mustChange) VALUES('admin','admin',?,?)",password(secret),configured?0:1)
 seed()
 }else{
 check(one("SELECT id FROM users WHERE name='admin' AND role='admin'"),'Verify the V1 administrator first')
 run("UPDATE users SET password=?,mustChange=1 WHERE name='admin'",password(secret))
 audit('migration','revoked V1 access','admin')
 }
 if(!configured)writeFileSync(dir+'/bootstrap.key',secret,{mode:0o600,flag:'wx'})
 })
}
