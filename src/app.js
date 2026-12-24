// 우리집: 카툰 3D 월드를 돌아다니는 게임. 손대지 않으면 네 식구가 알아서 살고, 화면을 만지면 내 캐릭터를 움직인다.
import * as T from '../vendor/three.js'
import {World} from './world.js'
import {Life,actKo} from './life.js'
import {Pet,loadPets,eyeLight} from './pet.js'
import {Man,Skin} from './actor.js'
import {Deco} from './deco.js'
import {season} from './season.js'
import {spots,zoneAt,zones,path,free,blocked} from './layout.js'
import {S,cb,store,now,hour,date,sync,first,names,person,josa,special,looks,bond,cares,nightOf,LOCAL,KST} from './db.js'
import {sfx,setAudio,music,night as nv,pauseAudio} from './audio.js'
import {menus} from './menu.js'
const $=id=>document.getElementById(id),{sin,cos,min,max,abs,hypot,atan2,exp,PI}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x,ea=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt)),wrap=a=>atan2(sin(a),cos(a))
const PS=[1.3,1.35]
export const G={T,life:null,cam:{yaw:0,p:.5,d:13.5,f:new T.Vector3(0,1,0),wy:0},mode:'watch',watch:0,on:-1,t:0,ctrlT:-99,joy:null,walk:null}
let R,W,C,deco,pets,men,skins,sn,DPR=1,letterOn=false
// ---------- 불러오기 ----------
async function boot(){
 const bar=v=>$('bar1').style.width=v*100+'%',done=(()=>{let n=0;return p=>p.then(v=>{bar(++n/10);return v})})()
 try{
  const tl=new T.TextureLoader(),gl=new T.GLTFLoader(),buf=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.arrayBuffer()}),tex={}
  const [kit,pb,boy,girl,cp,,...tx]=await Promise.all([buf('assets/kit.bin'),buf('assets/pets.bin'),gl.loadAsync('assets/boy.glb'),gl.loadAsync('assets/girl.glb'),buf('assets/couple.bin'),sync(),...['furniture','kitchen','nature','city'].map(k=>tl.loadAsync('assets/tex-'+k+'.png'))].map(done))
  ;['furniture','kitchen','nature','city'].forEach((k,i)=>tex[k]=tx[i]);await loadPets(pb)
  R=G.R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;$('stage').prepend(R.domElement);R.domElement.className='gl'
  W=G.W=new World(kit,tex);C=G.C=new T.PerspectiveCamera(38,.5,.3,170);deco=new Deco(W)
  skins=[new Skin(cp,0),new Skin(cp,1)];men=[new Man(boy.scene,boy.animations,skins[0]),new Man(girl.scene,boy.animations,skins[1])];men.forEach(m=>W.scene.add(m.root));pets=[new Pet(0),new Pet(1)];pets.forEach(p=>W.scene.add(p.root));G.pets=pets;G.men=men;G.deco=deco
  deco.hat(pets[0].headObj,1.04,.33,.85);deco.hat(pets[1].headObj,.76,.24,.62);men.forEach(m=>{const g=new T.Group();m.eyes.add(g);deco.hat(g,2.06,-.05,1.28)});pets[0].headObj.add(deco.mail);deco.mail.position.set(0,.62,.76)
  start();size();addEventListener('resize',size);touch();hud();apply();draw(.016);faces();draw(.016)
  $('load').classList.add('off');setTimeout(()=>$('load').remove(),900);if(!window.NOLOOP)requestAnimationFrame(loop);setTimeout(visit,600)
  document.addEventListener('visibilitychange',()=>{pauseAudio(document.hidden);if(document.hidden)save();else{last=performance.now();if(!LOCAL)sync();visit()}});setInterval(save,10000);if(!LOCAL)setInterval(()=>!document.hidden&&sync(),6000)
  window.ready=1
 }catch(e){console.error(e);$('load').innerHTML='<p>'+(/webgl/i.test(e.message)?'이 브라우저에서는 3D 화면을 열 수 없어. 사파리나 크롬을 최신 버전으로 업데이트해 줘.':'집을 여는 중에 문제가 생겼어. 새로고침해 줘.')+'</p>'}}
// 닫혀 있던 동안의 생활도 이어서 계산해, 켜는 순간 이미 무언가를 하고 있다
export function start(){let old={};try{old=JSON.parse(store.get('life','{}'))||{}}catch{}
 const gap=clamp((now()-(old.at||0))/1000,0,1e9),L=G.life=new Life(hour(),now());L.me=2+S.who;const run=min(gap,old.at?2400:300);if(Array.isArray(old.n))[0,1].forEach(i=>Object.assign(L.a[i],{food:clamp(old.n[i]?.[0]??.7,0,1),water:clamp(old.n[i]?.[1]??.7,0,1),energy:clamp(old.n[i]?.[2]??.7,0,1)}))
 for(let t=0;t<run;t+=.1)L.tick(.1);G.base=now()-L.t*1000;G.old=(Array.isArray(old.log)?old.log:[]).filter(x=>Array.isArray(x)&&now()-x[0]<864e5);G.fx=L.fx.length=0;[0,1].forEach(i=>L.love[i]=cares(i));G.walk=null}
