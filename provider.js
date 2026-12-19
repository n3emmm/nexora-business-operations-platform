// Gemini ranks approved observations. Financial statements remain database values.
const topics={
 overview:['open','pending','missingExpenses','profit'],revenue:['revenue','change','profit'],
 products:['revenue','profit','cogs'],follow:['overdue','active'],workflows:['failures','open']
}
export async function advise(local,report,{key=process.env.GEMINI_API_KEY,request=fetch,timeout=5000}={}){
 if(!key)return {...local,fallback:'unavailable'}
 const choices=topics[local.topic]
 const facts={...report.metrics,change:report.metrics.revenue-report.previous.revenue,
 overdue:report.overdue.length,failures:report.failures}
 const candidates=choices.filter(k=>Number.isSafeInteger(facts[k]))
 const evidence=Object.fromEntries(candidates.map(k=>[k,facts[k]]))
 // Do not send questions, names, contact data, order text, audit rows or secrets to the model.
 const schema={type:'object',properties:{focus:{type:'string',enum:candidates},
 action:{type:'string',enum:['compare','inspect','monitor']}},required:['focus','action']}
 const body={contents:[{parts:[{text:'Select a metric to prioritize for a business operator. Choose compare, inspect or monitor. Values in USD cents or counts. '+JSON.stringify(evidence)}]}],
 generationConfig:{maxOutputTokens:256,responseMimeType:'application/json',responseJsonSchema:schema}}
 const controller=new AbortController()
 let timer
 try{
 const fetchSuggestion=async()=>{
 const res=await request('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',{
 method:'POST',redirect:'error',signal:controller.signal,
 headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(body)})
 if(!res.ok)return {...local,fallback:res.status===429?'quota':'unavailable'}
 const candidate=(await res.json()).candidates?.[0]
 const text=candidate?.content?.parts?.[0]?.text
 if(candidate?.finishReason!=='STOP'||typeof text!=='string'||text.length>300)throw Error()
 const obj=JSON.parse(text)
 if(!obj||Object.keys(obj).length!==2||!Object.hasOwn(evidence,obj.focus)||typeof obj.focus!=='string'||!schema.properties.action.enum.includes(obj.action))throw Error()
 return {...local,mode:'gemini',suggestion:{focus:obj.focus,action:obj.action,value:evidence[obj.focus]}}
 }
 return await Promise.race([fetchSuggestion(),new Promise(resolve=>{
 timer=setTimeout(()=>{controller.abort();resolve({...local,fallback:'timeout'})},timeout)
 })])
 }catch{return {...local,fallback:'invalid'}}
 finally{clearTimeout(timer)}
}
