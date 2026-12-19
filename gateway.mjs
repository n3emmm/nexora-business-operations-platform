// Fixed TCP forwards only. No access to database volumes or credentials.
import {createServer,connect} from 'node:net'
for(const [port,host] of [[4318,'dashboard'],[5678,'n8n']]){
 createServer(client=>{
 const upstream=connect({port,host})
 const close=()=>{client.destroy();upstream.destroy()}
 client.on('error',close).on('close',close)
 upstream.on('error',close).on('close',close)
 client.pipe(upstream).pipe(client)
 }).listen(port,'0.0.0.0')
}