export const story=()=>[...G.old,...G.life.log.map(([t,i,a,z])=>[Math.round(G.base+t*1000),i,a,z])]
function save(){if(S.shift)return;const L=G.life;store.set('life',JSON.stringify({at:now(),n:L.pets.map(p=>[p.food,p.water,p.energy].map(x=>+x.toFixed(3))),log:story().slice(-90)}))}
function size(){const w=innerWidth,h=innerHeight;DPR=G.dpr??=min(devicePixelRatio||1,2);R.setPixelRatio(DPR);R.setSize(w,h,false);C.aspect=w/h;C.fov=w>h?34:42;C.updateProjectionMatrix()}
function apply(){if(!G.life)return;const l=looks();skins.forEach((s,i)=>s.set(l[i]));[0,1].forEach(i=>{const v=S.events.find(e=>e.kind==='gift'&&e.pet===i)?.value||null;deco.setGift(i,v);G.life.items[i]=v;G.life.love[i]=cares(i)});G.life.me=2+S.who;const m=first('letter');letterOn=!!m&&m.who!==S.who&&String(m.id)!==store.get('read'+S.who,'');deco.mail.visible=letterOn;$('bLetter').classList.toggle('new',letterOn);hudNames();G.life.a.forEach((p,i)=>{if(i>1&&i!==G.life.me)p.ctrl=false})}
cb.change=apply
// ---------- 말풍선과 효과 ----------
let tt;export function say(t,ms=3200){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),ms)}
cb.say=say;cb.status=t=>$('sync').textContent=t
const V=new T.Vector3(),scr=(x,y,z)=>{V.set(x,y,z).project(C);return V.z>1?null:[(V.x+1)/2*innerWidth,(1-V.y)/2*innerHeight]}
function puff(cls,html,x,y,z,ms,dx=0){const q=scr(x,y,z);if(!q)return;const e=document.createElement('span');e.className=cls;e.innerHTML=html;e.style.cssText=`left:${q[0]}px;top:${q[1]}px;--x:${dx}px`;$('fx').append(e);setTimeout(()=>e.remove(),ms)}
const headY=i=>i===0?1.75:1.25,HEART='<svg viewBox="0 0 30 28"><path d="M15 26C5 19 2 14 2 9a6.600 6.600 0 0 1 13-2 6.600 6.600 0 0 1 13 2c0 5-3 10-13 17z" fill="#ff6f7d" stroke="#fff" stroke-width="2"/></svg>'
export const hearts=(i,n=5)=>{for(let j=0;j<n;j++)setTimeout(()=>{const p=G.life.a[i];puff('heart',HEART,p.x,p.y+headY(i),p.z,1500,(Math.random()-.5)*90)},j*120)}
const emo=(i,t)=>{const p=G.life.a[i];puff('emo',t,p.x,p.y+(i<2?headY(i)+.35:2.75),p.z,1600)}
const EMO={eat:'냠냠',drink:'찹찹',sniff:'킁킁',dig:'파바박',chase:'우다다!',stalk:'…!',play:'놀자!',fetch:'멍!',zoom:'우다다!',purr:'골골',rub:'부비부비',lick:'할짝',scratch:'긁적',groom:'그루밍',greet:'?',welcome:'!',come:'!'}
// ---------- 조종 ----------
const me=()=>G.life.a[G.life.me]
export function take(){const p=me();G.ctrlT=G.t;if(p.ctrl)return p;p.ctrl=true;p.gen=null;p.cur=null;p.air=null;if(!['sit','lie'].includes(p.anim)){p.anim=null;if(p.y>0){const f=free(p.x,p.z);p.x=f[0];p.z=f[1];p.y=0}}p.act='control';G.mode='play';$('ui').classList.remove('calm');if(G.on>=0)G.cam.yaw=G.cam.yaw;G.on=-1;return p}
function release(){const p=me();G.walk=null;G.tw=null;if(!p.ctrl)return;p.ctrl=false;p.gen=null;if(p.anim==='sit'||p.anim==='lie'){p.cur={k:p.anim,x:p.x,y:p.y,z:p.z,yaw:p.yaw,t:p.anim==='lie'?120:25,t0:G.life.t,f:1,x0:p.x,y0:p.y,z0:p.z,seat:p.seat};p.act=p.anim==='lie'?'bed':'sofa'}else{p.anim=null;p.cur=null}p.busy=0}
export function goTo(x,z,then,near=.3){const p=take();G.walk={x,z,then,near,P:path(p.x,p.z,x,z),t:0};if(p.y>0&&p.anim){}}
function drive(p,dt){let jx=0,jz=0;const j=G.joy,c=G.cam;if(G.tw){const w=G.tw;w.t=min(1,w.t+dt/.35);const e=w.t*w.t*(3-2*w.t);p.x=w.a[0]+(w.x-w.a[0])*e;p.z=w.a[1]+(w.z-w.a[1])*e;p.y=w.a[2]+(w.y-w.a[2])*e;p.yaw=w.a[3]+wrap(w.yaw-w.a[3])*e;p.v=0;if(w.t>=1)G.tw=null;return}
 const kx=(K.d||K.arrowright?1:0)-(K.a||K.arrowleft?1:0),kz=(K.s||K.arrowdown?1:0)-(K.w||K.arrowup?1:0);let sx=j?j.x:kx,sy=j?j.y:kz;if(sx||sy){G.walk=null;const s=sin(c.yaw),k=cos(c.yaw);jx=sx*k+sy*s;jz=-sx*s+sy*k;G.ctrlT=G.t}
 else if(G.walk){const w=G.walk;w.t+=dt;G.ctrlT=G.t;const q=w.q;if(q&&(w.r=(w.r||0)-dt)<0){w.r=.4;const f=free(q.x,q.z);w.x=f[0];w.z=f[1];w.P=path(p.x,p.z,f[0],f[1])}const D=q?hypot(q.x-p.x,q.z-p.z):hypot(w.x-p.x,w.z-p.z);while(w.P.length>1&&hypot(w.P[0][0]-p.x,w.P[0][1]-p.z)<.4)w.P.shift();const n=w.P[0];if(D<w.near||!n||w.t>14||(!q||q.y>.05)&&w.P.length===1&&hypot(n[0]-p.x,n[1]-p.z)<.22){G.walk=null;p.v=0;if(w.t<14)w.then?.()}else{const L=hypot(n[0]-p.x,n[1]-p.z)||1,s=D>2.6?1:.62;jx=(n[0]-p.x)/L*s;jz=(n[1]-p.z)/L*s}}
 if(p.anim&&!(jx||jz)){p.v=0;if(p.until&&G.t>p.until&&!['sit','lie'].includes(p.anim)){p.anim=null;p.until=0}return}
 if(p.hop){p.hop-=dt;if(p.hop<=0){p.hop=0;p.anim=null}}G.life.drive(p,jx,jz,dt)}
