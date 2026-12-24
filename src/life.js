// 네 식구의 생활. 행동은 제너레이터로 적는다: 한 단계씩 yield 하고, 언제든 다른 행동으로 끊을 수 있다.
import {zones,zoneAt,spots,path,free,blocked,clear,nodes} from './layout.js'
import {THINGS} from './things.js'
import {canDo,legs,shapeOf,TEMPER} from './grow.js'
const {sqrt,min,max,abs,hypot,atan2,sin,cos,PI}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x
const SP=[{slow:.7,walk:1.25,trot:2.4,run:4.6},{slow:.55,walk:1.05,trot:2.1,run:4.9},{slow:.9,walk:1.9,trot:3.4,run:4.3},{slow:.9,walk:1.9,trot:3.4,run:4.3}]
export const actKo={sleep:'새근새근 자는 중',nap:'낮잠',cuddle:'꼭 붙어 자는 중',eat:'냠냠 먹는 중',drink:'물 마시는 중',sniff:'킁킁 탐험',follow:'졸졸 따라다니기',play:'놀자고 조르는 중',chase:'우다다 추격전',ball:'공놀이',fetch:'공 물어 오기',zoom:'우다다!',window:'창밖 구경',me:'너를 보는 중',scratch:'긁적긁적',roll:'뒹굴뒹굴',groom:'그루밍',loaf:'식빵 굽는 중',stalk:'살금살금',rub:'부비부비',butterfly:'나비 쫓기',dig:'땅 파기',greet:'코 인사',rest:'쉬는 중',welcome:'반겨 주는 중',petted:'쓰다듬 받는 중',item:'애착 물건 곁에서',come:'달려가는 중',lick:'핥아 주는 중',guard:'곁을 지키는 중',tower:'캣타워 정복',tail:'제 꼬리 잡기',beside:'네 곁에서',pond:'연못 구경',yawn:'하품',night:'잘 준비',house:'집에서 쉬는 중',box:'상자에 쏙',climb:'블록 정상 정복',hurdle:'훌쩍 뛰어넘기',fire:'불 쬐는 중',toy:'새 물건 구경',curious:'이게 뭐야?',bring:'선물 가져오는 중',
 sofa:'소파에서 쉬는 중',cook:'요리 중',bed:'자는 중',bench:'벤치에서 바람 쐬는 중',petpet:'쓰다듬는 중',gaze:'눈 맞추는 중',water:'꽃에 물 주는 중',stroll:'산책 중',throwball:'공 던져 주는 중',read:'책 읽는 중',control:'함께 노는 중',feed:'밥 챙겨 주는 중',help:'일 돕는 중',wiggle:'꼬물꼬물',held:'안겨 있는 중',grown:'쑥 컸어',gather:'재료 모으는 중',stool:'통나무 의자에서',admire:'흐뭇하게 구경 중'}
