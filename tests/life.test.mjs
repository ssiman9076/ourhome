// 네 식구를 가상으로 오래 돌려 멈춤, 끼임, 벽 통과, 순간이동을 찾는다: node tests/life.test.mjs
import {Life} from '../src/life.js'
import {blocked as inGrid,free,zoneAt} from '../src/layout.js'
// 가구 가장자리 여유(0.3) 안에 몸이 조금 걸치는 것은 정상이라, 그보다 깊이 들어간 것만 센다
const blocked=(x,z)=>{if(!inGrid(x,z))return false;const f=free(x,z);return Math.hypot(f[0]-x,f[1]-z)>.62}
let bad=0
for(const [h,seed] of[[10,1],[14,2],[19,3],[23.5,4],[12,5],[16,6]]){const L=new Life(h,seed),D=.05,acts=[{},{},{},{}],zone=[{},{},{},{}],pv=L.a.map(p=>[p.x,p.z]);let wall=[0,0,0,0],jump=[0,0,0,0],still=[0,0,0,0],mx=[0,0,0,0],over=0,run=0,fails=0;const t0=performance.now()
 for(let n=0;n<40*60/D;n++){L.tick(D);L.a.forEach((p,i)=>{if(!Number.isFinite(p.x+p.z+p.y+p.yaw))throw Error('NaN '+p.act);acts[i][p.act]=(acts[i][p.act]||0)+D;const z=zoneAt(p.x,p.z);zone[i][z]=(zone[i][z]||0)+D;if(p.y<.05&&!p.air&&!['eat','drink'].includes(p.act)&&p.act!=='nap'&&blocked(p.x,p.z)&&!p.anim)wall[i]+=D;const d=Math.hypot(p.x-pv[i][0],p.z-pv[i][1]);if(d>D*7.5+.02)jump[i]++;if(p.cur?.k==='go'&&!p.cur.follow&&d<.002){still[i]+=D;mx[i]=Math.max(mx[i],still[i])}else still[i]=0;pv[i]=[p.x,p.z];if(i===0&&p.v>2)run+=D})
  const [a,b]=L.a;if(a.y<.05&&b.y<.05&&Math.hypot(a.x-b.x,a.z-b.z)<.5)over+=D}
 const f=a=>Object.entries(a).sort((x,y)=>y[1]-x[1]).slice(0,9).map(([k,v])=>k+Math.round(v/24)).join(' ');console.log(`${h}시 ${(performance.now()-t0)|0}ms 벽속 ${wall.map(x=>x.toFixed(1))} 순간이동 ${jump} 최장제자리 ${mx.map(x=>x.toFixed(1))} 겹침 ${over.toFixed(1)}s 보리달리기 ${(run/24).toFixed(0)}%`);if(h<20)[0,1,2].forEach(i=>console.log('  ',['보리','솜이','크림'][i],f(acts[i]),'|',f(zone[i])));if(wall.some(x=>x>20)||jump.some(x=>x>0)||mx.some(x=>x>4))bad++}

// 만들어 놓은 물건: 놓기 규칙, 아이들이 쓰는지, 치워도 괜찮은지
{const {canPut,setMade}=await import('../src/layout.js'),{THINGS}=await import('../src/things.js');const made=[],put=(k,x,z,r=0)=>{const q=canPut(k,x,z,r,made);if(q.ok)made.push({id:made.length+1,k,x:q.x,z:q.z,y:q.y,r});return q}
 const want=(c,m)=>{if(!c){console.log('실패:',m);bad++}}
 want(!put('bw',0.5,4.5).ok,'문 앞은 막을 수 없어야 한다');want(!put('house',0,-6).ok,'소파 위에는 못 놓는다');want(!put('bw',-18.5,0.5).ok,'집 밖 틈에는 못 놓는다')
 for(const a of[['bw',2.5,8.5],['bw',3.5,8.5],['bw',3.5,8.5],['bw',4.5,8.5],['bw',4.5,8.5],['bw',4.5,8.5],['house',-1.5,11],['box',2,1.5],['hurdle',-7,8.5],['fire',7,13],['stool',7,15],['wheel',0,15],['snow',-11,8],['tent',15.5,9.5,3],['rug',-2,16],['lamp',2.5,8.5]])want(put(...a).ok,a.join()+' 를 놓을 수 있어야 한다 '+canPut(a[0],a[1],a[2],a[3]||0,made).why)
 want(made.find(m=>m.k==='lamp').y===1,'블록 위에 올라가야 한다')
 // 문을 둘러싸면 마지막 한 칸에서 막힌다
 const ring=made.slice();let why=null;for(const [x,z] of[[-2.5,5.5],[-2.5,6.5],[2.5,5.5],[2.5,6.5],[-2.5,7.5],[-1.5,7.5],[-.5,7.5],[.5,7.5],[1.5,7.5],[2.5,7.5]]){const q=canPut('bw',x,z,0,ring);if(q.ok)ring.push({id:99+ring.length,k:'bw',x:q.x,z:q.z,y:q.y,r:0});else why=q.why}want(why==='길이 막혀.','문을 막으면 거절해야 한다: '+why)
 setMade(made);const acts={};let jump=0,wall=0,top=0,mxs=0;for(const [h,seed] of[[11,21],[15,22],[18,23],[12,24]]){const L=new Life(h,seed);L.setMade(made);L.pets.forEach(p=>p.busy=0);L.curious(made[6]);const pv=L.a.map(p=>[p.x,p.z]),st=[0,0,0,0];let list=made;for(let n=0;n<60*60/.05;n++){L.tick(.05);if(n%9000===8999){list=list===made?made.filter((m,i)=>i%3&&!(m.y>0)&&!THINGS[m.k].block):made;setMade(list);L.setMade(list)}L.a.forEach((p,i)=>{if(!Number.isFinite(p.x+p.z+p.y))throw Error('NaN '+p.act);acts[p.act]=(acts[p.act]||0)+.05;const d=Math.hypot(p.x-pv[i][0],p.z-pv[i][1]);if(d>.05*7.5+.02&&!p.air){jump++;if(jump<5)console.log('순간이동',p.act,p.cur?.k,d.toFixed(2),i)}if(i===1)top=Math.max(top,p.act==='climb'&&!p.air?p.y:0);if(p.y<.05&&!p.air&&!p.anim&&!['eat','drink','nap'].includes(p.act)&&blocked(p.x,p.z))wall+=.05;if(p.cur?.k==='go'&&!p.cur.follow&&d<.002){st[i]+=.05;mxs=Math.max(mxs,st[i])}else st[i]=0;pv[i]=[p.x,p.z]})}}
 console.log('만든 물건',['house','box','climb','hurdle','fire','toy','curious','bring','gather','stool','admire'].map(k=>k+' '+Math.round(acts[k]||0)+'초').join(', '),'| 고양이 최고 높이',top,'순간이동',jump,'벽속',wall.toFixed(1),'최장제자리',mxs.toFixed(1));for(const k of['house','box','climb','hurdle','fire','toy','curious','gather','stool'])want(acts[k]>3,k+' 행동이 나와야 한다');want(top===3,'고양이가 3층까지 올라가야 한다');want(jump<=4&&wall<60&&mxs<4,'움직임 이상')
 setMade([])}
if(bad){console.log('문제',bad);process.exit(1)}