const play=(p,a,s)=>{p.anim=a;p.v=0;p.until=G.t+s}
function seat(p,x,z,y,yaw,a,name){G.walk=null;p.anim=a;p.seat=name;p.until=0;G.tw={x,z,y,yaw,t:0,a:[p.x,p.z,p.y,p.yaw]}}
// 가까이에 있는 것에 따라 큰 버튼이 바뀐다
function context(){const p=me(),L=G.life,d=(x,z)=>hypot(x-p.x,z-p.z);if(p.anim==='sit'||p.anim==='lie')return['일어나기','up'];if(L.ball.by===p)return['던지기','ball'];let b=null,bd=2.3;for(const q of L.pets){const k=d(q.x,q.z)-(q.y>.05?.7:0);if(k<bd){bd=k;b=q}}if(b)return['쓰다듬기','hand',()=>pet(b.i)]
 const o=L.other(p),sp=[[spots.bowlFood,1.9,'밥 주기','bowl',()=>feed(0)],[spots.bowlWater,1.9,'물 주기','drop',()=>feed(1)]].map(a=>[d(...a[0]),...a]).filter(a=>a[0]<a[2]).sort((a,b)=>a[0]-b[0])[0];if(sp)return sp.slice(3)
 if(!L.ball.by&&d(L.ball.x,L.ball.z)<1.7)return['공 줍기','ball',()=>{L.grab(p);play(p,'pick',.55);sfx('pop')}]
 const seats=[[-.72,-6.05,.12,0,'sit','couch'],[.72,-6.05,.12,0,'sit','couch'],[-4.05,-5.15,.12,.785,'sit','armchair'],[-5.5,6.05,.02,0,'sit','bench'],[10.28,-6.4,.80,0,'lie','bed'],[11.72,-6.4,.80,0,'lie','bed']].filter(s=>!(o.y>0||o.anim)||hypot(o.x-s[0],o.z-s[1])>.9).map(s=>[d(s[0],s[1]),s]).filter(a=>a[0]<(a[1][4]==='lie'?3.4:2.3)).sort((a,b)=>a[0]-b[0])[0]
 if(seats){const s=seats[1];return[s[4]==='lie'?'눕기':'앉기',s[4]==='lie'?'bed':'chair',()=>{seat(p,s[0],s[1],s[2],s[3],s[4],s[5]);sfx('pop')}]}return['점프','jump']}
