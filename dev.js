// 로컬 실행. 기본은 내 컴퓨터에서만 열리고 기록은 끄면 사라진다.
// --lan  같은 와이파이의 휴대폰 두 대에서 접속   --save  기록을 .data/house.db 에 보관
import app from './worker/index.js'
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {mkdirSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
const has=k=>process.argv.includes(k),port=Number(process.argv[process.argv.indexOf('--port')+1])||Number(process.env.PORT)||3000,lan=has('--lan')
if(has('--save'))mkdirSync('.data',{recursive:true})
const db=new DatabaseSync(has('--save')?'.data/house.db':':memory:')
const wrap=(s,a=[])=>({run:()=>s.run(...a),all:()=>({results:s.all(...a)}),bind:(...b)=>wrap(s,b)}),DB={prepare:q=>wrap(db.prepare(q))}
const env={DB,HOUSE_KEY:process.env.HOUSE_KEY,OPEN_LAN:lan}
createServer(async(req,res)=>{try{const c=[];let n=0;for await(const x of req){n+=x.length;if(n>2e6){res.writeHead(413);return res.end()}c.push(x)}const r=await app.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,body:c.length?Buffer.concat(c):undefined,redirect:'manual'}),env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch(e){console.error(e);res.writeHead(500);res.end()}}).listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{console.log('Open http://127.0.0.1:'+port);if(lan)for(const l of Object.values(networkInterfaces()).flat())if(l.family==='IPv4'&&!l.internal)console.log('휴대폰에서 http://'+l.address+':'+port)})
