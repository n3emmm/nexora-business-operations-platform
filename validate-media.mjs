import {chromium} from '@playwright/test'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {statSync,createReadStream} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const expected={trailer:54,walkthrough:285}
const ffmpeg=process.env.FFMPEG||'.runtime-qa/media/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
const server=createServer((req,res)=>{
 if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<video muted></video>')}
 const name=req.url.slice(1)
 if(!Object.hasOwn(expected,name)){res.writeHead(404);return res.end()}
 const path='portfolio/'+name+'.mp4'
 const size=statSync(path).size
 const start=Number(req.headers.range?.match(/bytes=(\d+)-/)?.[1]||0)
 res.writeHead(206,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':size-start,'Content-Range':'bytes '+start+'-'+(size-1)+'/'+size})
 createReadStream(path,{start}).pipe(res)
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true})
try{
 for(const [name,seconds] of Object.entries(expected)){
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:'+server.address().port)
 const playback=await page.evaluate(async name=>{
 const v=document.querySelector('video')
 v.src='/'+name
 await v.play()
 await new Promise(r=>setTimeout(r,1100))
 const start=v.currentTime
 v.currentTime=v.duration*.6
 await new Promise(r=>setTimeout(r,1250))
 const middle=v.currentTime
 v.currentTime=v.duration-1.1
 await new Promise(r=>setTimeout(r,1900))
 return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,start,middle,ended:v.ended,error:v.error?.message}
 },name)
 console.log(name,playback)
 assert.ok(playback.ended&&!playback.error&&playback.start>0&&playback.middle>seconds*.6)
 assert.ok(playback.width===1600&&playback.height===900&&Math.abs(playback.duration-seconds)<.1)
 await page.close()
 execFileSync(ffmpeg,['-v','error','-xerror','-i','portfolio/'+name+'.mp4','-f','null','-'],{stdio:'inherit'})
 console.log(name,'complete FFmpeg decode passed')
 }
}finally{await browser.close();server.close()}