function act(){const p=take(),[n,,f]=context();if(f)return f();if(n==='일어나기'){const q=free(p.x,p.z+1.7);seat(p,q[0],q[1],0,0,null);return sfx('pop')}if(n==='던지기')return toss();p.anim='jump';p.v=0;p.until=G.t+.95;sfx('jump')}
export function toss(){const p=take(),L=G.life;if(L.ball.by!==p){if(L.ball.by)L.drop(L.ball.by);const b=L.ball;b.by=p;p.carry='ball'}play(p,'throw',.95);sfx('throw');setTimeout(()=>{L.throwBall(p,7);sync('care',0,'공놀이')},330)}
export function pet(i){const p=take(),q=G.life.pets[i],L=G.life;const doIt=()=>{p.yaw=atan2(q.x-p.x,q.z-p.z);const slp=L.asleep(q),n=names()[i];play(p,q.y>.05?'use':'stroke',2.6);L.stroke(p,q);const b0=bond(i)[0];sync('care',i,'쓰다듬기').then(()=>{const b=bond(i)[0];if(b>b0)setTimeout(()=>say(`${josa(n,'이랑','랑')} 더 친해졌어! 친밀도 ${b}`),900)});sfx('heart');if(i)setTimeout(()=>sfx('purr'),350);else setTimeout(()=>sfx('bark'),300)
  const k=L.love[i];say(slp?josa(n,'이','가')+' 잠결에 네 손을 알아봤어.':i?(k>3&&k%3===0?josa(n,'이','가')+' 배를 보여 줬어!':josa(n,'이','가')+' 눈을 가늘게 뜨고 골골거려.'):k>3&&k%3===0?josa(n,'이','가')+' 앞발을 척 내밀었어!':josa(n,'이','가')+' 꼬리를 마구 흔들어.',2400)}
 if(hypot(q.x-p.x,q.z-p.z)<2.4&&p.y<.05&&!p.anim)return doIt();if(q.y<.05&&!L.asleep(q)&&!q.air){q.busy=L.t+6;L.set(q,'me',(function*(){yield{k:'face',q:p};yield{k:'pose',p:'sit',t:7,look:p}})(),6)}goTo(...free(q.x,q.z+(q.y>.05?1.7:0)),doIt,1.5);if(q.y<.05)G.walk.q=q}
export function feed(k){const p=take();play(p,'use',1.4);G.life.feed(k);sfx('eat');sync('care',0,k?'물':'밥');say(k?'시원한 물을 채웠어. 둘 다 달려와!':'밥그릇을 채웠어. 둘 다 달려와!')}
export function call(i){const p=take();play(p,'cheer',1.2);G.life.call(p);sfx('whistle');sync('call',i??0);say(names().join(', ')+', 이리 와!',2000)}
// ---------- 입력: 왼쪽 아래는 조이스틱, 나머지는 끌어서 둘러보기, 톡 치면 걸어가기 ----------
const K={};function touch(){const c=R.domElement,P=new Map();let pin=0;const J=$('joy'),N=$('nub')
 addEventListener('keydown',e=>{if(e.target.matches?.('input,textarea')||$('panel').open)return;K[e.key.toLowerCase()]=1;if(e.key===' '){e.preventDefault();act()}else take();music()});addEventListener('keyup',e=>delete K[e.key.toLowerCase()]);addEventListener('blur',()=>{for(const k in K)delete K[k]})
 const jm=e=>{const j=P.get(e.pointerId),r=52;let x=e.clientX-j.x,y=e.clientY-j.y;const L=hypot(x,y);if(L>r){x*=r/L;y*=r/L}N.style.transform=`translate(${x}px,${y}px)`;G.joy={x:x/r,y:y/r}}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);music();awake();const x=e.clientX,y=e.clientY,joy=!G.joy&&![...P.values()].some(p=>p.joy)&&x<innerWidth*.55&&y>innerHeight*.56;P.set(e.pointerId,{x,y,x0:x,y0:y,mv:0,t:performance.now(),joy});if(joy){J.style.left=x+'px';J.style.top=y+'px'}pin=0}
 c.onpointermove=e=>{const p=P.get(e.pointerId);if(!p)return;p.mv=max(p.mv,hypot(e.clientX-p.x0,e.clientY-p.y0));if(p.joy){if(p.mv>7){if(!G.joy){take();J.classList.add('on')}jm(e)}return}
  const o=[...P.values()].filter(q=>!q.joy),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(o.length>1){const d=hypot(o[0].x-o[1].x,o[0].y-o[1].y);if(pin)G.cam.d=clamp(G.cam.d*pin/max(20,d),5,24);pin=d;G.ctrlT=G.t;return}if(p.mv>7){G.cam.yaw-=dx*.0075;G.cam.p=clamp(G.cam.p+dy*.005,.12,1.25);G.camT=G.t;G.ctrlT=G.t;G.cam.hold=G.t+12}}
 const end=e=>{const p=P.get(e.pointerId);P.delete(e.pointerId);pin=0;if(!p)return;if(p.joy){G.joy=null;N.style.transform='';J.classList.remove('on');J.style.left=J.style.top=''}if(e.type==='pointercancel'||p.mv>9||performance.now()-p.t>450)return;tap(p.x0,p.y0)}
 c.onpointerup=c.onpointercancel=end;c.onwheel=e=>{e.preventDefault();G.cam.d=clamp(G.cam.d*(1+e.deltaY*.001),5,24)};c.oncontextmenu=e=>e.preventDefault()}
