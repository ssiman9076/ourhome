// 화면 버튼 대신 집과 마당에 놓인 물건: 우체통(편지), 삼각대 카메라(가족사진), 책(일지), 팻말(해 볼 일), 벽 액자(둘의 사진)
import * as T from '../vendor/three.js'
import {spots,free} from './layout.js'
import {first,together,special} from './db.js'
import {built,GOALS} from './craft.js'
import {MI} from './things.js'
import {menus} from './menu.js'
import {G,goTo,me} from './app.js'
import {sfx} from './audio.js'
const PI=Math.PI,{hypot,sin,max,min}=Math
const L=(c,o)=>new T.MeshLambertMaterial({color:c,...o})
// [이름, 버튼 글자, 그림, x, z, 눌리는 높이, 설 자리, 그림 표시 높이, 여는 창]
const LIST=[['mail','편지','mail',...spots.mail,1.1,[spots.mail[0],spots.mail[1]+1.2],2.15,()=>menus.letter()],['cam','가족사진','cam',...spots.camera,1.3,[spots.camera[0]-.2,spots.camera[1]-1.2],2.45,()=>menus.camera()],['book','일지','book',4.6,-2.4,.6,[3.0,-2.4],1.35,()=>menus.diary()],['sign','만들기','hammer',...spots.sign,1.2,[spots.sign[0],spots.sign[1]+1.3],2.5,()=>menus.craft()],['frame','액자','heart',-3.4,-7.85,2.4,[-2.3,-5.8],3.4,()=>menus.frame()]]
let flag,board,bctx,btex,bsig='',fonts='',pic,psrc=null,marks=[],signG,bump=-9
export function init(icons){const S=G.W.scene,box=(p,w,h,d,c,x,y,z,r=.05)=>{const m=new T.Mesh(new T.RoundedBoxGeometry(w,h,d,3,r),L(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m},cyl=(p,a,b,h,c,x,y,z)=>{const m=new T.Mesh(new T.CylinderGeometry(a,b,h,14),L(c));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m},at=([x,z])=>{const g=new T.Group();g.position.set(x,0,z);S.add(g);return g}
 // 우체통: 새 편지가 오면 깃발이 선다
 const a=at(spots.mail);box(a,.17,1.05,.17,0xa56b3c,0,.52,0);box(a,.66,.42,.86,0xff8a70,0,1.2,0,.08);const top=new T.Mesh(new T.CylinderGeometry(.33,.33,.86,20,1,false,PI/2,PI),L(0xff8a70));top.rotation.x=PI/2;top.position.y=1.38;top.castShadow=true;a.add(top);box(a,.46,.30,.04,0xe56f55,0,1.22,.43,.02);box(a,.26,.035,.05,0xfff4e2,0,1.28,.45,.01);flag=new T.Group();flag.position.set(.36,1.22,.1);box(flag,.04,.5,.06,0xfff4e2,0,.22,0,.01);box(flag,.04,.2,.28,0xffd166,0,.4,-.12,.01);a.add(flag)
 // 삼각대 카메라: 소파를 바라본다
 const c=at(spots.camera);for(let i=0;i<3;i++){const l=cyl(c,.035,.045,1.3,0xa56b3c,Math.cos(i*2.094+.5)*.21,.6,Math.sin(i*2.094+.5)*.21);l.rotation.set(Math.sin(i*2.094+.5)*-.33,0,Math.cos(i*2.094+.5)*.33)}const h=new T.Group();h.position.y=1.42;h.rotation.y=.33;c.add(h);box(h,.62,.42,.3,0xffd9b8,0,0,0,.07);box(h,.63,.13,.31,0xff8a70,0,-.08,0,.03);const lens=cyl(h,.15,.17,.2,0x5b4a46,0,-.01,-.22);lens.rotation.x=PI/2;const gl=cyl(h,.10,.10,.02,0x8cc6dd,0,-.01,-.33);gl.rotation.x=PI/2;box(h,.18,.1,.16,0x5b4a46,-.12,.25,0,.03);cyl(h,.045,.045,.06,0x7cc9b4,.2,.23,0)
 // 팻말
 signG=at(spots.sign);for(const s of[-1,1])box(signG,.14,1.75,.14,0xa56b3c,s*.72,.87,-.04);box(signG,1.95,1.12,.12,0xc98a52,0,1.32,0,.06);const cv=document.createElement('canvas');cv.width=512;cv.height=288;bctx=cv.getContext('2d');btex=new T.CanvasTexture(cv);btex.colorSpace=T.SRGBColorSpace;btex.anisotropy=4;board=new T.Mesh(new T.PlaneGeometry(1.78,1),new T.MeshLambertMaterial({map:btex}));board.position.set(0,1.32,.068);signG.add(board)
 // 벽 액자 속 사진
 pic=new T.Mesh(new T.PlaneGeometry(1.62,.84),new T.MeshLambertMaterial({color:0xffffff}));pic.position.set(-3.4,2.4,-7.9+.215);pic.visible=false;G.W.walls.find(w=>w.k==='N').deco.add(pic)
 // 가까이 가면 떠오르는 그림 표시
 marks=LIST.map(p=>{const m=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,opacity:0}));m.position.set(p[3],p[7],p[4]);m.scale.setScalar(.62);m.renderOrder=5;S.add(m);paint(m,icons[p[2]]);return m});sync()}
