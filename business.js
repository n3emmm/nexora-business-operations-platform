import {all,one,run,check,now,day,password,audit} from './db.js'
export function str(s,max=100){
 check(typeof s==='string'&&s.trim()&&s.length<=max&&!/[\x00-\x1f]/.test(s))
 return s.trim()
}
export function num(n,min=1,max=10000000){check(Number.isSafeInteger(n)&&n>=min&&n<=max);return n}
export function date(s){check(/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&day(0,s)===s&&s>'2000'&&s<'2100');return s}
export function order(b,ref,at=now(),status='pending'){
 const {customer,items,discount,shipping,payment}=b
 check(one('SELECT id FROM customers WHERE id=?',num(customer))&&['paid','unpaid'].includes(payment))
 num(shipping,0);num(discount,0)
 const expense=b.shippingExpense==null?null:num(b.shippingExpense,0)
 check(Array.isArray(items)&&items.length&&items.length<=20)
 let total=0
 const lines=items.map(i=>{
 check(i&&typeof i==='object')
 const p=one('SELECT * FROM products WHERE id=?',num(i.product))
 check(p);const gross=p.price*num(i.qty,1,100)
 total+=gross
 return {...p,gross,qty:i.qty}
 })
 check(discount<=total)
 const id=run('INSERT INTO orders(ref,customer,date,status,payment,discount,shipping,shippingExpense) VALUES(?,?,?,?,?,?,?,?)',ref,customer,at,status,payment,discount,shipping,expense)
 let cumulative=0,allocated=0
 for(const l of lines){
 cumulative+=l.gross
 const share=total?Number(BigInt(discount)*BigInt(cumulative)/BigInt(total))-allocated:0
 allocated+=share
 run('INSERT INTO items(ord,product,qty,price,cost,discount) VALUES(?,?,?,?,?,?)',id,l.id,l.qty,l.price,l.cost,share)
 }
 return id
}
export function change(path,b,user){
 const id=b.id===undefined?null:num(b.id)
 const get=table=>{const r=one('SELECT * FROM '+table+' WHERE id=?',id);check(r,'Record unavailable',404);return r}
 let target=id,action=path
 switch(path){
 case 'customers':{
 const name=str(b.name),email=str(b.email,180).toLowerCase(),phone=str(b.phone,30)
 check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)&&/^\+?[0-9 ()-]{6,30}$/.test(phone)&&phone.replace(/\D/g,'').length>=6)
 if(id){get('customers');run('UPDATE customers SET name=?,email=?,phone=? WHERE id=?',name,email,phone,id)}
 else target=run('INSERT INTO customers(name,email,phone) VALUES(?,?,?)',name,email,phone)
 break}
 case 'products':{
 const p=[str(b.name),num(b.price,0),num(b.cost,0)]
 if(id){get('products');run('UPDATE products SET name=?,price=?,cost=? WHERE id=?',...p,id)}
 else target=run('INSERT INTO products(name,price,cost) VALUES(?,?,?)',...p)
 break}
 case 'orders':{
 if(!id){check(/^[a-zA-Z0-9_-]+$/.test(str(b.key,64)));target=order(b,'web-'+b.key);break}
 const old=get('orders')
 if(b.status==='paid'){
 check(old.status==='pending'&&old.payment==='unpaid')
 run("UPDATE orders SET payment='paid' WHERE id=?",id)
 }else{
 check(old.status==='pending'&&(old.payment==='paid'?['fulfilled','refunded']:['cancelled']).includes(b.status)||old.status==='fulfilled'&&b.status==='refunded')
 run('UPDATE orders SET status=?,payment=? WHERE id=?',b.status,b.status==='refunded'?'refunded':old.payment,id)
 }
 action+=' '+b.status;break}
 case 'leads':
 if(!id)target=run("INSERT INTO leads(customer,stage) VALUES(?,'new')",num(b.customer))
 else{
 const old=get('leads')
 check(({new:['qualified','lost'],qualified:['won','lost']})[old.stage]?.includes(b.stage))
 run('UPDATE leads SET stage=? WHERE id=?',b.stage,id);action+=' '+b.stage}
 break
 case 'tasks':
 if(!id)target=run('INSERT INTO tasks(customer,due) VALUES(?,?)',num(b.customer),date(b.due))
 else{check(!get('tasks').done);run('UPDATE tasks SET done=1 WHERE id=?',id)}
 break
 case 'interactions':target=run('INSERT INTO interactions(customer,note,date) VALUES(?,?,?)',num(b.customer),str(b.note,500),now());break
 case 'incidents':{
 const i=get('incidents')
 check(i.status==='open'&&b.status==='acknowledged'||i.status==='acknowledged'&&b.status==='resolved')
 const close=b.status==='resolved'
 run('UPDATE incidents SET status=?,notes=?,resolved=? WHERE id=?',b.status,close?str(b.notes,500):'',close?now():null,id)
 action+=' '+b.status;break}
 case 'users':
 check(user.role==='admin','Forbidden',403)
 check(['admin','operator','viewer'].includes(b.role))
 if(id){
 check(id!==user.id&&get('users').name!=='admin','Protected account',403)
 run('UPDATE users SET role=?,password=coalesce(?,password) WHERE id=?',b.role,b.password?password(b.password):null,id)
 run('DELETE FROM sessions WHERE user=?',id)
 }else target=run('INSERT INTO users(name,role,password) VALUES(?,?,?)',str(b.name,40),b.role,password(b.password))
 break
 default:check(false,'Unknown endpoint',404)
 }
 audit(user.name,action,target)
 return {id:target}
}
export function seed(){
 for(const f of ['sync','follow','daily'])run('INSERT INTO workflows VALUES(?)',f)
 for(let i=0;i<120;i++){
 const name='Mira Theo Lina Noah Hana Ellis Maya Leon Dana Rami Vera Adam'.split(' ')[i%12]+' '+'Lane Reed Park Stone Salem Noor Cole West Hill Ali'.split(' ')[Math.floor(i/12)]
 run('INSERT INTO customers(name,email,phone) VALUES(?,?,?)',name,name.toLowerCase().replace(' ','.')+'@example.invalid','+1 202 555 01'+String(i%100).padStart(2,'0'))
 if(i<36)run('INSERT INTO leads(customer,stage) VALUES(?,?)',i+1,['new','qualified','won','lost'][i%4])
 if(i<18)run('INSERT INTO tasks(customer,due) VALUES(?,?)',i+1,day(i-7))
 }
 let state=144
 const rand=n=>{state=state*16807%2147483647;return state%n}
 for(const line of ['Arc','Studio','Forma','Mono','Orbit'])for(const type of ['Desk Lamp','Keyboard','Headset','USB Hub','Stand','Speaker','Mouse','Webcam']){
 const price=(25+rand(150))*100
 run('INSERT INTO products(name,price,cost) VALUES(?,?,?)',line+' '+type,price,Math.floor(price*(45+rand(30))/100))
 }
 for(let d=-89;d<=0;d++){
 const at=day(d)+'T00:00:00.000Z'
 for(let j=0,n=4+rand(7)+Math.floor((90+d)/24);j<n;j++){
 const status=rand(12)===0?'cancelled':rand(7)===0?'pending':'fulfilled'
 order({customer:rand(120)+1,items:[{product:rand(40)+1,qty:1+rand(4)}],discount:rand(5)*100,shipping:500,shippingExpense:350+(j%5)*75,payment:status==='fulfilled'?'paid':'unpaid'},'seed-'+d+'-'+j,at,status)
 }
 const fail=d%13===-2||d===-1
 const r=run("INSERT INTO runs(flow,correlation,source,date,status,duration,error) VALUES(?,?,'seed',?,?,?,?)",['sync','daily','follow'][-d%3],'seed'+d,at,fail?'failed':'success',200+rand(3000),fail?'HTTP 503':'')
 run('INSERT INTO attempts(execution,date,page,result) VALUES(?,?,1,?)',r,at,fail?'HTTP 503':'OK')
 if(fail)run("INSERT INTO incidents(title,severity,execution,date,status,notes,resolved) VALUES('Service unavailable','high',?,?,?,?,?)",r,at,d< -7?'resolved':'open',d< -7?'Service restored':'',d< -7?at:null)
 run("INSERT INTO audit(date,actor,action,target) VALUES(?,'seed','execution',?)",at,String(r))
 }
}