const ray=new T.Raycaster(),gp=new T.Plane(new T.Vector3(0,1,0),0),hitP=new T.Vector3()
function tap(x,y){let b=-1,bd=1e9;G.life.pets.forEach((p,i)=>{const q=scr(p.x,p.y+(i?.6:.85),p.z),u=scr(p.x,p.y,p.z);if(!q||!u)return;const r=max(38,abs(q[1]-u[1])*1.7),d=hypot(q[0]-x,q[1]-y);if(d<r&&d<bd){bd=d;b=i}});if(b>=0){if(b===0&&letterOn)return menus.letter();sfx('tap');return pet(b)}
 ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},C);if(!ray.ray.intersectPlane(gp,hitP))return;const L=G.life,px=clamp(hitP.x,-18,18),pz=clamp(hitP.z,-7.5,17);if(hypot(L.ball.x-px,L.ball.z-pz)<.8&&!L.ball.by)return goTo(L.ball.x,L.ball.z,()=>{const p=me();if(L.grab(p)){play(p,'pick',.55);sfx('pop')}},1.1);const f=free(px,pz);if(hypot(f[0]-px,f[1]-pz)>3)return;sfx('tap');puff('ring','',f[0],.05,f[1],500);goTo(f[0],f[1])}
let lock,lockT;async function awake(){clearTimeout(lockT);lockT=setTimeout(()=>{lock?.release?.();lock=null},9e5);if(!lock)try{lock=await navigator.wakeLock?.request('screen');lock?.addEventListener('release',()=>lock=null)}catch{}}
// ---------- 화면 위 정보 ----------
const IC={hand:'<path d="M7 14V7.500a1.800 1.800 0 0 1 3.600 0V12 5.300a1.800 1.800 0 0 1 3.600 0V12 6.500a1.800 1.800 0 0 1 3.600 0V13 9a1.700 1.700 0 0 1 3.400 0v6.500c0 5-3 7.500-7 7.500-3.500 0-5.300-1.500-7-4.500L4 14.200c-.9-1.700 1.300-3 2.500-1.700z"/>',ball:'<circle cx="12" cy="12" r="9.500"/><path d="M3 9c6 3 12 3 18 0M3 15c6-3 12-3 18 0" stroke="#ff8f7a" stroke-width="2" fill="none"/>',bowl:'<path d="M3 11h18l-2 8a2 2 0 0 1-2 1.500H7A2 2 0 0 1 5 19z"/><circle cx="8.500" cy="8" r="2.300"/><circle cx="13" cy="6.500" r="2.500"/><circle cx="16.500" cy="8.500" r="2"/>',drop:'<path d="M12 2.500c4 5 6.500 8 6.500 12a6.500 6.500 0 0 1-13 0c0-4 2.500-7 6.500-12z"/>',chair:'<path d="M5 4.500A2.500 2.500 0 0 1 7.500 2h9A2.500 2.500 0 0 1 19 4.500V11H5zM3 12.500h18V18h-2v4h-2.500v-4h-9v4H5v-4H3z"/>',bed:'<path d="M2 5h2.500v7H22v8h-2.500v-3h-15v3H2zM6 7.500h6a2 2 0 0 1 2 2V11H6z"/>',jump:'<path d="M12 2.500 20 12h-4.500v5h-7v-5H4zM7 19.500h10V22H7z"/>',up:'<path d="M12 2.500 20 12h-4.500v9h-7v-9H4z"/>',bell:'<path d="M4 9.500 12 6v12l-8-3.500zM14 8.500c2 1.500 2 5.500 0 7M17 6c3.500 2.500 3.500 9.500 0 12" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><path d="M4 9.500 12 5v14l-8-4.500z"/>',cam:'<path d="M8 5l1.500-2h5L16 5h3.500A2.500 2.500 0 0 1 22 7.500v10a2.500 2.500 0 0 1-2.500 2.500h-15A2.500 2.500 0 0 1 2 17.500v-10A2.500 2.500 0 0 1 4.500 5z"/><circle cx="12" cy="12.500" r="4" fill="none" stroke="#ff9b7d" stroke-width="2"/>',mail:'<rect x="2" y="5" width="20" height="14.500" rx="2.500"/><path d="M4 8l8 6 8-6" fill="none" stroke="#ff9b7d" stroke-width="2" stroke-linecap="round"/>',menu:'<rect x="3" y="5" width="18" height="3.200" rx="1.600"/><rect x="3" y="10.600" width="18" height="3.200" rx="1.600"/><rect x="3" y="16.200" width="18" height="3.200" rx="1.600"/>'}
const svg=k=>`<svg viewBox="0 0 24 24" fill="#fff">${IC[k]}</svg>`
let lastCtx='';function hud(){for(const [id,k,l] of[['bCam','cam','가족사진'],['bLetter','mail','편지'],['bMenu','menu','메뉴'],['bBall','ball','공 던지기'],['bCall','bell','부르기']]){$(id).innerHTML=svg(k);$(id).ariaLabel=l}
 const on=(id,f)=>$(id).onclick=()=>{music();awake();sfx('tap');f()};on('bAct',act);on('bBall',toss);on('bCall',()=>call());on('bCam',()=>menus.camera());on('bLetter',()=>menus.letter());on('bMenu',()=>menus.main());[0,1].forEach(i=>on('pet'+i,()=>{if(G.on===i){G.on=-1;take()}else{G.on=i;G.mode='follow';G.cam.hold=0}}))}
