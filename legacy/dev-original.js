import app from './worker/index.js'
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
const db=new DatabaseSync(':memory:')
const DB={prepare(q){let s=db.prepare(q);return {run:()=>s.run(),bind:(...a)=>({run:()=>s.run(...a)}),all:()=>({results:s.all()})}}}
createServer(async(req,res)=>{let body='';for await(let c of req)body+=c;let r=await app.fetch(new Request((req.headers.origin||'http://'+req.headers.host)+req.url,{method:req.method,headers:req.headers,body:body||undefined}),{DB});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}).listen(Number(process.argv[process.argv.indexOf('--port')+1])||process.env.PORT||3000,'0.0.0.0')
