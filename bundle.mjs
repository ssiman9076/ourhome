// node bundle.mjs → worker/index.js (서버용 한 파일).  --pages → dist/pages (GitHub Pages).  --preview → dist/preview
import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync,readdirSync} from 'node:fs'
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]),all=[...['src','vendor','assets','fonts'].flatMap(walk),'app.webmanifest','LICENSES.md']
const text=f=>/\.(js|css|txt|md|webmanifest)$/.test(f),read=f=>readFileSync(f,'utf8'),obj=(l,f)=>'{'+l.map(k=>JSON.stringify(k)+':'+JSON.stringify(f(k))).join(',\n')+'}'
let out=0;for(const kind of['pages','preview','cloud'])if(process.argv.includes('--'+kind)){out=1;const d='dist/'+kind+(kind==='cloud'?'/public/':'/');rmSync(d,{recursive:true,force:true});mkdirSync(d,{recursive:true})
 const list=all.filter(f=>kind==='preview'||!/^assets\/(private\/|couple-fix)|^src\/(actor-glb|couple-fix-meta)\.js/.test(f)) // 받은 커플 모델과 그 부품은 공개 페이지에 넣지 않는다
 for(const f of list)cpSync(f,d+f)
 // 새 버전을 올렸을 때 휴대폰이 예전 파일을 섞어 쓰지 않도록 파일 주소에 버전을 붙인다
 const v=(process.env.GITHUB_SHA||Date.now().toString(36)).slice(0,8);for(const f of list.filter(f=>f.startsWith('src/')))writeFileSync(d+f,read(f).replace(/(from ?|import ?|import\()'(\.[^']+\.js)'/g,(m,a,b)=>`${a}'${b}?v=${v}'`).replace(/'(assets\/[\w-]+\.(?:bin|glb|png))'/g,`'$1?v=${v}'`).replace("'assets/tex-'+k+'.png'",`'assets/tex-'+k+'.png?v=${v}'`))
 writeFileSync(d+'index.html',read('index.html').replace('<!--local-->','<script>'+(kind==='cloud'?'':'window.OURHOME_LOCAL=1;')+(kind==='preview'?'':'window.NOGLB=1')+'</script>').replace('src/app.js','src/app.js?v='+v).replace('fonts/jua.css','fonts/jua.css?v='+v))
 if(kind==='cloud')writeFileSync('dist/cloud/worker.js',read('server.js')+"\nconst html='',files={},blobs={}\n")}
if(!out){mkdirSync('worker',{recursive:true});writeFileSync('worker/index.js',read('server.js')+'\nconst html='+JSON.stringify(read('index.html'))+'\nconst files='+obj(all.filter(text),read)+'\nconst blobs='+obj(all.filter(f=>!text(f)),f=>readFileSync(f).toString('base64'))+'\n')}