function hudNames(){names().forEach((n,i)=>{const [l,q]=bond(i),e=$('pet'+i);e.querySelector('b').textContent=n;e.querySelector('i').textContent=l;e.style.setProperty('--q',q*360+'deg')})}
let ht=0;function hudTick(){if(G.t-ht<.25)return;ht=G.t;const L=G.life;L.pets.forEach((p,i)=>{const e=$('pet'+i).querySelector('small'),z=zoneAt(p.x,p.z),t=(z!==zoneAt(me().x,me().z)?zones[z].ko+' · ':'')+(actKo[p.act]||'쉬는 중');if(e.textContent!==t)e.textContent=t;$('pet'+i).classList.toggle('on',G.on===i)});const c=context(),k=c[0]+c[1];if(k!==lastCtx){lastCtx=k;$('bAct').innerHTML=svg(c[1])+'<span>'+c[0]+'</span>'}}
// 아이들 얼굴 사진: 실제 3D 모델을 한 번 찍어 쓴다
function faces(){const s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0xe8c9a8,2.3));const d=new T.DirectionalLight(0xfff2dd,1.9);d.position.set(-2,4,5);s.add(d);const c=new T.PerspectiveCamera(24,1,.1,20),o=R.getPixelRatio();R.setPixelRatio(1);R.setSize(144,144,false);R.setClearColor(0,0);[0,1].forEach(i=>{const p=new Pet(i);s.add(p.root);p.place(0,0,0,.25,1);p.root.updateMatrixWorld(true);for(let k=0;k<50;k++){p.blink=2;p.update(.04,{pose:'sit',t:2,speed:0,look:new T.Vector3(0,i?.6:.9,6),happy:0})}p.place(0,0,0,.25,1);const h=new T.Vector3().setFromMatrixPosition(p.headObj.matrixWorld);p.root.updateMatrixWorld(true);const y=i?.58:.86;c.position.set(0,y+.05,i?2.35:2.9);c.lookAt(.02,y,.2);R.render(s,c);$('pet'+i).querySelector('img').src=R.domElement.toDataURL();s.remove(p.root)});R.setPixelRatio(o);size()}
// ---------- 카메라 ----------
let wT=0,wK=0;function camera(dt){const c=G.cam,L=G.life,p=me();let f=[p.x,p.y+1.05,p.z],d=c.d,pt=c.p;const free_=G.t<(c.hold||0)
 if(G.mode==='play'&&G.t-G.ctrlT>22&&!$('panel').open){G.mode='watch';G.on=-1;release();wT=0;$('ui').classList.add('calm');say('화면을 만지면 다시 함께 놀 수 있어.',2600)}
 if(G.mode!=='play'){if(G.on>=0){const q=L.a[G.on];f=[q.x,q.y+.75,q.z];d=c.d*.72}else{wT-=dt;if(wT<0){wT=11+Math.random()*9;const [a,b]=L.pets,score=q=>(L.asleep(q)?0:.5)+(['chase','play','ball','zoom','fetch','stalk','tower','dig','butterfly','greet','lick','cuddle','welcome'].includes(q.act)?1:0)+Math.random()*.7-(q===wK?.25:0);const n=score(a)>score(b)?a:b;wK=n;c.wy=(Math.random()-.5)*.9}
   const q=wK||L.pets[0],o=L.other(q),n=hypot(o.x-q.x,o.z-q.z);const m=n<5?.5:0;f=[q.x+(o.x-q.x)*m,.85+q.y*.8,q.z+(o.z-q.z)*m];d=8.6+min(5,n<5?n*.8:0)+min(2,q.v*.5);pt=.42;if(!free_)c.yaw+=wrap(c.wy+.10*sin(G.t*.11)-c.yaw)*(1-exp(-dt*.45))}}
 c.f.x=ea(c.f.x,f[0],G.mode==='play'?7:2.6,dt);c.f.y=ea(c.f.y,f[1],4,dt);c.f.z=ea(c.f.z,f[2],G.mode==='play'?7:2.6,dt);c.D=ea(c.D??d,d*(C.aspect>1?.82:1),3.5,dt);c.P=ea(c.P??pt,pt,4.5,dt);c.Y??=c.yaw;c.Y+=wrap(c.yaw-c.Y)*(1-exp(-dt*12))
 C.position.set(c.f.x+sin(c.Y)*cos(c.P)*c.D,max(.35,c.f.y+sin(c.P)*c.D),c.f.z+cos(c.Y)*cos(c.P)*c.D);C.lookAt(c.f.x,c.f.y,c.f.z)}
