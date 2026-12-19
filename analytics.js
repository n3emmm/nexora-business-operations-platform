import {all,one,day,check} from './db.js'
import {date} from './business.js'
// Recognition policy: net merchandise only. Shipping is reconciled separately.
const sales=`SELECT o.*,c.name customerName,sum(i.qty*i.price) grossSales,
 sum(i.qty*i.price-i.discount) revenue,sum(i.qty*i.cost) cogs,
 sum(i.qty*i.price-i.discount)+o.shipping total,
 sum(i.qty*(i.price-i.cost)-i.discount) margin FROM orders o JOIN items i ON o.id=i.ord JOIN customers c ON c.id=o.customer
 WHERE substr(o.date,1,10) BETWEEN ? AND ? GROUP BY o.id ORDER BY o.date DESC,o.id DESC`
const period=' WHERE substr(date,1,10) BETWEEN ? AND ?'
export function summarize(from,to){
 const orders=all(sales,from,to)
 const runs=all('SELECT * FROM runs'+period+' ORDER BY id DESC',from,to)
 const incidents=all('SELECT * FROM incidents'+period+' ORDER BY id DESC',from,to)
 const blank=()=>({grossSales:0,discount:0,revenue:0,cogs:0,profit:0,shipping:0,shippingExpense:0,shippingNet:0,missingExpenses:0})
 const trend=[],totals=blank()
 for(let d=from;d<=to;d=day(1,d))trend.push({date:d,...blank()})
 const active=new Set()
 let count=0,pending=0
 for(const o of orders){
 if(o.status==='pending')pending++
 if(o.status!=='fulfilled'||o.payment!=='paid')continue
 const row=trend.find(t=>t.date===o.date.slice(0,10))
 for(const target of [row,totals]){
 for(const k of ['grossSales','discount','revenue','cogs','shipping']){
 target[k]+=o[k];check(Number.isSafeInteger(target[k]),'Total outside supported range')
 }
 target.profit=target.revenue-target.cogs
 if(o.shippingExpense==null)target.missingExpenses++
 if(target.missingExpenses)target.shippingExpense=target.shippingNet=null
 else{
 target.shippingExpense+=o.shippingExpense
 target.shippingNet=target.shipping-target.shippingExpense
 }
 }
 count++;active.add(o.customer)
 }
 const complete=runs.filter(r=>['failed','success'].includes(r.status))
 const failures=complete.filter(r=>r.status==='failed').length
 const metrics={...totals,orders:orders.length,average:count?Math.round(totals.revenue/count):0,active:active.size,pending,reliability:complete.length?Math.round(1000*(1-failures/complete.length))/10:null,open:incidents.filter(i=>i.status!=='resolved').length}
 return {metrics,trend,orders,runs,incidents,failures}
}
export function report(from,to){
 date(from);date(to)
 const days=1+(Date.parse(to)-Date.parse(from))/86400000
 check(days>=1&&days<=366)
 const current=summarize(from,to)
 const previous=summarize(day(-days,from),day(-1,from)).metrics
 const products=all(`SELECT p.name,sum(i.qty) units,sum(i.price*i.qty-i.discount) revenue,sum((i.price-i.cost)*i.qty-i.discount) profit
 FROM items i JOIN products p ON p.id=i.product JOIN orders o ON i.ord=o.id WHERE o.status='fulfilled' AND o.payment='paid' AND substr(o.date,1,10) BETWEEN ? AND ? GROUP BY p.id ORDER BY revenue DESC`,from,to)
 const customers=all(`SELECT customerName name,count(*) orders,sum(revenue) revenue,sum(margin) profit FROM (${sales}) WHERE status='fulfilled' AND payment='paid' GROUP BY customer ORDER BY revenue DESC`,from,to)
 const workflows=all("SELECT flow,count(*) runs,sum(status='failed') failures,sum(status='success') successes FROM runs"+period+" GROUP BY flow ORDER BY failures DESC",from,to)
 const overdue=all('SELECT name,due FROM tasks JOIN customers ON customers.id=tasks.customer WHERE done=0 AND due<? ORDER BY due',to)
 return {from,to,...current,previous,products,customers,workflows,overdue}
}
export function analyze(r,topic){
 const evidence={
 overview:[{...r.metrics,failures:r.failures,overdue:r.overdue.length},...r.incidents.slice(0,3).map(i=>({incident:i.id,status:i.status,execution:i.execution,retries:r.runs.filter(x=>x.parent===i.execution).map(x=>x.status).join(', ')}))],
 revenue:[{revenue:r.metrics.revenue,previous:r.previous.revenue,change:r.metrics.revenue-r.previous.revenue}],
 products:[...r.products].sort((a,b)=>b.profit-a.profit).slice(0,5),
 follow:r.overdue,workflows:r.workflows}
 check(typeof topic==='string'&&Object.hasOwn(evidence,topic))
 return {mode:'local',from:r.from,to:r.to,topic,rows:evidence[topic]}
}
export function workspace(user){
 const result={user,today:day()}
 for(const table of ['customers','products','orders','leads','tasks','interactions','runs','attempts','incidents','outbox','workflows']){
 result[table]=table==='orders'?all(sales,'2000','2100'):all('SELECT * FROM '+table+' ORDER BY id DESC')
 }
 result.items=all('SELECT * FROM items')
 result.audit=all("SELECT * FROM audit "+(user.role==='admin'?'':"WHERE action NOT IN ('users','login','password changed','password denied','login denied','revoked V1 access')")+" ORDER BY id DESC")
 if(user.role==='admin')result.users=all('SELECT id,name,role FROM users')
 return result
}
