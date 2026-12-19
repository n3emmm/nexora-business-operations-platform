import ar from './ar.js'
const $=s=>document.querySelector(s),app=$('#app'),modal=$('dialog')
let lang=localStorage.lang||'en',data,r,route='overview',tab='',from='',to='',page=0,query='',sort='',desc=false,filter='',rows=[],cols=[],topic='overview',answer=null,noticeTimer
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const english={sync:'Order sync',daily:'Daily report',follow:'Follow-up',recovery:'Recovery',outage:'503 · Sustained outage',temporary:'503 · Temporary failure',limit:'429 · Rate limit',invalid:'Invalid response',normal:'Normal service'}
const t=x=>lang==='ar'&&Object.hasOwn(ar,x)?ar[x]:Object.hasOwn(english,x)?english[x]:x
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100?2:0}).format(n/100)
const paths={
 overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 customers:'M15 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2 M12 7a4 4 0 11-8 0 4 4 0 018 0 M17 4a4 4 0 010 7 M17 14q5 1 5 7',
 orders:'M4 7h16l1 14H3z M8 9V6a4 4 0 018 0v3',
 products:'M12 2L2 7v10l10 5 10-5V7z M2 7l10 5 10-5 M12 12v10 M7 4.5l10 5',
 runs:'M4 4h6v6H4z M14 14h6v6h-6z M10 7h5q2 0 2 2v5 M14 17H9q-2 0-2-2v-5',
 incidents:'M12 3L1 21h22z M12 9v5 M12 17v.2',
 reports:'M3 3v18h18 M8 16v-5 M13 16V5 M18 16V8',
 analyst:'M10 3q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9 M19 2v6 M16 5h6',
 users:'M12 2L3 6v6q0 6 9 10 9-4 9-10V6z M8 12l3 3 5-6',
 menu:'M3 4h18v16H3z M9 4v16',
 search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0 M15 15l6 6',
 bell:'M4 17h16l-2-4V9a6 6 0 00-12 0v4z M10 20q2 3 4 0',
 theme:'M12 3a9 9 0 100 18 9 9 0 100-18 M12 3v18 M15 5v14 M18 7v10',
 calendar:'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18',
 export:'M12 2v13 M7 10l5 5 5-5 M4 15v6h16v-6',
 revenue:'M12 2v20 M17 6H9a3 3 0 000 6h6a3 3 0 010 6H6',
 profit:'M2 18l7-7 4 4 9-10 M15 5h7v7',
 active:'M15 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2 M12 7a4 4 0 11-8 0 4 4 0 018 0 M16 10l2 2 4-5',
 plus:'M12 4v16 M4 12h16',close:'M5 5l14 14 M5 19L19 5'}
