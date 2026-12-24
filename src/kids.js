// 아이 키우기의 화면 쪽: 자라는 몸, 고르기 바구니, 키재기 기둥과 성장 앨범
import * as T from '../vendor/three.js'
import {Pet} from './pet.js'
import {KIDS,STAGES,shapeOf,lidOf,LAST,TEMPER,CARE,part} from './grow.js'
import {spots} from './layout.js'
import {kid,stage,xp,mood,ready,op,flush,time,built} from './craft.js'
import {G,puff,hearts,face} from './app.js'
import {store} from './db.js'
import {sfx} from './audio.js'
const {min,max,exp,PI}=Math,L=c=>new T.MeshLambertMaterial({color:c})
const cur=[null,null],shown=[0,0];let basket,babies=[],post,notch=[],collars=[],spark=[0,0]
export const n=i=>shown[i]||0
// 저장된 단계에 맞춰 몸, 털색, 할 줄 아는 일을 맞춘다. 자랐으면 눈앞에서 자란다
export function refresh(first){const Lf=G.life;if(!Lf||!G.pets)return;[0,1].forEach(i=>{const k=kid(i),s=stage(i),p=G.pets[i];if(!k){if(shown[i]||cur[i]==null){p.kid(null);p.shape(cur[i]=shapeOf(i===1,11));shown[i]=0;Lf.setKid(i,0)}return}
  p.kid(k.k);if(s!==shown[i]){const was=first||!shown[i]?+store.get('grown'+i+k.b,0)||s:shown[i];if(!cur[i]||first||!shown[i])p.shape(cur[i]=shapeOf(i===1,was));if(s>was)grew(i);store.set('grown'+i+k.b,s);shown[i]=s;face(i)}Lf.setKid(i,s,mood(i))});if(basket)basket.visible=!(kid(0)&&kid(1));babies.forEach((b,i)=>b.root.visible=!kid(i))}
