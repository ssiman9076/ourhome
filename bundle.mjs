// 소스를 한 파일짜리 Worker(worker/index.js)로 묶는다. --preview 를 붙이면 서버 없이 열리는 dist/preview 도 만든다.
import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8'),b64=p=>readFileSync(p).toString('base64')
const js=['src/main.js','src/stage.js','src/pet.js','src/fur.js','src/sim.js','src/rooms.js','src/season.js','src/people.js','src/people-meta.js','src/pets-meta.js','three.min.js','app.webmanifest'],art=['home','start','food','bed','play','photo'].map(k=>'assets/'+k+'.webp')
const obj=(l,f)=>'{'+l.map(k=>JSON.stringify(k)+':'+JSON.stringify(f(k))).join(',\n')+'}'
mkdirSync('worker',{recursive:true})
writeFileSync('worker/index.js',read('server.js')+'\nconst html='+JSON.stringify(read('index.html'))+'\nconst files='+obj(js,read)+'\nconst blobs='+obj([...art,'assets/icon.png','assets/pets.bin','assets/people.bin'],b64)+'\n')
// --pages 는 GitHub Pages 용(dist/pages). 홈 화면 설치 정보를 넣고 검색에는 걸리지 않게 한다.
for(const kind of['preview','pages'])if(process.argv.includes('--'+kind)){const web=kind==='pages',d='dist/'+kind+'/',link='<link rel="manifest" href="app.webmanifest">';rmSync(d,{recursive:true,force:true});mkdirSync(d+'src',{recursive:true});mkdirSync(d+'assets')
 for(const f of[...js,...art,'assets/icon.png'])if(web||!f.endsWith('webmanifest'))cpSync(f,d+f)
 writeFileSync(d+'src/pets-data.js','window.PETS_B64='+JSON.stringify(b64('assets/pets.bin'))+'\nwindow.PEOPLE_B64='+JSON.stringify(b64('assets/people.bin')))
 writeFileSync(d+'index.html',read('index.html').replace(link,web?link+'<meta name="robots" content="noindex">':'').replace('<!--preview-->','<script>window.OURHOME_LOCAL=1</script><script src="src/pets-data.js"></script>'))}