const icon=(k,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const logo='<div class="brand"><svg width="32" height="32" viewBox="0 0 32 32"><path fill="#9989ff" d="M1 28V4h7l16 16V4h7v24h-7L8 12v16Z"/><path fill="#6553ed" d="M8 12l16 16v-8L8 4Z"/></svg><span>NEXORA</span></div>'
const names={grossSales:'Gross sales',cogs:'Cost of goods',shippingExpense:'Shipping expense',shippingNet:'Net shipping',missingExpenses:'Unknown costs',engineId:'n8n execution',fault:'API behavior',recoveryTarget:'Recovery target',overview:'Overview',customers:'Customers',orders:'Orders',products:'Products',runs:'Automations',incidents:'Incidents',reports:'Reports',analyst:'Business analyst',users:'Administration',tasks:'Follow-ups',leads:'Pipeline',outbox:'Local outbox',audit:'Activity',interactions:'Interactions',workflows:'Reliability',sales:'Sales',name:'Name',email:'Email',phone:'Phone',customerName:'Customer',customer:'Customer',date:'Date',total:'Total',payment:'Payment',status:'Status',price:'Price',cost:'Cost',id:'ID',stage:'Stage',due:'Due',done:'Done',margin:'Gross profit',cursor:'Last completed page',flow:'Workflow',duration:'Duration',error:'Error',source:'Source',severity:'Severity',title:'Title',execution:'Execution',notes:'Notes',message:'Message',actor:'Actor',action:'Action',target:'Record',role:'Role',revenue:'Net sales',profit:'Gross profit',average:'Avg. order value',active:'Active customers',pending:'Pending orders',reliability:'Success rate',open:'Open incidents',units:'Units',failures:'Failures',successes:'Successes',previous:'Previous',change:'Change',overdue:'Overdue',incident:'Incident',retries:'Retries',correlation:'Correlation ID',parent:'Retry of',page:'Page',result:'Result',resolved:'Resolved at',discount:'Discount',shipping:'Shipping collected',qty:'Quantity',note:'Note',ref:'Reference'}
const title=k=>t(names[k]||k)
const btn=(a,label,ic='',cl='',id='')=>`<button type="button" data-a="${a}" data-id="${esc(id)}" class="${cl}">${ic?icon(ic):''}${esc(t(label))}</button>`
const tool=(a,ic,label)=>`<button type="button" class="flat" data-a="${a}" aria-label="${t(label)}" title="${t(label)}">${icon(ic,20)}</button>`
const tag=x=>`<span class="tag ${esc(x)}">${esc(t(x))}</span>`
const dots=['var(--accent)','var(--mint)','var(--blue)','var(--gold)']
const dot=i=>`<i class="dot" style="background:${dots[i]}"></i>`
const empty=()=>'<p class="line">'+t('No records')+'</p>'
const can=()=>data.user.role!=='viewer'
const nav=()=>['overview','customers','orders','products','runs','incidents','reports','analyst',...(data.users?['users']:[])]
const range=()=>'?from='+from+'&to='+to
const shift=n=>new Date(Date.parse(data.today)-86400000*(n-1)).toISOString().slice(0,10)
const dateLabel=d=>new Date(d).toLocaleDateString(lang==='ar'?'ar-EG':'en-US',{month:'short',day:'numeric',timeZone:'UTC'})
function toast(msg){
 const el=modal.open?$('#error'):$('#toast');el.textContent=t(msg)
 clearTimeout(noticeTimer);if(!modal.open)noticeTimer=setTimeout(()=>el.textContent='',4000)
}
let pending=0
async function api(url,b){
 pending++;app.setAttribute('aria-busy','true')
 try{
 const res=await fetch('/api/v1/'+url,b?{method:'POST',headers:{'Content-Type':'application/json','X-Nexora':'1'},body:JSON.stringify(b)}:{})
 const x=await res.json()
 if(!res.ok){if(res.status===401&&url!=='login'){data=null;go('overview')}else if(x.error==='Password change required')passwordDialog(true);throw Error(x.error)}
 return x
 }catch(error){throw error instanceof TypeError||error instanceof SyntaxError?Error('Connection interrupted. Refresh before retrying.'):error}
 finally{if(!--pending)app.setAttribute('aria-busy','false')}
}
async function refresh(){
 data=await api('workspace')
 if(!from){from=shift(30);to=data.today}
 r=await api('dashboard'+range())
 answer=null;render()
}
function pop(label,content){
 modal.innerHTML=`<div class="split"><h2 id="modal-title">${esc(label)}</h2>${tool('close','close','Close')}</div><div id="error" class="bad" role="alert"></div><br>${content}`
 if(!modal.open)modal.showModal()
 modal.querySelector('input')?.focus()
}
function passwordDialog(first=false){
 pop(t('Change password'),'<p>'+t(first?'Set a private password to continue.':'All sessions will be signed out.')+'</p><br><form id="password">'+
 field('current','Current password','password','','required autocomplete="current-password"')+
 field('next','New password (12+ characters)','password','','required autocomplete="new-password" minlength="12" maxlength="128"')+
 field('confirm','Repeat new password','password','','required autocomplete="new-password"')+
 '<button class="primary">'+t('Change password')+'</button></form>')
}
function go(k,sub=''){
 $('#toast').textContent='';route=k;tab=sub;page=0;sort=query=filter='';answer=null
 modal.close();document.body.classList.remove('expanded');render();scrollTo(0,0);$('main h1')?.focus({preventScroll:true})
}
function render(){
 document.documentElement.dir=lang==='ar'?'rtl':'ltr'
 document.documentElement.lang=lang;document.body.classList.toggle('light',localStorage.theme==='light')
 if(!data){app.innerHTML=`<div class="login">${logo}<h1>${t('Welcome back')}</h1><p>${t('Intelligence for every operation.')}</p><br><form class="full" id="login">${field('name','Username','text','admin')}${field('password','Password','password')}<button class="primary">${t('Sign in')}</button></form><br><div class="split"><small>NEXORA V1.1 · ${t('Demo workspace')}</small>${btn('lang',lang==='ar'?'English':'العربية','','link')}</div></div>`;return}
 const u=data.user
 app.innerHTML=`<aside id="navigation" aria-label="${t('Menu')}">${logo}<button data-a="menu" class="mobile">${icon('close')}${t('Close')}</button>
 ${nav().map((k,i)=>([0,4,6,8].includes(i)?'<small>'+t(({0:'Workspace',4:'Operations',6:'Intelligence',8:'System'})[i])+'</small>':'')+`<button title="${title(k)}" data-a="go" aria-label="${title(k)}" ${route===k?'aria-current="page"':''} data-id="${k}" class="${route===k?'on':''}">${icon(k,19)}<span>${title(k)}</span></button>`).join('')}
 <div class="push"></div><footer><small class="good">● ${t('Demo workspace')}</small><p>NEXORA V1.1</p></footer></aside>
 <div class="scrim" data-a="menu"></div><main><header>${tool('menu','menu','Menu')}<span class="hide muted">${t('Workspace')}　/</span><b class="hide">${title(route)}</b>
 <button aria-label="${t('Search workspace')}" class="search end" data-a="search">${icon('search')}<span class="hide">${t('Search workspace')}</span><kbd>Ctrl K</kbd></button>
 ${btn('lang',lang==='ar'?'EN':'عربي','','flat')}${tool('theme','theme','Theme')}${tool('alerts','bell','Notifications')}
 <button class="flat" data-a="profile" aria-label="${t('Profile')}"><span class="avatar">${esc(u.name.slice(0,2).toUpperCase())}</span><span class="hide">${esc(u.name)} ⌄</span></button></header>
 <section><div class="title split wrap"><div><h1 tabindex="-1">${route==='overview'?t('Executive overview'):title(route)}</h1><p>${route==='overview'?t('Synthetic data · Net merchandise sales exclude shipping.'):t('Demo workspace')+' · '+t(u.role)}</p></div>
 <div class="actions">${['overview','reports','analyst'].includes(route)?btn('dates',dateLabel(from)+' – '+dateLabel(to)+' ⌄','calendar'):''}${route==='overview'?btn('export','Export CSV','export','primary'):''}</div></div>
 ${route==='overview'?dashboard():route==='analyst'?analyst():listing()}</section></main><div id="tip" hidden></div>`
 if($('#records'))draw()
 const toggle=$('header [data-a="menu"]')
 toggle.setAttribute('aria-controls','navigation');syncMenu()
}
function syncMenu(){
 const open=innerWidth<=900?document.body.classList.contains('expanded'):!document.body.classList.contains('compact')
 $('header [data-a="menu"]')?.setAttribute('aria-expanded',String(open))
 if($('main'))$('main').inert=innerWidth<=900&&open
}
window.addEventListener('resize',()=>{if(innerWidth>900)document.body.classList.remove('expanded');syncMenu()})
function spark(values,i){
 const max=Math.max(...values),min=Math.min(...values)
 const points=values.map((v,j)=>j*90/Math.max(values.length-1,1)+','+(31-27*(v-min)/(max-min||1))).join(' ')
 return `<svg class="spark" viewBox="0 0 90 35" preserveAspectRatio="none"><polyline points="${points}" fill="none" stroke="${dots[i]}" stroke-width="2" stroke-linejoin="round"/></svg>`
}
function chart(){
 const max=Math.max(...r.trend.flatMap(d=>[d.revenue,d.profit]),100)
 const min=Math.min(...r.trend.map(d=>d.profit),0)
 const step=Math.ceil((max-min)/4/10000)*10000
 const low=Math.floor(min/step)*step,high=Math.ceil(max/step)*step
 const x=i=>55+600*(r.trend.length===1?.5:i/(r.trend.length-1)),y=v=>210-190*(v-low)/(high-low)
 let html='<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#8874ff" stop-opacity=".32"/><stop offset="1" stop-color="#8874ff" stop-opacity="0"/></linearGradient></defs>'
 for(let v=low;v<=high;v+=step)html+=`<path d="M55 ${y(v)}H655" stroke="var(--line)" stroke-dasharray="4 4"/><text x="45" text-anchor="end" y="${y(v)+4}">$${Math.abs(v)>=100000?(v/100000).toFixed(1)+'k':v/100}</text>`
 for(const [i,k] of ['revenue','profit'].entries()){
 const line=r.trend.map((d,j)=>(j?'L':'M')+x(j)+' '+y(d[k])).join(' ')
 if(!i)html+='<path d="'+line+' L655 210H55Z" fill="url(#area)"/>'
 html+=`<path d="${line}" stroke="${dots[i]}" fill="none" stroke-width="3" stroke-linejoin="round"/>`
 if(r.trend.length===1)html+=`<circle cx="355" cy="${y(r.trend[0][k])}" r="5" fill="${dots[i]}"/>`
 }
 r.trend.forEach((d,j)=>{
 if(j%Math.ceil(r.trend.length/(innerWidth<600?4:6))===0)html+=`<text x="${x(j)}" y="237" text-anchor="middle">${dateLabel(d.date)}</text>`
 const tip=d.date+' · '+title('revenue')+' '+money(d.revenue)+' · '+title('profit')+' '+money(d.profit)
 html+=`<rect tabindex="0" aria-label="${tip}" data-tip="${tip}" x="${x(j)-300/r.trend.length}" width="${600/r.trend.length}" height="215" fill="transparent"/>`
 })
 return `<svg viewBox="0 0 685 250" class="chart">${html}</svg>`
}
function dashboard(){
 const m=r.metrics
 const kpis=['revenue','profit','orders','active'].map((k,i)=>{
 const diff=r.previous[k]?Math.round((m[k]-r.previous[k])/Math.abs(r.previous[k])*1000)/10:null
 const values=r.trend.map(d=>{const list=r.orders.filter(o=>o.date.startsWith(d.date));return i<2?d[k]:i===2?list.length:new Set(list.filter(o=>o.status==='fulfilled').map(o=>o.customer)).size})
 return `<div class="card kpi"><div class="label">${title(k)}<span class="tile" style="color:${dots[i]};background:color-mix(in srgb,currentColor 12%,transparent)">${icon(k)}</span></div><strong>${i<2?money(m[k]):m[k]}</strong><span class="tag ${diff<0?'bad':'good'}">${diff==null?'—':(diff<0?'↘ ':'↗ ')+Math.abs(diff)+'%'}</span> <small>${t('vs prior')}</small>${spark(values,i)}</div>`
 }).join('')
 let start=0,parts=[],legend=''
 for(const [i,k] of ['fulfilled','pending','cancelled','refunded'].entries()){
 const n=r.orders.filter(o=>o.status===k).length
 if(!n)continue
 const end=start+100*n/m.orders,c=[1,3,0,2][i]
 parts.push(dots[c]+' '+start+'% '+end+'%');start=end
 legend+=`<div class="split"><span>${dot(c)}${t(k)}</span><b>${n} <small>　${Math.round(n*100/m.orders)}%</small></b></div>`
 }
 const head=(label,k)=>`<div class="split"><h2>${t(label)}</h2>${btn('go','View all','','link',k)}</div>`
 return `<div class="grid">${kpis}</div><div class="pair"><div class="card"><div class="split"><h2>${t('Financial performance')}</h2><div class="legend"><span>${dot(0)}${title('revenue')}</span><span>${dot(1)}${title('profit')}</span></div></div>${chart()}</div>
 <div class="card"><h2>${t('Order status')}</h2><div class="ring" style="background:${parts.length?'conic-gradient('+parts.join(',')+')':'var(--line)'}"><div><b>${m.orders}</b><small>${title('orders')}</small></div></div>${legend||empty()}</div></div>
 <div class="grid">${['average','pending','reliability','open'].map((k,i)=>'<div class="card split"><small>'+title(k)+'</small><h2>'+(i===0?money(m[k]):m[k]==null?'—':m[k]+(i===2?'%':''))+'</h2></div>').join('')}</div>
 <div class="pair"><div class="card">${head('Recent orders','orders')}${table(r.orders.slice(0,6),['id','customerName','date','status','total'],'orders')}</div>
 <div class="card">${head('Top products','products')}${r.products.slice(0,6).map((p,i)=>'<div class="line"><span class="tile">'+(i+1)+'</span>'+esc(p.name)+'<b class="end">'+money(p.revenue)+'</b></div>').join('')||empty()}</div></div>
 <div class="pair"><div class="card">${head('Automation health','runs')}${table(r.workflows,['flow','runs','successes','failures'])}<br><h2>${t('Recent activity')}</h2>${table(data.audit.filter(x=>x.date.slice(0,10)>=from&&x.date.slice(0,10)<=to).slice(0,4),['date','actor','action'])}</div><div class="card">${head('Needs attention','incidents')}${alerts(r.incidents)}</div></div>`
}
const columns={customers:'name email phone',products:'name price cost',orders:'id customerName date status payment total ref',leads:'customer stage',tasks:'customer due done',interactions:'customer date note',runs:'id flow status date duration source error',incidents:'id title severity execution date status',outbox:'ref date message',audit:'date actor action target',users:'name role',workflows:'flow runs successes failures',sales:'date grossSales discount revenue cogs profit shipping shippingExpense shippingNet missingExpenses'}
const key=()=>tab||route
function fmt(k,v){
 if(v==null)return ['shippingExpense','shippingNet'].includes(k)?t('Unknown'):'—'
 if(k==='message'&&lang==='ar'&&v.startsWith('Hello ')&&v.endsWith(', would you like help with your next order?'))return 'مرحباً '+esc(v.slice(6,v.indexOf(',')))+'، هل تحتاج لمساعدة في طلبك القادم؟'
 if(k==='notes'&&lang==='ar'&&v==='Service restored')return 'تمت استعادة الخدمة'
 if(k==='notes'&&lang==='ar'&&/^Verified n8n synchronization #\d+ through page 5\.$/.test(v))return 'تم التحقق من مزامنة n8n رقم '+v.match(/#(\d+)/)[1]+' حتى الصفحة الخامسة.'
 if(k==='source')return '<span class="tag '+(v==='n8n'?'good':v==='local'?'accent':'muted')+'">'+esc(t(({n8n:'n8n',local:'Local demo',seed:'Seed history',webhook:'REST hook'})[v]||v))+'</span>'
 if(k==='fault'&&v==='normal')return t(v)
 if(k==='title'&&lang==='ar')return esc(t(v).replace(/^sync • /,'المزامنة • '))
 if(k==='action'&&lang==='ar')return esc(v.split(' ').map(w=>t(w)).join(' '))
 if(['grossSales','cogs','shippingExpense','shippingNet','revenue','profit','price','cost','shipping','discount','total','margin','previous','change','average'].includes(k))return money(v)
 if(['stage','status','payment','severity'].includes(k))return tag(v)
 if(k==='customer')return esc(data.customers.find(c=>c.id===v)?.name)
 if(k==='message'&&v.startsWith('{')){
 try{return Object.entries(JSON.parse(v)).map(([key,value])=>esc(title(key))+' '+fmt(key,value)).join('<br>')}catch{}
 }
 if(k==='done')return v?t('Yes'):t('No')
 if(k==='date'||k==='resolved')return esc(String(v).slice(0,16).replace('T',' '))
 if(k==='reliability')return v+'%'
 if(k==='runs'&&typeof v==='number')return v
 if(k==='duration')return v+' ms'
 if(k==='id')return '#'+v
 if(k==='due'&&v<data.today)return '<span class="bad">'+esc(v)+'</span>'
 return esc(['role','flow','source','result','error','fault','retries'].includes(k)?t(v):v)
}
function table(list,keys,type='',sortable=false){
 if(!list.length)return empty()
 const clickable=['customers','orders','products','tasks','leads','runs','incidents','users'].includes(type)
 return '<div class="scroll"><table><thead><tr>'+keys.map(k=>'<th>'+(sortable?btn('sort',title(k)+(sort===k?desc?' ↓':' ↑':' ↕'),'','flat',k):title(k))+'</th>').join('')+'</tr></thead><tbody>'+list.map(row=>'<tr'+(clickable?' tabindex="0" data-a="detail" data-id="'+type+':'+row.id+'"':'')+'>'+keys.map(k=>'<td style="white-space:'+(k==='message'?'normal':'nowrap')+'">'+fmt(k,row[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function listing(){
 const tabs=({customers:['customers','leads','tasks','interactions'],runs:['runs','outbox'],reports:['sales','customers','products','workflows','incidents'],users:['users','audit']})[route]||[]
 if(!tab&&tabs.length)tab=tabs[0]
 const k=key(),reports=route==='reports'
 rows=reports?k==='sales'?r.trend:r[k]:data[k]
 cols=(reports&&['customers','products'].includes(k)?k==='customers'?'name orders revenue profit':'name units revenue profit':columns[k]).split(' ')
 const add=!reports&&can()&&['customers','orders','products','users','tasks','interactions','leads'].includes(k)
 const states=[...new Set(rows.map(o=>o.status||o.stage).filter(Boolean))]
 let extra=''
 if(k==='leads')extra='<div class="grid">'+['new','qualified','won','lost'].map(s=>'<div class="card split">'+tag(s)+'<h2>'+rows.filter(l=>l.stage===s).length+'</h2></div>').join('')+'</div>'
 if(k==='sales')extra='<div class="card stack"><h2>'+t('Period totals')+'</h2><div class="facts">'+details(Object.fromEntries(cols.slice(1).map(n=>[n,r.metrics[n]])))+'</div><p>'+t('Gross profit excludes both shipping collected and carrier costs.')+'</p></div><br>'
 if(k==='runs')extra='<div class="split wrap"><p>'+t('Synthetic feed · History includes seeded runs')+'</p>'+btn('reload','Refresh')+'</div><br><div class="grid flows">'+['sync','follow','daily',...(data.integrated?['recovery']:[])].map(flow=>{
 const list=rows.filter(x=>x.flow===flow)
 return `<div class="card stack"><h2>${t(flow)}</h2><p>${fmt('date',list[0]?.date)} UTC</p><div>${tag('success')} ${list.filter(x=>x.status==='success').length}　${tag('failed')} ${list.filter(x=>x.status==='failed').length}</div>${flow==='recovery'?btn('go','Review incidents','incidents','','incidents'):can()?'<div class="actions">'+(data.integrated?btn('engine','Run in n8n','runs','primary',flow):'')+btn('run','Run locally','',data.integrated?'link':'primary',flow)+'</div>':''}</div>`
 }).join('')+'</div>'
 return `<div class="actions noprint">${tabs.map(x=>btn('tab',title(x),'',x===tab?'primary':'',x)).join('')}</div><br>${extra}
 <div class="card"><div class="split wrap"><h2>${title(k)} ${reports?from+' — '+to:''}</h2>
 <div class="actions noprint"><input id="query" placeholder="${t('Search')}" aria-label="${t('Search')}" value="${esc(query)}">
 ${states.length?'<select id="filter" aria-label="'+title('status')+'"><option value="">'+t('All')+'</option>'+states.map(s=>'<option value="'+s+'" '+(filter===s?'selected':'')+'>'+t(s)+'</option>').join('')+'</select>':''}
 ${add?btn('add','Create','plus','primary',k):''}${reports||k==='orders'?btn('export','Export CSV','export'):''}${reports?btn('print','Print'):''}</div></div>
 ${reports&&k==='products'?'<p>'+t('Merchandise only, excluding shipping.')+'</p>':''}
 ${k==='outbox'?'<p>'+t('Drafts only. Nothing is sent.')+'</p>':''}
 <div id="records"></div></div>`
}
function filtered(){
 const list=rows.filter(x=>(!filter||[x.status,x.stage].includes(filter))&&cols.some(k=>String(k==='customer'?fmt(k,x[k]):x[k]).toLowerCase().includes(query.toLowerCase())))
 return sort?list.sort((a,b)=>String(a[sort]).localeCompare(String(b[sort]),undefined,{numeric:true})*(desc?-1:1)):list
}
function draw(print=false){
 const list=filtered(),pages=Math.max(1,Math.ceil(list.length/12))
 page=Math.min(page,pages-1)
 $('#records').innerHTML=table(print?list:list.slice(page*12,page*12+12),cols,route==='reports'?'':key(),true)+`<div class="split page"><small>${list.length} ${t('records')}</small><div class="row">${page?btn('prev','Previous'):''}${page+1} / ${pages}${page+1<pages?btn('next','Next'):''}</div></div>`
}
const questions={overview:'What needs attention?',revenue:'How did revenue change?',products:'Which products earned the most profit?',follow:'Who needs follow-up?',workflows:'Which workflows failed most?'}
const advice={overview:'Review unresolved incidents and verify recovery before closing.',revenue:'Compare order volume and average value before changing prices.',products:'Check inventory for the highest profit products.',follow:'Review draft messages before contacting customers.',workflows:'Inspect failed attempts before retrying.'}
function analyst(){
 return `<div class="pair analysis"><div class="card stack"><div class="row"><span class="tile">${icon('analyst')}</span><h2>${t(answer?.mode==='gemini'?'Gemini · Verified metrics':'Local analytics')}</h2></div><p>${t(answer?.mode==='gemini'?'Read-only · Model priority, local figures':'Read-only · No external provider')}</p>
 ${answer&&data.gemini?btn('suggest','Ask Gemini using totals only','analyst'):''}
 ${answer?.fallback?'<p>'+t('Provider unavailable · Local answer')+'</p>':''}
 ${answer?.suggestion?'<div class="card">'+t(answer.suggestion.action)+' · '+title(answer.suggestion.focus)+' '+fmt(answer.suggestion.focus,answer.suggestion.value)+'</div>':''}
 <div class="full">${Object.keys(questions).map(k=>btn('ask',questions[k],'',answer&&topic===k?'primary':'',k)).join(' ')}</div>
 ${answer?'<h3>'+t('Recommendation')+'</h3><p>'+t(advice[topic])+'</p>':''}</div>
 <div class="card stack"><h2>${t('Evidence')}</h2><p>${from} — ${to} UTC</p>${answer?'<h3>'+t(questions[topic])+'</h3>'+answer.rows.map(o=>'<div class="facts">'+details(o)+'</div>').join('')+(answer.rows.length?'':empty()):'<p>'+t('Choose a question')+'</p>'}</div></div>`
}
function details(o){return Object.entries(o).map(([k,v])=>'<div class="line"><small>'+esc(title(k))+'</small><b class="end">'+fmt(k,v)+'</b></div>').join('')}
function alerts(list){return list.filter(i=>i.status!=='resolved').sort((a,b)=>b.status.localeCompare(a.status)).map(i=>'<div class="line">'+tag(i.status)+btn('detail',i.title,'','link','incidents:'+i.id)+'</div>').join('')||empty()}
const field=(k,label,type='text',value='',opt='')=>`<label>${t(label)}<input name="${k}" type="${type}" value="${esc(value)}" ${opt||'required'}></label>`
function select(k,label,list,value){
 return '<label>'+t(label)+'<select name="'+k+'">'+list.map(x=>{const [v,l]=typeof x==='string'?[x,t(x)]:[x.id,x.name];return '<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(l)+'</option>'}).join('')+'</select></label>'
}
const item=()=>'<div class="row item">'+select('product','Product',data.products)+field('qty','Quantity','number',1,'min="1" max="100" required')+tool('remove','close','Remove')+'</div>'
function form(k,o={}){
 const f=(n,type='text',value=o[n]??'')=>field(n,title(n),type,value)
 const cash=n=>field(n,title(n)+' (USD)','number',((o[n]||0)/100).toFixed(2),'min="0" max="100000" step=".01" required')
 const customer=()=>select('customer','Customer',data.customers,o.customer)
 let html=''
 if(k==='customers')html=f('name')+f('email','email')+f('phone','tel')
 if(k==='products')html=f('name')+cash('price')+cash('cost')
 if(k==='orders')html=customer()+'<div id="lines" class="stack">'+item()+'</div>'+btn('line','Add item','plus')+cash('discount')+cash('shipping')+field('shippingExpense',title('shippingExpense')+' (USD)','number','','min="0" max="100000" step=".01" placeholder="'+t('Unknown')+'"')+select('payment','Payment',['unpaid','paid'])
 if(k==='leads')html=customer()
 if(k==='tasks')html=customer()+f('due','date',data.today)
 if(k==='interactions')html=customer()+f('note')
 if(k==='users')html=(o.id?'':f('name'))+select('role','Role',['viewer','operator','admin'],o.role)+field('password','Password (12+ characters)','password','','minlength="12" '+(o.id?'autocomplete="new-password"':'required'))
 if(k==='incidents')html=f('notes')
 const job=['executions','orchestrate'].includes(k)
 if(job)html='<p>'+t(k==='executions'?'Local simulator · Synthetic HTTP feed':o.flow==='recovery'?'Acknowledge, resume sync and resolve only after verification.':'n8n workflow · Synthetic HTTP feed')+'</p>'+(o.flow==='sync'?select('fault','API behavior',['normal','outage','temporary','limit','invalid']):'')
 pop(job?t(o.flow):title(k),'<form id="edit">'+html+'<button class="primary">'+t(job?k==='executions'?'Run locally':'Run in n8n':'Save')+'</button></form>')
 $('#edit').onsubmit=e=>submit(e,k,o)
}
let busy=false
async function commit(k,b){
 if(busy)return
 busy=true
 try{
 const job=['executions','orchestrate'].includes(k)
 if(job){toast('Running…');$('#error').className='accent'}
 for(const button of modal.querySelectorAll('form button'))button.disabled=true
 const result=await api(k,b)
 await refresh();modal.close()
 if(job)detail('runs',result.id)
 else toast('Saved')
  }catch(e){if($('#error'))$('#error').className='bad';toast(e.message)}
 finally{busy=false;for(const button of modal.querySelectorAll('form button'))button.disabled=false}
}
function submit(e,k,o){
 e.preventDefault()
 const fd=new FormData(e.target),b=Object.fromEntries(fd)
 if(o.id)b.id=o.id
 if(b.customer)b.customer=Number(b.customer)
 for(const n of ['price','cost','shipping','discount'])if(n in b)b[n]=Math.round(Number(b[n])*100)
 if(k==='orders'){
 b.shippingExpense=b.shippingExpense===''?null:Math.round(Number(b.shippingExpense)*100)
 b.key=e.target.dataset.key??=crypto.randomUUID()
 if(new Set(fd.getAll('product')).size!==fd.getAll('product').length){toast('Choose a different product for each line');return}
 b.items=fd.getAll('product').map((p,i)=>({product:Number(p),qty:Number(fd.getAll('qty')[i])}))
 delete b.qty;delete b.product
 }
 if(['executions','orchestrate'].includes(k))Object.assign(b,{flow:o.flow,key:e.target.dataset.key??=crypto.randomUUID(),parent:o.parent})
 if(k==='incidents')b.status='resolved'
 commit(k,b)
}
function detail(k,id){
 const o=data[k].find(x=>x.id===id)
 if(!o)return
 let body=details(o),actions=''
 const action=(a,l,x='')=>btn(a,l,'','primary',k+':'+id+':'+x)
 if(['users','customers','products'].includes(k)&&!(k==='users'&&(id===data.user.id||o.name==='admin')))actions=action('edit','Edit')
 if(k==='customers'){
 body+='<br><h3>'+title('orders')+'</h3>'+table(data.orders.filter(x=>x.customer===id),['id','date','status','total'],'orders')
 for(const sub of ['tasks','interactions'])body+='<br><h3>'+title(sub)+'</h3>'+table(data[sub].filter(x=>x.customer===id),columns[sub].split(' '),sub)
 actions+=action('child','Follow-ups','tasks')+action('child','Interactions','interactions')+action('child','Orders','orders')
 }
 if(k==='orders'){
 body+=table(data.items.filter(x=>x.ord===id).map(i=>({...i,name:data.products.find(p=>p.id===i.product).name})),['name','qty','price','cost','discount'])
 const options=o.status==='pending'?o.payment==='paid'?['fulfilled','refunded']:['paid','cancelled']:o.status==='fulfilled'?['refunded']:[]
 actions=options.map(v=>action('change',v,v)).join('')
 }
 if(k==='tasks'&&!o.done)actions=action('change','Complete')
 if(k==='leads')actions=({new:['qualified','lost'],qualified:['won','lost']}[o.stage]||[]).map(v=>action('change',v,v)).join('')
 if(k==='runs'){
 body+='<br><h3>'+t('Attempts')+'</h3>'+table(data.attempts.filter(a=>a.execution===id).reverse(),['page','date','result'])
 const incident=data.incidents.find(i=>i.execution===id)
 if(incident)body+=btn('detail','View incident','','link','incidents:'+incident.id)
 for(const child of data.runs.filter(x=>x.parent===id))body+=btn('detail',t('Retry')+' #'+child.id,'','link','runs:'+child.id)
 if(['failed','unknown'].includes(o.status)&&o.source!=='seed'&&o.flow!=='recovery'&&!data.runs.some(x=>x.parent===id&&x.status==='success')){
 if(o.source==='n8n'){if(data.integrated&&incident?.status!=='resolved'&&o.flow==='sync')actions=action('recover','Recover in n8n')}
 else actions=action('retry','Retry')
 }
 if(o.recoveryTarget)body+=btn('detail','View execution','','link','runs:'+o.recoveryTarget)
 }
 if(k==='incidents'){
 body+=btn('detail','View execution','','link','runs:'+o.execution)+table(data.audit.filter(a=>a.action.startsWith('incidents')&&a.target===String(id)).reverse(),['date','actor','action'])
 actions=o.status==='open'?action('change','Acknowledge','acknowledged'):o.status==='acknowledged'?action('edit','Resolve'):''
 }
 if(k==='incidents'&&data.integrated&&o.status!=='resolved'&&data.runs.some(x=>x.id===o.execution&&x.source==='n8n'&&x.flow==='sync'))actions+=action('recover','Recover in n8n')
 pop(title(k)+' #'+id,body+'<br><div class="actions">'+(can()?actions:'')+'</div>')
}
function search(){
 pop(t('Search workspace'),'<input id="find" aria-label="'+t('Search')+'" placeholder="'+t('Search')+'"><div id="results"></div>')
 const input=$('#find')
 input.oninput=()=>{
 const q=input.value.toLowerCase(),matches=x=>String(x).toLowerCase().includes(q)
 $('#results').innerHTML=nav().filter(k=>matches(title(k))).map(k=>btn('go',title(k),k,'flat',k)).join('')+
 ['customers','products','orders','incidents'].map(k=>data[k].filter(o=>q&&matches([o.name,o.title,o.id,o.customerName,o.email,o.ref].join(' '))).slice(0,4).map(o=>'<div>'+btn('detail',title(k)+' #'+o.id+' '+(o.name||o.title||o.customerName),'','link',k+':'+o.id)+'</div>').join('')).join('')
 }
 input.oninput()
}
function csv(){
 const list=route==='overview'?r.trend:filtered(),keys=route==='overview'?columns.sales.split(' '):cols
 const quote=v=>{
 const raw=String(v??'')
 const shield=typeof v==='string'&&/^[\s\u0000-\u001f\u200b-\u200f\ufeff]*[=+@\-＝＋－＠]/u.test(raw)
 return '"'+(shield?"'":'')+raw.replaceAll('"','""')+'"'
 }
 const content=[keys,...list.map(x=>keys.map(k=>x[k]))].map(row=>row.map(quote).join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+content],{type:'text/csv'}));a.download='nexora-'+key()+'-cents.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function dates(start,end){
 const next=await api('reports?from='+start+'&to='+end)
 from=start;to=end;r=next;answer=null;page=0;modal.close();render()
}
async function click(el){
 const a=el.dataset.a,v=el.dataset.id||'',[k,n,x]=v.split(':'),id=Number(n),o=data?.[k]?.find?.(z=>z.id===id)
 switch(a){
 case 'menu':document.body.classList.toggle(innerWidth>900?'compact':'expanded');syncMenu()
 if(innerWidth<=900)(document.body.classList.contains('expanded')?$('aside .mobile'):$('header [data-a=menu]')).focus();break
 case 'go':go(v);break
 case 'tab':go(route,v);break
 case 'lang':localStorage.lang=lang=lang==='ar'?'en':'ar';render();break
 case 'theme':localStorage.theme=localStorage.theme==='light'?'dark':'light';render();break
 case 'close':modal.close();break
 case 'profile':pop(data.user.name,details({role:data.user.role})+'<br><div class="actions">'+btn('password','Change password')+btn('logout','Sign out')+'</div>');break
 case 'password':passwordDialog();break
 case 'logout':await api('logout',{});data=null;go('overview');break
 case 'alerts':pop(t('Notifications'),alerts(data.incidents));break
 case 'search':search();break
 case 'dates':pop(t('Date range'),'<div class="actions">'+[7,30,90].map(n=>btn('period',n+' '+t('days'),'','',n)).join('')+'</div><br><form id="dates">'+field('from','From','date',from)+field('to','To','date',to)+'<button class="primary">'+t('Apply')+'</button></form>');break
 case 'period':await dates(shift(Number(v)),data.today);break
 case 'sort':desc=sort===k&&!desc;sort=k;draw();break
 case 'prev':page--;draw();break
 case 'next':page++;draw();break
 case 'add':form(k);break
 case 'line':if(document.querySelectorAll('.item').length<20)$('#lines').insertAdjacentHTML('beforeend',item());break
 case 'remove':if(document.querySelectorAll('.item').length>1)el.closest('.item').remove();break
 case 'edit':form(k,o);break
 case 'child':form(x,{customer:id});break
 case 'detail':detail(k,id);break
 case 'change':pop(t('Confirm change'),'<p>'+title(k)+' #'+id+' → '+t(x||'Complete')+'</p><br>'+btn('confirm','Confirm','','primary',v));break
 case 'confirm':await commit(k,{id,status:x,stage:x});break
 case 'reload':await refresh();break
 case 'engine':form('orchestrate',{flow:v});break
 case 'recover':form('orchestrate',{flow:'recovery',parent:k==='incidents'?o.execution:id});break
 case 'suggest':answer=await api('analyst/gemini',{from,to,topic});render();break
 case 'run':form('executions',{flow:v});break
 case 'retry':form('executions',{flow:o.flow,parent:id});break
 case 'ask':answer=await api('analyst'+range()+'&topic='+k);topic=k;render();break
 case 'export':csv();break
 case 'print':draw(true);window.print();draw();break
 }
}
document.addEventListener('click',e=>{
 if(busy&&e.target.closest('button'))return
 const el=e.target.closest('[data-a]')
 if(el)click(el).catch(err=>toast(err.message))
})
document.addEventListener('input',e=>{
 if(e.target.id==='query'){query=e.target.value;page=0;draw()}
 if(e.target.id==='filter'){filter=e.target.value;page=0;draw()}
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const b=Object.fromEntries(new FormData(e.target))
 try{
 if(e.target.id==='login'){
 const result=await api('login',b)
 e.target.reset()
 if(result.mustChange)passwordDialog(true)
 else await refresh()
 }
 if(e.target.id==='password'){
 if(b.next!==b.confirm)throw Error('Passwords do not match')
 await api('password',{current:b.current,next:b.next})
 data=null;go('overview');toast('Password changed. Sign in again.')
 }
 if(e.target.id==='dates')await dates(b.from,b.to)
 }catch(err){toast(err.message)}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('expanded')){document.body.classList.remove('expanded');syncMenu();$('header [data-a=menu]')?.focus()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&data){e.preventDefault();search()}
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr[data-a]')){e.preventDefault();e.target.click()}
})
for(const event of ['mouseover','focusin','mouseout','focusout'])document.addEventListener(event,e=>{
 if(!e.target.dataset?.tip)return
 const tip=$('#tip'),box=e.target.getBoundingClientRect()
 tip.hidden=event.endsWith('out');tip.textContent=e.target.dataset.tip
 tip.style.left=Math.max(5,Math.min(box.x,innerWidth-tip.offsetWidth-10))+'px';tip.style.top=box.y+'px'
})
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
refresh().catch(e=>{if(!data)render();if(data||e.message!=='Sign in required'&&e.message!=='Password change required')toast(e.message)})