const svgImg=(s,f)=>{const i=new Image();i.onload=()=>f(i);i.src='data:image/svg+xml;utf8,'+encodeURIComponent(s)}
function paint(m,path){svgImg(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15.500" fill="#ff8a70" stroke="#fffaf0" stroke-width="2.500"/><g transform="translate(6.500 6.500) scale(.875)" fill="#fff">${path}</g></svg>`,i=>{const c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(i,0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;m.material.map=t;m.material.needsUpdate=true})}
const mats={};for(const k in MI)svgImg(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">${MI[k]}</svg>`,i=>{mats[k]=i;bsig='';if(bctx)sync()})
// 기록이 바뀌면 팻말과 액자를 새로 그린다
export function sync(){if(!bctx)return;const q=GOALS[built.g],n=q&&q[1](built),sp=special(),d=together(),sig=JSON.stringify([built.g,n,sp,d]);if(sig!==bsig){bsig=sig;const c=bctx;c.fillStyle='#fff3dc';c.fillRect(0,0,512,288);c.strokeStyle='#eccfa4';c.lineWidth=8;c.strokeRect(8,8,496,272);c.fillStyle='#5b4033';c.textAlign='center';c.textBaseline='middle';const text=(t,y,s)=>{do c.font=s+'px Jua, sans-serif';while(c.measureText(t).width>450&&(s-=2)>14);c.fillText(t,256,y)}
  if(sp){text(sp,d?116:146,54);if(d)text('♥ '+d,196,44)}else if(q){text(q[0].replace(/ \(.*/,''),74,42);c.fillStyle='#fff';c.beginPath();c.roundRect(56,122,400,34,17);c.fill();c.fillStyle='#6cc3a4';c.beginPath();c.roundRect(56,122,max(34,400*min(1,n[0]/n[1])),34,17);c.fill();const r=Object.entries(q[2]),w=130*r.length;c.fillStyle='#5b4033';c.textAlign='left';c.font='44px Jua, sans-serif';r.forEach(([k,v],i)=>{const x=256-w/2+i*130;if(mats[k])c.drawImage(mats[k],x,182,64,64);c.fillText('×'+v,x+70,216)})}else{text('우리 집',d?116:146,72);if(d)text('♥ '+d,204,46)}btex.needsUpdate=true;
  // 글꼴은 쓰는 글자만 나눠 받으므로, 다 받은 뒤 한 번 더 그린다
  const w=[sp,d,q?.[0],'우리 집×♥0123456789'].join('');if(w!==fonts){fonts=w;document.fonts?.load('40px Jua',w).then(()=>{bsig='';sync()}).catch(()=>{})}}
 let src='';try{src=JSON.parse(first('memo')?.value||'{}').src||''}catch{}if(!/^(memo\/\d+|data:image\/jpeg;base64,[\w+/=]+)$/.test(src))src='';if(src!==psrc){psrc=src;pic.visible=false;if(src){const i=new Image();i.onload=()=>{if(psrc!==src)return;const t=new T.Texture(i);t.colorSpace=T.SRGBColorSpace;const a=i.width/i.height,b=1.62/.84;if(a>b){t.repeat.x=b/a;t.offset.x=(1-b/a)/2}else{t.repeat.y=a/b;t.offset.y=(1-a/b)*.62}t.needsUpdate=true;pic.material.map=t;pic.material.needsUpdate=true;pic.visible=true};i.src=src}}}
export const cheer=()=>{bump=G.t}
export function near(p){let b=null,bd=1.75;for(const a of LIST){const d=hypot(a[6][0]-p.x,a[6][1]-p.z);if(d<bd){bd=d;b=a}}return b&&[[b[1],b[2],()=>{sfx('tap');b[8]()}],bd]}
export function tap(x,y,scr){let b=null,bd=1e9;for(const a of LIST){const q=scr(a[3],a[5],a[4]),u=scr(a[3],a[5]+.62,a[4]);if(!q||!u||a[0]==='frame'&&!G.W.walls.find(w=>w.k==='N').deco.visible)continue;const d=hypot(q[0]-x,q[1]-y),r=max(20,min(70,Math.abs(u[1]-q[1])));if(d<r&&d<bd){bd=d;b=a}}if(!b)return false;sfx('tap');const p=me(),f=free(...b[6]);if(hypot(p.x-f[0],p.z-f[1])<1.1&&!p.anim){b[8]();return true}goTo(f[0],f[1],()=>{const q=me();q.yaw=Math.atan2(b[3]-q.x,b[4]-q.z);b[8]()});return true}
export function draw(dt,letter){if(!flag)return;const t=G.t,p=me(),q=(t-bump)/.8;flag.rotation.x+=((letter?0:PI/2)-flag.rotation.x)*(1-Math.exp(-dt*6));signG.rotation.z=q<1?sin(q*22)*.06*(1-q):0;LIST.forEach((a,i)=>{const d=hypot(a[3]-p.x,a[4]-p.z),on=G.mode==='play'&&p.ctrl&&d<(a[0]==='mail'&&letter?40:3.6)&&(a[0]!=='frame'||G.W.walls.find(w=>w.k==='N').deco.visible),m=marks[i];m.material.opacity+=((on?1:0)-m.material.opacity)*(1-Math.exp(-dt*8));m.visible=!!m.material.map&&m.material.opacity>.02;m.position.y=a[7]+.06*sin(t*3+i)})}
