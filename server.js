// Cloudflare Worker + D1. bundle.mjs 가 html, files(문자열), blobs(base64)를 뒤에 붙인다.
let ready=false
const type={css:'text/css;charset=utf-8',woff2:'font/woff2',glb:'model/gltf-binary',txt:'text/plain',js:'text/javascript;charset=utf-8',webp:'image/webp',bin:'application/octet-stream',png:'image/png',webmanifest:'application/manifest+json'}
const json=(o,s=200)=>Response.json(o,{status:s,headers:{'cache-control':'no-store'}})
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ourhome:'+s)))].map(b=>b.toString(16).padStart(2,'0')).join('')
const door=`<!doctype html><html lang=ko><meta charset=utf-8><meta name=viewport content="width=device-width"><title>우리집</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f3e2c8;color:#5b3a28;font:17px system-ui"><form method=post action=/enter style="text-align:center"><p>우리 둘만 아는 열쇠를 적어 줘.</p><input name=key type=password aria-label="열쇠" autofocus style="font:inherit;padding:12px;border:0;border-radius:12px"> <button style="font:inherit;padding:12px 18px;border:0;border-radius:12px;background:#8f4630;color:#fff">들어가기</button></form>`
const KINDS=['care','call','letter','photo','names','people','memo','gift','visit','throw','night','day','look','build']
const page=(b,s=200,h={})=>new Response(b,{status:s,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','referrer-policy':'same-origin','x-content-type-options':'nosniff',...h}})
export default {async fetch(req,env){
 const {DB}=env,url=new URL(req.url),{pathname:p,origin,hostname}=url
 // 접근 제한: HOUSE_KEY 가 있으면 열쇠를 아는 사람만, 없으면 내 컴퓨터에서만 열린다
 if(env.HOUSE_KEY){const good=await hash(env.HOUSE_KEY)
  if(p==='/enter'&&req.method==='POST'){if(req.headers.get('origin')!==origin)return page('',403);const f=await req.formData();if(await hash(String(f.get('key')||''))!==good){await new Promise(r=>setTimeout(r,1200));return page(door,401)}return new Response('',{status:303,headers:{location:'/','set-cookie':`house=${good}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${url.protocol==='https:'?'; Secure':''}`}})}
  if(p==='/app.webmanifest'||p==='/assets/icon.png'){}else if(!(req.headers.get('cookie')||'').split(/;\s*/).includes('house='+good))return p==='/'?page(door,401):new Response('',{status:401})
 }else if(!env.OPEN_LAN&&!['localhost','127.0.0.1'].includes(hostname))return page('HOUSE_KEY 를 먼저 설정해 주세요.',403)
 if(env.ASSETS&&p!=='/events'&&!p.startsWith('/memo/')){const r=await env.ASSETS.fetch(req),h=new Headers(r.headers);h.set('referrer-policy','same-origin');h.set('x-robots-tag','noindex');h.set('cache-control',p==='/'?'no-store':'private,max-age=3600');return new Response(r.body,{status:r.status,headers:h})}
 if(p==='/')return page(html)
 const k=p.slice(1),ext=k.split('.').pop()
 if(Object.hasOwn(files,k))return new Response(files[k],{headers:{'content-type':type[ext],'cache-control':'no-cache'}})
 if(Object.hasOwn(blobs,k))return new Response(Uint8Array.from(atob(blobs[k]),c=>c.charCodeAt(0)),{headers:{'content-type':type[ext],'cache-control':'private,max-age=3600'}})
 if(p!=='/events'&&!p.startsWith('/memo/'))return new Response('',{status:404})
 if(!ready){await DB.prepare('CREATE TABLE IF NOT EXISTS family_events(id INTEGER PRIMARY KEY, stamp INTEGER, data TEXT)').run();await DB.prepare("CREATE INDEX IF NOT EXISTS family_kind ON family_events(json_extract(data,'$.kind'),id)").run();ready=true}
 // 액자 사진은 필요할 때 한 번만 받는다 (예전에는 7초마다 목록에 실려 왔다)
 if(p.startsWith('/memo/')){const {results}=await DB.prepare("SELECT data FROM family_events WHERE id=?").bind(Number(p.slice(6))||0).all();try{const e=JSON.parse(results[0].data),s=e.kind==='memo'&&JSON.parse(e.value).src;if(!s?.startsWith('data:image/jpeg;base64,'))throw 0;return new Response(Uint8Array.from(atob(s.slice(23)),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'private,max-age=31536000,immutable'}})}catch{return new Response('',{status:404})}}
 if(req.method==='POST'){
  if(req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json')return new Response('',{status:403})
  let b;try{b=await req.json()}catch{return new Response('',{status:400})}
  const {who,kind,pet,value,base}=b||{}
  if(![0,1].includes(who)||![0,1].includes(pet)||!KINDS.includes(kind)||typeof value!=='string'||value.length>(kind==='memo'?700000:kind==='build'?20000:800))return new Response('',{status:400})
  const row=[Date.now(),JSON.stringify({who,kind,pet,value})]
  // 집과 아이들 기록은 통째로 바뀐다. 보낸 사람이 본 것이 최신이 아니면 거절하고, 휴대폰이 다시 합쳐서 보낸다
  if(kind==='build'){const r=await DB.prepare("INSERT INTO family_events(stamp,data) SELECT ?,? WHERE coalesce((SELECT max(id) FROM family_events WHERE json_extract(data,'$.kind')='build'),0)=?").bind(...row,Number(base)||0).run();if(!(r.meta?.changes??r.changes))return new Response('',{status:409})}
  else await DB.prepare('INSERT INTO family_events(stamp,data) VALUES(?,?)').bind(...row).run()
 }
 // since 이후에 생긴 기록만 돌려준다. 새로 생긴 것이 없으면 한 줄만 읽고 끝낸다(무료 한도는 읽은 줄 수로 센다)
 const since=Number(url.searchParams.get('since'))||0
 const last=(await DB.prepare('SELECT max(id) AS m FROM family_events').all()).results[0]?.m||0
 const {results}=last<=since?{results:[]}:since?await DB.prepare('SELECT id,stamp,data FROM family_events WHERE id>? ORDER BY id DESC LIMIT 4000').bind(since).all():await DB.prepare("SELECT id,stamp,data FROM family_events WHERE id IN (SELECT max(id) FROM family_events WHERE json_extract(data,'$.kind') IN ('names','people','memo','letter','photo','day','look','build') GROUP BY json_extract(data,'$.kind')) OR id IN (SELECT id FROM family_events WHERE json_extract(data,'$.kind') IN ('care','call','gift','visit','throw','night') ORDER BY id DESC LIMIT 4000) ORDER BY id DESC").all()
 return json({now:Date.now(),events:results.map(r=>{const e={...JSON.parse(r.data),stamp:r.stamp,id:r.id};if(e.kind==='memo'){let m={};try{m=JSON.parse(e.value)}catch{}e.value=JSON.stringify({note:m.note||'',src:m.src?'memo/'+r.id:''})}return e})})
}}
