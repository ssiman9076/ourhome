// 뼈대와 자세. 시뮬레이션이 정한 상태(pose/속도/시선)를 받아 몸 전체를 움직인다.
import meta from './pets-meta.js'
import * as T from '../vendor/three.js'
import {KIDS,shapeOf} from './grow.js'
const {sin,cos,abs,max,min,PI,exp,floor,sqrt,atan2,hypot}=Math
const clamp=(x,a,b)=>max(a,min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const ease=(a,b,k,dt)=>b+(a-b)*exp(-k*dt)
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
const rx=a=>new T.Quaternion().setFromAxisAngle(X,a),ry=a=>new T.Quaternion().setFromAxisAngle(Y,a),rz=a=>new T.Quaternion().setFromAxisAngle(Z,a)
const FEET=['FL','FR','HL','HR']
// 기본 자세 값. 거리 단위는 강아지 키 = 1, 고양이는 scale로 줄어든다. pitch는 + 가 가슴을 드는 쪽.
const base={hy:0,hz:0,pitch:0,chest:0,bend:0,roll:0,lift:0,neck:0,head:0,hyaw:0,hroll:0,tail:0,curl:0,tside:0,wag:.1,wagf:3,ear:0,lid:1,low:1,mouth:0,tongue:0,
 FLx:0,FLy:0,FLz:0,FRx:0,FRy:0,FRz:0,HLx:0,HLy:0,HLz:0,HRx:0,HRy:0,HRz:0,look:1,breath:1,shake:0}
const K=Object.keys(base)
// t: 자세를 시작한 뒤 지난 시간(초), c: 고양이인지
const poses={
 stand:(t,c)=>({}),
 alert:(t,c)=>({neck:.12,ear:.25,tail:.15}),
 sit:(t,c)=>c?({hy:-.215,hz:.05,pitch:.80,chest:-.30,neck:-.22,FLz:-.05,FRz:-.05,FLx:-.02,FRx:.02,HLz:.17,HRz:.17,HLx:.03,HRx:-.03,tail:-1.1,curl:-.18,tside:.9,wag:.05,wagf:1.2})
  :({hy:-.215,hz:.05,pitch:.70,chest:-.26,neck:-.16,FLz:-.05,FRz:-.05,HLz:.19,HRz:.19,HLx:.055,HRx:-.055,tail:-.9,curl:-.1}),
 lie:(t,c)=>({hy:-.245,hz:.0,pitch:.02,neck:.06,FLz:.15,FRz:.15,FLx:.01,FRx:-.01,HLz:.15,HRz:.15,HLx:.075,HRx:-.075,tail:-1.0,curl:-.14,tside:c?.8:.3,wag:.05,wagf:1.4}),
 loaf:(t,c)=>({hy:-.225,pitch:.05,neck:-.02,FLz:.02,FRz:.02,FLx:-.03,FRx:.03,HLz:.14,HRz:.14,HLx:.05,HRx:-.05,tail:-1.05,curl:-.22,tside:1,wag:.03,wagf:.8,lid:c?.86:.62}),
 sleep:(t,c)=>({hy:-.265,pitch:-.03,chest:-.06,bend:c?.62:.34,neck:c?-.42:-.46,head:c?-.20:.08,hyaw:c?.62:.30,hroll:c?.34:.16,FLz:.17,FRz:.17,FLx:-.02,FRx:.02,HLz:.17,HRz:.17,HLx:.06,HRx:-.05,tail:-1.15,curl:-.22,tside:c?1.3:.9,wag:0,ear:-.15,lid:0,low:0,look:0,breath:1.9}),
 side:(t,c)=>({roll:1.22,lift:c?.035:.045,neck:-.12,hyaw:0,hroll:.22,FLz:.13,FRz:.06,FLy:.03,HLz:.12,HRz:.03,FRy:.05,HRy:.05,FLx:-.02,HLx:-.02,tail:-.8,curl:-.05,wag:.02,wagf:1,lid:0,low:0,look:0,breath:1.9,ear:-.1}),
 belly:(t,c)=>({roll:2.6+.26*sin(t*2.3),lift:c?.09:.12,neck:-.62,head:-.38,FLy:.10+.03*sin(t*5),FRy:.10+.03*sin(t*5+2),FLz:.08,FRz:.08,HLy:.09+.03*sin(t*4),HRy:.09,HLx:.05,HRx:-.05,HLz:.04,HRz:.04,tail:-.8,wag:.4,wagf:9,mouth:c?0:.7,lid:.8,look:.35}),
 bow:(t,c)=>({hy:.02,hz:-.05,pitch:-.62,chest:.34,neck:.48,FLz:.17,FRz:.17,FLx:.03,FRx:-.03,tail:.25,wag:.7,wagf:13,ear:.2,mouth:c?0:.8}),
 stretch:(t,c)=>{let a=sm(t/.7)*sm((3.4-t)/.6),b=sm((t-3)/.6)*sm((5.2-t)/.5);return{hy:.03*a-.05*b,hz:-.09*a+.10*b,pitch:-.66*a+.22*b,chest:.30*a,neck:.30*a+.25*b,head:.2*a,FLz:.20*a,FRz:.20*a,HLz:-.17*b,tail:.5*a-.4*b,lid:1-.95*a,low:1-.9*a,mouth:.75*sm((t-.8)/.5)*sm((2.8-t)/.5),wag:.05,look:1-a}},
 yawn:(t,c)=>{let a=sm(t/.6)*sm((2.4-t)/.6);return{neck:.30*a,head:.12*a,mouth:1.15*a,lid:1-a,low:1-a,ear:-.4*a,look:1-a,tongue:.4*a}},
 shake:(t,c)=>{let a=sm(t/.15)*sm((1.5-t)/.6);return{shake:a,lid:1-.7*a,look:1-a,ear:.2*a}},
 eat:(t,c)=>({pitch:c?-.30:-.20,hy:c?-.04:0,neck:c?-1.12:-.98,head:-.10+.07*sin(t*9),mouth:.22+.22*sin(t*9),lid:.72,low:.8,tail:.0,wag:c?.05:.35,wagf:7,look:0}),
 drink:(t,c)=>({pitch:c?-.30:-.20,hy:c?-.04:0,neck:c?-1.12:-.98,head:-.08+.04*sin(t*17),mouth:.25,tongue:.5+.5*sin(t*17),lid:.65,low:.8,wag:.12,look:0}),
 sniff:(t,c)=>({pitch:-.15,neck:-.80+.07*sin(t*2.1),head:-.04+.045*sin(t*13),hyaw:.35*sin(t*1.3),tail:.2,wag:.35,wagf:6,lid:.85,look:.1,ear:.1}),
 sniffup:(t,c)=>({neck:.18,head:.22+.04*sin(t*14),lid:.6,look:.4}),
 tilt:(t,c)=>({...poses.sit(t,c),hroll:.42*sm(t/.35)*(floor(t/2.6)%2?-1:1),ear:.35}),
 paw:(t,c)=>({...poses.sit(t,c),FLy:.21+.03*sin(t*5),FLz:.17,FLx:-.01,hroll:-.14,mouth:c?0:.7,wag:.5,wagf:12}),
 bat:(t,c)=>{let q=(t*1.9)%2,a=q<1?sin(q*PI):0,b=q>=1?sin((q-1)*PI):0;return{...poses.sit(t,c),hz:.06,neck:-.12,FLy:.20*a,FLz:.05+.20*a,FRy:.20*b,FRz:.05+.20*b,ear:.2,wag:.35,wagf:4}},
 enjoy:(t,c)=>({...poses.sit(t,c),neck:.10+.03*sin(t*3),head:.10,hroll:.24*sin(t*1.5),lid:.0,low:.3,ear:-.35,mouth:c?0:.55,wag:c?.08:.75,wagf:c?1.4:12,look:.55}),
 groom:(t,c)=>{let q=t%7,w=q>3.6,s=sin(t*7);return w?{...poses.sit(t,c),FLy:.25+.055*sin(t*5.5),FLz:.15,FLx:-.05,neck:-.42,hyaw:.28,hroll:.38+.12*sin(t*5.5),lid:c?.0:.12,low:.35,look:0}
  :{...poses.sit(t,c),FLy:.19,FLz:.18,FLx:-.05,neck:-.46,head:-.08+.10*s,hyaw:.16,mouth:.18,tongue:.6+.4*s,lid:c?.02:.35,low:.4,look:0}},
 lick:(t,c)=>({...(c?poses.sit(t,c):poses.lie(t,c)),neck:c?-.30:-.05,head:-.06+.10*sin(t*5.5),hyaw:.10*sin(t*1.1),mouth:.2,tongue:.6+.4*sin(t*5.5),lid:c?.04:.3,low:.5,look:.7,wag:.08}),
 groomside:(t,c)=>({...poses.sit(t,c),neck:-.55,head:-.10+.09*sin(t*6),hyaw:1.15,hroll:.3,bend:.35,mouth:.15,tongue:.6+.4*sin(t*6),lid:c?.02:.3,low:.4,look:0}),
 scratch:(t,c)=>({...poses.sit(t,c),HRy:.30+.035*sin(t*42),HRz:.34,HRx:.03,roll:.13,neck:-.2,hroll:-.55,hyaw:-.3,lid:.35,low:.6,mouth:c?0:.35,look:0}),
 knead:(t,c)=>({hy:-.08,pitch:-.02,neck:-.12,FLy:max(0,.06*sin(t*4.4)),FRy:max(0,-.06*sin(t*4.4)),FLz:.05,FRz:.05,lid:.03,low:.4,look:.3,tail:.1}),
 crouch:(t,c)=>({hy:-.13,pitch:-.12,chest:.02,neck:.02,hz:-.02,FLz:.06,FRz:.06,HLz:.03,HRz:.03,tail:-.35,curl:-.1,wag:.5,wagf:5,ear:.3,shake:0,roll:.035*sin(t*11)*sm((t-1)/.4)}),
 beg:(t,c)=>({...poses.sit(t,c),hy:-.23,pitch:1.12,chest:-.1,neck:-.42,FLy:.38,FRy:.38,FLz:.08+.02*sin(t*8),FRz:.08+.02*sin(t*8+1),wag:.6,wagf:12}),
 dig:(t,c)=>{let s=sin(t*15);return{pitch:-.30,neck:-.45,hy:.01,FLz:.10+.08*s,FLy:max(0,.09*cos(t*15)),FRz:.10-.08*s,FRy:max(0,-.09*cos(t*15)),tail:.3,wag:.6,wagf:11,look:.1}},
 rub:(t,c)=>({neck:.05,hyaw:.45*sin(t*1.7),hroll:.45*sin(t*1.7+.6),lid:.0,low:.4,tail:.65,curl:.1,wag:.12,wagf:2,bend:.18*sin(t*1.7),look:0,ear:-.2}),
 hiss:(t,c)=>({pitch:.05,hy:.02,neck:.02,ear:-.8,lid:.7,tail:.5,wag:.4,wagf:7,bend:.12}),
 watch:(t,c)=>({...poses.sit(t,c),neck:-.02,ear:.3,wag:c?.25:.2,wagf:c?1.6:4}),
}
const mat=o=>o.gloss?new T.MeshPhongMaterial({color:o.color,shininess:60,specular:new T.Color(o.gloss*.35,o.gloss*.35,o.gloss*.35),side:o.side??T.FrontSide}):new T.MeshLambertMaterial({color:o.color,side:o.side??T.FrontSide})
export const eyeLight={value:1}
// 카툰 눈: 큰 눈동자, 또렷한 테두리, 하이라이트 두 개
const EYE={brown:[[.62,.33,.14],[.20,.085,.03],[.06,.02,.01]],blue:[[.35,.78,1],[.06,.33,.80],[.02,.09,.30]],gold:[[1,.80,.28],[.80,.42,.06],[.25,.11,.01]],green:[[.66,.92,.38],[.20,.56,.18],[.04,.20,.06]]}
const eyeMat=cat=>new T.ShaderMaterial({uniforms:{lo:{value:new T.Vector3()},hi:{value:new T.Vector3()},ed:{value:new T.Vector3()},gaze:{value:new T.Vector2()},pupil:{value:1},lit:eyeLight},vertexShader:'varying vec3 L;void main(){L=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 L;uniform vec2 gaze;uniform vec3 lo,hi,ed;uniform float pupil,lit;float sp(vec3 n,vec2 p,float r){return smoothstep(r,r*.82,acos(clamp(dot(n,normalize(vec3(p,1.))),-1.,1.)));}void main(){vec3 n=normalize(L),g=normalize(vec3(gaze,1.));float a=acos(clamp(dot(n,g),-1.,1.));vec3 q=n-g*dot(n,g);float R=${cat?'.92':'.95'},P=${cat?'.50':'.60'}*pupil;vec3 c=mix(lo,hi,smoothstep(-.55,.35,q.y));c=mix(c,ed,smoothstep(R*.84,R*.90,a));c=mix(c,vec3(.012,.008,.012),smoothstep(P+.03,P-.03,a));c=mix(c,vec3(1.,.98,.95),smoothstep(R-.02,R+.02,a));c*=lit;c=mix(c,vec3(1.),max(sp(n,vec2(-.30+gaze.x*.4,.40+gaze.y*.3),.30),sp(n,vec2(.34+gaze.x*.5,-.30+gaze.y*.5),.14)));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`})
export const poseNames=Object.keys(poses)
let bin
export async function loadPets(url){bin??=(typeof url==='string'?await (await fetch(url)).arrayBuffer():url);return bin}
export class Pet{
 constructor(i){
  const cat=this.cat=i===1,m=this.m=meta[cat?'cat':'dog'];this.i=i;this.S=m.scale
  this.names=m.bones.map(b=>b[0]);this.J={};this.R={};this.B={};m.bones.forEach(b=>{this.J[b[0]]=new T.Vector3(b[1],b[2],b[3]);this.R[b[0]]=new T.Vector3(b[1],b[2],b[3]);this.B[b[0]]=new T.Vector3(1,1,1)});this.k=1;this.size=1
  this.mats=new Float32Array(16*m.bones.length);this.Q={};this.P={};for(const n of this.names){this.Q[n]=new T.Quaternion();this.P[n]=new T.Vector3()}
  const get=(k,C)=>new C(bin,m.parts[k][0],m.parts[k][1])
  const g=this.geo=new T.BufferGeometry(),at=(n,a,s,norm)=>g.setAttribute(n,new T.BufferAttribute(a,s,norm))
  {const q=get('pos',Uint16Array),f=new Float32Array(q.length);for(let k=0;k<q.length;k++)f[k]=q[k]/65535*2.4-1.2;at('position',f,3,false)}at('normal',get('nrm',Int8Array),3,true);{const q=get('col',Uint8Array),f=new Float32Array(q.length);for(let k=0;k<q.length;k++)f[k]=(q[k]/255)**2;at('color',f,3,false)}
  at('skinIndex',new Uint16Array(get('si',Uint8Array)),4,false);at('skinWeight',get('sw',Uint8Array),4,true);g.setIndex(new T.BufferAttribute(get('idx',Uint16Array),1))
  this.root=new T.Group();const sm=this.fur=new T.SkinnedMesh(g,new T.MeshLambertMaterial({vertexColors:true}));sm.bindMode='detached';const sk=new T.Skeleton(this.names.map(()=>new T.Bone()),this.names.map(()=>new T.Matrix4()));sm.skeleton=sk;sm.bindMatrix.identity();sm.bindMatrixInverse.identity()
  sk.update=()=>{sk.boneMatrices.set(this.mats);if(sk.boneTexture)sk.boneTexture.needsUpdate=true};sm.frustumCulled=false;sm.castShadow=sm.receiveShadow=true;this.root.add(sm)
  // 머리에 붙는 부품
  const h=this.headObj=new T.Group();this.root.add(h);h.matrixAutoUpdate=false
  const mesh=(p,n,ix,mat)=>{let q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(p,3));if(n)q.setAttribute('normal',new T.BufferAttribute(n,3));q.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.length/3*2),2));q.setIndex(new T.BufferAttribute(ix,1));if(!n)q.computeVertexNormals();let o=new T.Mesh(q,mat);o.frustumCulled=false;h.add(o);return o}
  this.nose=mesh(get('nosep',Float32Array),get('nosen',Float32Array),get('nosei',Uint16Array),mat({color:cat?0xb8736a:0x33211f,gloss:cat?.45:1.1}))
  mesh(get('mouthp',Float32Array),null,get('mouthi',Uint16Array),mat({color:cat?0x6b443a:0x6a3f28}))
  const r=m.eyeR,sph=new T.SphereGeometry(r,28,20),lid=new T.SphereGeometry(r*1.09,24,10,0,PI*2,0,PI/2)
  this.eyes=[1,-1].map(s=>{const e=new T.Group();e.position.set(m.eye[0]*s,m.eye[1],m.eye[2]);const d=new T.Vector3(m.eyeDir[0]*s,m.eyeDir[1],m.eyeDir[2]);e.quaternion.setFromUnitVectors(Z,d);h.add(e)
   const ball=new T.Mesh(sph,eyeMat(cat));e.add(ball)
   const lm=mat({lash:1,fuzz:.4,color:cat?0x7a5644:0xf2b260,side:T.DoubleSide}),lm2=mat({lash:1,fuzz:.4,color:cat?0x7a5644:0xf2b260,side:T.DoubleSide}),up=new T.Mesh(lid,lm),lo=new T.Mesh(lid,lm2);lo.scale.y=-1;const U=new T.Group(),D=new T.Group();U.add(up);D.add(lo);e.add(U,D);return{e,ball,U,D,s,lm,lm2}});this.kid(null)
  // 벌린 입과 혀
  const k=cat?.62:1,mc=cat?[0,.462,.418]:[0,.676,.640];this.mouth=new T.Group();this.mouth.position.set(...mc);h.add(this.mouth)
  const s1=new T.SphereGeometry(1,20,14);const hole=new T.Mesh(s1,mat({color:0x5a1f1e}));hole.scale.set(.054*k,.05*k,.036*k);hole.position.y=-.012*k;this.mouth.add(hole)
  this.tongue=new T.Mesh(s1,mat({color:0xe8858a,gloss:.35}));this.tongue.position.set(0,-.034*k,.020*k);this.mouth.add(this.tongue);this.tk=k
  if(cat){const w=[];for(const s of[1,-1])for(let j=0;j<4;j++){const a=new T.Vector3(s*.066,.492-.006*j,.418),L=.2-.02*abs(j-1.5),d=new T.Vector3(s,(1.2-j)*.17,.16-.04*j).normalize();const n=7;for(let q=0;q<n;q++){const p=u=>a.clone().addScaledVector(d,u*L).add(new T.Vector3(0,-.05*u*u,-.03*u*u));const A=p(q/n),B=p((q+1)/n),wA=.0016*(1-q/n),wB=.0016*(1-(q+1)/n);w.push(A.x,A.y-wA,A.z,B.x,B.y-wB,B.z,A.x,A.y+wA,A.z, B.x,B.y-wB,B.z,B.x,B.y+wB,B.z,A.x,A.y+wA,A.z)}}
   const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(w,3));const o=new T.Mesh(q,new T.MeshBasicMaterial({color:0xfffaf0,side:T.DoubleSide,transparent:true,opacity:.8}));o.frustumCulled=false;h.add(o)}
  this.p={...base};this.v={};this.phase=0;this.gait=0;this.run=0;this.lookYaw=0;this.lookPitch=0;this.gx=0;this.gy=0;this.blink=2;this.sac=0;this.sx=0;this.sy=0;this.earV=[0,0];this.earA=[0,0];this.wagP=i;this.prevYaw=0;this.turn=0;this.time=i*7;this.lastPose='';this.poseT=0
  this.mouthPos=new T.Vector3()
 }
 // 털색, 무늬, 눈색
 kid(id){const c=this.cat,K=KIDS[c?1:0],k=K.find(a=>a.id===id)||K[0];if(this.kidId===k.id)return;this.kidId=k.id;const g=this.geo.attributes,A=g.color,P=g.position;this.col0??=A.array.slice();const o=A.array,s=this.col0,n=A.count,C=h=>{const x=new T.Color(h);return[x.r,x.g,x.b]};
  if(!k.tone)o.set(s);else{const lo=C(k.tone[0]),hi=C(k.tone[1]),sp=k.spot&&C(k.spot),st=k.stripe&&C(k.stripe),W=[.95,.92,.86],hd=this.R.head,cl=x=>max(0,min(1,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)}
   for(let i=0;i<n;i++){const r=s[i*3],G=s[i*3+1],b=s[i*3+2],L=.3*r+.59*G+.11*b,x=P.getX(i),y=P.getY(i),z=P.getZ(i);let t=c?ss(.03,.72,L):ss(.12,.80,L),v=[0,1,2].map(j=>lo[j]+(hi[j]-lo[j])*t);const mix=(q,a)=>{for(let j=0;j<3;j++)v[j]+=(q[j]-v[j])*a},f=c?.72:1
    const face=z>hd.z,by=y-hd.y,ax=abs(x)
    if(st){const w=ss(.35,.8,sin((z*34+abs(x)*8)/f)*.5+.5)*(face?ss(.10,.22,by/f)*.9:ss(.24*f,.36*f,y)*.85);mix(st,w)}
    if(k.white){const belly=1-ss(.20*f,.34*f,y-(z>0?.05:0)),muz=face?(1-ss(.02,.16,by/f))*ss(.10,.24,(z-hd.z)/f):0,chest=z>.10*f&&!face||z>.18*f&&by<0?1-ss(.05,.17,ax/f):0;mix(W,max(belly*.95,muz,by<.0?chest*.95:0))}
    if(sp){const bl=(a,b2,c2,rr)=>1-ss(rr*.82,rr,hypot(x-a,(y-b2)*1.1,z-c2));mix(sp,max(bl(.17,.80,.36,.21),bl(-.12,.46,-.16,.19),bl(.14,.44,-.02,.13),bl(0,.62,-.50,.13),y>hd.y&&ax>.20&&z<hd.z+.12?1:0))}
    o[i*3]=v[0];o[i*3+1]=v[1];o[i*3+2]=v[2]}}
  A.needsUpdate=true;const e=EYE[k.eye||(c?'blue':'brown')];for(const q of this.eyes){q.lm.color.set(k.lid);q.lm2.color.set(k.lid);const u=q.ball.material.uniforms;u.lo.value.set(...e[0]);u.hi.value.set(...e[1]);u.ed.value.set(...e[2])}}
 // 몸의 비율. 뼈의 자리와 굵기를 함께 바꿔서 살이 끊기지 않고 자란다
 shape(q){const R=this.R,J=this.J,B=this.B,top=R.HL0.y,body=['hips','spine','chest'],up=(q.l-1)*top;this.k=q.l;this.size=q.s;const y0=R.hips.y
  for(const n of body){J[n].set(R[n].x,y0+up+(R[n].y-y0)*q.b,R[n].z*q.z);B[n].set(q.b,q.b,q.z)}
  const rel=(n,p,sx,sy=sx,sz=sx)=>J[n].set((R[n].x-R[p].x)*sx,(R[n].y-R[p].y)*sy,(R[n].z-R[p].z)*sz).add(J[p]);const nb=(q.b+q.h)/2
  rel('neck','chest',q.b,q.b,q.z);B.neck.set(nb,nb*(.6+.4*q.n),nb);rel('head','neck',1,.55*q.n+.45*q.h,.7+.3*q.n);B.head.setScalar(q.h)
  for(const n of this.names){if(n==='jaw'){rel(n,'head',q.h);B[n].setScalar(q.h)}else if(n.startsWith('ear')){rel(n,'head',q.h);B[n].setScalar(q.h*q.e)}else if(n.startsWith('tip')){rel(n,'ear'+n.at(-1),q.h*q.e);B[n].setScalar(q.h*q.e)}
   else if(/^T\d/.test(n)){const j=+n[1];rel(n,j?'T'+(j-1):'hips',j?q.t:q.b,j?q.t:q.b,j?q.t:q.z);B[n].setScalar((q.t+q.b)/2)}
   else if(/^[FH][LR]\d/.test(n)){J[n].set(R[n].x*q.b,R[n].y*q.l,R[n].z*q.z+(R[n].z-R[n.slice(0,2)+'0'].z)*(1-q.z));const th=(.55*q.b+.45*q.h)*(n[2]==='2'&&q.l>1?1-(q.l-1)*.42:1);B[n].set(th,n[2]==='2'?(th+q.l)/2:q.l,th)}}}
 // s:{pose,t,speed,air,look:Vector3|null,mood:{wag,happy,sleepy},turn}
 update(dt,s){
  dt=min(dt,.1);this.time+=dt;const time=this.time,c=this.cat,S=this.S,p=this.p
  if(s.pose!==this.lastPose){this.lastPose=s.pose;this.fade=0}this.fade=min(1,(this.fade??1)+dt*1.6)
  const tgt={...base,...(poses[s.pose]||poses.stand)(s.t,c)}
  if(s.mirror)for(const n of['hyaw','hroll','bend','tside'])tgt[n]=-tgt[n]
  // 자세 사이를 부드럽게 (임계 감쇠). 빠른 동작은 따라잡는 속도를 높인다
  const quick={scratch:26,bat:22,dig:26,eat:22,drink:30,groom:16,groomside:14,knead:16,lick:14,sniff:16}[s.pose]||(['sleep','side','lie','loaf'].includes(s.pose)?4.2:7)
  const k=lerp(5,quick,sm(this.fade))
  for(const n of K)p[n]=ease(p[n],tgt[n],k,dt)
  // 걸음
  const v=s.speed/S/(.5+.5*this.k),mv=sm(v/.18);this.gait=ease(this.gait,mv,10,dt);this.run=ease(this.run,sm((v-1.25)/.6),6,dt)
  const W=this.gait,R=this.run,stride=lerp(.34,.85,R)*(.75+.25*min(1,v/.8));this.phase=(this.phase+dt*v/stride)%1
  const ph=this.phase,off=[[.25,.75,0,.5],[.02,.12,.52,.60]],duty=lerp(.62,.40,R)
  const foot=FEET.map((f,j)=>{const q=(ph+lerp(off[0][j],off[1][j],R))%1;let z,y=0;if(q<duty)z=.5-q/duty;else{const u=(q-duty)/(1-duty);z=-.5+sm(u);y=sin(u*PI)}
   return{x:p[f+'x'],y:p[f+'y']+W*y*lerp(.055,.10,R),z:p[f+'z']+W*z*stride*duty*this.k,tip:W*(q<duty?0:sin((q-duty)/(1-duty)*PI))*.6}})
  const bob=W*(lerp(.012*cos(ph*4*PI),.055*max(0,sin(ph*2*PI+.6)),R)),breath=.006*p.breath*sin(time*(p.lid<.1?1.5:2.7))
  const rock=W*R*.16*sin(ph*2*PI+1.9),sway=W*(1-R)*.05*sin(ph*2*PI)
  const sh=p.shake*sin(time*46)
  let air=0;if(s.air!=null){const a=s.air;air=sin(a*PI);const up=(1-2*a);for(let j=0;j<4;j++){foot[j].z+=(j<2?.10:-.14)*air;foot[j].y+=air*.05}p.pitch=ease(p.pitch,.5*up*air,16,dt)}
  const J=this.J,Q=this.Q,P=this.P,yawRate=clamp((s.turn||0),-3,3);this.turn=ease(this.turn,yawRate,6,dt)
  const bend=p.bend+this.turn*.13+sway*.8
  Q.hips.copy(rx(-(p.pitch+rock))).multiply(rz(sh*.10+sway*.6));P.hips.set(J.hips.x+sway*.12*S,J.hips.y+(p.hy*(p.hy<0?this.k:1)+bob)*S+breath*.4*S,J.hips.z+p.hz*S)
  const child=(n,par,q)=>{P[n].copy(J[n]).sub(J[par]).applyQuaternion(Q[par]).add(P[par]);Q[n].copy(Q[par]).multiply(q)}
  child('spine','hips',ry(bend*.5).multiply(rx(-p.chest*.4)));P.spine.y+=breath*S
  child('chest','spine',ry(bend*.5).multiply(rx(-p.chest*.6+rock*.7)).multiply(rz(-sh*.16-sway*.5)))
  // 시선: 눈이 먼저, 고개가 따라간다
  let wy=0,wp=0;const on=p.look*(p.lid>.05?1:0)
  if(s.look&&on>.05){const h=new T.Vector3();this.root.worldToLocal(h.copy(s.look));h.sub(P.head);const b=atan2(h.x,h.z);const over=abs(b)>2.2;wy=over?0:clamp(b,-1.25,1.25);wp=over?0:clamp(atan2(h.y,hypot(h.x,h.z)),-.6,.75)}
  else if(on>.2){wy=.35*sin(time*.37+this.i*2)+.2*sin(time*.83);wp=.08*sin(time*.51)}
  this.sac-=dt;if(this.sac<0){this.sac=.6+Math.random()*2.2;this.sx=(Math.random()-.5)*.14;this.sy=(Math.random()-.5)*.09}
  this.lookYaw=ease(this.lookYaw,wy*on,4.5,dt);this.lookPitch=ease(this.lookPitch,wp*on,4.5,dt)
  this.gx=ease(this.gx,clamp((wy*on-this.lookYaw)*.8+this.sx,-.45,.45),22,dt);this.gy=ease(this.gy,clamp((wp*on-this.lookPitch)*.8+this.sy,-.28,.28),22,dt)
  const bodyP=p.pitch+p.chest,ly=this.lookYaw,lp=this.lookPitch,nod=W*(.035*sin(ph*4*PI+.5)-R*.08)
  // 몸이 기운 만큼 고개를 세워 얼굴이 수평을 유지한다
  const level=on*.92+.0
  child('neck','chest',ry(p.hyaw*.45+ly*.42-bend*.3*on).multiply(rx(-(p.neck+lp*.4+nod)+bodyP*.5*level)).multiply(rz(sh*.3)))
  child('head','neck',ry(p.hyaw*.55+ly*.50).multiply(rx(-(p.head+lp*.42)+bodyP*.42*level)).multiply(rz(p.hroll+sh*.42)))
  child('jaw','head',rx(p.mouth*.42))
  // 귀: 고개 움직임에 늦게 따라오는 스프링
  const hv=((this.lookYaw-(this.oy??this.lookYaw))/max(dt,.001))*.10+sh*.5,hb=(bob-(this.ob??bob))/max(dt,.001)*.9+((p.neck+p.head)-(this.on??p.neck+p.head))/max(dt,.001)*.10;this.oy=this.lookYaw;this.ob=bob;this.on=p.neck+p.head
  ;[1,-1].forEach((q,j)=>{const n=j?'R':'L',tw=(sin(time*.9+j*2.1+this.i)>.985?.35*sin(time*38):0),goal=c?0:clamp(-hb*q*0+abs(hb)*.6,0,.8)+R*W*.35*(.5+.5*sin(ph*2*PI));
   this.earV[j]+=((goal-this.earA[j])*(c?260:90)-this.earV[j]*(c?22:9))*dt;this.earA[j]+=this.earV[j]*dt;const a=clamp(this.earA[j],-.3,1.1),hp=clamp(-new T.Vector3(0,0,1).applyQuaternion(Q.head).y,-1,1)*.85
   if(c){child('ear'+n,'head',rz(-q*(max(0,-p.ear)*.75-.04)).multiply(ry(q*(-p.ear*.5+tw))).multiply(rx(p.ear<0?p.ear*.45:.05)));child('tip'+n,'ear'+n,rx(p.ear<0?p.ear*.2:0))}
   else{child('ear'+n,'head',rz(q*(max(0,p.ear)*.34+a*.55+hv*q*.4)).multiply(rx((p.ear<0?-p.ear*.5:-.06*p.ear)-hp*.75)));child('tip'+n,'ear'+n,rz(q*(a*.5+hv*q*.5)).multiply(rx(-hp*.35)))}})
  // 꼬리
  const wag=p.wag*(1+(s.happy||0)*1.6)*(c?.55:.62)+W*(c?.05:.10),wf=max(p.wagf,(c?1.6:4)+(s.happy||0)*(c?1:8));this.wagP+=dt*wf
  let tp=p.tail+W*(c?.28:.08)-R*(c?.1:.25);for(let j=0;j<5;j++){const n='T'+j,par=j?'T'+(j-1):'hips',lag=j*(c?.62:.35);child(n,par,ry((wag*(j?.42:.75)*sin(this.wagP-lag)+p.tside*(j?.33:.35))).multiply(rx((j?p.curl*1.6-(c?.08*sin(time*1.1-j*.7):0):tp*.95))))
  }
  // 다리 IK
  FEET.forEach((f,j)=>{const front=j<2,par=front?'chest':'hips',a=f+'0',b=f+'1',d=f+'2',A=P[a].copy(J[a]).sub(J[par]).applyQuaternion(Q[par]).add(P[par])
   const F=new T.Vector3(J[d].x+foot[j].x*S,J[d].y+foot[j].y*S,J[d].z+foot[j].z*S);if(foot[j].y>.12&&front){const lift=new T.Vector3(0,(P.chest.y-J.chest.y)*.0,0);F.add(lift)}
   const l1=J[b].distanceTo(J[a]),l2=J[d].distanceTo(J[b]),e=F.clone().sub(A);let D=e.length();const mx=(l1+l2)*.998;if(D>mx){F.copy(A).addScaledVector(e,mx/D);D=mx}D=max(D,abs(l1-l2)+.004);e.normalize()
   const co=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1),up=l1*co,out=l1*sqrt(1-co*co),pole=new T.Vector3(p[f+'x']*.9+(front?0:.25*(j===2?1:-1)*sm(-p.hy*5)),0,front?-1:1);pole.addScaledVector(e,-pole.dot(e)).normalize()
   P[b].copy(A).addScaledVector(e,up).addScaledVector(pole,out);P[d].copy(F)
   Q[a].setFromUnitVectors(J[b].clone().sub(J[a]).normalize(),P[b].clone().sub(A).normalize());Q[b].setFromUnitVectors(J[d].clone().sub(J[b]).normalize(),F.clone().sub(P[b]).normalize())
   Q[d].copy(rx(foot[j].tip+(front&&foot[j].y>.12?.5:0)-(s.air!=null?-.5*air:0)))})
  // 행렬
  const M=new T.Matrix4(),one=new T.Vector3(1,1,1),q=new T.Vector3();this.names.forEach((n,j)=>{q.copy(this.R[n]).multiply(this.B[n]).applyQuaternion(Q[n]);M.compose(q.subVectors(P[n],q),Q[n],this.B[n]);M.toArray(this.mats,j*16);if(n==='head')this.headObj.matrix.copy(M)})
  this.headObj.matrixWorldNeedsUpdate=true
  // 옆으로 구르기: 몸통 중심 높이를 축으로
  const ro=p.roll,cy=.30*S*(c?1:1.35)*(.5+.5*this.k),ry0=.19*S*(c?1.05:1.05);this.rollQ=rz(ro);const low=sm(abs(ro)/1.0);this.off=new T.Vector3(0,cy,0).applyAxisAngle(Z,ro).multiplyScalar(-1).add(new T.Vector3(0,lerp(cy,ry0,low)+p.lift*S,0));if(abs(ro)<.001)this.off.set(0,0,0)
  // 눈
  this.blink-=dt;let bl=1;if(this.blink<.13)bl=abs(this.blink-.065)/.065;if(this.blink<0)this.blink=Math.random()<.18?.28:1.6+Math.random()*4.2
  const slow=s.sleepy||0,li=min(p.lid,1-slow*(c?.12:.2),s.open??1)*bl,lw=min(p.low*(bl*.4+.6),li*1.7)
  for(const e of this.eyes){e.U.rotation.set(-lerp(-.12,c?1.02:1.0,li),0,-e.s*(c?.12:.14));e.D.rotation.set(lerp(.02,c?.92:.98,lw),0,e.s*.05);e.ball.material.uniforms.gaze.value.set(this.gx-e.s*(c?.22:.25),this.gy);e.ball.material.uniforms.pupil.value=ease(e.ball.material.uniforms.pupil.value,s.excite?1.22:c&&!s.night?1.0:1.18,3,dt)}
  const mo=clamp(p.mouth+(c?0:(s.pant||0)*(.55+.12*sin(time*11))),0,1.2);this.mouth.visible=mo>.06;this.mouth.scale.set(.75+.25*min(1,mo),max(.05,mo),1);this.mouth.position.y=(c?.466:.684)-.010*mo*this.tk
  const to=clamp(p.tongue+(c?0:mo*.8),0,1);this.tongue.visible=to>.05;this.tongue.scale.set(.030*this.tk,(.018+.028*to)*this.tk,(.018+.014*to)*this.tk);this.tongue.position.z=(.016+.012*to)*this.tk
 }
 place(x,y,z,yaw,scale=1){this.root.position.set(x,y,z);this.root.quaternion.copy(ry(yaw)).multiply(this.rollQ||rz(0));if(this.off)this.root.position.add(this.off.clone().applyQuaternion(ry(yaw)).multiplyScalar(scale));this.root.scale.setScalar(scale);}
}