// ---------- 매 프레임 ----------
const EX=new Set(['chase','play','stalk','ball','fetch','zoom','butterfly']),emoT=[0,0];let zT=0
export function step(dt){G.t+=dt;const L=G.life;L.h=hour();for(let r=dt;r>1e-4;r-=.05)L.tick(min(.05,r));const p=me();if(p.ctrl)drive(p,dt);for(const [k,i,n] of L.fx){if(k==='heart')hearts(i,n);if(k==='bounce'&&abs(L.ball.x-G.cam.f.x)+abs(L.ball.z-G.cam.f.z)<9)sfx('bounce')}L.fx.length=0
 L.pets.forEach((q,i)=>{if(G.t>emoT[i]&&EMO[q.act]&&!q.air){emoT[i]=G.t+7+Math.random()*9;if(q.cur?.k==='pose'||['chase','zoom'].includes(q.act))emo(i,EMO[q.act])}});if(G.t>zT){zT=G.t+1.5;L.pets.forEach((q,i)=>L.asleep(q)&&puff('zz','z',q.x,q.y+headY(i)*.6,q.z,2600));L.a.slice(2).forEach(q=>q.anim==='lie'&&puff('zz','z',q.x,q.y+.8,q.z-.8,2600))}camera(dt);hudTick()}
const LK=new T.Vector3(),hv=new T.Vector3();let fr=0
export function draw(dt){const L=G.life,h=hour();sn=season(now(),special());W.update(dt,C.position,G.cam.f,h);nv.v=W.night;eyeLight.value=1-.4*W.night
 const lookOf=p=>{const q=p.look;if(!q)return null;if(q===p)return null;const i=L.a.indexOf(q);return LK.set(q.x,i<0?(q.y??.2):q.y+(i===0?1.1:i===1?.8:1.6),q.z)}
 L.pets.forEach((p,i)=>{const o=pets[i],s=PS[i];o.root.position.set(p.x,p.y,p.z);o.place(p.x,p.y,p.z,p.yaw,s);o.root.updateMatrixWorld();o.update(dt,{pose:p.air?'stand':p.pose,t:p.pt,speed:p.air?0:p.v/s,air:p.air?p.q||0:null,look:lookOf(p),happy:min(1,p.arouse*.7+(['petted','welcome','come'].includes(p.act)?.6:0)),pant:!i&&(p.v>2.6||p.arouse>.5&&p.pose!=='sleep'&&p.pose!=='eat')?1:0,turn:clamp(p.turn||0,-3,3),sleepy:W.night*.6+(p.energy<.3?.5:0),excite:EX.has(p.act),night:W.night>.5});o.place(p.x,p.y,p.z,p.yaw,s)})
 men.forEach((m,i)=>{const p=L.a[i+2];let t=lookOf(p);if(p.ctrl){const q=L.pets.map(q=>[hypot(q.x-p.x,q.z-p.z),q]).sort((a,b)=>a[0]-b[0])[0];t=q[0]<4?LK.set(q[1].x,q[1].y+.8,q[1].z):null}m.update(dt,p,t)})
 const b=L.ball;if(b.by){const i=L.a.indexOf(b.by);if(i<2){const o=pets[i];o.root.updateMatrixWorld(true);hv.set(0,i?.44:.64,i?.52:.78).applyMatrix4(o.headObj.matrixWorld);deco.ball.position.copy(hv)}else{const m=men[i-2];m.root.updateMatrixWorld(true);m.hand.getWorldPosition(deco.ball.position)}}else{deco.ball.position.set(b.x,b.y+.06,b.z);deco.ball.rotation.x+=b.vz*dt*4;deco.ball.rotation.z-=b.vx*dt*4}
 deco.update(dt,G.t,sn,W.night,L,G.cam.f);if(fr++%2===0||fr<4)R.shadowMap.needsUpdate=true;R.render(W.scene,C)}
let last=0,acc=[],slowN=0;function loop(t){requestAnimationFrame(loop);if(document.hidden||G.stop)return;const gap=G.mode==='watch'&&!$('panel').open?30:$('panel').open?60:14;if(t-last<gap)return;const raw=t-last,dt=min(.1,raw/1000||.016);last=t;step(dt);draw(dt)
 // 느린 휴대폰에서는 해상도를 조금씩 낮춘다
 if(gap===14){acc.push(raw);if(acc.length>=80){acc.sort((a,b)=>a-b);const m=acc[40];acc=[];if(m>25&&G.dpr>.9){G.dpr=max(.9,G.dpr*.85);size()}}}}
