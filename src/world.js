// 집과 마당 그리기: 가구 합치기, 바닥, 하늘, 나무, 조명, 카메라 앞을 막는 벽 내리기
import * as T from '../vendor/three.js'
import M from './kit-meta.js'
import {walls,items,trees,bushes,spots} from './layout.js'
const PI=Math.PI,{sin,cos,max,min,abs,exp}=Math
const rng=(s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296)(77)
const canvasTex=(w,h,f,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t}
export class World{
 constructor(bin,tex){
  this.bin=bin;this.scene=new T.Scene();this.uni={time:{value:0}};this.cache={}
  const lam=(t,o={})=>new T.MeshLambertMaterial({map:t,...o});this.mats={};for(const k in tex){const t=tex[k];t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.magFilter=T.LinearFilter;this.mats[k]=lam(t)}
  this.hemi=new T.HemisphereLight(0xfff4e6,0xc9a27c,1.75);this.sun=new T.DirectionalLight(0xffe9c8,2.5);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);const c=this.sun.shadow.camera;c.left=c.bottom=-13;c.right=c.top=13;c.near=1;c.far=60;this.sun.shadow.bias=-.0006;this.sun.shadow.normalBias=.03;this.sun.shadow.radius=3;this.scene.add(this.hemi,this.sun,this.sun.target)
  this.house();this.yard();this.sky()
 }
 geo(n){if(this.cache[n])return this.cache[n];const m=M[n],g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.bin,m.p[0],m.p[1]),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(this.bin,m.n[0],m.n[1]),3,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(this.bin,m.u[0],m.u[1]),2,true));g.setIndex(new T.BufferAttribute(new Uint16Array(this.bin,m.i[0],m.i[1]),1));g.userData.tex={furniturebits_texture:'furniture',restaurantbits_texture:'kitchen',hexagons_medieval:'nature',citybits_texture:'city'}[m.t];return this.cache[n]=g}
 model(n){const g=this.geo(n),o=new T.Mesh(g,this.mats[g.userData.tex]);o.castShadow=o.receiveShadow=true;return o}
 baked(list){const by={};for(const [n,x,y,z,r,s] of list){const g=this.geo(n).clone();const p=g.attributes.position,q=g.attributes.normal,u=g.attributes.uv;const N=new Float32Array(q.count*3),U=new Float32Array(u.count*2);for(let i=0;i<q.count;i++){N[i*3]=q.getX(i);N[i*3+1]=q.getY(i);N[i*3+2]=q.getZ(i);U[i*2]=u.getX(i);U[i*2+1]=u.getY(i)}g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('position',new T.BufferAttribute(new Float32Array(p.array),3));g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r),new T.Vector3(s,s,s)));(by[this.geo(n).userData.tex]??=[]).push(g)}
  return Object.entries(by).map(([k,l])=>{const o=new T.Mesh(T.mergeGeometries(l.map(g=>{g.userData={};return g})),this.mats[k]);o.castShadow=o.receiveShadow=true;return o})}
 house(){
  const S=this.scene
  // 바닥
  const wood=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#e2ad77';c.fillRect(0,0,w,h);const col=['#e6b27c','#dea66e','#e9b985','#d99f67'];for(let r=0;r<4;r++)for(let k=-1;k<3;k++){const x=k*256+(r%2)*128+r*30;c.fillStyle=col[(r*3+k*2+9)%4];c.fillRect(x+2,r*128+2,252,124);c.strokeStyle='rgba(150,90,45,.16)';c.lineWidth=2;for(let q=0;q<3;q++){c.beginPath();c.moveTo(x+14,r*128+28+q*34);c.bezierCurveTo(x+80,r*128+18+q*36,x+170,r*128+44+q*30,x+240,r*128+30+q*34);c.stroke()}}},3,3)
  const tile=canvasTex(256,256,(c)=>{c.fillStyle='#d9b88f';c.fillRect(0,0,256,256);for(let i=0;i<4;i++){c.fillStyle=(i%3===0)?'#fff3dc':'#f3d9b6';c.fillRect((i%2)*128+2,(i>>1)*128+2,124,124)}},2,3)
  const carpet=canvasTex(128,128,(c)=>{c.fillStyle='#f3cdbd';c.fillRect(0,0,128,128);c.fillStyle='rgba(255,255,255,.22)';for(let i=0;i<90;i++){c.beginPath();c.arc(rng()*128,rng()*128,1.6,0,7);c.fill()}},5,7)
  const fl=(x0,x1,z0,z1,t)=>{const m=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),new T.MeshLambertMaterial({map:t}));m.rotation.x=-PI/2;m.position.set((x0+x1)/2,.03,(z0+z1)/2);m.receiveShadow=true;S.add(m)};fl(-6,6,-8,4,wood);fl(-14,-6,-8,4,tile);fl(6,14,-8,4,carpet)
  const slab=new T.Mesh(new T.RoundedBoxGeometry(29.4,.5,13.4,3,.12),new T.MeshLambertMaterial({color:0xb98558}));slab.position.set(0,-.235,-2);slab.receiveShadow=true;S.add(slab)
  // 벽: 이름별로 묶어 통째로 내린다
  this.walls=[];const seg={};for(const [m,x,z,r,g] of walls){const k=g;(seg[k]??=[]).push([m,x,0,z,r*PI/2,1])}
  const wi={};for(const [m,x,z,r,o={}] of items)if(o.w)(wi[o.w]??=[]).push([m,x,o.y||0,z,r*PI/2,o.s||1])
  const N={N:[0,-1,-8.25],S:[0,1,4.25],W:[-1,0,14.25],E:[1,0,14.25],K:[1,0,-6],B:[1,0,6]}
  for(const k in seg){const g=new T.Group();this.baked(seg[k]).forEach(o=>g.add(o));const deco=new T.Group();if(wi[k])this.baked(wi[k]).forEach(o=>deco.add(o));S.add(g,deco);this.walls.push({k,g,deco,h:1})}
  this.baked(items.filter(i=>i[0]&&!i[4]?.w).map(([m,x,z,r,o={}])=>[m,x,(o.y||0)+(m.startsWith('rug')?.045-M[m].hi[1]*(o.s||1)+.02:.02),z,r*PI/2,o.s||1])).forEach(o=>S.add(o))
  // 직접 만든 소품: 방석, 캣타워, 밥그릇
  const L=(c,o)=>new T.MeshLambertMaterial({color:c,...o}),add=(geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;S.add(m);return m}
  const [dx,dz]=spots.dogBed,tor=new T.TorusGeometry(.92,.27,14,36);const ring=add(tor,L(0xd98a63),dx,.27,dz);ring.rotation.x=PI/2;add(new T.CylinderGeometry(.95,.95,.2,32),L(0xffeccb),dx,.14,dz)
  const [cx,cz]=spots.catTower,sisal=canvasTex(8,64,(c)=>{for(let i=0;i<16;i++){c.fillStyle=i%2?'#d8b487':'#c79d6c';c.fillRect(0,i*4,8,4)}},1,2),pad=L(0xf6e3cf),post=new T.CylinderGeometry(.17,.17,1,18),pm=new T.MeshLambertMaterial({map:sisal}),rb=(w,h,d)=>new T.RoundedBoxGeometry(w,h,d,4,.09)
  add(rb(1.9,.2,1.7),pad,cx,.12,cz);add(post,pm,cx-.5,.65,cz-.3,1,1,1);add(rb(1.05,.18,1.05),L(0xa9dcc9),cx-.42,1.2,cz-.15);add(post,pm,cx+.45,1.05,cz+.1,1,1.8,1);add(rb(1.35,.2,1.3),pad,cx+.1,2.0,cz);add(rb(.1,.28,.9),L(0xa9dcc9),cx+.78,2.2,cz);this.toy=add(new T.SphereGeometry(.12,16,12),L(0xf08a6b),cx-.75,.75,cz+.5);
  for(const [p,c,f] of[[spots.bowlFood,0xf2977a,0x9a5f38],[spots.bowlWater,0x8cc6dd,0x9fdcf2]]){add(new T.CylinderGeometry(.33,.42,.22,28),L(c),p[0],.13,p[1]);add(new T.CylinderGeometry(.28,.28,.05,24),L(f),p[0],.235,p[1])}
  const mat=add(rb(1.1,.05,2),L(0xbfe0c4),-7.2,.05,-3.45);mat.castShadow=false
  // 창밖 빛 웅덩이
  const beam=canvasTex(128,128,(c)=>{const g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,236,170,.55)');g.addColorStop(1,'rgba(255,236,170,0)');c.fillStyle=g;for(const x of[8,68])for(const y of[4,60])c.fillRect(x,y,52,50)});this.beams=[[-8,-4.3],[0,-4.0],[12,-3.2]].map(([x,z])=>{const m=new T.Mesh(new T.PlaneGeometry(2.6,3.2),new T.MeshBasicMaterial({map:beam,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.6}));m.rotation.x=-PI/2;m.position.set(x+.6,.10,z);m.renderOrder=2;S.add(m);return m})
 }
 yard(){
  const S=this.scene,L=(c,o)=>new T.MeshLambertMaterial({color:c,...o})
  const grass=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#9ed67a';c.fillRect(0,0,w,h);for(let i=0;i<46;i++){const x=rng()*w,y=rng()*h,r=26+rng()*60;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const g=c.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);g.addColorStop(0,i%2?'rgba(178,226,132,.5)':'rgba(126,196,104,.35)');g.addColorStop(1,i%2?'rgba(178,226,132,0)':'rgba(126,196,104,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}}},9,9)
  this.grass=new T.MeshLambertMaterial({map:grass});const g=new T.Mesh(new T.CircleGeometry(70,48),this.grass);g.rotation.x=-PI/2;g.position.y=-.02;g.receiveShadow=true;S.add(g)
  // 돌길
  const st=new T.CylinderGeometry(1,1.06,.09,9),sm=L(0xf1dfc2);[[0,5.5,.95],[.5,7.1,.8],[-.3,8.6,.9],[.7,10.1,.78],[2.4,10.6,.7],[4.2,10,.8],[6,9.6,.72],[7.6,9.4,.75],[-1.9,9.6,.7],[-3.6,9.2,.72]].forEach(([x,z,r],i)=>{const m=new T.Mesh(st,sm);m.position.set(x,.02,z);m.scale.set(r,1,r*.82);m.rotation.y=i*1.3;m.receiveShadow=true;S.add(m)})
  // 연못
  const [px,pz]=spots.pond,rim=new T.Mesh(new T.TorusGeometry(1.75,.24,10,40),L(0xe9dcc6));rim.rotation.x=PI/2;rim.scale.set(1.15,.85,1);rim.position.set(px-1.6,.08,pz);rim.castShadow=rim.receiveShadow=true;S.add(rim);this.water=new T.Mesh(new T.CircleGeometry(1.75,40),new T.MeshPhongMaterial({color:0x7fd0ea,shininess:90,specular:0xffffff}));this.water.rotation.x=-PI/2;this.water.scale.set(1.15,.85,1);this.water.position.set(px-1.6,.07,pz);S.add(this.water)
  // 흙 놀이터
  const dirt=new T.Mesh(new T.CircleGeometry(1.5,24),L(0xc89766));dirt.rotation.x=-PI/2;dirt.scale.set(1.2,.85,1);dirt.position.set(spots.dig[0],.015,spots.dig[1]);dirt.receiveShadow=true;S.add(dirt)
  // 나무: 둥근 카툰 나무와 전나무
  const trunk=new T.CylinderGeometry(.13,.2,1,9),leafG=new T.IcosahedronGeometry(1,3),leafM=[0x7cc668,0x93d377,0x6bb862].map(c=>L(c)),tm=L(0xa8714a);this.leaves=leafM;this.plants={tree:[],bush:[]}
  trees.forEach(([x,z,s],i)=>{const G=new T.Group();const t=new T.Mesh(trunk,tm);t.scale.set(1.5,1.3,1.5);t.position.y=.6;G.add(t);const b=[[0,1.75,0,.92],[.55,1.5,.2,.62],[-.5,1.55,.15,.66],[.1,2.35,-.1,.62],[-.1,1.5,-.5,.58]];b.forEach(([a,c,d,r],k)=>{const m=new T.Mesh(leafG,leafM[(i+k)%3]);m.position.set(a,c,d);m.scale.setScalar(r);G.add(m)});G.scale.setScalar(s*.72);G.position.set(x,0,z);G.rotation.y=i*1.7;G.traverse(m=>{m.castShadow=m.receiveShadow=true});S.add(G);this.plants.tree.push(G)})
  bushes.forEach(([x,z],i)=>{const G=new T.Group();[[0,.42,0,.62],[.5,.34,.1,.46],[-.5,.36,.05,.5]].forEach(([a,c,d,r],k)=>{const m=new T.Mesh(leafG,leafM[(i+k)%3]);m.position.set(a,c,d);m.scale.setScalar(r);G.add(m)});const fm=[L(0xff9fb0),L(0xffe08a),L(0xffffff),L(0xc7a6f0)][i%4];for(let k=0;k<9;k++){const a=k*2.4,f=new T.Mesh(new T.SphereGeometry(.085,8,6),fm);f.position.set(cos(a)*.62,.45+.32*sin(k*1.7),.25+sin(a)*.36);G.add(f)}G.position.set(x,0,z);G.traverse(m=>{m.castShadow=m.receiveShadow=true});S.add(G);this.plants.bush.push(G)})
  // 울타리
  const fw=L(0xfff4e2),P=new T.RoundedBoxGeometry(.24,1.15,.13,2,.06),pts=[];for(let x=-18.5;x<=18.5;x+=.62){pts.push([x,17.9,0])}for(let z=5;z<=17.6;z+=.62){pts.push([-19,z,1],[19,z,1])}const I=new T.InstancedMesh(P,fw,pts.length),mt=new T.Matrix4();pts.forEach(([x,z,r],i)=>I.setMatrixAt(i,mt.makeRotationY(r*PI/2).setPosition(x,.55,z)));I.castShadow=I.receiveShadow=true;S.add(I);for(const y of[.38,.8]){const r1=new T.Mesh(new T.BoxGeometry(37.6,.11,.07),fw);r1.position.set(0,y,17.83);S.add(r1);for(const s of[-1,1]){const r2=new T.Mesh(new T.BoxGeometry(.07,.11,13),fw);r2.position.set(s*18.93,y,11.4);S.add(r2)}}
  // 풀포기와 꽃
  const blade=new T.ConeGeometry(.055,.42,4);blade.translate(0,.2,0);const n=420,B=new T.InstancedMesh(blade,L(0x86cc66),n*3);let k=0;const q=new T.Quaternion(),e=new T.Euler();for(let i=0;i<n;i++){let x,z;do{x=-24+rng()*48;z=-15+rng()*37}while(x>-15&&x<15&&z>-9&&z<5.1);for(let j=0;j<3;j++){e.set((rng()-.5)*.7,rng()*6,(rng()-.5)*.7);const s=.6+rng()*.7;mt.compose(new T.Vector3(x+(j-1)*.09,0,z+(rng()-.5)*.1),q.setFromEuler(e),new T.Vector3(s,s,s));B.setMatrixAt(k++,mt)}}B.receiveShadow=true;S.add(B);this.blades=B
  const pet=new T.SphereGeometry(.09,8,6),F=new T.InstancedMesh(pet,L(0xffffff),90*6),col=new T.Color();k=0;const pal=[0xff9fb0,0xffffff,0xffd76a,0xc7a6f0];for(let i=0;i<90;i++){let x,z;do{x=-18+rng()*36;z=5.6+rng()*11.6}while(abs(x)<2&&z<11);const y=.26+rng()*.12;for(let j=0;j<6;j++){const a=j/5*PI*2,c=j===5;mt.compose(new T.Vector3(x+(c?0:cos(a)*.1),y+(c?.03:0),z+(c?0:sin(a)*.1)),q.identity(),new T.Vector3(c?.8:1,.6,c?.8:1));F.setMatrixAt(k,mt);F.setColorAt(k,col.set(c?0xffc94d:pal[i%4]));k++}}S.add(F);this.flowers=F
  this.clouds=[0,1,2,3,4].map(i=>{const m=this.model(i%2?'cloud_small':'cloud_big');m.material=new T.MeshLambertMaterial({map:this.mats.nature.map,emissive:0x8899aa,fog:false});m.scale.setScalar(5+i%3*2);m.position.set(-40+i*21,15+i%3*3,-34-i%2*9);m.castShadow=false;S.add(m);return m})
 }
 sky(){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color('#7cc8f0')},b:{value:new T.Color('#dff3fb')},n:{value:0},time:this.uni.time},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 a,b;uniform float n,time;float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);}void main(){vec3 c=mix(b,a,smoothstep(-.05,.55,p.y));vec3 q=floor(p*70.);float s=step(.9955,h(q))*smoothstep(.45,.1,length(fract(p*70.)-.5));c+=s*n*(.7+.3*sin(time*2.+h(q)*90.));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});this.dome=new T.Mesh(new T.SphereGeometry(110,24,16),m);this.scene.add(this.dome);this.scene.fog=new T.Fog(0xdff3fb,42,95)}
 // cam: 카메라 위치, f: 보고 있는 곳
 update(dt,cam,f,hour){
  this.uni.time.value+=dt;const t=this.uni.time.value
  const n=hour>=20||hour<5.3?1:hour>=18.2?(hour-18.2)/1.8:hour<7?1-(hour-5.3)/1.7:0,d=hour>16.3&&hour<20?max(0,1-abs(hour-18.2)/1.9):0;this.night=n;const L=(a,b,c)=>new T.Color(a).lerp(new T.Color(b),d).lerp(new T.Color(c),n)
  this.hemi.color.copy(L(0xfff6ea,0xffd9c0,0x8c97d8));this.hemi.groundColor.copy(L(0xd0a883,0xc98d72,0x4a4468));this.hemi.intensity=1.8-.75*n;this.sun.color.copy(L(0xffeccf,0xffab6b,0x9db4ff));this.sun.intensity=2.5-1.75*n;const u=this.dome.material.uniforms;u.a.value.copy(L(0x7cc8f0,0xf59a86,0x1c2350));u.b.value.copy(L(0xdff3fb,0xffd9a8,0x4a4f8c));u.n.value=n;this.scene.fog.color.copy(u.b.value);this.beams.forEach(b=>b.material.opacity=.6*(1-n))
  this.sun.target.position.set(f.x,0,f.z);this.sun.position.set(f.x-9+d*-6,17-d*7,f.z+8)
  const inside=f.x>-14.2&&f.x<14.2&&f.z>-8.2&&f.z<4.2,P={N:[2,-8.25],S:[2,4.25],W:[0,-14.25],E:[0,14.25],K:[0,-6],B:[0,6]}
  for(const w of this.walls){const [ax,v]=P[w.k],c=ax?cam.z:cam.x,g=ax?f.z:f.x;let hide=(c-v)*(g-v)<0;if(!inside&&(w.k!=='S'))hide=hide&&!(f.z>4);w.h+=((hide?.10:1)-w.h)*(1-exp(-dt*9));w.g.scale.y=w.h;w.deco.visible=w.h>.75;}
  // 카메라와 보고 있는 곳 사이를 가리는 나무는 비쳐 보이게 한다
  const vx=f.x-cam.x,vz=f.z-cam.z,vl=vx*vx+vz*vz||1;for(const g of this.plants.tree){const q=((g.position.x-cam.x)*vx+(g.position.z-cam.z)*vz)/vl,k=max(0,min(1,q)),d=Math.hypot(cam.x+vx*k-g.position.x,cam.z+vz*k-g.position.z),y=cam.y+(f.y-cam.y)*k,on=q<.97&&d<g.scale.x*1.15&&y<g.scale.x*3.1;if(on!==!!g.see){g.see=on;g.children.forEach(m=>{m.m0??=m.material;m.material=on?(m.m0.userData.thin??=Object.assign(m.m0.clone(),{transparent:true,opacity:.2,depthWrite:false})):m.m0;if(on)m.material.color.copy(m.m0.color)})}}
  this.clouds.forEach((c,i)=>{c.position.x+=dt*(.25+.08*i);if(c.position.x>70)c.position.x=-70});this.toy.position.x=spots.catTower[0]-.75+.05*sin(t*1.7)
 }
}