function grew(i){spark[i]=G.t+2.2;const q=G.life.pets[i];setTimeout(()=>{sfx('letter');hearts(i,10);if(!q.ride&&q.y<.05&&!G.life.asleep(q))G.life.set(q,'grown',(function*(){yield{k:'hop',h:.5};yield{k:'pose',p:i?'rub':'enjoy',t:2.5,look:G.life.human(q)};if(shown[i]>2)yield{k:'pose',p:'stretch',t:5}})(),6)},500)}
export function adopt(i,id,name){op({o:'adopt',i,k:id,nm:name,t:time()});flush();const q=G.life.pets[i];q.ride=null;Object.assign(q,{x:spots.dogBed[0]+(i?.34:-.34),z:spots.dogBed[1],y:0,air:null,food:.5,energy:.4});G.life.set(q,'wiggle',(function*(){yield{k:'pose',p:'yawn',t:2.4};yield{k:'pose',p:'lie',t:5}})(),6);sfx('letter');hearts(i,8)}
export function init(){const S=G.W.scene,add=(g,geo,c,x,y,z)=>{const m=new T.Mesh(geo,L(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m}
 // 바구니 속 아기들
 basket=new T.Group();basket.position.set(spots.basket[0],0,spots.basket[1]);S.add(basket);add(basket,new T.CylinderGeometry(.78,.62,.42,24,1,true),0xc98a52,0,.22,0).material.side=T.DoubleSide;add(basket,new T.CylinderGeometry(.62,.62,.05,24),0xa56b3c,0,.05,0);for(const y of[.12,.26,.42]){const r=add(basket,new T.TorusGeometry(.64+y*.33,.05,8,30),y>.4?0xdba266:0xb9793f,0,y,0);r.rotation.x=PI/2}const h=add(basket,new T.TorusGeometry(.74,.05,8,26,PI),0xdba266,0,.42,0);h.rotation.y=.2;add(basket,new T.SphereGeometry(.68,20,10),0xffd5dc,0,.17,0).scale.y=.25
 // 키재기 기둥: 자란 만큼 표시가 올라간다
 post=new T.Group();post.position.set(spots.post[0],0,spots.post[1]);post.rotation.y=.5;S.add(post);add(post,new T.RoundedBoxGeometry(.42,2.3,.12,3,.05),0xfff4e2,0,1.17,0);add(post,new T.RoundedBoxGeometry(.7,.12,.5,3,.05),0xc98a52,0,.06,0);for(let j=0;j<20;j++)add(post,new T.BoxGeometry(j%5===4?.24:.13,.022,.02),j%5===4?0xff8a70:0xdba266,-.08+(j%5===4?.045:0),.28+j*.1,.062);const st=add(post,new T.OctahedronGeometry(.14),0xffc93c,0,2.42,0);st.scale.z=.5
 notch=[0xff8a70,0x7ba3cc].map((c,i)=>{const m=add(post,new T.ConeGeometry(.075,.16,4),c,i?.27:-.27,.3,.04);m.rotation.z=i?PI/2:-PI/2;return m})
 // 다 자란 아이의 별 목걸이
 collars=G.pets.map((p,i)=>{const g=new T.Group(),c=i?0x7ba3cc:0xff8a70,m=new T.Mesh(new T.TorusGeometry(i?.115:.165,i?.018:.026,8,24),L(c));m.rotation.x=PI/2-.5;g.add(m);const s=new T.Mesh(new T.OctahedronGeometry(i?.042:.06),new T.MeshBasicMaterial({color:0xffcf45}));s.position.set(0,i?-.075:-.10,i?.105:.15);s.scale.z=.6;g.add(s);g.position.set(0,i?.40:.565,i?.185:.27);p.headObj.add(g);g.visible=false;return g});refresh(true);nursery()}
function nursery(){if(kid(0)&&kid(1))return;babies=[0,1].map(i=>{const p=new Pet(i);p.shape(shapeOf(i===1,2));p.root.traverse(o=>o.castShadow=false);basket.add(p.root);p.root.visible=!kid(i);return p})}
let tk=0
export function step(){if(G.t>tk){tk=G.t+2;refresh();if(kid(0)&&kid(1)&&babies.length){babies.forEach(b=>basket.remove(b.root));babies=[]}}}
export function draw(dt){[0,1].forEach(i=>{const p=G.pets[i];if(!cur[i])return;const t=shapeOf(i===1,shown[i]||11),c=cur[i];let d=0;for(const k in t){d+=Math.abs(t[k]-c[k]);c[k]+=(t[k]-c[k])*(1-exp(-dt*1.6))}if(d>.0005)p.shape(c);collars[i].visible=shown[i]>=LAST;notch[i].visible=!!kid(i);notch[i].position.y+=(.28+((shown[i]||1)-1+(kid(i)?min(.98,part(xp(i))):0))*.1-notch[i].position.y)*(1-exp(-dt*2));if(spark[i]>G.t&&Math.random()<dt*14){const q=G.life.pets[i];puff('star','✦',q.x+(Math.random()-.5)*1.2,q.y+Math.random()*1.4*c.s,q.z+(Math.random()-.5),1100)}})
 if(basket.visible)babies.forEach((b,i)=>{const a=i?.30:-.28;b.root.updateMatrixWorld(true);b.update(dt,{pose:Math.sin(G.t*.35+i*2)>.3?'lie':'sleep',t:G.t,speed:0,look:null,happy:.3});b.place(a,.24,.05,i?-.5:.45,(i?1.35:1.3)*.55)})}
export const open=i=>lidOf(shown[i]||LAST)
// ---------- 단계별 사진 ----------
const pics={};export function pic(cat,id,st,pose='sit',px=132){const key=[cat,id,st,pose,px].join();if(pics[key])return pics[key];const R=G.R,s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0xe8c9a8,2.3));const d=new T.DirectionalLight(0xfff2dd,1.9);d.position.set(-2,4,5);s.add(d);const p=pics['p'+cat]??=new Pet(cat);p.kid(id);const q=shapeOf(cat===1,st);p.shape(q);s.add(p.root);p.place(0,0,0,.45,1);p.root.updateMatrixWorld(true);for(let k=0;k<26;k++){p.blink=2;p.update(.09,{pose:st<3?'lie':pose,t:2,speed:0,look:null,happy:0,open:lidOf(st)});p.lookYaw=p.lookPitch=p.gx=p.gy=0}p.place(0,0,0,.45,1);const tall=(cat?.86:1.12)*(st<3?.8:.42+.58*q.l*(.7+.3*q.n)),c=new T.PerspectiveCamera(22,1,.1,20),o=R.getPixelRatio();c.position.set(0,tall*.7,tall*3.5);c.lookAt(0,tall*.5,.02);R.setPixelRatio(1);R.setSize(px,px,false);R.setClearColor(0,0);R.render(s,c);pics[key]=R.domElement.toDataURL();R.setPixelRatio(o);s.remove(p.root);G.resize();return pics[key]}
export {KIDS,STAGES,CARE,LAST,TEMPER}