// ---------- 방문 ----------
async function visit(){const L=G.life,l=S.events.find(e=>e.kind==='visit'&&e.who===S.who);if(G.seen&&now()-G.seen<6e5&&l&&now()-l.stamp<6e5)return;const again=!l||now()-l.stamp>6e5;G.seen=now();if(again||!G.in){G.in=1;enter()}hello(l);if(again)await sync('visit')}
function enter(){const p=me();p.ctrl=true;p.gen=p.cur=p.air=null;p.anim=null;p.act='control';p.x=0;p.z=6.2;p.y=0;p.yaw=PI;p.v=0;G.mode='play';G.ctrlT=G.t;G.cam.f.set(0,1,2);G.cam.yaw=0;G.walk={x:0,z:.6,near:.3,P:[[0,3],[0,.6]],t:0,then:()=>{const q=me();q.yaw=PI;play(q,'cheer',1.5)}};if(!L_sleep())G.life.welcome(p);else G.life.pets.forEach(q=>{if(!G.life.asleep(q))G.life.set(q,'welcome',(function*(){yield{k:'go',q:p,g:'trot',near:1.8};yield{k:'pose',p:'sit',t:4,look:p}})(),5)});$('ui').classList.remove('calm')}
const L_sleep=()=>G.life.night&&G.life.pets.every(q=>G.life.asleep(q))
function hello(mine){const sp=special(),n=names(),P=person(1-S.who),md=date().slice(5),o=S.events.find(e=>['care','gift'].includes(e.kind)&&e.who!==S.who);const h=t=>{const m=(now()-t)/6e4;return m<2?'방금':m<60?Math.floor(m)+'분 전에':m<1440?Math.floor(m/60)+'시간 전에':Math.floor(m/1440)+'일 전에'};let t
 if(sp)t=sp+'. 축하해!';else if(letterOn)t=josa(n[0],'이','가')+' '+P+'의 편지를 물고 왔어. 톡 눌러 줘.';else if(md==='12-24')t='크리스마스이브야. 마당에 눈 온다!';else if(md==='12-25')t='메리 크리스마스, 우리 넷!';else if(o&&now()-o.stamp<864e5&&(!mine||o.stamp>mine.stamp))t=`${josa(P,'이','가')} ${h(o.stamp)} 다녀갔어.`;else t='어서 와! '+n.join('랑 ')+'가 마중 나왔어.'
 setTimeout(()=>say(t,4200),500);if(!store.get('tip4')){store.set('tip4',1);setTimeout(()=>say('왼쪽 아래를 끌면 움직이고, 다른 곳을 끌면 둘러볼 수 있어.',5200),5200)}}
// ---------- 가족사진 ----------
export function photo(ms=now()){const L=G.life,sv=L.a.map(p=>({...p})),cs={...G.cam,f:G.cam.f.clone()},sh=S.shift,bs={...L.ball};const set=(i,o)=>Object.assign(L.a[i],{ctrl:false,v:0,air:null,turn:0,look:null,anim:null,y:0,pt:3},o);S.shift+=ms-now();const cam={x:0,y:1.6,z:3};set(2,{x:-.62,z:-6.05,y:.12,yaw:.08,anim:'sit',look:cam});set(3,{x:.62,z:-6.05,y:.12,yaw:-.08,anim:'sit',look:cam});set(0,{x:-1.72,z:-4.5,yaw:.22,pose:'sit',act:'petted',arouse:.6,look:cam});set(1,{x:1.65,z:-4.45,yaw:-.22,pose:'sit',act:'rest',look:cam});L.ball.x=2.9;L.ball.z=-3.7;L.ball.by=null
 let url;const w=720,h=880,o=R.getPixelRatio();try{pets.concat(men).forEach(q=>{q.blink=3});R.setPixelRatio(1);R.setSize(w,h,false);const c0=[C.aspect,C.fov];C.aspect=w/h;C.fov=38;C.updateProjectionMatrix();G.cam.f.set(0,1.25,-5);C.position.set(0,2.7,3.2);C.lookAt(0,1.3,-5);const m=deco.mail.visible;deco.mail.visible=false;for(let k=0;k<30;k++){pets.forEach(p=>p.blink=2);fr=0;C.position.set(0,2.7,3.2);C.lookAt(0,1.3,-5);if(k<29){const rr=R.render;R.render=()=>{};draw(.05);R.render=rr}else draw(.05)}const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(R.domElement,0,0,w,h);url=cv.toDataURL('image/jpeg',.88);deco.mail.visible=m;[C.aspect,C.fov]=c0}finally{S.shift=sh;L.a.forEach((p,i)=>{for(const k in p)delete p[k];Object.assign(p,sv[i])});Object.assign(L.ball,bs);G.cam.f.copy(cs.f);R.setPixelRatio(o);size();camera(.016);fr=0;draw(.016)}return url}
export {save,me,release};boot()
