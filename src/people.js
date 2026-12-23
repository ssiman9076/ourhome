// 우리 두 사람. 정해진 하루를 살고, 접속하면 소파에 앉아 있다. 머리와 옷은 설정에서 바꾼다.
import M from './people-meta.js'
import {furMaterial,skinMaterial,light} from './fur.js'
import {at,rooms,inside} from './rooms.js'
const T=window.THREE,{sin,cos,max,min,abs,exp,floor,PI,atan2,hypot}=Math,clamp=(x,a,b)=>max(a,min(b,x))
export const LOOK=[{style:'short',hair:'#2e2019',top:'#f3e8d6',bottom:'#4b4a52',skin:'#ffdcc2'},{style:'long',hair:'#3d271c',top:'#75895a',bottom:'#efe2c8',skin:'#ffdfc8'}]
export const HAIRS=['#1f1a1a','#2e2019','#4a2e1f','#7a4a2c','#b07a45','#8c4a3c'],TOPS=['#f3e8d6','#75895a','#d98c83','#5d7791','#d9a84e','#3e3a40','#b9a6cf','#a83c36'],BOTTOMS=['#4b4a52','#efe2c8','#6b4f3c','#3f5672','#8f8577'],SKINS=['#ffe4d2','#ffdcc2','#f3c39d','#cf9468']
let bin;export const setPeople=b=>{bin=b}
const eyeMat=()=>new T.ShaderMaterial({uniforms:{gaze:{value:new T.Vector2()},key:light.key,sky:light.sky},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;uniform vec2 gaze;uniform vec3 key,sky;float s(vec2 c,float r){return smoothstep(r,r*.7,length((p.xy-c)*vec2(1.,.82)));}void main(){vec2 q=p.xy-gaze*.25;float d=length(q*vec2(1.05,.92));vec3 c=mix(vec3(.10,.035,.015),vec3(.42,.19,.075),smoothstep(.25,-.75,q.y));c=mix(c,vec3(.018,.008,.007),smoothstep(.50,.40,d));c=mix(c,vec3(.03,.012,.01),smoothstep(.76,.90,length(p.xy)));c*=sky+key*.7;c+=s(vec2(-.30,.36),.27)+s(vec2(.30,-.36),.13)*.7;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`})
const lin=h=>{const c=parseInt(h.slice(1),16);return[c>>16&255,c>>8&255,c&255].map(x=>x/255)}
class Part{constructor(n){const get=(k,C)=>new C(bin,M[n+'_'+k][0],M[n+'_'+k][1]),g=this.g=new T.InstancedBufferGeometry(),A=(k,a,s,z)=>g.setAttribute(k,new T.BufferAttribute(a,s,z));A('position',get('pos',Uint16Array),3,true);A('normal',get('nrm',Int8Array),3,true);A('comb',get('comb',Int8Array),3,true);A('len',get('len',Uint8Array),1,true);this.reg=get('reg',Uint8Array);this.ao=get('ao',Uint8Array);this.bl=get('bl',Uint8Array);const N=this.reg.length;this.col=new T.BufferAttribute(new Uint8Array(N*3),3,true);g.setAttribute('col',this.col);A('si',new Uint8Array(N*4),4,false);const w=new Uint8Array(N*4);for(let i=0;i<N;i++)w[i*4]=255;A('sw',w,4,true);g.setIndex(new T.BufferAttribute(get('idx',Uint16Array),1));const S=6,s=new Float32Array(S);for(let i=0;i<S;i++)s[i]=i;g.setAttribute('shell',new T.InstancedBufferAttribute(s,1));g.instanceCount=S;g._maxInstanceCount=S
  this.bones=new Float32Array(16*(n==='free'?5:1));for(let i=0;i<this.bones.length/16;i++)new T.Matrix4().toArray(this.bones,i*16);if(n==='free'){const p=get('pos',Uint16Array),si=g.attributes.si.array,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};for(let i=0;i<N;i++){const x=p[i*3]/65535*2.4-1.2,y=p[i*3+1]/65535*2.4-1.2,r=this.reg[i],L=x>0;let b=0,k=0;if(r===3||r===4){b=L?3:4;k=sm(.29,.19,y)}else if(y<.54){b=L?1:2;k=sm(.105,.150,abs(x))}si[i*4+1]=b;w[i*4]=255*(1-k);w[i*4+1]=255-w[i*4]}}
  const m=furMaterial(this.bones,{freq:n==='short'||n==='long'?9:11,sheen:n==="short"||n==="long"?.09:0});m.uniforms.shells.value=S;m.uniforms.droop.value.set(0,-.3,0);this.mesh=new T.Mesh(g,m);this.mesh.frustumCulled=false}
 paint(P){for(let i=0;i<this.reg.length;i++){const c=P[this.reg[i]],a=this.ao[i]/255,b=this.bl[i]/255*.55;for(let k=0;k<3;k++){const sk=this.reg[i]===0,v=c[k]**2.2*(sk?[1.46,1.09,1.30][k]*(.75+.25*a):a**1.6),x=v*(1-b)+[.95,.36,.30][k]*b;this.col.array[i*3+k]=255*Math.sqrt(clamp(x,0,1))}}this.col.needsUpdate=true}}
export class Person{
 constructor(i){this.i=i;this.root=new T.Group();this.root.visible=false;this.hg=new T.Group();this.root.add(this.hg);this.parts={};this.t=i*3.3;this.blink=2;this.ry=this.rx=0;this.scale=1.22
  const mk=(geo,mat,p,s,r,o=this.hg)=>{const m=new T.Mesh(geo,mat);m.position.set(...p);m.scale.set(...s);if(r)m.rotation.set(...r);o.add(m);return m},sph=new T.SphereGeometry(1,24,18)
  this.eyes=[1,-1].map(s=>mk(sph,eyeMat(),[s*.068,.176,.151],[.0350,.0440,.017],[-.05,s*.36,0]));this.lashM=skinMaterial({color:0x2a1712});this.lash=[1,-1].map(s=>mk(new T.TorusGeometry(.0345,.0036,6,16,PI*.9),this.lashM,[s*.069,.186,.1615],[1,.95,1],[-.05,s*.36,.16-s*.06]))
  this.closed=[1,-1].map(s=>mk(new T.TorusGeometry(.027,.0040,6,16,PI*.8),this.lashM,[s*.069,.182,.163],[1,.62,1],[-.05,s*.36,PI+.3]));this.browM=skinMaterial({color:0x3d271c});this.brow=[1,-1].map(s=>mk(new T.TorusGeometry(.034,.0042,6,14,PI*.55),this.browM,[s*.070,.216,.156],[1,.8,1],[-.12,s*.36,PI*.225-s*.13]))
  mk(new T.TorusGeometry(.021,.0034,6,16,PI*.72),skinMaterial({color:0xa14a40}),[0,.132,.1665],[1,.8,1],[.1,0,PI+PI*.14])
this.book=new T.Group();const cvr=skinMaterial({color:i?0xa5563f:0x4f6b7d}),pg=skinMaterial({color:0xfff6e4});for(const s of[1,-1]){const q=new T.Group();q.rotation.y=s*.42;mk(new T.BoxGeometry(.115,.150,.010),cvr,[s*.057,0,0],[1,1,1],null,q);mk(new T.BoxGeometry(.105,.140,.012),pg,[s*.054,0,-.009],[1,1,1],null,q);this.book.add(q)}this.book.position.set(0,.215,.258);this.book.rotation.x=-.62;this.root.add(this.book)
  this.mug=new T.Group();mk(new T.CylinderGeometry(.044,.038,.082,22),skinMaterial({color:i?0xe3a58f:0xfdf6e8,gloss:.7}),[0,0,0],[1,1,1],null,this.mug);mk(new T.CylinderGeometry(.038,.038,.004,20),skinMaterial({color:0x8a4a20,gloss:.6}),[0,.0405,0],[1,1,1],null,this.mug);this.mug.scale.setScalar(1.22);this.mug.position.set(0,.43,.215);this.root.add(this.mug);this.setLook(LOOK[i])}
 part(n){if(!this.parts[n]){const p=this.parts[n]=new Part(n);p.paint(this.pal);(n==='short'||n==='long'?this.hg:this.root).add(p.mesh)}return this.parts[n]}
 setLook(L){const j=JSON.stringify(L);if(j===this.lj)return;this.lj=j;this.look=L;this.pal=[L.skin,L.hair,L.top,L.bottom,'#fbf3e6',L.skin,'#fff'].map(lin);const b=lin(L.hair);this.browM.uniforms.color.value.setRGB(b[0]**2.2,b[1]**2.2,b[2]**2.2);for(const k in this.parts)this.parts[k].paint(this.pal)}
 // 걷기와 쓰다듬기: 어깨와 엉덩이를 축으로 팔다리를 돌린다
 limbs(dt,pl){const B=this.parts.free.bones,P=[[.112,.50,0],[-.112,.50,0],[.066,.25,0],[-.066,.25,0]],s=sin(pl.phase||0)*(pl.walk||0),st=pl.stroke||0,A=[-.45*s,.45*s-st*(pl.low?.95:1.35)-st*.20*sin(this.t*5),.62*s,-.62*s];A.forEach((a,j)=>{const c=cos(a),n=sin(a),[x,y]=P[j],k=(j+1)*16;B.set([1,0,0,0,0,c,n,0,0,-n,c,0,0,y-c*y,-n*y,1],k)})}
 // place: {room,x,y,z,pose:'sit'|'stand'|'bed',yaw}
 update(dt,pl,room,looks,night){this.t+=dt;this.pose=pl?.pose;const v=!!pl&&pl.room===room;this.root.visible=v;if(!v)return;const t=this.t,bed=pl.pose==='bed'
  this.part(this.look.style);if(!bed)this.part(pl.pose);for(const k in this.parts){const p=this.parts[k].mesh;p.visible=k===this.look.style||k===pl.pose}this.book.visible=pl.pose==='sit';this.mug.visible=pl.pose==='stand';if(pl.pose==='free')this.limbs(dt,pl);const cl4=bed?CLIP:NOCLIP;for(const k in this.parts)this.parts[k].mesh.material.uniforms.clip.value=cl4
  const br=sin(t*(bed?1.3:1.9)+this.i),hy=pl.pose==='sit'?.345:bed?0:.565+(pl.bob||0);this.root.position.set(pl.x,pl.y,pl.z);this.root.rotation.set(pl.lean||0,pl.yaw,0,'YXZ');this.root.scale.setScalar(bed?1.02:this.scale)
  if(!bed){const b=this.parts[pl.pose].mesh;b.scale.set(1+.006*br,1+.008*br,1+.012*br);b.rotation.z=.008*sin(t*.6);b.position.y=pl.bob||0}
  // 아이들이 가까이 오면 그쪽을 본다
  let ty=.12*sin(t*.31+this.i*2),tx=pl.pose==='sit'?.30:.10;const seq=(t*.11+this.i*.37)%1;if(looks&&seq>.38){const h=new T.Vector3();this.root.worldToLocal(h.copy(looks));h.y-=hy+.2;ty=clamp(atan2(h.x,h.z),-1,1);tx=clamp(-atan2(h.y,hypot(h.x,h.z)),-.3,.5)}else if(seq>.30&&!bed){ty=0;tx=.02}
  if(bed){ty=this.i?-.45:.45;tx=0}this.ry+=(ty-this.ry)*(1-exp(-dt*2.6));this.rx+=(tx-this.rx)*(1-exp(-dt*2.6))
  this.hg.position.set(0,hy+.004*br,bed?.0:.012);bed?this.hg.rotation.set(-.42,this.ry*.5,this.ry*.5):this.hg.rotation.set(this.rx,this.ry,.05*sin(t*.43+this.i)+this.ry*.08)
  this.blink-=dt;let b=1;if(this.blink<.14)b=abs(this.blink-.07)/.07;if(this.blink<0)this.blink=1.8+Math.random()*3.8;const cl=bed||b<.25;this.eyes.forEach(e=>{e.visible=!cl;e.scale.y=.0440*max(.2,b)*(pl.pose==='sit'&&seq<.30?.72:1)});this.lash.forEach(e=>e.visible=!cl);this.closed.forEach(e=>e.visible=cl)}
}
// 이불 그림의 윗선 아래는 잘라서 이불 속에 누운 것처럼 보이게 한다
const NOCLIP=new T.Vector4(0,0,0,1),CLIP=(()=>{const h=rooms.bed.cam.h,a=at('bed',.47,.171),b=at('bed',.90,.206),A=new T.Vector3(a[0],-h,a[1]),B=new T.Vector3(b[0],-h,b[1]),n=A.cross(B).normalize();if(n.y<0)n.negate();return new T.Vector4(n.x,n.y,n.z,-n.y*h)})()
const S={sofa:[0,1].map(i=>{const p=at('home',i?.775:.335,.206,.27);return{room:'home',x:p[0],y:.27,z:p[1]-.05,pose:'sit',yaw:i?-.22:.22}}),
 kitchen:[0,1].map(i=>{const p=at('food',i?.80:.60,i?.40:.435);return{room:'food',x:p[0],y:0,z:p[1],pose:'stand',yaw:i?-.35:.25}}),
 yard:[0,1].map(i=>{const p=at('play',i?.405:.135,.205,.36);return{room:'play',x:p[0],y:.36,z:p[1],pose:'sit',yaw:i?-.55:.55}}),
 bed:[0,1].map(i=>{const p=at('bed',i?.805:.615,i?.200:.176,.40);return{room:'bed',x:p[0],y:.40,z:p[1],pose:'bed',yaw:-.10}})}
// 자리에서 일어나 걸어가고, 아이들을 쓰다듬고, 다시 자리로 돌아온다
export class Walker{
 constructor(i){this.i=i;this.p=null;this.job=null;this.path=[];this.ph=0}
 snap(w){this.p=w?{...w}:null;this.seat=w;this.path=[];this.job=null;this.mode='at'}
 front(w){const q=inside(w.room,w.x,w.z+(w.pose==='stand'?0:.75));return w.pose==='stand'?[w.x,w.z]:q}
 route(room,x,z){const q=[];let r=this.p.room;while(r!==room){const n=r==='home'?room:'home',a=rooms[r].exits[n],b=rooms[n].exits[r];q.push({x:a[0],z:a[1],exit:1},{door:n,x:b[0],z:b[1]});r=n}q.push({x,z});return q}
 pet(k){this.want={k,t:0}}
 // w: 원래 있어야 할 자리, pets: [{room,x,y,z}], ms: 현재 시각
 // 앉고 일어설 때 위치가 튀지 않도록 차이를 서서히 없앤다
 update(dt,w,ms,pets,lying){const p=this.think(dt,w,ms,pets,lying),l=this.last,o=this.o??={x:0,y:0,z:0};if(!p){this.last=null;o.x=o.y=o.z=0;return null}
  if(l&&l.room===p.room){if(hypot(l.x-p.x,l.z-p.z)+abs(l.y-p.y)>.10){o.x+=l.x-p.x;o.y+=l.y-p.y;o.z+=l.z-p.z}}else o.x=o.y=o.z=0;const k=exp(-dt*4.5);o.x*=k;o.y*=k;o.z*=k;this.last={room:p.room,x:p.x,y:p.y,z:p.z};return{...p,x:p.x+o.x,y:p.y+o.y,z:p.z+o.z}}
 think(dt,w,ms,pets,lying){
  const id=w?w.room+w.pose+w.x:'';if(this.ms==null||abs(ms-this.ms)>6e4){this.snap(w);this.id=id;this.last=null}this.ms=ms;const same=this.id===id;this.id=id
  if(!this.p){if(!w)return null;const e=rooms.home.exits.play;this.p={room:'home',x:e[0],y:0,z:e[1],yaw:1.5,pose:'free'};this.mode='walk';this.leave=false;this.go(w)}
  else if(!same&&this.mode!=='pet'){if(this.mode==='at')this.stand();w?this.go(w):this.out()}
  const P=this.p
  // 스스로 일어나 바닥에서 쉬는 아이를 쓰다듬으러 간다
  const slot=floor(ms/5e4);if(this.mode==='at'&&P.pose==='sit'&&slot!==this.slot){const k=h(slot*3+this.i)<.5?0:1;if(this.slot!=null&&h(slot*7+this.i*31)<.34&&lying[k]&&pets[k]?.room===P.room&&pets[k].y<.01)this.pet(k);this.slot=slot}
  if(this.want){const k=this.want.k,q=pets[k];this.want.t+=dt;if(P.pose==='bed'||!q||this.want.t>1.5)this.want=null;else if(q.y<.01&&this.mode==='at'){this.stand();this.job={k,t:0,s:0};this.mode='pet';this.want=null}else if(q.y<.01&&this.mode==='walk'){this.job={k,t:0,s:0};this.mode='pet';this.want=null}}
  let speed=.82
  if(this.mode==='pet'){const J=this.job,q=pets[J.k];J.t+=dt;if(!q||J.t>16||J.s>5||q.y>.01){this.job=null;P.stroke=0;P.lean=0;this.mode='walk';w?this.go(w):this.out()}
   else{speed=1.6;const R=J.k?.60:.72,o=pets[1-J.k];
    // 화면에 얼굴이 보이도록 아이의 비스듬한 뒤쪽 옆에 선다. 벽이나 친구가 있는 쪽은 피한다
    if(J.side==null||J.room!==q.room){J.room=q.room;const cost=d=>{const x=q.x+d*R,z=q.z-.26,e=inside(q.room,x,z);return hypot(e[0]-x,e[1]-z)*4+(o&&o.room===q.room&&hypot(o.x-x,o.z-z)<.75?2:0)+(P.room===q.room&&(P.x-q.x)*d<0?.6:0)};J.side=cost(-1)<=cost(1)?-1:1}
    const tx=q.x+J.side*R,tz=q.z-.26;this.path=this.route(q.room,tx,tz);
    const near=P.room===q.room&&hypot(P.x-tx,P.z-tz)<.14;J.on=near||J.on&&P.room===q.room&&hypot(P.x-tx,P.z-tz)<.35
    if(J.on){J.s+=dt;this.path=[];this.face(atan2(q.x-P.x,q.z+.12-P.z),dt,6);P.stroke=min(1,(P.stroke||0)+dt*2.5);P.lean=.10*P.stroke;P.low=J.k===1}else P.stroke=max(0,(P.stroke||0)-dt*3)}}
  // 걷기
  let v=0;const n=this.path[0]
  if(n&&this.mode!=='sitting'){P.pose='free';P.y=0;if(n.door){P.room=n.door;P.x=n.x;P.z=n.z;this.path.shift();if(!this.path.length&&this.leave){this.p=null;return null}}
   else{let dx=n.x-P.x,dz=n.z-P.z,d=hypot(dx,dz);if(d<.07||n.exit&&d<.3){this.path.shift();if(!this.path.length&&this.leave){this.p=null;this.leave=false;return null}}else{
     // 아이들은 피해서 걷는다
     pets.forEach((q,k)=>{if(!q||q.room!==P.room||q.y>.01||this.job?.k===k&&hypot(q.x-n.x,q.z-n.z)+.05>hypot(P.x-n.x,P.z-n.z))return;const ax=q.x-P.x,az=q.z-P.z,D=hypot(ax,az)||.01,al=(ax*dx+az*dz)/d;if(al>0&&D<.95){const c=ax*dz-az*dx>0?-1:1,f=(.95-D)*1.6,ox=dz/d*c*f*d,oz=-dx/d*c*f*d;dx+=ox;dz+=oz}});d=hypot(dx,dz)
     const y=atan2(dx,dz),off=this.face(y,dt,7);v=speed*clamp(1.15-abs(off),.15,1);P.x+=sin(P.yaw)*v*dt;P.z+=cos(P.yaw)*v*dt}}}
  else if(this.mode==='walk'){this.mode='sitting';this.st=0}
  if(this.mode==='sitting'){const s=this.seat;if(!s||s.room!==P.room){this.snap(w);return this.p}this.st+=dt;this.face(s.yaw,dt,8);const k=clamp(this.st/.55,0,1),e=k*k*(3-2*k);this.f0??={x:P.x,z:P.z};P.x=this.f0.x+(s.x-this.f0.x)*e;P.z=this.f0.z+(s.z-this.f0.z)*e;P.y=s.pose==='sit'?s.y*sin(min(1,k*1.3)*PI/2)*.75:0;if(k>=1&&(s.pose!=='stand'||this.st>.7)){this.p={...s};this.f0=null;this.mode='at'}}
  if(this.p){this.w=(this.w||0)+((v>.05?1:0)-(this.w||0))*(1-exp(-dt*9));this.ph+=dt*v*7.2;const Q=this.p;if(Q.pose==='free'){Q.walk=this.w;Q.phase=this.ph;Q.bob=.012*this.w*abs(cos(this.ph))}}
  return this.p}
 stand(){const s=this.seat,q=s?this.front(s):[this.p.x,this.p.z];this.p={room:this.p.room,x:this.p.x,y:0,z:this.p.z,yaw:this.p.yaw,pose:'free'};this.p.x+=(q[0]-this.p.x)*.55;this.p.z+=(q[1]-this.p.z)*.55;this.f0=null}
 go(w){this.seat=w;this.leave=false;const q=this.front(w);this.path=this.route(w.room,q[0],q[1]);this.mode='walk';this.f0=null}
 out(){this.leave=true;this.seat=null;const e=rooms.home.exits.play;this.path=this.route('home',e[0],e[1]);this.path[this.path.length-1].exit=1;this.mode='walk'}
 face(y,dt,k){let d=y-this.p.yaw;d=atan2(sin(d),cos(d));this.p.yaw+=d*(1-exp(-dt*k));return d}
}
const h=n=>{let x=Math.imul(n^0x5bd1e995,2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;return((x^x>>>13)>>>0)/4294967296}
// 두 사람의 하루. 같은 시각이면 두 휴대폰에서 같은 자리에 있다. here: 지금 접속 중인지
export function whereabouts(i,ms,here,slept){const d=new Date(ms+9*36e5),H=d.getUTCHours()+d.getUTCMinutes()/60,day=floor((ms+9*36e5)/864e5),wd=d.getUTCDay(),off=wd===0||wd===6||(d.getUTCMonth()===11&&d.getUTCDate()===25),r=h(day*7+i),slot=h(day*97+floor(H*1.5)*5+i)
 if(slept)return S.bed[i];if(here)return S.sofa[i];if(H<7+r*.8||H>=23.4+r*.5)return S.bed[i];if(H<8.6+r*.4)return i===day%2?S.kitchen[i]:S.sofa[i]
 if(!off&&H<18.3+r)return null // 평일 낮에는 둘 다 바깥에 있다
 if(H>11&&H<17&&slot>.55)return S.yard[i];if(H>=18&&H<19.8&&slot>.35||slot>.80)return S.kitchen[i];return S.sofa[i]}