export const SEAT=.02
export class Life{
 constructor(hour,seed=Date.now()){this.r=(seed*2654435761)>>>0||7;this.t=0;this.h=hour;this.log=[];this.love=[0,0];this.items=[null,null];this.fx=[];this.made=[];this.tops=[];this.drops=[]
  const nt=this.night,mk=(i,x,z)=>({i,x,y:0,z,yaw:i,v:0,turn:0,pose:'stand',pt:0,look:null,act:'rest',gen:null,cur:null,air:null,carry:null,last:{},busy:0,energy:.75,food:.6+.3*this.rnd(),water:.6,fun:.4,social:.5,arouse:.2,groom:.5,path:null,pet:i<2})
  this.a=[mk(0,-1.6,-1),mk(1,1.4,-1.4),mk(2,-.9,-3.6),mk(3,.9,-3.6)];this.pets=this.a.slice(0,2);this.ball={x:2.2,y:.18,z:1.6,vx:0,vy:0,vz:0,by:null};this.me=null;this.a.forEach(p=>this.next(p))}
 // 자란 정도(n: 1~20, 없으면 예전처럼 다 할 줄 안다)와 성격
 setKid(i,n,t){const p=this.pets[i];p.n=n;p.size=n?shapeOf(i===1,n).s:1;p.lg=n?legs(n):null;p.tm=t?TEMPER[t][1]:null}
 // 안아 올리기, 내려놓기
 hold(p,q){q.ride=p;q.gen=q.cur=q.air=null;q.act='held';q.busy=this.t+3;p.baby=q}
 unhold(p){const q=p.baby;if(!q)return;p.baby=q.ride=null;const f=free(p.x+sin(p.yaw)*.9,p.z+cos(p.yaw)*.9);q.x=f[0];q.z=f[1];q.y=0;this.set(q,'petted',(function*(){yield{k:'pose',p:'shake',t:1.2};yield{k:'pose',p:'sit',t:3,look:p}})(),2)}
 get night(){return this.h>=22.5||this.h<6.5?1:0}
 rnd(){let r=this.r;r^=r<<13;r>>>=0;r^=r>>>17;r^=r<<5;r>>>=0;this.r=r;return r/4294967296}
 R(a,b){return a+(b-a)*this.rnd()}
 pick(a){return a[(this.rnd()*a.length)|0]}
 zone(p){return zoneAt(p.x,p.z)}
 spot(z){const q=zones[z];for(let k=0;k<30;k++){const x=this.R(q.x0+.8,q.x1-.8),y=this.R(q.z0+1,q.z1-1);if(!blocked(x,y)&&!blocked(x+.4,y)&&!blocked(x-.4,y))return[x,y]}return q.c}
 near(p,q){return hypot(p.x-q.x,p.z-q.z)}
 other(p){return p.pet?this.a[1-p.i]:this.a[5-p.i]}
 asleep(p){return p.pose==='sleep'||p.pose==='side'||p.anim==='lie'}
 // 아이들이 바라보고 따르는 사람: 내가 조종 중이면 나, 아니면 가까운 사람
 human(p){const m=this.me!=null?this.a[this.me]:null;if(m&&m.ctrl)return m;const [a,b]=[this.a[2],this.a[3]];return this.near(p,a)<=this.near(p,b)?a:b}
 set(p,name,gen,busy=0){if(!p.ctrl){const g=gen;gen=(function*(){yield{k:'down'};yield*g})()}p.act=name;p.gen=gen;p.cur=null;p.path=null;p.last[name]=this.t;p.busy=this.t+busy;p.anim=null;if(p.pet&&!['rest','me','sniff','follow','greet','loaf'].includes(name)){const l=this.log[this.log.length-1];if(!l||l[2]!==name||l[1]!==p.i)this.log.push([this.t,p.i,name,this.zone(p)]);if(this.log.length>80)this.log.shift()}}
 // ---------- 동작 조각 ----------
 *go(x,z,g='walk',o={}){return yield{k:'go',x,z,g,...o}}
 *to(q,g='walk',o={}){return yield{k:'go',q,g,...o}}
 *do(p,t,look,o){yield{k:'pose',p,t,look,...o}}
 *up(s,yaw){yield{k:'up',x:s[0],z:s[1],y:s[2],yaw}}
 *wake(p){if(this.asleep(p)){yield*this.do('lie',this.R(.8,1.6));if(this.rnd()<.6)yield*this.do('yawn',2.4);yield*this.do('stretch',5);if(this.rnd()<.4)yield*this.do('shake',1.4)}}
 // ---------- 만들어 놓은 물건 ----------
 setMade(list){const old=this.made;this.made=list;const cover=new Set(list.filter(m=>m.y>0).map(m=>m.x+','+m.z+','+m.y));this.tops=list.filter(m=>THINGS[m.k].block&&!cover.has(m.x+','+m.z+','+(m.y+1))).map(m=>[m.x,m.z,m.y+1])
  // 앉아 있던 물건이 사라졌으면 내려온다
  for(const p of this.a){const w=old.find(m=>hypot(m.x-p.x,m.z-p.z)<.8&&p.y>.05&&!list.some(n=>n.id===m.id&&n.x===m.x&&n.z===m.z));if(!w||p.ctrl)continue;p.air=null;if(p.pet)this.set(p,'rest',(function*(){yield{k:'pose',p:'alert',t:1}})());else if(p.anim==='sit'){p.anim=null;p.y=0;const f=free(p.x,p.z);p.x=f[0];p.z=f[1];this.next(p)}}}
 taken(p,m,r=1){return this.a.some(q=>q!==p&&hypot(q.x-m.x,q.z-m.z)<r)}
 side(m,d){const a=m.r*PI/2;return[m.x+sin(a)*d,m.z+cos(a)*d]}
 drop_(m,x,z){if(this.drops.length>7)return;const f=free(x,z);this.drops.push({m,x:f[0],z:f[1],id:this.t+this.rnd()})}
 // 블록 더미의 꼭대기까지 두 칸씩 밟고 오르는 길
 climbWay(mx=9){const T=this.tops.filter(q=>q[2]<=mx).sort((a,b)=>b[2]-a[2]);for(const g of T.slice(0,6)){let c=g;const w=[g],seen=new Set([g]);while(c&&c[2]>2){const n=T.filter(q=>!seen.has(q)&&q[2]<c[2]&&c[2]-q[2]<=2&&hypot(q[0]-c[0],q[1]-c[1])<2.4).sort((a,b)=>a[2]-b[2])[0];if(n){w.unshift(n);seen.add(n)}c=n}if(c&&!this.taken(null,{x:g[0],z:g[1]},.8))return w}return null}
 // 물건마다 쓰는 법
 *use(p,m){const S=this,cat=p.i===1,k=m.k,yaw=m.r*PI/2,o=this.other(p)
  if(k==='house'||k==='tent'){const f=S.side(m,2.3);yield*S.go(f[0],f[1]);if(S.taken(p,m)||!S.made.includes(m))return;yield*S.up([m.x,m.z,.1],yaw);if(cat)yield*S.do('knead',3);yield*S.do(cat?'loaf':'lie',S.R(7,14));if(p.energy<.7||S.night)yield*S.do('sleep',S.R(50,140),null,{fx:'sleep'});return}
  if(k==='box'){yield*S.go(...S.side(m,1.3));if(S.taken(p,m,.8)||!S.made.includes(m))return;if(!cat){yield*S.do('sniff',2,m);yield*S.do('tilt',2,m);return}yield*S.do('crouch',.9,m);yield*S.up([m.x,m.z,.1],yaw);yield*S.do('knead',2);yield*S.do('loaf',S.R(9,20));if(p.energy<.7)yield*S.do('sleep',S.R(40,110),null,{fx:'sleep'});return}
  if(k==='hurdle'){for(let n=0;n<(cat?1:3);n++){const s=n%2?-1:1,a=S.side(m,1.75*s),b=S.side(m,-1.55*s);if(blocked(...a)||blocked(...b))return;yield*S.go(a[0],a[1],'run',{fx:'fun'});if(!S.made.includes(m))return;yield{k:'up',x:b[0],z:b[1],y:0,h:1.25}}yield*S.do(cat?'sit':'bow',2,o,{fx:'fun'});return}
  if(k==='fire'){const a=p.i*1.7+S.R(-.4,.4)+.4;yield*S.go(m.x+sin(a)*2,m.z+cos(a)*2);yield{k:'face',q:m};yield*S.do('sit',2.5,m);yield*S.do(cat?'loaf':'lie',S.R(12,26),m,{fx:'social'});return}
  if(k==='rug'){yield*S.go(m.x+S.R(-.6,.6),m.z);yield*S.do(cat?'knead':'sniff',2);yield*S.do(S.rnd()<.4?'belly':cat?'loaf':'lie',S.R(7,14));return}
  if(THINGS[k].block){if(cat){const w=S.climbWay(p.n?p.n<16?0:p.n<17?2:9:9);if(w){yield*S.go(w[0][0],w[0][1]+1.3,'trot');for(const q of w)yield*S.up(q);if(p.y>.05){yield*S.do('watch',S.R(3,6),o);yield*S.do('loaf',S.R(8,18))}return}}}
  yield*S.to(m,'walk',{near:1.5});yield{k:'face',q:m};yield*S.do('sniff',S.R(1.5,2.6),m);if(k==='wheel')yield*S.do(cat?'watch':'tilt',S.R(5,9),[m.x,1.4,m.z]);else if(k==='snow')yield*S.do(cat?'hiss':'bow',1.6,m,{fx:'fun'});else yield*S.do('sit',2,m)}
 // 새로 놓인 물건은 둘이 달려와 확인한다
 curious(m){for(const q of this.pets){if(q.ride||q.n&&q.n<5||this.asleep(q)||this.t<q.busy||q.y>.05||hypot(q.x-m.x,q.z-m.z)>16)continue;const S=this,cat=q.i===1,mine=THINGS[m.k].block?cat:m.k==='box'?cat:m.k==='house'?!cat:true;this.set(q,'curious',(function*(){yield*S.to(m,cat?'trot':'run',{near:1.7});yield{k:'face',q:m};yield*S.do(cat?'alert':'tilt',1,m);if(mine)yield*S.use(q,m);else{yield*S.do('sniff',2,m);yield*S.do('sit',2,S.human(q))}})(),3)}}
 // ---------- 강아지, 고양이 ----------
 next(p){return p.pet?this.nextPet(p):this.nextMan(p)}
 // 1~3단계: 방석 둘레에서 꼬물거린다
 nextBaby(p){const S=this,o=this.other(p),B=spots.dogBed,hu=this.human(p),cat=p.i===1,far=hypot(p.x-B[0],p.z-B[1])>2.6,r=S.rnd(),at=[B[0]+(cat?.34:-.34),B[1]+S.R(-.15,.15)];
  if(p.food<.35)return this.set(p,'eat',(function*(){yield*S.do('eat',7,null,{fx:'food'});yield*S.do('lie',3)})());
  if(far||r<.3)return this.set(p,'wiggle',(function*(){yield*S.go(far?at[0]:B[0]+S.R(-1.7,1.7),far?at[1]:B[1]+S.R(-1.2,1.4),'walk',{near:.2,max:60});yield*S.do(p.n>2?'sniff':'lie',S.R(1.5,3))})());
  if(r<.42&&p.n>1)return this.set(p,'me',(function*(){yield*S.do(S.pick(['sit','yawn','tilt']),S.R(2,4),S.near(p,hu)<8?hu:null)})());
  if(r<.5&&p.n>2)return this.set(p,'wiggle',(function*(){yield*S.do('belly',S.R(3,5),null,{fx:'fun'})})());
  this.set(p,o.n&&o.n<4?'cuddle':'nap',(function*(){yield*S.go(at[0],at[1],'walk',{near:.12,max:40});yield{k:'yaw',yaw:cat?-.5:.5};yield*S.do('lie',2);yield*S.do(S.rnd()<.8?'sleep':'side',S.R(20,70),null,{fx:'sleep'})})())}
 nextPet(p){if(p.n&&p.n<4)return this.nextBaby(p);const S=this,o=this.other(p),cat=p.i===1,C=[],nt=this.night,z=this.zone(p),same=this.near(p,o)<9,os=this.asleep(o),hu=this.human(p),hn=this.near(p,hu)<10&&!this.asleep(hu),small=p.n&&p.n<11,tired=clamp(1.02-p.energy+nt*.5-p.arouse+(p.n&&p.n<8?.3:0),0,2),act=1-clamp(tired-.4,0,.8)
  const A=(n,base,cool,f)=>{if(p.n&&!canDo(p.n,n))return;const l=p.last[n]??-1e9;C.push([base*(p.tm?.[n]||1)*clamp((S.t-l)/cool,.04,1)+S.rnd()*.32,n,f])}
  A('eat',p.food<.4?1.6*(1-p.food):0,200,function*(){const b=spots.bowlFood;yield*S.go(b[0]-(cat?1.0:1.25),b[1]+.0,p.food<.2?'trot':'walk',{exact:1});yield*S.do('eat',S.R(8,13),b,{fx:'food'});yield*S.do('stand',1,hu);if(cat)yield*S.do('groom',S.R(4,7),null,{fx:'groom'})})
  A('drink',p.water<.45?1.4*(1-p.water):0,150,function*(){const b=spots.bowlWater;yield*S.go(b[0]-(cat?1.0:1.25),b[1],'walk',{exact:1});yield*S.do('drink',S.R(5,8),b,{fx:'water'});yield*S.do('stand',1)})
  if(tired>.55){
   if(small)A(nt?'sleep':'nap',tired*1.2,1,function*(){const b=spots.dogBed;yield*S.go(b[0]+(cat?.4:-.4)*p.size,b[1],'slow',{exact:1});yield*S.do('tail',1.6,null,{spin:1});yield*S.do('lie',S.R(2,4));yield*S.do(S.rnd()<.75?'sleep':'side',nt?S.R(200,500):S.R(60,160),null,{fx:'sleep'})});
   else if(nt)A('sleep',tired*1.2,1,function*(){const b=cat?spots.bed2:spots.bed;yield*S.go(b[0],b[1]+1.8,'slow');yield*S.up(b,cat?.5:-.5);if(cat)yield*S.do('knead',S.R(3,6));yield*S.do('sit',2);yield*S.do('lie',S.R(3,6));yield*S.do('sleep',S.R(300,900),null,{fx:'sleep'})})
   if(os&&o.y<.05)A('cuddle',tired*1.25,60,function*(){yield*S.to(o,'slow',{side:.72,near:.12});yield*S.do('stand',1,o);yield*S.do('rub',2);yield{k:'yaw',yaw:o.yaw};yield*S.do(cat?'loaf':'lie',S.R(3,6),o);yield*S.do('sleep',S.R(120,300),null,{fx:'sleep'})})
   if(!small)A('nap',tired*(nt?.6:1),1,function*(){if(cat){const w=S.pick([[spots.couch,.2],[[spots.tower[0]+.1,spots.tower[1],2.12],.1],[spots.armchair,.6],[spots.bed2,.3]]);const f=free(w[0][0],w[0][1]+1.6);yield*S.go(f[0],f[1]);yield*S.up(w[0],w[1]);yield*S.do('knead',S.R(3,5));yield*S.do('loaf',S.R(4,9));yield*S.do(S.rnd()<.7?'sleep':'side',S.R(90,240),null,{fx:'sleep'})}
     else{const w=S.rnd()<.55?spots.dogBed:S.pick([spots.front,spots.sun,[10.4,-1.2]]);yield*S.go(w[0],w[1],'slow',{exact:1});yield*S.do('sniff',1.6);yield*S.do('tail',2.2,null,{spin:1});yield*S.do('lie',S.R(3,6));yield*S.do(S.rnd()<.7?'sleep':'side',S.R(90,240),null,{fx:'sleep'})}})
   if(S.items[p.i])A('item',tired*1.05,200,function*(){const w=[p.i?2.9:-2.6,-3.9];yield*S.go(w[0]+(cat?-.7:.9),w[1]+.4,'slow');yield*S.do('sniff',2);yield*S.do('lie',4);yield*S.do('sleep',S.R(90,200),null,{fx:'sleep'})})}
  A('sniff',.42*act,18,function*(){const zz=S.rnd()<.45?S.pick(nt?['home','bed','food']:['home','food','bed','play','play','play']):z;for(let k=0;k<1+S.rnd()*3;k++){const s=S.spot(zz);yield*S.go(s[0],s[1],S.rnd()<.45?'trot':'walk');yield*S.do('sniff',S.R(1.2,3));if(S.rnd()<.3)yield*S.do('sniffup',1.4)}})
  A('rest',.26+.4*(1-act),30,function*(){yield*S.do('sit',S.R(2,4),hn?hu:null);yield*S.do(cat?'loaf':'lie',S.R(6,14),hn?hu:null)})
  A('zoom',(p.energy-.4)*(1.1-p.fun)*(cat?.9:1.05)*act,70,function*(){for(let k=0;k<4+S.rnd()*4;k++){const s=S.spot(S.rnd()<.4&&!nt?S.pick(['home','play','food']):S.zone(p));yield*S.go(s[0],s[1],'run',{near:.6,fx:'fun'});if(S.rnd()<.3)yield{k:'hop',h:.7}}yield*S.do(cat?'crouch':'bow',1.4,o);yield*S.do(cat?'sit':'lie',3)})
  if(S.near(p,S.ball)<14)A('ball',(1.1-p.fun)*.75*act,50,function*(){for(let k=0;k<2+S.rnd()*3;k++){yield*S.to(S.ball,'run',{near:cat?.75:.95});yield*S.do(cat?'bat':'bow',S.R(.6,1.2),S.ball,{fx:'fun'});S.kick(p,S.R(3,6.5))}yield*S.do('sit',2,S.ball)})
  if(hn)A('me',(cat?.24:.5)+p.arouse*.5,25,function*(){yield*S.to(hu,p.arouse>.4&&!cat?'run':'trot',{near:1.7});yield*S.do(cat?S.pick(['sit','rub']):S.pick(['tilt','sit','paw','beg']),S.R(2.5,5),hu,{fx:'social'});if(cat&&S.rnd()<.5)yield*S.do('loaf',S.R(4,9),hu)})
  if(hn&&!cat)A('follow',.5*act+.25*(1-p.social),20,function*(){yield{k:'go',q:hu,g:'trot',near:1.9,follow:S.R(8,18),fx:'social'};yield*S.do('sit',2,hu)})
  if(hn&&hu.anim==='sit')A('beside',(cat?.62:.6),60,function*(){if(cat&&hu.seat==='couch'){yield*S.go(0,-4.2);yield*S.up(spots.couch,.1);yield*S.do('knead',3);yield*S.do('loaf',S.R(12,26),hu,{fx:'social'})}else{yield*S.to(hu,'walk',{near:1.6});yield*S.do('beg',2,hu);yield*S.do('lie',S.R(9,20),null,{fx:'social'})}})
  if(same&&!os&&o.y<.05){
   A('greet',.2+.3*(1-p.social),50,function*(){if(yield*S.to(o,'walk',{flank:1.5,near:.15})){yield{k:'face',q:o};if(S.t>o.busy&&!S.asleep(o)&&!o.ctrl)S.set(o,'greet',(function*(){yield{k:'face',q:p};yield*S.do('sniff',1.6,p,{fx:'social'});yield*S.do('stand',1,p)})(),3);yield*S.do('sniff',1.6,o,{fx:'social'});yield*S.do('stand',1,o)}})
   A('play',(1.05-p.fun)*.85*act*(cat?.6:1),45,function*(){if(yield*S.to(o,'trot',{flank:1.8,near:.2})){yield{k:'face',q:o};yield*S.do(cat?'crouch':'bow',1.8,o);if(S.t>o.busy&&(!p.n||p.n>8)&&(!o.n||o.n>8)&&S.rnd()<.35+.7*(1-o.fun)){const zz=S.zone(p),run=S.pick([p,o]),cha=run===p?o:p,out=!nt&&S.rnd()<.5;S.set(run,'chase',(function*(){for(let k=0;k<5+S.rnd()*4;k++){const s=S.spot(out?(k%3?'play':S.pick(['home','play'])):k%2?zz:S.pick(['home','food','bed']));yield*S.go(s[0],s[1],'run',{near:.8,fx:'fun'});if(S.rnd()<.25)yield{k:'hop',h:.8}}yield*S.do(run.i?'sit':'lie',2.5,cha)})(),6);S.set(cha,'chase',(function*(){for(let k=0;k<4;k++){yield*S.to(run,'run',{near:1.5,fx:'fun',max:7});yield{k:'hop',h:.5};yield*S.do(cha.i?'bat':'bow',.7,run)}yield*S.do(cha.i?'loaf':'lie',3,run)})(),6)}else{S.set(o,'rest',(function*(){yield{k:'face',q:p};yield*S.do(o.i?'hiss':'tilt',1.4,p);const s=S.spot(S.zone(o));yield*S.go(s[0],s[1]);yield*S.do('sit',3)})(),2);yield*S.do('tilt',2.4,o)}}})
   if(cat)A('stalk',(1.1-p.fun)*.7*act,70,function*(){yield*S.to(o,'slow',{near:3.4});yield{k:'face',q:o};yield*S.do('crouch',S.R(1.6,2.8),o);yield*S.to(o,'run',{near:1.5});yield{k:'hop',h:.6,q:o};yield*S.do('bat',1.3,o,{fx:'fun'});if(S.t>o.busy)S.set(o,'chase',(function*(){yield*S.do('alert',.5,p);yield*S.to(p,'run',{near:1.5,max:5,fx:'fun'});yield*S.do('bow',1.6,p)})(),3);const s=S.spot(S.zone(p));yield*S.go(s[0],s[1],'run',{fx:'fun'});yield*S.do('sit',2,o)})
   if(cat)A('rub',.16+.25*(1-p.social),80,function*(){yield*S.to(o,'walk',{near:1.2});yield*S.do('rub',2.6,o,{fx:'social'})})
   if(!cat&&S.near(p,S.ball)<12)A('fetch',.4*act,90,function*(){yield*S.to(S.ball,'trot',{near:1});if(S.grab(p)){yield*S.to(o,'trot',{flank:1.9,near:.2});yield{k:'face',q:o};S.drop(p);yield*S.do('bow',2,o)}})}
  if(same&&(os||['lie','loaf'].includes(o.pose))&&o.y<.05)A('lick',(cat?.36:.28)+.2*(1-p.social),120,function*(){yield*S.to(o,'slow',{flank:1.05,near:.12});yield{k:'face',q:o};yield*S.do('sniff',1.2,o);yield*S.do('lick',S.R(4,8),o,{fx:'social'});yield*S.do(cat?'loaf':'lie',S.R(6,14),o)})
  if(cat){
   A('groom',.2+.7*(1-p.groom),60,function*(){yield*S.do('sit',.8);yield*S.do('groom',S.R(6,11),null,{fx:'groom'});if(S.rnd()<.5)yield*S.do('groomside',S.R(4,6),null,{fx:'groom'})})
   A('tower',.55*act,80,function*(){const q=spots.tower;yield*S.go(q[0]-1.5,q[1]+1.1,'trot');yield*S.up([q[0]-.42,q[1]-.15,1.29],.4);yield*S.do('stand',.5);yield*S.up([q[0]+.05,q[1],2.12],.1);yield*S.do('watch',S.R(4,8),o);yield*S.do('loaf',S.R(6,14))})
   A('window',.42*act,120,function*(){yield*S.go(0,-4.2);yield*S.up([.1,-6.05,.62],PI*.86);yield*S.do('watch',S.R(6,12),[2,3,-16]);yield{k:'yaw',yaw:.2};yield*S.do('loaf',S.R(4,8))})
   A('loaf',.32,60,function*(){const s=S.rnd()<.5?spots.sun:S.spot(z);yield*S.go(s[0],s[1]);yield*S.do('loaf',S.R(8,18),hn?hu:null)})
   if(z==='play'&&!nt)A('butterfly',.8*act,50,function*(){for(let k=0;k<4;k++){const f=S.fly||S.spot('play');yield*S.do('crouch',S.R(.6,1.2),[f[0],1.6,f[1]]);yield*S.go(f[0],f[1],'run',{near:.9,fx:'fun'});yield{k:'hop',h:1.1}}yield*S.do('sit',2.5)})
  }else{
   A('scratch',.16,70,function*(){yield*S.do('scratch',S.R(2,3));yield*S.do('shake',1.4)})
   A('tail',.26*act*(1.2-p.fun),90,function*(){yield*S.do('tail',S.R(2.5,4),null,{spin:5.2,fx:'fun'});yield*S.do('sit',2)})
   A('roll',(z==='play'?.42:.18)*act,90,function*(){yield*S.do('lie',1);yield*S.do('belly',S.R(3,5.5),null,{fx:'fun'});yield*S.do('shake',1.4)})
   if(!nt)A('dig',(z==='play'?.6:.18)*act,130,function*(){const d=spots.dig;yield*S.go(d[0]+S.R(-.6,.6),d[1]+S.R(-.4,.4),'trot');yield*S.do('sniff',1.4);yield*S.do('dig',S.R(3,6),null,{fx:'fun'});if(S.rnd()<.7)S.drop_(S.rnd()<.3?'g':'s',p.x+sin(p.yaw)*.9,p.z+cos(p.yaw)*.9);yield*S.do('sniffup',1.4)})}
  if(!nt)A('pond',.2*act,200,function*(){const q=spots.pond;yield*S.go(q[0]+.9,q[1]+.6);yield{k:'face',q:{x:q[0]-1.6,z:q[1]}};yield*S.do('sniff',2.2);yield*S.do('watch',S.R(3,7),[q[0]-1.6,0,q[1]])})
  if(S.made.length){const by=(...k)=>S.made.filter(m=>k.includes(m.k)&&!S.taken(p,m)&&hypot(m.x-p.x,m.z-p.z)<26),act1=(n,l,b,c)=>{if(l.length)A(n,b,c,()=>S.use(p,S.pick(l)))}
   act1('house',by(...(cat?['tent']:['house','tent'])),.3+tired*.5,240);act1('hurdle',by('hurdle'),(cat?.2:.62)*act*(1.2-p.fun),90);act1('fire',by('fire'),nt||S.h>17?.66:.3,150);act1('toy',by('wheel','snow','pot','rug','lamp','table'),.4*act,80)
   if(cat){act1('box',by('box'),.5+tired*.3,200);if(S.tops.length>0&&S.climbWay(p.n&&p.n<17?2:9))act1('climb',S.made.filter(m=>THINGS[m.k].block).slice(0,1),.62*act,100)}}
  if(!nt&&hn&&S.drops.length<6)A('bring',.34*act,cat?260:300,function*(){const s=S.spot('play');yield*S.go(s[0],s[1],'trot');yield*S.do(cat?'crouch':'dig',S.R(1.5,3));yield*S.to(hu,cat?'walk':'trot',{near:1.6});yield{k:'face',q:hu};yield*S.do(cat?'sniff':'bow',1,hu);S.drop_(S.rnd()<(p.n>19?.4:p.n>16?.25:.14)?'g':S.pick(cat?['c','f','c']:['w','s','w']),p.x+sin(p.yaw)*.7,p.z+cos(p.yaw)*.7);yield*S.do('sit',3,hu)})
  if(p.n&&!nt&&S.drops.length<6)A('help',.36*act,220,function*(){const l=nodes.filter(a=>a[4]===(cat?'bush':'tree')),n=S.pick(l);yield*S.go(n[1]+S.R(-.5,.5),n[2]+(cat?1.3:-1.4),'trot');yield{k:'face',q:{x:n[1],z:n[2]}};yield*S.do(cat?'bat':'beg',2.6,[n[1],1.4,n[2]]);S.drop_(n[0],p.x+S.R(-.7,.7),p.z+S.R(-.4,.8));yield*S.do('sit',2,hu)})
  C.sort((a,b)=>b[0]-a[0]);const [,n,f]=C[0]||[0,'rest',function*(){yield*S.do('sit',4)}];this.set(p,n,(function*(){if(!['nap','sleep','cuddle'].includes(n))yield*S.wake(p);yield*f()})())}
 // ---------- 우리 두 사람 ----------
 nextMan(p){const S=this,o=this.other(p),nt=this.night,C=[],L=p.i===2?-1:1,A=(n,b,c,f)=>{const l=p.last[n]??-1e9;C.push([b*clamp((S.t-l)/c,.03,1)+S.rnd()*.3,n,f])},sit=function*(x,z,y,yaw,seat,t){const f=free(x,z+1.7);yield*S.go(f[0],f[1]);yield{k:'sit',x,z,y,yaw,t,seat}}
  if(nt){A('bed',2,1,function*(){yield*S.go(11+L*1.1,-3.6);yield{k:'lie',x:11+L*.72,z:-6.4,y:.80,yaw:0,t:S.R(200,500)}})}
  A('sofa',.55,110,()=>sit(L*.72,-6.05,.12,0,'couch',S.R(12,26)))
  A('petpet',.55,75,function*(){const q=S.pick(S.pets);if(q.y>.05||S.t<q.busy){yield*S.do('idle',1.5);return}if(yield*S.to(q,'walk',{near:1.55}))S.stroke(p,q);yield*S.do('stroke',2.8,q);yield*S.do('idle',1,q)})
  A('cook',S.h>17&&S.h<20||S.h>7&&S.h<9||S.h>11.5&&S.h<13?.8:.25,120,function*(){yield*S.go(-9.2+L*.4,-5.3);yield{k:'yaw',yaw:PI};yield*S.do('use',S.R(5,9),[-9,1,-7]);yield*S.go(-11,-5.3);yield{k:'yaw',yaw:PI};yield*S.do('use',S.R(3,6),[-11,1,-7])})
  if(!nt)A('stroll',.45,70,function*(){for(let k=0;k<2+S.rnd()*2;k++){const s=S.spot('play');yield*S.go(s[0],s[1]);yield*S.do('idle',S.R(1.5,3.5))}})
  if(!nt)A('bench',.3,120,()=>sit(-5.5,6.05,.02,0,'bench',S.R(12,24)))
  if(!nt)A('water',.28,150,function*(){for(const x of[-9.4,5.4,8]){yield*S.go(x,6.5);yield{k:'yaw',yaw:PI};yield*S.do('use',3,[x,.5,5])}})
  A('throwball',.62,60,function*(){if(yield*S.to(S.ball,'trot',{near:1})){if(S.grab(p)){yield*S.do('pick',1.1);const d=S.pets[0];yield{k:'face',q:d};S.throwBall(p,S.R(4,7));yield*S.do('throw',1.1);yield*S.do('cheer',2)}}})
  if(!S.asleep(o)&&o.y<.05&&!o.ctrl&&S.t>o.busy)A('gaze',.60,95,function*(){if(yield*S.to(o,'walk',{near:1.15}))S.gaze(p,o)})
  A('armchair',.22,120,()=>sit(-4.05,-5.15,.12,.785,'armchair',S.R(12,22)))
  if(!nt&&S.drops.length<5)A('gather',.3,170,function*(){const n=S.pick(nodes);yield*S.go(n[1],n[2]+(n[4]==='bush'?1.3:-1.3));yield{k:'face',q:{x:n[1],z:n[2]}};yield*S.do('use',2.6,[n[1],1.2,n[2]]);S.drop_(n[0],p.x+S.R(-.8,.8),p.z+S.R(-.8,.8));yield*S.do('idle',1.5)})
  if(S.made.length){const st=S.made.filter(m=>m.k==='stool'&&!S.taken(p,m)),ad=S.made.filter(m=>m.y<.5&&!THINGS[m.k].flat);if(st.length&&!nt)A('stool',.36,170,()=>{const m=S.pick(st);return sit(...S.side(m,.26),SEAT,m.r*PI/2,'stool',S.R(12,24))});if(ad.length&&!nt)A('admire',.32,140,function*(){const m=S.pick(ad);yield*S.to(m,'walk',{near:1.9});yield{k:'face',q:m};yield*S.do('idle',S.R(3,5),[m.x,1,m.z])})}
  C.sort((a,b)=>b[0]-a[0]);this.set(p,C[0][1],C[0][2]())}
 // ---------- 사람이 거는 행동 ----------
 // 둘이 마주 서서 손을 잡고 눈을 맞춘다
 gaze(p,o){const S=this,gap=.92,dx=o.x-p.x,dz=o.z-p.z,d=hypot(dx,dz)||1,m=[(p.x+o.x)/2,(p.z+o.z)/2],pose=(a,b,s)=>(function*(){yield{k:'slide',x:m[0]+s*dx/d*gap/2,z:m[1]+s*dz/d*gap/2,q:b,t:.5};yield*S.do('gaze',s<0?6:6.4,b);yield*S.do('idle',1,b)})();if(blocked(m[0]-dx/d*gap/2,m[1]-dz/d*gap/2)||blocked(m[0]+dx/d*gap/2,m[1]+dz/d*gap/2))return;if(!p.ctrl)this.set(p,'gaze',pose(p,o,-1),7);else{p.x=m[0]-dx/d*gap/2;p.z=m[1]-dz/d*gap/2}if(!o.ctrl)this.set(o,'gaze',pose(o,p,1),7);this.fx.push(['heart',p.i,3],['heart',o.i,3])}
 stroke(p,q){const S=this,cat=q.i===1;this.love[q.i]++;q.social=min(1,q.social+.4);q.arouse=max(q.arouse,.5);this.fx.push(['heart',q.i,this.asleep(q)?2:5]);if(this.asleep(q)){this.set(q,'petted',(function*(){yield*S.do('loaf',2.4,p);yield*S.do(cat?'loaf':'lie',4,p);yield*S.do('sleep',30,null,{fx:'sleep'})})(),3);return}
  if(q.y>.05){q.cur=null;q.gen=(function*(){yield*S.do('loaf',4,p)})();q.act='petted';return}
  this.set(q,'petted',(function*(){yield{k:'face',q:p};yield*S.do('enjoy',3.2,p);if(S.love[q.i]>3)yield*S.do(cat?(S.rnd()<.5?'belly':'rub'):S.pick(['paw','belly','beg']),3,p);yield*S.do('sit',1.6,p)})(),4)}
 call(p){const S=this;for(const q of this.pets){if(q.ride)continue;q.arouse=.9;if(q.n&&q.n<7){this.set(q,'me',(function*(){if(S.asleep(q))yield*S.do('lie',1,p);if(q.n>3){yield{k:'face',q:p};yield*S.to(p,'walk',{near:1.8,max:6})}yield*S.do('tilt',2.5,p)})(),3);continue}this.set(q,'come',(function*(){if(q.i)yield*S.do(S.asleep(q)?'lie':'alert',1.2,p);yield*S.to(p,q.i?'trot':'run',{near:1.8});yield*S.do(q.i?'sit':'beg',2.5,p);yield*S.do('sit',3,p)})(),4)}}
 feed(kind){const S=this,b=kind?spots.bowlWater:spots.bowlFood;this.pets.forEach((q,k)=>{if(q.ride)this.unhold(q.ride);if(kind)q.water=.3;else q.food=.2;q.arouse=.8;if(q.n&&q.n<4)return this.set(q,kind?'drink':'eat',(function*(){yield*S.do('eat',8,null,{fx:kind?'water':'food'});yield*S.do('yawn',2.4);yield*S.do('sleep',30,null,{fx:'sleep'})})(),6);this.set(q,kind?'drink':'eat',(function*(){yield*S.go(b[0]-(q.i?1:1.25),b[1]+(k?.95:-.25),'run',{exact:1});yield*S.do(kind?'drink':'eat',9,b,{fx:kind?'water':'food'});yield*S.do(q.i?'groom':'enjoy',3)})(),6)})}
 gift(i,v){const S=this,q=this.pets[i];this.items[i]=v;q.arouse=.8;if(q.ride||q.n&&q.n<4)return;this.set(q,'item',(function*(){const w=[i?2.9:-2.6,-3.9];yield*S.go(w[0]+(i?-1:1.2),w[1]+.5,'run');yield{k:'face',q:{x:w[0],z:w[1]}};yield*S.do('sniff',2.4);yield*S.do(i?'rub':'bow',2.4);yield*S.do(i?'loaf':'lie',9)})(),8)}
 bedtime(){const S=this;for(const q of this.pets){if(q.ride)this.unhold(q.ride);if(q.n&&q.n<11){q.arouse=0;q.energy=.2;this.set(q,'night',(function*(){yield*S.do('yawn',2.4);const b=spots.dogBed;yield*S.go(b[0]+(q.i?.4:-.4)*q.size,b[1],'walk',{exact:1,max:40});yield*S.do('lie',2);yield*S.do('sleep',400,null,{fx:'sleep'})})(),30);continue}q.arouse=0;q.energy=.2;this.set(q,'night',(function*(){yield*S.do('sit',q.i?2:1);yield*S.do('yawn',2.4);const b=q.i?spots.bed2:spots.bed;yield*S.go(b[0],b[1]+1.8,q.i?'walk':'trot');yield*S.up(b,q.i?.5:-.5);yield*S.do('lie',3);yield*S.do('sleep',400,null,{fx:'sleep'})})(),30)}}
 welcome(p){const S=this;for(const q of this.pets)if(!(q.n&&q.n<4))this.set(q,'welcome',(function*(){yield*S.wake(q);if(q.i)yield*S.do('watch',1.6,p);yield*S.to(p,q.i?'trot':'run',{near:1.7});if(q.i){yield*S.do('sit',2,p);yield*S.do('rub',3,p)}else{yield*S.do('beg',2.2,p);yield{k:'hop',h:.5};yield*S.do('enjoy',2.6,p);yield*S.do('tail',1.6,null,{spin:6})}yield*S.do('sit',2.5,p)})(),6);this.pets.forEach(q=>q.arouse=q.i?.6:1)}
 // ---------- 공 ----------
 grab(p){const b=this.ball;if(b.by||hypot(b.x-p.x,b.z-p.z)>1.7)return false;b.by=p;p.carry='ball';return true}
 drop(p){const b=this.ball;if(b.by===p){b.by=null;p.carry=null;b.x=p.x+sin(p.yaw)*.9;b.z=p.z+cos(p.yaw)*.9;b.y=.5;b.vx=sin(p.yaw)*1.1;b.vz=cos(p.yaw)*1.1;b.vy=1}}
 kick(p,v){const b=this.ball;if(b.by||hypot(b.x-p.x,b.z-p.z)>1.8)return;const a=p.yaw+this.R(-.7,.7);b.vx=sin(a)*v;b.vz=cos(a)*v;b.vy=v*.42}
 throwBall(p,v){const b=this.ball,S=this;if(b.by!==p)return;b.by=null;p.carry=null;b.x=p.x+sin(p.yaw)*.6;b.z=p.z+cos(p.yaw)*.6;b.y=1.6;b.vx=sin(p.yaw)*v;b.vz=cos(p.yaw)*v;b.vy=4.6
  const [d,c]=this.pets;if((!d.n||d.n>7)&&!d.ride&&(!this.asleep(d)||this.rnd()<.5)){d.arouse=max(d.arouse,.7);this.set(d,'fetch',(function*(){yield*S.wake(d);yield*S.to(b,'run',{near:1,max:9});if(d.n&&d.n<14){yield*S.do('bow',1.2,b,{fx:'fun'});S.kick(d,3);return}if(S.grab(d)){yield*S.to(p,'trot',{near:1.7,max:12});yield{k:'face',q:p};S.drop(d);S.fx.push(['heart',0,3]);yield*S.do('bow',1.6,p);yield*S.do('tilt',2.5,p)}})(),8)}
  if((!c.n||c.n>7)&&!c.ride&&!this.asleep(c)&&c.y<.05&&this.rnd()<.6)this.set(c,'ball',(function*(){yield*S.do('crouch',1,b);yield*S.to(b,'run',{near:1.2,max:5});yield*S.do('sit',2,d)})(),3)}
 // ---------- 한 걸음 ----------
 tick(dt){this.t+=dt;for(const p of this.a){const s=this.asleep(p),k=dt/3600;if(p.pet){p.energy=clamp(p.energy+(s?9:p.v>2.5?-9:-2.2)*k,0,1);p.food=clamp(p.food-1.1*k,0,1);p.water=clamp(p.water-1.6*k,0,1);p.fun=clamp(p.fun-14*k,0,1);p.social=clamp(p.social-9*k,0,1);p.groom=clamp(p.groom-7*k,0,1);p.arouse=max(0,p.arouse-dt/120)}
   if(p.ctrl)continue;if(p.ride){const m=p.ride;p.x=m.x;p.z=m.z;p.yaw=m.yaw;p.y=2;p.v=0;p.pt+=dt;p.pose=p.energy<.35?'sleep':'loaf';p.look=null;p.social=min(1,p.social+dt*.02);continue}this.step(p,dt)}
  // 겹치지 않게 살짝 밀어낸다
  const r=[.62,.48,.42,.42];for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=this.a[i],b=this.a[j];if(a.ride||b.ride||a.y>.05||b.y>.05||a.air||b.air||a.anim==='sit'||b.anim==='sit')continue;let dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz)||.01;const cud=(a.act==='cuddle'||b.act==='cuddle')?.62:1,n=(r[i]*(a.size||1)+r[j]*(b.size||1))*cud;if(d<n){const m=min(n-d,2.2*dt),sa=this.asleep(a)?0:this.asleep(b)?1:.5;dx/=d;dz/=d;const mv=(p,x,z)=>{if(!blocked(p.x+x,p.z+z)){p.x+=x;p.z+=z}};mv(a,-dx*m*sa,-dz*m*sa);mv(b,dx*m*(1-sa),dz*m*(1-sa))}}
  const b=this.ball;if(b.by){const p=b.by;b.x=p.x;b.z=p.z;b.y=.6}else{b.vy-=13*dt;const nx=b.x+b.vx*dt,nz=b.z+b.vz*dt;if(blocked(nx,b.z))b.vx*=-.6;else b.x=nx;if(blocked(b.x,nz))b.vz*=-.6;else b.z=nz;b.y+=b.vy*dt;if(b.y<.18){b.y=.18;if(b.vy<-1){b.vy*=-.55;this.fx.push(['bounce'])}else b.vy=0;const f=Math.exp(-dt*1.5);b.vx*=f;b.vz*=f}if(blocked(b.x,b.z)){const q=free(b.x,b.z);b.x=q[0];b.z=q[1]}
   for(const p of this.a){const d=hypot(b.x-p.x,b.z-p.z);if(p.v>.8&&d<(p.pet?.6:.55)&&b.y<.6){const a=atan2(b.x-p.x,b.z-p.z);b.vx=sin(a)*(p.v+1.2);b.vz=cos(a)*(p.v+1.2);b.vy=1.6}}}}
 turn(p,y,k,dt){let d=y-p.yaw;d=atan2(sin(d),cos(d));const m=clamp(d,-k*dt,k*dt);p.yaw+=m;p.turn=m/dt;return abs(d)}
 step(p,dt){p.pt+=dt;p.turn=0;if(p.air){const a=p.air;a.t+=dt;const q=min(1,a.t/a.T);p.q=q;p.x=a.x+(a.x1-a.x)*q;p.z=a.z+(a.z1-a.z)*q;p.y=a.y+(a.y1-a.y)*q+a.h*4*q*(1-q);if(q>=1){p.y=a.y1;p.air=null;p.v=0;if(p.cur===a.s)p.cur={k:'land',t0:this.t,yaw:a.s.yaw}}return}let guard=0;while(!p.cur&&guard++<4){if(!p.gen){this.next(p)}const r=p.gen.next(p.ret);p.ret=undefined;if(r.done){p.gen=null;if(p.pose!=='stand'&&p.pet&&!this.asleep(p)){}this.next(p);continue}p.cur=r.value;p.cur.t0=this.t;p.path=null}
  const s=p.cur;if(!s)return;const el=this.t-s.t0,done=v=>{p.cur=null;p.ret=v},pose=n=>{if(p.pose!==n){p.pose=n;p.pt=0}},stop=()=>{p.v=max(0,p.v-dt*14)};if(s.fx)this.gain(p,s.fx,dt)
  if(s.k==='go'){p.anim=null;pose('stand');p.look=s.q&&s.q!==p?s.q:null;let tx=s.x,tz=s.z,near=s.near??.25;const q=s.q;if(q){tx=q.x;tz=q.z;if(q.pet&&p.pet&&!s.sz){s.sz=1;const f=((p.size||1)+(q.size||1))/2;if(s.flank)s.flank*=f;if(s.side)s.side*=f}if(s.flank){s.fs??=p.x<q.x?-1:1;let e=[q.x+s.fs*s.flank,q.z+.1];if(blocked(e[0],e[1])){s.fs=-s.fs;e=[q.x+s.fs*s.flank,q.z+.1]}[tx,tz]=blocked(e[0],e[1])?[q.x,q.z]:e;if(blocked(e[0],e[1]))near=s.flank}else if(s.side){tx=q.x+cos(q.yaw)*s.side;tz=q.z-sin(q.yaw)*s.side}}
   const d=hypot(tx-p.x,tz-p.z);if(s.follow){if(el>s.follow)return done(true);if(d<near){stop();this.turn(p,atan2(q.x-p.x,q.z-p.z),4,dt);p.x+=sin(p.yaw)*p.v*dt;p.z+=cos(p.yaw)*p.v*dt;return}}else if(d<=near)return done(true);if(el>(s.max||26)||q&&q.y>.05&&!s.flank&&d<1.8)return done(false)
   if(!p.path||s.pt<this.t||hypot(tx-p.gx,tz-p.gz)>(q?.9:.3)&&s.pt<this.t+.25){p.path=path(p.x,p.z,tx,tz);p.gx=tx;p.gz=tz;s.pt=this.t+(q?.5:3);if(s.exact)p.path[p.path.length-1]=[tx,tz]}
   if(!s.follow){const m=hypot(p.x-(s.wx??1e9),p.z-(s.wz??1e9));if(m>.25*(p.lg?min(1,p.lg[0]):1)){s.wx=p.x;s.wz=p.z;s.wt=this.t}else if(this.t-s.wt>1.6)return done(false)}
   let n=p.path[0];while(n&&p.path.length>1&&(hypot(n[0]-p.x,n[1]-p.z)<.1||hypot(n[0]-p.x,n[1]-p.z)<.45&&clear(p.x,p.z,p.path[1][0],p.path[1][1]))){p.path.shift();n=p.path[0]}if(!n)return done(true);if(p.path.length===1&&hypot(n[0]-p.x,n[1]-p.z)<.12)return done(true)
   let ax=n[0]-p.x,az=n[1]-p.z,L=hypot(ax,az)||1;ax/=L;az/=L;for(const o of this.a){if(o===p||o===q||o.y>.05)continue;const ox=o.x-p.x,oz=o.z-p.z,D=hypot(ox,oz),al=(ox*ax+oz*az);if(al>0&&D<1.6&&D<L+.4){const c=ax*oz-az*ox>0?-1:1,w=(1.6-D)*.7;ax+=-az*c*w;az+=ax*c*w}}
   const off=this.turn(p,atan2(ax,az),s.g==='run'?9:6.5,dt),mx=p.lg?(p.lg[1]?SP[p.i][s.g]:min(SP[p.i][s.g],SP[p.i].trot))*p.lg[0]:SP[p.i][s.g],w=off>1.2?.15:mx*clamp(1.2-off*.7,.25,1)*(p.path.length===1&&s.g!=='run'&&!s.follow?clamp(L*1.6,.35,1):1);p.v+=clamp(w-p.v,-dt*14,dt*9);const mx2=p.x+sin(p.yaw)*p.v*dt,mz=p.z+cos(p.yaw)*p.v*dt;if(s.exact&&d<1.6||!blocked(mx2,mz)||blocked(p.x,p.z)){p.x=mx2;p.z=mz}else{if(!blocked(mx2,p.z))p.x=mx2;else if(!blocked(p.x,mz))p.z=mz;s.stuck=(s.stuck||0)+dt;if(s.stuck>.6){s.stuck=0;const f=free(p.x,p.z);p.x+=(f[0]-p.x)*.5;p.z+=(f[1]-p.z)*.5;p.path=null}}return}
  if(s.k==='pose'){stop();p.x+=sin(p.yaw)*p.v*dt*(blocked(p.x+sin(p.yaw)*.4,p.z+cos(p.yaw)*.4)?0:1);p.z+=cos(p.yaw)*p.v*dt*(blocked(p.x+sin(p.yaw)*.4,p.z+cos(p.yaw)*.4)?0:1);if(p.pet)pose(s.p==='tail'?'sniff':s.p);else{pose(s.p);p.anim=s.p}p.look=s.look&&s.look.x==null?{x:s.look[0],y:s.look.length>2?s.look[1]:.2,z:s.look[s.look.length-1]}:s.look||null
   if(s.spin){p.yaw+=s.spin*dt;p.turn=s.spin}else if(p.look&&el<1.4&&p.y<.05&&!['lie','loaf','sleep','side','belly'].includes(s.p))this.turn(p,atan2(p.look.x-p.x,p.look.z-p.z),5,dt)
   if(s.fx==='sleep'&&el>20&&p.energy>.97&&!this.night)return done(true);if(el>=s.t)done(true);return}
  if(s.k==='slide'){stop();pose('stand');s.x0??=p.x;s.z0??=p.z;const q=min(1,el/s.t),e=q*q*(3-2*q);p.x=s.x0+(s.x-s.x0)*e;p.z=s.z0+(s.z-s.z0)*e;this.turn(p,atan2(s.q.x-p.x,s.q.z-p.z),8,dt);if(q>=1)done(true);return}
  if(s.k==='face'||s.k==='yaw'){stop();pose('stand');if(this.turn(p,s.k==='yaw'?s.yaw:atan2(s.q.x-p.x,s.q.z-p.z),7,dt)<.12||el>1.4)done(true);return}
  if(s.k==='up'||s.k==='down'||s.k==='hop'){{if(s.k==='down'){if(p.y<.05)return done(true);const f=free(p.x,p.z+1.5);s.x=f[0];s.z=f[1];s.y=0}if(s.k==='up'&&(hypot(s.x-p.x,s.z-p.z)>3.4||p.n&&p.n<11&&s.y>.35))return done(false);if(s.k==='hop'){const q=s.q,a=q?atan2(q.x-p.x,q.z-p.z):p.yaw,l=min(1.1,.3+p.v*.25),x=p.x+sin(a)*l,z=p.z+cos(a)*l;s.x=blocked(x,z)?p.x:x;s.z=blocked(x,z)?p.z:z;s.y=0}
     if(s.k!=='hop'&&this.turn(p,atan2(s.x-p.x,s.z-p.z),9,dt)>.35&&el<.7){stop();pose('stand');return}pose('stand');const o=this.other(p);if(s.k==='up'&&o.y>.05&&hypot(o.x-s.x,o.z-s.z)<.9&&abs(o.y-s.y)<.4)s.x+=o.x>=s.x?-.95:.95;p.air={s,x:p.x,y:p.y,z:p.z,x1:s.x,y1:s.y,z1:s.z,t:0,T:s.k==='hop'?.42:.52+abs(s.y-p.y)*.12,h:s.h||.35+max(0,s.y-p.y)*.35};return}}
  if(s.k==='land'){if(s.yaw==null||this.turn(p,s.yaw,7,dt)<.1||el>.9)done(true);return}
  if(s.k==='sit'||s.k==='lie'){if(s.f==null){if(hypot(s.x-p.x,s.z-p.z)>3.3)return done(false);s.f=0;s.x0=p.x;s.z0=p.z;s.y0=p.y;p.v=0}s.f=min(1,s.f+dt/(s.k==='lie'?1.1:.6));const e=s.f*s.f*(3-2*s.f);p.x=s.x0+(s.x-s.x0)*e;p.z=s.z0+(s.z-s.z0)*e;p.y=s.y0+(s.y-s.y0)*e;this.turn(p,s.yaw,9,dt);p.anim=s.k;p.pose=s.k;p.seat=s.seat;const h=this.pets.find(q=>this.near(p,q)<5);p.look=s.k==='sit'?h:null;if(el>s.t&&!p.ctrl){const f=free(s.x,s.z+1.7);p.cur={k:'rise',t0:this.t,x0:p.x,z0:p.z,y0:p.y,x:f[0],z:f[1]};p.anim=null}return}
  if(s.k==='rise'){pose('stand');const q=min(1,el/.5);p.x=s.x0+(s.x-s.x0)*q;p.z=s.z0+(s.z-s.z0)*q;p.y=s.y0*(1-q);if(q>=1){p.y=0;done(true)}return}
  done(true)}
 gain(p,n,dt){if(n==='food')p.food=min(1,p.food+.09*dt);else if(n==='water')p.water=min(1,p.water+.12*dt);else if(n==='groom')p.groom=min(1,p.groom+.08*dt);else if(n==='fun')p.fun=min(1,p.fun+.05*dt);else if(n==='social')p.social=min(1,p.social+.08*dt)}
 // 조종: jx, jz 는 월드 방향(-1~1). 가구에 부딪히면 미끄러진다
 drive(p,jx,jz,dt){const m=min(1,hypot(jx,jz));if(m<.12){p.v=max(0,p.v-dt*16)}else{if(p.anim==='sit'||p.anim==='lie'||p.y>0){const f=free(p.x,p.z+1.4);p.x=f[0];p.z=f[1];p.y=0;p.anim=null}p.anim=null;p.air=null;p.pose='stand';p.cur=null;this.turn(p,atan2(jx,jz),12,dt);const t=m>.82?SP[p.i].run:1+m*2.1;p.v+=clamp(t-p.v,-dt*18,dt*14)}
  if(p.v>.02){const x=p.x+sin(p.yaw)*p.v*dt,z=p.z+cos(p.yaw)*p.v*dt;if(!blocked(x,z)){p.x=x;p.z=z}else if(!blocked(x,p.z))p.x=x;else if(!blocked(p.x,z))p.z=z;else if(blocked(p.x,p.z))[p.x,p.z]=free(p.x,p.z)}p.act='control'}
}
