let ready=false
export default {async fetch(req,{DB}){
 const {pathname:p,origin}=new URL(req.url)
 if(p==='/live.js'||p==='/three.js')return new Response(scripts[p],{headers:{'content-type':'application/javascript'}})
 if(p==='/')return new Response(html,{headers:{'content-type':'text/html;charset=utf-8'}})
 if(Object.hasOwn(images,p))return new Response(Uint8Array.from(atob(images[p]),c=>c.charCodeAt(0)),{headers:{'content-type':'image/webp','cache-control':'private,max-age=86400'}})
 if(p!='/events')return new Response('',{status:404})
 if(!ready){await DB.prepare('CREATE TABLE IF NOT EXISTS family_events(id INTEGER PRIMARY KEY, stamp INTEGER, data TEXT)').run();ready=true}
 if(req.method==='POST'){
 if(req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json')return new Response('',{status:403})
 const {who,kind,pet,value}=await req.json()
 if(![0,1].includes(who)||![0,1].includes(pet)||!['care','call','letter','photo','names','memo','gift'].includes(kind)||typeof value!=='string'||value.length>(kind==='memo'?700000:800))return new Response('',{status:400})
 await DB.prepare('INSERT INTO family_events(stamp,data) VALUES(?,?)').bind(Date.now(),JSON.stringify({who,kind,pet,value})).run()
 }
 const {results}=await DB.prepare("SELECT * FROM family_events WHERE id IN (SELECT max(id) FROM family_events WHERE json_extract(data,'$.kind') IN ('names','memo','letter','photo') GROUP BY json_extract(data,'$.kind')) OR id IN (SELECT id FROM family_events WHERE json_extract(data,'$.kind') IN ('care','call','gift') ORDER BY id DESC LIMIT 400) ORDER BY id DESC").all()
 return Response.json(results.map(r=>({...JSON.parse(r.data),stamp:r.stamp,id:r.id})),{headers:{'cache-control':'no-store'}})
}}
