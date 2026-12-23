// 하루를 통째로 돌려 겹침, 이탈, 멈춤, 반복, 두 기기 일치를 검사한다: node tests/sim.test.mjs
import assert from 'node:assert/strict'
import {Life,World,DT,DAY,dayStart} from '../src/sim.js'
import {rooms,inside} from '../src/rooms.js'
const base=dayStart(Date.UTC(2026,11,20,3)),H=3600e3
let bad=0
for(let d=0;d<(+process.argv[2]||8);d++){
 const day=base+d*DAY,ev=d%2?[{id:1,who:0,kind:'visit',pet:0,value:'',stamp:day+5*H},{id:2,who:0,kind:'care',pet:0,value:'쓰다듬기',stamp:day+5*H+20e3},{id:3,who:1,kind:'care',pet:1,value:'밥',stamp:day+9*H},{id:4,who:1,kind:'care',pet:0,value:'공놀이',stamp:day+15*H},{id:5,who:1,kind:'gift',pet:1,value:'노란 담요',stamp:day+15.2*H},{id:6,who:0,kind:'visit',pet:0,value:'',stamp:day+20.9*H},{id:7,who:0,kind:'throw',pet:0,value:'{"r":"home","x":0,"z":-17}',stamp:day+21*H},{id:8,who:0,kind:'care',pet:1,value:'토닥임',stamp:day+21.2*H}]:[]
 const L=new Life(day),t0=performance.now(),acts=[{},{}],where={},seq=[[],[]];let close=0,out=0,jump=0,rooms_=0,asleepDay=0,awakeN=0,still=[0,0],maxStill=0,prev=null,together=0
 for(let n=0;n<DAY/1000/DT;n++){L.tick(ev);const [a,b]=L.s.p,h=L.hour()
  L.s.p.forEach((p,i)=>{assert(Number.isFinite(p.x+p.z+p.y+p.dx),'NaN '+p.act);acts[i][p.act]=(acts[i][p.act]||0)+DT;where[p.room]=(where[p.room]||0)+DT/2;if(seq[i].at(-1)!==p.act)seq[i].push(p.act)
   if(!p.out&&p.y===0&&!p.air){const q=inside(p.room,p.x,p.z);const near=p.room==='food'&&rooms.food.bowls.some(b=>Math.hypot(b[0]-p.x,b[1]-p.z)<1);if(!near&&Math.hypot(q[0]-p.x,q[1]-p.z)>.05){out++;if(out%40===1)console.log('   이탈',p.act,p.room,p.pose,p.q[0]?.k,p.x.toFixed(2),p.z.toFixed(2),q.map(x=>x.toFixed(2)))}}
   if(prev&&prev[i].room===p.room){if(Math.hypot(prev[i].x-p.x,prev[i].z-p.z)>.9){jump++;console.log('   점프',p.act,p.room,p.pose,p.q[0]?.k,prev[i].x.toFixed(2),prev[i].z.toFixed(2),p.x.toFixed(2),p.z.toFixed(2))}}
   if(h>9&&h<21&&(p.pose==='sleep'||p.pose==='side'))asleepDay+=DT
   still[i]=prev&&Math.hypot(prev[i].x-p.x,prev[i].z-p.z)<.001&&!['sleep','side'].includes(p.pose)&&prev[i].pose===p.pose?still[i]+DT:0;maxStill=Math.max(maxStill,still[i])})
  if(a.room===b.room){together+=DT;if(a.y===0&&b.y===0&&!a.air&&!b.air&&Math.hypot(a.x-b.x,a.z-b.z)<.30)close++}
  prev=L.s.p.map(p=>({x:p.x,z:p.z,room:p.room,pose:p.pose}))}
 const ms=performance.now()-t0,big=seq.map(s=>{const m={};for(let k=0;k+3<s.length;k++){const q=s.slice(k,k+4).join();m[q]=(m[q]||0)+1}return Math.max(...Object.values(m))/s.length})
 console.log(`day${d} ${ms.toFixed(0)}ms 겹침 ${(close*DT).toFixed(1)}s 이탈 ${(out*DT).toFixed(1)}s 순간이동 ${jump} 낮잠비율 ${(asleepDay/2/12/36).toFixed(0)}% 같은방 ${(together/864).toFixed(0)}% 최장정지 ${maxStill.toFixed(0)}s 행동수 ${seq.map(s=>s.length)} 4연속반복 ${big.map(x=>x.toFixed(3))}`)
 if(d<2)for(const i of[0,1])console.log(['  보리','  솜이'][i],Object.entries(acts[i]).sort((x,y)=>y[1]-x[1]).map(([k,v])=>k+' '+(v/60).toFixed(0)+'분').join(', '),'\n   방',Object.entries(where).map(([k,v])=>k+(v/864).toFixed(0)+'%').join(' '))
 if(close*DT>20||out*DT>5||jump)bad++
}
// 두 기기: 하나는 처음부터 켜 둠(기록이 7초 늦게 도착), 하나는 방금 접속
const day=dayStart(base+3*H),t=day+14*H,all=[{id:1,who:0,kind:'visit',pet:0,value:'',stamp:t-60e3},{id:2,who:1,kind:'care',pet:0,value:'쓰다듬기',stamp:t-20e3},{id:3,who:1,kind:'throw',pet:0,value:'{"r":"home","x":0.4,"z":-17}',stamp:t-9e3}]
const A=new World([],t-300e3);for(let x=t-300e3;x<=t+30e3;x+=33){A.advance(x);A.merge(all.filter(e=>e.stamp<x-7000),x)}
const B=new World(all,t+30e3);A.merge(all,t+30e3);A.advance(t+30e3)
assert.equal(JSON.stringify(A.life.s),JSON.stringify(B.life.s));console.log('두 기기 상태 일치 확인');process.exit(bad?1:0)
