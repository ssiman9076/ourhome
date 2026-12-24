// 계절, 날씨, 크리스마스, 선물, 공, 나비, 편지
import * as T from '../vendor/three.js'
import {spots} from './layout.js'
const PI=Math.PI,L=(c,o)=>new T.MeshLambertMaterial({color:c,...o})
export class Deco{
 constructor(w){this.w=w;const S=w.scene
  const n=700,p=new Float32Array(n*3),s=this.sd=new Float32Array(n);for(let i=0;i<n;i++){let x,z;do{x=-26+Math.random()*52;z=-20+Math.random()*42}while(x>-14.6&&x<14.6&&z>-8.8&&z<4.8);p[i*3]=x;p[i*3+1]=Math.random()*16;p[i*3+2]=z;s[i]=Math.random()*6.28}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),q=x.createRadialGradient(16,16,2,16,16,15);q.addColorStop(0,'#fff');q.addColorStop(.6,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,32,32)
  this.pts=new T.Points(g,new T.PointsMaterial({size:.22,map:new T.CanvasTexture(c),transparent:true,depthWrite:false,color:0xffffff}));this.pts.frustumCulled=false;this.pts.visible=false;S.add(this.pts)
  // 공
  const bc=document.createElement('canvas');bc.width=64;bc.height=32;const b=bc.getContext('2d');['#ff8f7a','#fff3dc','#7cc9b4','#fff3dc','#ffd166','#fff3dc'].forEach((k,i)=>{b.fillStyle=k;b.fillRect(i*10.7,0,11,32)});const bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;this.ball=new T.Mesh(new T.SphereGeometry(.24,24,16),new T.MeshLambertMaterial({map:bt}));this.ball.castShadow=true;S.add(this.ball)
  // 나비
  this.fly=new T.Group();const wg=new T.CircleGeometry(.15,10);wg.scale(1,.75,1);wg.translate(.14,0,0);wg.rotateX(-PI/2);const wm=new T.MeshBasicMaterial({color:0xffd45e,side:T.DoubleSide});this.w1=new T.Mesh(wg,wm);this.w2=new T.Mesh(wg,wm);this.fly.add(this.w1,this.w2);S.add(this.fly)
  // 편지
  this.mail=new T.Group();const e=new T.Mesh(new T.BoxGeometry(.34,.22,.02),L(0xfff6e4)),h=new T.Mesh(new T.CircleGeometry(.04,14),L(0xe0604f));h.position.z=.012;const h2=h.clone();h2.position.z=-.012;h2.rotation.y=PI;this.mail.add(e,h,h2);this.mail.visible=false
  // 선물
  this.gifts=[0,1].map(i=>{const G=new T.Group();G.position.set(i?2.9:-2.6,.04,-3.9);S.add(G);return G});this.gv=[null,null]
  this.lamp=[[2.4,3.1,-5.6],[11,3,-4.4],[-9.5,3.2,-4]].map(a=>{const l=new T.PointLight(0xffb36b,0,15,1.4);l.position.set(...a);S.add(l);return l});this.hats=[]}
 setGift(i,v){if(this.gv[i]===v)return;this.gv[i]=v;const G=this.gifts[i];G.clear();if(!v)return;const a=(geo,c,p,s=[1,1,1],r)=>{const m=new T.Mesh(geo,L(c));m.position.set(...p);m.scale.set(...s);if(r)m.rotation.set(...r);m.castShadow=m.receiveShadow=true;G.add(m)},sp=new T.SphereGeometry(1,16,12)
  if(v.includes('쿠션')){a(new T.RoundedBoxGeometry(1,.3,1,3,.14),0xe98b6f,[0,.16,0],[1,1,1],[0,.4,0]);a(new T.RoundedBoxGeometry(.5,.31,.5,3,.1),0xffe9c9,[0,.165,0],[1,1,1],[0,.4,0])}
  else if(v.includes('토끼')){a(sp,0xfff0e4,[0,.27,0],[.26,.27,.22]);a(sp,0xfff0e4,[0,.66,.03],[.23,.21,.21]);for(const s of[-1,1]){a(sp,0xfff0e4,[s*.10,.98,0],[.06,.2,.045],[0,0,-s*.15]);a(sp,0xffb8b0,[s*.10,.98,.03],[.03,.14,.03],[0,0,-s*.15]);a(sp,0xfff0e4,[s*.2,.12,.18],[.1,.09,.16]);a(sp,0x3b2a26,[s*.085,.69,.225],[.024,.03,.015])}a(sp,0xe88b86,[0,.63,.24],[.028,.02,.015])}
  else{a(new T.RoundedBoxGeometry(1.3,.1,1.05,3,.05),0xffd56b,[0,.06,0],[1,1,1],[0,.3,0]);a(new T.RoundedBoxGeometry(1.0,.1,.7,3,.05),0xffe08f,[.1,.14,-.05],[1,1,1],[0,.15,0])}}
 xmas(){if(this.x)return;this.x=1;const S=this.w.scene,G=new T.Group();G.position.set(-5.05,0,-1.65);const gr=[0x4f9f63,0x5bad6e,0x68ba79];[[1.05,1.5,1.0],[.86,1.35,1.75],[.62,1.15,2.45]].forEach(([r,h,y],i)=>{const m=new T.Mesh(new T.ConeGeometry(r,h,14),L(gr[i]));m.position.y=y;m.castShadow=m.receiveShadow=true;G.add(m)});const pot=new T.Mesh(new T.CylinderGeometry(.42,.34,.5,16),L(0xd98a63));pot.position.y=.25;G.add(pot)
  const star=new T.Mesh(new T.OctahedronGeometry(.2),new T.MeshBasicMaterial({color:0xffe27a}));star.position.y=3.15;G.add(star);const col=[0xff6f61,0xffd166,0x7ad3ff,0xffa8d5,0xfff3c4],bulbs=[],bg=new T.SphereGeometry(1,8,6);const N=44,I=this.bulb=new T.InstancedMesh(bg,new T.MeshBasicMaterial({color:0xffffff}),N),m=new T.Matrix4();for(let i=0;i<N;i++){const q=i/N,y=.55+q*2.3,r=(1.08-q*.92)*(1-((y*1.37)%1)*.12),a=i*1.9;m.makeScale(.065,.065,.065).setPosition(Math.sin(a)*r,y,Math.cos(a)*r);I.setMatrixAt(i,m);I.setColorAt(i,new T.Color(col[i%5]))}G.add(I);S.add(G)
  for(const [k,z,y] of[['N',-7.85,3.7],['S',4.62,3.6]]){const w=this.w.walls.find(o=>o.k===k);if(!w)continue;const n=54,J=new T.InstancedMesh(bg,new T.MeshBasicMaterial({color:0xffffff}),n);for(let i=0;i<n;i++){const u=i/(n-1),x=-13.4+26.8*u,sg=Math.abs(Math.sin(u*PI*6))*.42;m.makeScale(.085,.11,.085).setPosition(x,y-sg,z);J.setMatrixAt(i,m);J.setColorAt(i,new T.Color(col[i%5]))}J.frustumCulled=false;w.deco.add(J);this['s'+k]=J}
  this.col=col.map(c=>new T.Color(c))}
 hat(par,y,z,s){const G=new T.Group(),a=(g,c,p,r)=>{const m=new T.Mesh(g,L(c));m.position.set(...p);if(r)m.rotation.set(...r);m.castShadow=true;G.add(m)};a(new T.ConeGeometry(.30,.55,16),0xd9493f,[0,.27,0],[0,0,-.18]);a(new T.TorusGeometry(.28,.075,8,20),0xfffaf0,[0,.03,0],[PI/2,0,0]);a(new T.SphereGeometry(.085,12,8),0xfffaf0,[.07,.57,0]);G.position.set(0,y,z);G.scale.setScalar(s);G.rotation.x=-.12;par.add(G);this.hats.push(G)}
 update(dt,t,sn,night,life,f){
  const P=this.pts,k=sn.fall;P.visible=!!k&&k!=='firefly'||k==='firefly';if(k){const a=P.geometry.attributes.position,p=a.array,v={snow:1.1,petal:.8,leaf:.9,firefly:0}[k],w={snow:.35,petal:.7,leaf:.8,firefly:.25}[k],N=k==='snow'?700:k==='firefly'?70:130;P.geometry.setDrawRange(0,N);if(this.k!==k){this.k=k;P.material.color.set({snow:0xffffff,petal:0xffc3d4,leaf:0xf0a04b,firefly:0xe8ff8a}[k]);P.material.size={snow:.2,petal:.2,leaf:.24,firefly:.17}[k]}for(let i=0;i<N;i++){const s=this.sd[i];p[i*3]+=Math.sin(t*.9+s)*w*dt;if(v){p[i*3+1]-=v*(.7+.3*Math.sin(s*3))*dt;if(p[i*3+1]<0)p[i*3+1]=14}else p[i*3+1]=1.2+Math.sin(t*.7+s*4)*.8}a.needsUpdate=true}
  if(this.sw!==sn.snow){this.sw=sn.snow;const g=this.w.grass,c=new T.Color(0xffffff);g.m0??=g.map;g.map=sn.snow?null:g.m0;g.needsUpdate=true;g.color.set(sn.snow?0xdfe8f4:0xffffff);this.w.leaves.forEach(m=>{m.c0??=m.color.clone();m.color.copy(m.c0).lerp(c,sn.snow*.55)})}
  if(sn.lights){this.xmas();const i=(t*3|0);if(i!==this.li){this.li=i;for(const o of[this.bulb,this.sN,this.sS])if(o){for(let j=0;j<o.count;j++)o.setColorAt(j,(this.tc??=new T.Color()).copy(this.col[j%5]).multiplyScalar((j+i)%3?1:.45));o.instanceColor.needsUpdate=true}}}
  this.hats.forEach(h=>h.visible=sn.hats||sn.party);this.lamp.forEach(l=>l.intensity=26*night)
  // 나비: 봄부터 가을 낮
  const on=!sn.winter&&night<.3;this.fly.visible=on;if(on){const x=-3+8*Math.sin(t*.21)+2*Math.sin(t*.83),z=10.5+3.6*Math.sin(t*.33+1),y=1.3+.4*Math.sin(t*1.7);this.fly.rotation.y=Math.atan2(x-this.fly.position.x,z-this.fly.position.z);this.fly.position.set(x,y,z);const a=.9*Math.sin(t*16);this.w1.rotation.z=a;this.w2.rotation.set(0,PI,-a);life.fly=[x,z]}else life.fly=null}
}
