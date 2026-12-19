import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const names={sync:'Order Synchronization',follow:'Customer Follow-up',daily:'Daily Business Report',recovery:'Incident Management and Recovery'}
const ids={sync:'Nexora11SyncFlow',follow:'Nexora11FollowUp',daily:'Nexora11DailyJob',recovery:'Nexora11Recovery'}
const auth=trigger=>({httpHeaderAuth:{id:trigger?'NexoraTriggerKey':'NexoraWorkerAuth',name:'NEXORA '+(trigger?'trigger':'worker')}})
const base='http://dashboard:4318/api/v1/worker/'
for(const flow of Object.keys(names)){
 const nodes=[],connections={}
 const guid=label=>createHash('sha256').update(flow+label).digest('hex').slice(0,32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,'$1-$2-$3-$4-$5')
 function add(name,type,version,x,y,parameters,extra={}){
 nodes.push({id:guid(name),name,type:'n8n-nodes-base.'+type,typeVersion:version,position:[x*230,y*180],parameters,...extra})
 }
 function link(name,...targets){
 connections[name]={main:targets.map(node=>node?[{node,type:'main',index:0}]:[])}
 }
 function request(name,action,x,y,body='id:$json.id',failure=true){
 const nested=action==='child'
 const get=action==='supplier'
 const url=get?'='+base+'supplier?id={{ $json.body?.id ?? $json.id }}&page={{ $json.body?.page ?? $json.page }}&attempt={{ $json.body ? $json.body.attempt + 1 : $json.attempt }}':nested?'http://n8n:5678/webhook/nexora-sync':base+action
 const options={timeout:nested?35000:7000,redirect:{redirect:{followRedirects:false}}}
 if(get)options.response={response:{fullResponse:true,neverError:true,responseFormat:'json'}}
 add(name,'httpRequest',4.2,x,y,{method:get?'GET':'POST',url,authentication:'genericCredentialType',genericAuthType:'httpHeaderAuth',
 ...get?{}:{sendBody:true,specifyBody:'json',jsonBody:'={{ JSON.stringify({'+body+'}) }}'},options},
 {credentials:auth(nested),...(failure?{onError:'continueErrorOutput'}:{})})
 }
 function branch(name,x,y,expr){
 add(name,'if',2.2,x,y,{conditions:{options:{caseSensitive:true,leftValue:'',typeValidation:'strict',version:2},
 conditions:[{id:guid(name+'check'),leftValue:'={{ '+expr+' }}',rightValue:'',operator:{type:'boolean',operation:'true',singleValue:true}}],combinator:'and'},options:{}})
 }
 add('Authenticated request','webhook',2,0,0,{httpMethod:'POST',path:'nexora-'+flow,authentication:'headerAuth',responseMode:'lastNode',options:{}},{webhookId:guid('in'),credentials:auth(true)})
 add('Schedule UTC','scheduleTrigger',1.2,0,1,{rule:{interval:[{field:'cronExpression',expression:({sync:'0 0 2 * * *',follow:'0 0 9 * * *',daily:'0 50 23 * * *',recovery:'0 */5 * * * *'})[flow]}]}})
 const start='Start run',error='Record failure',done='Complete run'
 request(start,'begin',1,0,"flow:'"+flow+"',key:$json.body?.key ?? ('scheduled-"+flow+"-'+$execution.id),fault:$json.body?.fault ?? 'normal',parent:$json.body?.parent ?? null,engineId:String($execution.id)",false)
 link('Authenticated request',start)
 link('Schedule UTC',flow==='recovery'?'Detect interrupted jobs':start)
 branch('New request?',2,0,'$json.claimed === true')
 add('Existing result','noOp',1,2,1,{})
 link(start,'New request?')
 link('New request?',({sync:'Pages remaining?',follow:'Find overdue task',daily:'Read daily metrics',recovery:'Acknowledge incident'})[flow],'Existing result')
 request(error,'fail',6,3,"id:$('Start run').first().json.id",false)
 if(flow==='sync'){
 branch('Pages remaining?',3,0,"$json.status === 'running' && $json.cursor < 5")
 request('Fetch supplier page','supplier',4,0)
 branch('HTTP success?',5,0,'$json.statusCode === 200')
 request('Commit page','commit',6,-1,'...$json.body')
 branch('Retry allowed?',6,1,'[429,500,502,503,504].includes($json.statusCode) && $json.body.attempt < 3')
 add('Bounded backoff','wait',1.1,5,1,{resume:'timeInterval',amount:"={{ Math.min(5,Math.max(2 ** ($json.body.attempt - 1),Number($json.headers['retry-after'] || 0))) }}",unit:'seconds'},{webhookId:guid('delay')})
 request(done,'complete',3,2)
 link('Pages remaining?','Fetch supplier page',done)
 link('Fetch supplier page','HTTP success?',error)
 link('HTTP success?','Commit page','Retry allowed?')
 link('Commit page','Pages remaining?',error)
 link('Retry allowed?','Bounded backoff',error)
 link('Bounded backoff','Fetch supplier page')
 link(done,null,error)
 }else if(flow==='follow'){
 request('Find overdue task','next',3,0)
 branch('Task available?',4,0,'$json.task > 0')
 request('Save local draft','draft',5,-1,'id:$json.id,task:$json.task')
 request(done,'complete',5,1)
 link('Find overdue task','Task available?',error)
 link('Task available?','Save local draft',done)
 link('Save local draft','Find overdue task',error)
 link(done,null,error)
 }else if(flow==='daily'){
 request('Read daily metrics','summary',3,0)
 branch('Review needed?',4,0,'$json.failures + $json.open + $json.overdue > 0')
 request('Queue for review','store',5,-1,'id:$json.id,attention:true')
 request('Archive snapshot','store',5,1,'id:$json.id,attention:false')
 link('Read daily metrics','Review needed?',error)
 link('Review needed?','Queue for review','Archive snapshot')
 for(const n of ['Queue for review','Archive snapshot'])link(n,null,error)
 }else{
 request('Detect interrupted jobs','expire',1,2,'',false)
 request('Acknowledge incident','ack',3,0)
 branch('Already restored?',4,0,'$json.restored === true')
 request('Resume sync','child',5,1,"parent:$json.parent,key:'recovery-'+$json.id")
 branch('Child succeeded?',6,1,"$json.status === 'success' && $json.cursor === 5")
 request('Verify and resolve','resolve',7,0,"id:$('Start run').first().json.id")
 link('Acknowledge incident','Already restored?',error)
 link('Already restored?','Verify and resolve','Resume sync')
 link('Resume sync','Child succeeded?',error)
 link('Child succeeded?','Verify and resolve',error)
 link('Verify and resolve',null,error)
 }
 writeFileSync('workflows/'+flow+'.json',JSON.stringify({id:ids[flow],name:'NEXORA • '+names[flow],active:false,nodes,connections,settings:{executionOrder:'v1',timezone:'UTC',saveDataSuccessExecution:'none',saveDataErrorExecution:'none',executionTimeout:120}},null,2)+'\n')
}
