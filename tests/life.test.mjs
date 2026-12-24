// 네 식구를 가상으로 오래 돌려 멈춤, 끼임, 벽 통과, 순간이동을 찾는다: node tests/life.test.mjs
import {Life} from '../src/life.js'
import {blocked,zoneAt} from '../src/layout.js'
let bad=0
for(const [h,seed] of[[10,1],[14,2],[19,3],[23.5,4],[12,5],[16,6]]){const L=new Life(h,seed),D=.05,acts=[{},{},{},{}],zone=[{},{},{},{}],pv=L.a.map(p=>[p.x,p.z]);let wall=[0,0,0,0],jump=[0,0,0,0],still=[0,0,0,0],mx=[0,0,0,0],over=0,run=0,fails=0;const t0=performance.now()
 for(let n=0;n<40*60/D;n++){L.tick(D);L.a.forEach((p,i)=>{if(!Number.isFinite(p.x+p.z+p.y+p.yaw))throw Error('NaN '+p.act);acts[i][p.act]=(acts[i][p.act]||0)+D;const z=zoneAt(p.x,p.z);zone[i][z]=(zone[i][z]||0)+D;if(p.y<.05&&!p.air&&!['eat','drink'].includes(p.act)&&p.act!=='nap'&&blocked(p.x,p.z)&&!p.anim)wall[i]+=D;const d=Math.hypot(p.x-pv[i][0],p.z-pv[i][1]);if(d>D*7.5+.02)jump[i]++;if(p.cur?.k==='go'&&!p.cur.follow&&d<.002){still[i]+=D;mx[i]=Math.max(mx[i],still[i])}else still[i]=0;pv[i]=[p.x,p.z];if(i===0&&p.v>2)run+=D})
  const [a,b]=L.a;if(a.y<.05&&b.y<.05&&Math.hypot(a.x-b.x,a.z-b.z)<.5)over+=D}
 const f=a=>Object.entries(a).sort((x,y)=>y[1]-x[1]).slice(0,9).map(([k,v])=>k+Math.round(v/24)).join(' ');console.log(`${h}시 ${(performance.now()-t0)|0}ms 벽속 ${wall.map(x=>x.toFixed(1))} 순간이동 ${jump} 최장제자리 ${mx.map(x=>x.toFixed(1))} 겹침 ${over.toFixed(1)}s 보리달리기 ${(run/24).toFixed(0)}%`);if(h<20)[0,1,2].forEach(i=>console.log('  ',['보리','솜이','크림'][i],f(acts[i]),'|',f(zone[i])));if(wall.some(x=>x>20)||jump.some(x=>x>0)||mx.some(x=>x>4))bad++}
process.exit(bad?1:0)
