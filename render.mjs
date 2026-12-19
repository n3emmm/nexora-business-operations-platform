// Cut the actual browser screencasts. Chrome's AVC encoder supplies Annex B, FFmpeg muxes it.
import {chromium} from '@playwright/test'
import {createServer} from 'node:http'
import {readFileSync,appendFileSync,writeFileSync,existsSync} from 'node:fs'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
import {trailer,walkthrough} from './timeline.mjs'
const movies={trailer,walkthrough}
const ffmpeg=process.env.FFMPEG||'.runtime-qa/media/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
const dir='.runtime-film/shots/'
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><html><body></body></html>')})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
try{
for(const name of process.argv.slice(2)){
 const scenes=movies[name]
 const fps=24,seconds=scenes.reduce((sum,s)=>sum+s[1],0),width=1600,height=900
 const stream='.runtime-film/'+name+'.h264'
 writeFileSync(stream,'')
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.exposeFunction('chunk',b64=>appendFileSync(stream,Buffer.from(b64,'base64')))
 await p.evaluate(({width:w,height:h,fps,seconds})=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{alpha:false})
 const previous=document.createElement('canvas');previous.width=w;previous.height=h
 const prev=previous.getContext('2d')
 const mint='#58e2bf',violet='#aa9cff',white='#f5f7ff',ink='#080c18'
 const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const line=(x,y,x1,y1,col,thick)=>{c.strokeStyle=col;c.lineWidth=thick;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke()}
 function label(text,x,y,size,color=white,weight=500,max=w-125){
 c.fillStyle=color;c.font=weight+' '+size+'px "Segoe UI",Arial';c.fillText(text,x,y,max)
 }
 function mark(x,y,size){
 c.save();c.translate(x,y);c.scale(size/32,size/32)
 c.fillStyle=violet;c.fill(new Path2D('M1 28V4h7l16 16V4h7v24h-7L8 12v16Z'))
 c.fillStyle='#7053eb';c.fill(new Path2D('M8 12l16 16v-8L8 4Z'));c.restore()
 }
 function title(s,u){
 const closing=s[0]==='end'
 for(let i=0;i<16;i++)line(0,i*64,w,i*64,'#131b2b',1)
 for(let i=0;i<26;i++)line(i*64,0,i*64,h,'#131b2b',1)
 const appear=Math.min(1,u*3)
 c.save();c.globalAlpha=appear
 c.translate(130,310+25*(1-appear));mark(0,0,114)
 label('N E X O R A',150,94,90,white,700)
 label(s[3],8,195,41,'#c5cde2',400)
 label(closing?'NAEEM ALMOUSA     /     V1.1':'V1.1      /      BUSINESS OPERATIONS INTELLIGENCE',8,293,22,mint,600)
 c.restore()
 const values=[0,50,25,142,80,214,138,238,161,300,256]
 for(let j=0;j<2;j++){
 c.strokeStyle=j?mint:'#978aff';c.lineWidth=6;c.lineJoin='round';c.beginPath()
 for(let i=0;i<values.length;i++){
 const x=894+i*80,y=540+j*100-values[i]*(j?.65:1)
 if(!i)c.moveTo(x,y)
 else{
 const progress=Math.min(1,Math.max(0,u*17-i+1))
 const prior=540+j*100-values[i-1]*(j?.65:1)
 if(progress>0)c.lineTo(x-80+80*progress,prior+(y-prior)*progress)
 }
 }
 c.stroke()
 }
 }
 const output=[]
 let frames=0,encoded=0,failure=null,flushed=0
 const encoder=new VideoEncoder({output:packet=>{
 const v=new Uint8Array(packet.byteLength);packet.copyTo(v);encoded++;output.push(v)
 },error:e=>{failure=e.message}})
 encoder.configure({codec:'avc1.640028',width:w,height:h,framerate:fps,bitrate:5400000,latencyMode:'realtime',avc:{format:'annexb'}})
 async function drain(){
 await encoder.flush()
 if(failure)throw Error(failure)
 let binary=''
 for(const bytes of output.splice(0))for(let i=0;i<bytes.length;i+=24576)binary+=String.fromCharCode(...bytes.subarray(i,i+24576))
 if(binary)await window.chunk(btoa(binary))
 flushed=frames
 }
 window.render=async({s,input})=>{
 const [id,duration,section,caption,fx=720,fy=400]=s
 prev.drawImage(canvas,0,0)
 let bitmap=null,idx=-1
 for(let i=0;i<duration*fps;i++){
 const u=i/(duration*fps-1),smooth=(1-Math.cos(Math.PI*u))/2
 fill(0,0,w,h,ink)
 if(input.length){
 const position=Math.max(0,Math.min(1,(u-.055)/.83))*input.at(-1).ms
 let desired=0
 while(desired+1<input.length&&input[desired+1].ms<=position)desired++
 if(idx!==desired){
 idx=desired;bitmap?.close()
 const binary=atob(input[idx].bytes)
 const bytes=new Uint8Array(binary.length)
 for(let n=0;n<binary.length;n++)bytes[n]=binary.charCodeAt(n)
 bitmap=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}))
 }
 const z=1+(duration>6?.078:.045)*smooth
 c.save();c.beginPath();c.roundRect(98,10,1404,780,14);c.clip()
 c.drawImage(bitmap,98-fx*.975*(z-1),10-fy*.975*(z-1),1404*z,780*z)
 c.restore()
 c.strokeStyle='#323b52';c.lineWidth=1;c.beginPath();c.roundRect(98,10,1404,780,14);c.stroke()
 mark(102,820,47);line(176,815,176,876,'#353652',2)
 label(section.toUpperCase(),200,832,18,mint,650,970)
 label(caption,200,870,28,white,550,1260)
 label('NEXORA    /    V1.1',1344,832,16,violet,650)
 fill(0,896,w,4,'#232945');fill(0,896,w*frames/(seconds*fps),4,violet)
 }else title(s,u)
 if(i<9&&frames>=9){c.save();c.globalAlpha=(1+Math.cos(i/9*Math.PI))/2;c.drawImage(previous,0,0);c.restore()}
 if(id==='end'&&u>.84){c.save();c.globalAlpha=(u-.84)/.16;fill(0,0,w,h,ink);c.restore()}
 while(encoder.encodeQueueSize>5)await new Promise(r=>setTimeout(r,7))
 if(failure)throw Error(failure)
 const frame=new VideoFrame(canvas,{timestamp:Math.round(frames*1e6/fps),duration:Math.round(1e6/fps)})
 encoder.encode(frame,{keyFrame:i===0||frames-flushed>=fps*2});frame.close();frames++
 if(frames-flushed>=fps*2)await drain()
 }
 bitmap?.close();await drain()
 if(encoded!==frames)throw Error('Dropped frames '+encoded+'/'+frames)
 return frames
 }
 },{width,height,fps,seconds})
 for(const s of scenes){
 const input=['intro','end'].includes(s[0])?[]:JSON.parse(readFileSync(dir+s[0]+'.json','utf8')).map(f=>({ms:f.ms,bytes:readFileSync(dir+f.name).toString('base64')}))
 const n=await p.evaluate(o=>window.render(o),{s,input})
 console.log(name,s[0],n+'/'+seconds*fps)
 }
 await p.close()
 execFileSync(ffmpeg,['-v','error','-y','-fflags','+genpts','-r',String(fps),'-i',stream,'-c:v','copy','-movflags','+faststart','portfolio/'+name+'.mp4'],{stdio:'inherit'})
 console.log(name,seconds,'seconds muxed')
}
}finally{await browser.close();server.close()}
