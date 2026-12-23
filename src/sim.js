// 보리와 솜이의 하루. 화면과 무관한 순수 계산이다.
// 매일 새벽 4시(한국 시간) 둘 다 침실에서 자는 상태로 시작해 지금까지의 시간을 0.2초 단위로 계산한다.
// 같은 날짜와 같은 기록이면 어느 휴대폰에서든 같은 장면이 나온다. 그래서 sin/exp/random 을 쓰지 않는다.
import {rooms,at,inside} from './rooms.js'
export const DT=.2,KST=9*3600e3,DAY=86400e3
export const dayStart=ms=>Math.floor((ms+KST-4*3600e3)/DAY)*DAY+4*3600e3-KST
const {sqrt,min,max,abs,floor}=Math
const clamp=(x,a,b)=>x<a?a:x>b?b:x
const DOG=0,CAT=1,SPEED=[{slow:.32,walk:.52,trot:1.0,run:2.0},{slow:.22,walk:.38,trot:.75,run:1.75}]
export const actionKo={sleepnight:'새근새근 자는 중',nap:'낮잠',sofanap:'소파에서 낮잠',bednap:'침대에서 낮잠',cuddle:'곁에 꼭 붙어 자는 중',eat:'밥 먹는 중',drink:'물 마시는 중',sniff:'킁킁 탐험',follow:'졸졸 따라다니기',play:'놀자고 조르는 중',chase:'우다다 추격전',ballplay:'공놀이',zoom:'우다다!',window:'창밖 구경',viewer:'너를 보는 중',scratch:'긁적긁적',roll:'뒹굴뒹굴',groom:'그루밍',loaf:'식빵 굽는 중',stalk:'살금살금',knead:'꾹꾹이',rub:'부비부비',tailbat:'꼬리 잡기',butterfly:'나비 쫓기',dig:'땅 파기',greet:'코 인사',wander:'어슬렁어슬렁',outing:'마당 산책',rest:'쉬는 중',welcome:'반겨 주는 중',petted:'쓰다듬 받는 중',fetch:'공 물어 오기',tuck:'토닥토닥 잠드는 중',item:'애착 물건 곁에서',wait:'너를 기다리는 중',called:'부르는 곳으로',wake:'기지개',lick:'핥아 주는 중',guard:'곁을 지키는 중',bring:'장난감 물어다 주기',goodnight:'잘 준비하는 중',beside:'네 곁에서',watchother:'친구 구경',come:'가는 중'}
export class Life{
 constructor(day,past=[]){this.day=day
  // 오늘 이전의 기록에서 배운 습관
  const h={love:[[0,0],[0,0]],hours:new Array(48).fill(0),fav:[{},{}],item:[null,null]};let nv=0
  for(const e of past){if(e.kind==='care'){h.love[e.who][e.pet]++;h.fav[e.pet][e.value]=(h.fav[e.pet][e.value]||0)+1}if(e.kind==='gift')h.item[e.pet]=e.value
   if(e.kind==='visit'||e.kind==='care'){const b=floor((((e.stamp+KST)%DAY)/1800e3));h.hours[b]++;nv++}}
  h.visits=nv;this.habit=h
  const [bx,bz,by]=rooms.bed.bed,[cx,cz]=rooms.bed.bed2
  const pet=(x,y,z,dx,e)=>({room:'bed',x,y,z,dx,dz:.6,v:0,turn:0,pose:'sleep',pt:0,look:null,act:'sleepnight',q:[{k:'pose',p:'sleep',t:9000}],air:null,energy:e,food:.55,water:.6,fun:.5,curio:.5,groom:.4,social:.5,arouse:0,last:{},hold:0,mood:.5,near:0,love:0,carry:null})
  this.s={n:0,r:(floor(day/DAY)*2654435761+12345)>>>0||1,p:[pet(bx,by,bz,-.8,.35),pet(cx,by,cz,.8,.4)],ball:{room:'home',x0:-1,z0:0,x1:-1,z1:0,t0:-99,T:1,h:0,by:-1},visitAt:[-1e9,-1e9],ei:0,log:[]}
  const b=at('home',.78,.58);Object.assign(this.s.ball,{x0:b[0],z0:b[1],x1:b[0],z1:b[1]})
 }
 clone(){return JSON.parse(JSON.stringify(this.s))}
 rnd(){let r=this.s.r;r^=r<<13;r>>>=0;r^=r>>>17;r^=r<<5;r>>>=0;this.s.r=r;return r/4294967296}
 range(a,b){return a+(b-a)*this.rnd()}
 pick(a){return a[floor(this.rnd()*a.length)]}
 get now(){return this.s.n*DT}
 hour(){return(this.now/3600+4)%24}
 night(){const h=this.hour();return h>=22?min(1,(h-22)/1.2):h<6.5?1:h<8?(8-h)/1.5:0}
 spot(room){const w=rooms[room].poly;let x=0,z=0,s=0;for(const p of w){const k=.12+this.rnd();x+=p[0]*k;z+=p[1]*k;s+=k}return[x/s,z/s]}
 ballAt(t=this.now){const b=this.s.ball;let q=clamp((t-b.t0)/b.T,0,1);q=1-(1-q)*(1-q);return[b.x0+(b.x1-b.x0)*q,b.z0+(b.z1-b.z0)*q]}
 kick(x,z,T,h,by){const [a,b]=this.ballAt(),t=inside(this.s.ball.room,x,z,.1);Object.assign(this.s.ball,{x0:a,z0:b,x1:t[0],z1:t[1],t0:this.now,T,h,by})}
 // 방 사이 이동까지 풀어 쓴 걸음
 route(i,room,x,z,gait='walk',o={}){const p=this.s.p[i],q=[];let r=p.queueRoom||p.room
  if(p.y>0)q.push({k:'down'});while(r!==room){const nx=r==='home'?room:'home',e=rooms[r].exits[nx];q.push({k:'go',x:e[0],z:e[1],g:gait,exit:1,near:.3},{k:'door',to:nx,from:r});r=nx}
  q.push({k:'go',x,z,g:gait,...o});return q}
 set(i,act,q,hold=0){const p=this.s.p[i];if(p.y>0&&q[0]?.k!=='down'&&q.some(s=>s.k==='go'))q.unshift({k:'down'});p.act=act;p.q=q;p.st=null;p.air=null;this.note(i,act,p.room);p.hold=this.now+hold;p.last[act]=this.now;if(p.y<0||(p.y>0&&!p.up))p.y=p.y>0?p.y:0}
 note(i,act,room){const g=this.s.log;if(['rest','wander','viewer','sniff','follow','watchother','greet','loaf'].includes(act))return;for(let k=g.length-1;k>=0&&k>g.length-9;k--)if(g[k][2]===act&&(g[k][1]===i||act==='chase')&&this.now-g[k][0]<1500)return;g.push([floor(this.now),i,act,room]);if(g.length>160)g.shift()}
 pose(p,t,look,o){return{k:'pose',p,t,look,...o}}
 want(i,act,base,cool=90){const l=this.s.p[i].last[act]??-1e9,d=(this.now-l)/cool;return base*clamp(d,.05,1)+this.rnd()*.28}
 wakeUp(i){const p=this.s.p[i],a=[];if(['sleep','side'].includes(p.pose)){a.push(this.pose('lie',this.range(1,2.2),null));if(this.rnd()<.6)a.push(this.pose('yawn',2.5,null,{lie:1}));a.push(this.pose('stretch',5.2,null));if(this.rnd()<.5)a.push(this.pose('shake',1.5,null))}return a}
 choose(i){
  const S=this.s,p=S.p[i],o=S.p[1-i],cat=i===CAT,same=p.room===o.room,nt=this.night(),tired=clamp(1-p.energy+nt*.55-p.arouse*1.1,0,2),oslp=o.pose==='sleep'||o.pose==='side',C=[],R=(...a)=>C.push(a),rm=rooms[p.room]
  const P=(...a)=>this.pose(...a),r=()=>this.rnd(),hr=this.hour(),bucket=floor(hr*2)%48,h=this.habit
  const soon=h.visits>3?(h.hours[(bucket+1)%48]*2+h.hours[bucket])/h.visits:0
  const idle=()=>r()<.5?P('stand',this.range(1,3),'around'):P('sit',this.range(2.5,6),'around')
  // 밥과 물: 기본 돌봄은 자동이라 그릇은 늘 채워져 있다
  const bowl=n=>{const b=rooms.food.bowls[cat?1:0],w=rooms.food.bowls[n],d=(cat?.42:.57);return this.route(i,'food',w[0]+d+(n?.02:0),w[1]+(n?.24:.20),p.food<.2?'trot':'walk',{near:.05,exact:1})}
  R('eat',this.want(i,'eat',p.food<.45?1.5*(1-p.food):0,600),()=>[...bowl(0),P('eat',this.range(9,15),'bowl0',{fx:'food'}),P('stand',1.2,'viewer'),...(cat?[P('groom',this.range(5,9),null,{fx:'groom'})]:[])])
  R('drink',this.want(i,'drink',p.water<.5?1.35*(1-p.water):0,400),()=>[...bowl(1),P('drink',this.range(5,9),'bowl1',{fx:'water'}),P('stand',1,'around')])
  // 잠
  if(tired>.52){
   if(nt>.7)R('sleepnight',tired*1.15+.2*r(),()=>{const b=cat?rooms.bed.bed2:rooms.bed.bed,s=this.range(900,2400);return[...this.route(i,'bed',b[0]+(cat?.1:-.1),rooms.bed.side[1],'slow'),{k:'up',x:b[0],y:b[2],z:b[1],dir:cat?1:-1},...(cat?[P('knead',this.range(4,8),null)]:[]),P('sit',2,'around'),P('lie',this.range(4,9),'around'),P('sleep',s,null,{fx:'sleep',m:cat})]})
   if(!cat)R('nap',tired*1.05*(nt>.7?.5:1)+.25*r(),()=>{const w=r()<.45?['home',...rooms.home.rug]:r()<.6?['home',...rooms.home.sun]:['bed',...rooms.bed.side];return[...this.route(i,w[0],w[1]+this.range(-.4,.4),w[2]+.1,'slow'),P('sniff',2,null),P('lie',this.range(4,10),'around'),P(r()<.7?'sleep':'side',this.range(240,900),null,{fx:'sleep',m:r()<.5})]})
   else{const k=(nt>.7?.5:1);if(oslp&&o.y===0)R('cuddle',tired*1.35+.2,()=>[...this.route(i,o.room,o.x,o.z,'slow',{side:.40}),P('stand',1.4,'other'),P('rub',2.4,null),{k:'align'},P('loaf',this.range(4,9),'other'),P('sleep',this.range(300,900),null,{fx:'sleep',m:r()<.5})])
    R('sofanap',tired*k+.25*r(),()=>{const w=r()<.55?rooms.home.sofa:rooms.home.sofa2;return[...this.route(i,'home',w[0],rooms.home.rug[1]-.1,'walk'),{k:'up',x:w[0],y:w[2],z:w[1]},P('knead',this.range(4,9),null),P('loaf',this.range(6,20),'around'),P(r()<.75?'sleep':'side',this.range(240,900),null,{fx:'sleep',m:1})]})
    R('bednap',tired*k*.9+.25*r(),()=>{const w=rooms.bed.bed2;return[...this.route(i,'bed',w[0],rooms.bed.side[1],'walk'),{k:'up',x:w[0],y:w[2],z:w[1]},P('loaf',this.range(6,20),'around'),P('sleep',this.range(240,900),null,{fx:'sleep',m:1})]})}
   if(h.item[i])R('item',tired*1.1+.2*r(),()=>{const w=rooms.home.items[i];return[...this.route(i,'home',w[0]+(i?-.42:.52),w[1]+.12,'slow'),P('sniff',2,'item'),P('lie',this.range(3,8),'item'),P('sleep',this.range(240,700),null,{fx:'sleep',m:i===0})]})
  }
  const act=1-clamp(tired-.3,0,.8)
  // 우리가 접속해 소파에 앉아 있는 동안: 보리는 발치에, 솜이는 옆자리에
  const w0=this.now-S.visitAt[0]<600,w1=this.now-S.visitAt[1]<600
  if(w0||w1)R('beside',this.want(i,'beside',cat?.78:.86,cat?170:120),()=>{const k=w0&&w1?(r()<.5?0:1):w0?0:1;if(cat){const q=w0&&w1?.55:k?.60:.50,s=at('home',q,.226,.24);return[...this.route(i,'home',s[0],rooms.home.rug[1]-.1),{k:'up',x:s[0],y:.24,z:s[1]},P('knead',this.range(3,6),null,{fx:'social'}),P('loaf',this.range(25,60),'viewer',{fx:'social'})]}const f=rooms.home.feet[k];return[...this.route(i,'home',f[0],f[1],'trot'),{k:'face',to:'back'},P('beg',2,null,{fx:'social'}),P('sit',2.5,'around'),{k:'face',to:'viewer'},P('lie',this.range(20,45),'around',{fx:'social'})]})
  // 혼자 노는 시간
  R('sniff',this.want(i,'sniff',(.35+.5*p.curio)*act*(cat?.8:1),70),()=>{const q=[];const m=1+floor(r()*3);let room=p.room;if(r()<.5*p.curio)room=this.pick(nt>.5?['home','bed','food']:['home','food','bed','play','play']);for(let k=0;k<m;k++){const s=this.spot(room);q.push(...(k?[{k:'go',x:s[0],z:s[1],g:r()<.3?'trot':'walk'}]:this.route(i,room,s[0],s[1])),P('sniff',this.range(2,5),null));if(r()<.35)q.push(P('sniffup',1.6,'around'))}q.push(idle());return q.map(s=>({...s,fx:s.fx||'curio'}))})
  if(nt<.3)R('outing',this.want(i,'outing',(p.room==='play'?0:.75)*act*(cat?.8:1),1500),()=>{const s=this.spot('play'),u=this.spot('play');return[...this.route(i,'play',s[0],s[1],cat?'walk':'trot'),P('sniffup',2.4,'sky'),{k:'go',x:u[0],z:u[1],g:'walk'},P('sniff',this.range(3,6),null,{fx:'curio'}),...(cat?[P('loaf',this.range(20,50),'sky')]:[P('belly',5,'viewer',{fx:'fun'}),P('shake',1.5,null)]),idle()]})
  R('wander',this.want(i,'wander',.30*act,50),()=>{const s=this.spot(p.room);return[{k:'go',x:s[0],z:s[1],g:'walk'},idle(),P('stand',this.range(.8,2),'viewer')]})
  R('rest',this.want(i,'rest',.34+.3*(1-act),75),()=>[...(p.y>0?[]:[{k:'go',x:p.x+this.range(-.6,.6),z:p.z+this.range(-.4,.4),g:'slow'}]),P('sit',this.range(3,6),'around'),P(cat?'loaf':'lie',this.range(10,26),'around',{fx:'rest'})])
  R('viewer',this.want(i,'viewer',(cat?.22:.38)+p.arouse*(cat?.35:.75)+.004*min(60,p.love),45),()=>{const u=cat?this.range(.56,.74):this.range(.3,.5),s=at(p.room,u,this.range(.55,.66)),f=cat?(r()<.5?'sit':'loaf'):this.pick(['tilt','sit',p.love>9?'paw':'tilt']);return[{k:'go',x:s[0],z:s[1],g:p.arouse>.4&&!cat?'trot':'walk'},{k:'face',to:'viewer'},P(f,this.range(4,8),'viewer'),P('sit',this.range(1.5,4),'viewer')]})
  if(soon>.12)R('wait',this.want(i,'wait',(cat?.3:.6)+soon,240),()=>{const s=at('home',cat?.7:.38,.72);return[...this.route(i,'home',s[0],s[1]),{k:'face',to:'viewer'},P('sit',this.range(10,20),'viewer'),P(cat?'loaf':'lie',this.range(12,30),'viewer')]})
  R('window',this.want(i,'window',(cat?.62:.2)*act*(nt>.7?.5:1),cat?300:700),()=>{if(cat){const w=rooms.home.sofa2;return[...this.route(i,'home',w[0],rooms.home.rug[1]-.1),{k:'up',x:w[0]-.2,y:w[2],z:w[1]},{k:'face',to:'back'},P('watch',this.range(12,30),'window'),{k:'face',to:'viewer'},P('loaf',this.range(6,18),'around')]}const w=rooms.home.window;return[...this.route(i,'home',w[0],w[1]),{k:'face',to:'back'},P('watch',this.range(6,12),'window')]})
  R('ballplay',this.want(i,'ballplay',(cat?.45:.62)*(1-p.fun)*act*1.5,160),()=>{const n=2+floor(r()*3),q=[];const b=this.ballAt();q.push(...this.route(i,S.ball.room,b[0],b[1],'trot',{near:.34,ball:1}));for(let k=0;k<n;k++)q.push(P(r()<.4&&!cat?'bow':cat?'crouch':'sniff',this.range(.8,2),'ball'),{k:'nudge',d:this.range(.6,1.5)},{k:'go',ball:1,near:.34,g:r()<.6?'run':'trot'});q.push(cat?P('bat',3,'ball'):P('lie',4,'ball'),idle());return q.map(s=>({...s,fx:s.fx||'fun'}))})
  R('zoom',this.want(i,'zoom',(p.energy-.55)*(1-p.fun)*1.3+(cat&&hr>21&&hr<24?.35:0),500),()=>{const q=[];for(let k=0;k<4+floor(r()*3);k++){const s=this.spot(p.room);q.push({k:'go',x:s[0],z:s[1],g:'run',near:.25,fx:'fun'})}q.push(P(cat?'crouch':'bow',1.8,'other'),P(cat?'sit':'lie',5,'around'));return q})
  if(same&&(oslp||o.pose==='lie'||o.pose==='loaf')&&o.y===0&&p.y===0){
   R('lick',this.want(i,'lick',(cat?.42:.30)+.25*(1-p.social),420),()=>[{k:'go',other:1,flank:.80,near:.08,g:'slow'},{k:'face',to:'other'},P('sniff',1.4,'other'),P('lick',this.range(6,12),'other',{fx:'social'}),...(cat?[P('loaf',this.range(10,25),'around')]:[P('lie',this.range(12,30),'other',{fx:'social'})])])
   if(!cat&&oslp)R('guard',this.want(i,'guard',.5,500),()=>[...this.route(i,o.room,o.x,o.z,'slow',{side:.62,near:.2}),P('sit',3,'other'),P('lie',this.range(25,60),'around',{fx:'social'})])}
  if(!cat){
   if(same&&!oslp&&o.y===0&&S.ball.room===p.room)R('bring',this.want(i,'bring',.42*act+.2*(1-p.social),420),()=>[{k:'go',ball:1,near:.32,g:'trot'},{k:'grab'},{k:'go',other:1,flank:1.36,near:.12,g:'trot'},{k:'face',to:'other'},{k:'drop'},P('bow',2,'other',{fx:'social'}),{k:'invite'},P('sit',3,'other')])
   R('scratch',this.want(i,'scratch',.2,200),()=>[P('scratch',this.range(2.5,4),null),P('shake',1.5,null),idle()])
   R('roll',this.want(i,'roll',(p.room==='play'?.5:.2)*act,320),()=>[P('lie',1.5,'around'),P('belly',this.range(4,7),'viewer',{fx:'fun'}),P('lie',1.2,null),P('shake',1.5,null)])
   if(p.room==='play')R('dig',this.want(i,'dig',.42*act,300),()=>{const f=this.pick(rooms.play.flowers);return[{k:'go',x:f[0],z:f[1],g:'trot'},P('sniff',2,null),P('dig',this.range(3,6),null,{fx:'fun'}),P('stand',2,'viewer')]})
   if(same&&!oslp){R('follow',this.want(i,'follow',.55*act+.3*(1-p.social),60),()=>[{k:'tail',g:'walk',t:this.range(8,20),fx:'social'},P('sit',this.range(2,5),'other')])
    if(o.y===0)R('play',this.want(i,'play',(.75*(1-p.fun)+.2*p.energy)*act,150),()=>[{k:'go',near:.12,flank:1.36,other:1,g:'trot'},{k:'face',to:'other'},P('bow',2.4,'other'),{k:'invite'},P('bow',1.4,'other'),idle()])}
   else if(!same&&r()<.5)R('follow',this.want(i,'follow',.35*act+.3*(1-p.social),120),()=>{const s=this.spot(o.room);return[...this.route(i,o.room,s[0],s[1],'trot',{other:1,near:.9}),oslp?P('sniffup',2,'other'):P('stand',1.5,'other'),P('sit',4,'other')]})
  }else{
   R('groom',this.want(i,'groom',.25+.85*(1-p.groom),150),()=>[P('sit',1.2,null),P('groom',this.range(8,18),null,{fx:'groom'}),...(r()<.5?[P('groomside',this.range(5,9),null,{fx:'groom'})]:[]),P('sit',2,'around')])
   R('loaf',this.want(i,'loaf',.42,150),()=>[...(p.y>0?[]:[{k:'go',x:rm.sun[0]+this.range(-.3,.3),z:rm.sun[1]+this.range(0,.3),g:'walk'}]),P('loaf',this.range(14,40),'around',{fx:'rest'})])
   if(same&&!oslp){R('stalk',this.want(i,'stalk',.7*(1-p.fun)*act,200),()=>[{k:'go',near:.14,flank:1.45,other:1,g:'slow'},{k:'face',to:'other'},P('crouch',this.range(2,3.4),'other'),{k:'go',near:.86,other:1,g:'run',fx:'fun'},P('bat',1.6,'other'),{k:'startle'},{k:'go',away:1,g:'run'},P('sit',3,'other')])
    if(['sit','lie'].includes(o.pose))R('tailbat',this.want(i,'tailbat',.45*act,220),()=>[{k:'go',other:1,flank:.80,near:.10,g:'slow'},{k:'face',to:'other'},P('bat',this.range(3,5),'other',{fx:'fun'}),P('sit',2,'around')])
    R('rub',this.want(i,'rub',.18+.3*(1-p.social),240),()=>[{k:'go',other:1,near:.44,g:'walk'},P('rub',3,'other',{fx:'social'}),P('sit',3,'around')])
    R('watchother',this.want(i,'watchother',.32,80),()=>[{k:'face',to:'other'},P('watch',this.range(4,10),'other')])}
   if(p.room==='play')R('butterfly',this.want(i,'butterfly',.6*act,160),()=>{const q=[];for(let k=0;k<3;k++){const s=this.spot('play');q.push(P('crouch',this.range(1,2),'sky'),{k:'go',x:s[0],z:s[1],g:k%2?'run':'trot',fx:'fun'},{k:'hop',h:.38})}q.push(P('sit',4,'sky'));return q})
  }
  if(same&&!oslp&&p.y===0&&o.y===0)R('greet',this.want(i,'greet',.22+.35*(1-p.social),200),()=>[{k:'go',other:1,flank:1.13,near:.10,g:'walk'},{k:'face',to:'other'},{k:'mutual'},P('sniff',2,'other',{fx:'social'}),P('stand',1.4,'other')])
  C.sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1))
  const best=C[0],pre=['sleepnight','nap','sofanap','bednap','cuddle','item'].includes(best[0])?[]:this.wakeUp(i);this.set(i,best[0],[...(p.y>0&&best[0]!=='rest'&&best[0]!=='loaf'&&best[0]!=='groom'?[]:[]),...pre,...best[2]()])
 }
 // 사람이 남긴 기록에 대한 반응
 event(e){const S=this.s,P=(...a)=>this.pose(...a),now=this.now,front=(i,r)=>at(r,i?.66:.38,.52)
  if(e.kind==='visit'){const r=S.p[0].room;const both=now-S.visitAt[1-e.who]<600;S.visitAt[e.who]=now;for(const i of[0,1]){const p=S.p[i],q=this.wakeUp(i).slice(i?0:0,i?3:1),f=front(i,'home');p.arouse=max(p.arouse,i?.6:.95)
    if(i===DOG)this.set(i,'welcome',[...q,...this.route(i,'home',f[0],f[1],'run'),{k:'face',to:'viewer'},P('beg',2.6,'viewer'),P('enjoy',3,'viewer'),...(both?[{k:'go',x:at('home',.44,.52)[0],z:at('home',.44,.52)[1],g:'trot'},{k:'face',to:'viewer'},P('enjoy',6,'viewer'),P('lie',22,'viewer')]:[P('tilt',5,'viewer'),P('sit',4,'viewer')])],both?40:14)
    else this.set(i,'welcome',[P(p.y>0||q.length?'lie':'stand',this.range(2,4),'viewer'),...q,...this.route(i,'home',f[0],f[1]-.25,'walk'),{k:'face',to:'viewer'},P('sit',3,'viewer'),P('rub',3,'viewer'),...(both?[P('sit',8,'viewer'),{k:'go',other:1,side:.42,near:.12,g:'walk'},{k:'align'},P('loaf',24,'viewer')]:[P('loaf',12,'viewer')])],both?40:10)}if(both)S.log.push([floor(now),2,'together','home']);return}
  if(e.kind==='care'){const i=e.pet,p=S.p[i];p.love++;p.arouse=max(p.arouse,.6)
   if(e.value==='쓰다듬기'){p.social=1;p.mood=1;const many=p.love+this.habit.love[0][i]+this.habit.love[1][i]>3;const up=p.y>0||p.pose==='sleep';this.set(i,'petted',[...(p.pose==='sleep'?[P('loaf',2.5,'viewer')]:[]),...(up?[]:[{k:'face',to:'viewer'}]),up?P('loaf',5,'viewer'):P('enjoy',4.2,'viewer'),...(many&&!up?[i?P('belly',5,'viewer'):P('paw',4,'viewer')]:[]),up?P('loaf',4,'viewer'):P('sit',4,'viewer')],6)}
   else if(e.value==='밥'||e.value==='물'){const n=e.value==='밥'?0:1,w=rooms.food.bowls[n],d=i?.42:.57;p.arouse=1;this.set(i,n?'drink':'eat',[...this.wakeUp(i).slice(0,1),...this.route(i,'food',w[0]+d+(n?.02:0),w[1]+(n?.24:.2),'run',{exact:1,near:.05}),P(n?'drink':'eat',10,'bowl'+n,{fx:n?'water':'food'}),{k:'face',to:'viewer'},P('sit',3,'viewer')],12)}
   else if(e.value==='토닥임'){p.arouse=0;p.energy=min(p.energy,.25);const f=at('bed',i?.58:.42,.50);this.set(i,'tuck',[...this.route(i,'bed',f[0],f[1],'walk'),{k:'face',to:'viewer'},P('lie',4,'viewer'),P('sleep',240,null,{fx:'sleep',m:i})],20);const o=S.p[1-i];if(o.pose!=='sleep'&&now>o.hold){const g=at('bed',i?.42:.58,.50);this.set(1-i,'tuck',[P('stand',2,'other'),...this.route(1-i,'bed',g[0],g[1],'walk'),P('lie',6,'other'),P('sleep',200,null,{fx:'sleep',m:!i})])}}
   else if(e.value==='공놀이'){p.arouse=1;const f=at('play',.5,.72);this.set(i,'fetch',[...this.wakeUp(i).slice(0,1),...this.route(i,'play',f[0],f[1],'run'),{k:'newball'},{k:'throw'},{k:'go',ball:1,near:.32,g:'run'},{k:'grab'},{k:'go',x:f[0],z:f[1],g:'trot'},{k:'drop'},P(i?'sit':'bow',1.6,'viewer'),{k:'throw'},{k:'go',ball:1,near:.32,g:'run'},{k:'grab'},{k:'go',x:f[0],z:f[1],g:'trot'},{k:'drop'},P(i?'loaf':'enjoy',4,'viewer')].map(s=>({...s,fx:s.fx||'fun'})),25)}
   return}
  if(e.kind==='gift'){this.habit.item[e.pet]=e.value;const i=e.pet,p=S.p[i],w=rooms.home.items[i];p.arouse=.8;this.set(i,'item',[...this.wakeUp(i).slice(0,1),...this.route(i,'home',w[0]+(i?-.42:.52),w[1]+.12,'trot'),{k:'face',to:'item'},P('sniff',3,'item',{fx:'curio'}),P(i?'rub':'bow',3,'item',{fx:'fun'}),{k:'face',to:'viewer'},P(i?'loaf':'lie',14,'item')],15);return}
  if(e.kind==='night'){const f=[at('bed',.42,.50),at('bed',.58,.50)];for(const i of[0,1]){const p=S.p[i];p.arouse=0;p.energy=min(p.energy,.2);this.set(i,'goodnight',[P(p.y>0?'lie':'sit',i?3:1.5,'viewer'),P('yawn',2.5,null),...this.route(i,'bed',f[i][0],f[i][1],i?'walk':'trot'),{k:'face',to:'viewer'},P('sit',3,'viewer'),P('lie',5,'viewer'),P('sleep',900,null,{fx:'sleep',m:i})],30)}S.log.push([floor(now),2,'night','bed']);return}
  if(e.kind==='call'){const i=e.pet,p=S.p[i],f=front(i,'home');p.arouse=1;this.set(i,'called',[...this.wakeUp(i).slice(0,1),...this.route(i,'home',f[0],f[1],i?'trot':'run'),{k:'face',to:'viewer'},P('sit',20,'viewer')],15);return}
  if(e.kind==='throw'){let v;try{v=JSON.parse(e.value)}catch{return}if(!rooms[v.r]||![v.x,v.z].every(Number.isFinite))return;const f=at(v.r,.5,.80),b=S.ball,t=inside(v.r,v.x,v.z,.1);Object.assign(b,{room:v.r,x0:f[0],z0:f[1],x1:t[0],z1:t[1],t0:now,T:1.1,h:.8,by:-1})
   for(const i of[0,1]){const p=S.p[i];if(p.room!==v.r||p.act==='petted'&&now<p.hold)continue;if(p.pose==='sleep'&&p.arouse<.3&&this.rnd()<(i?.8:.5))continue;p.arouse=max(p.arouse,.7)
    if(i===DOG){const c=at(v.r,.42,.68);this.set(i,'fetch',[...(p.y>0?[{k:'down'}]:[]),{k:'go',ball:1,near:.32,g:'run'},{k:'grab'},{k:'go',x:c[0],z:c[1],g:'trot'},{k:'face',to:'viewer'},{k:'drop'},P('bow',2.2,'viewer'),P('tilt',5,'viewer')].map(s=>({...s,fx:s.fx||'fun'})),5)}
    else if(this.rnd()<.55)this.set(i,'ballplay',[P('crouch',1.4,'ball'),{k:'go',ball:1,near:.5,g:'trot'},P('bat',1.6,'ball',{fx:'fun'}),P('sit',4,'other')])
    else this.set(i,'watchother',[P(p.y>0?'loaf':'watch',5,'ball')])}}
 }
 done(i){const q=this.s.p[i].q;q.shift();this.s.p[i].st=null}
 tick(events){
  const S=this.s;while(S.ei<events.length&&events[S.ei].stamp<=this.day+this.now*1000){this.event(events[S.ei]);S.ei++}
  const nt=this.night(),step=[]
  for(const i of[0,1]){const p=S.p[i],o=S.p[1-i],slp=p.pose==='sleep'||p.pose==='side',f=DT/3600
   p.energy=clamp(p.energy+(slp?1.7:p.v>1?-1.5:p.pose==='lie'||p.pose==='loaf'?-.25:-.62)*f,0,1);p.food=clamp(p.food-.13*f*(slp?.4:1),0,1);p.water=clamp(p.water-.22*f*(slp?.3:1),0,1)
   p.fun=clamp(p.fun-1.6*f,0,1);p.curio=clamp(p.curio+1.2*f,0,1);p.groom=clamp(p.groom-1.3*f,0,1);p.social=clamp(p.social-1.5*f,0,1);p.arouse=max(0,p.arouse-DT/420);p.mood=clamp(p.mood+(.5-p.mood)*DT*.02,0,1)
   if(!p.q.length)this.choose(i)
   this.run(i,p,o)}
  // 겹침 방지: 몸을 앞뒤 두 원으로 본다. 붙어 자는 동안은 더 가까이 허용
  const [a,b]=S.p;if(a.room===b.room&&a.y===0&&b.y===0&&a.air==null&&b.air==null){for(const ka of[-.24,.2])for(const kb of[-.17,.15]){const dx=b.x+b.dx*kb-a.x-a.dx*ka,dz=b.z+b.dz*kb-a.z-a.dz*ka,d=sqrt(dx*dx+dz*dz)||.001,need=.40;if(d<need){const k=min((need-d)*.5,.028)/d,sa=a.pose==='sleep'||a.pose==='side'?0:b.pose==='sleep'||b.pose==='side'?2:1;a.x-=dx*k*sa;a.z-=dz*k*sa;b.x+=dx*k*(2-sa);b.z+=dz*k*(2-sa)}}
   {const dx=b.x-a.x,dz=b.z-a.z,d=sqrt(dx*dx+dz*dz);if(d<.36){let nx=a.dz,nz=-a.dx;if(dx*nx+dz*nz<0){nx=-nx;nz=-nz}b.x+=nx*.04;b.z+=nz*.04;a.x-=nx*.015;a.z-=nz*.015}}
   for(const p of S.p)if(!p.out)[p.x,p.z]=inside(p.room,p.x,p.z)}
  S.n++}
 fx(p,n){const k=DT;if(n==='food'){p.food=min(1,p.food+.09*k)}else if(n==='water')p.water=min(1,p.water+.13*k);else if(n==='groom')p.groom=min(1,p.groom+.07*k);else if(n==='fun')p.fun=min(1,p.fun+.035*k);else if(n==='curio')p.curio=max(0,p.curio-.03*k);else if(n==='social')p.social=min(1,p.social+.08*k)}
 run(i,p,o){
  const S=this.s;let s=p.q[0];p.pt+=DT;p.turn=0;if(!s)return;if(p.st==null)p.st=this.now;const el=this.now-p.st;if(s.fx)this.fx(p,s.fx)
  const stop=()=>{p.v=max(0,p.v-DT*6)},pose=n=>{if(p.pose!==n){p.pose=n;p.pt=0}}
  const face=(tx,tz,rate)=>{let dx=tx-p.x,dz=tz-p.z,L=sqrt(dx*dx+dz*dz);if(L<.01)return 1;dx/=L;dz/=L;const cr=p.dz*dx-p.dx*dz,dt=p.dx*dx+p.dz*dz,k=rate*DT;let t=dt<0?(cr<0?-k:k):clamp(cr,-k,k);const nx=p.dx+p.dz*t,nz=p.dz-p.dx*t,m=sqrt(nx*nx+nz*nz);p.dx=nx/m;p.dz=nz/m;p.turn=t/DT;return dt}
  const target=n=>n==='viewer'?[p.x*.8,p.z+6]:n==='back'?[p.x+(p.dx<0?-5:5),p.z-3.4]:n==='other'?[o.x,o.z]:n==='item'?rooms.home.items[i]:n==='ball'?this.ballAt():n==='bowl0'?rooms.food.bowls[0]:n==='bowl1'?rooms.food.bowls[1]:null
  if(s.k==='go'||s.k==='tail'){
   pose('stand');p.look=s.other||s.k==='tail'?'other':s.ball?'ball':null
   let tx=s.x,tz=s.z,near=s.near??.12,g=s.g
   if(s.other||s.k==='tail'){if(o.room!==p.room){if(!s.x||p.room!==o.room)return this.done(i)}else{tx=o.x;tz=o.z;if(s.k==='tail'){tx-=o.dx*.95;tz-=o.dz*.95;near=.30;if(o.v>.9)g='trot';if(el>s.t)return this.done(i)}}}
   if(s.ball){if(S.ball.room!==p.room)return this.done(i);[tx,tz]=this.ballAt()}
   // 옆으로 다가가 마주 본다: 두 얼굴이 모두 화면에 보인다
   if(s.flank&&o.room===p.room){if(s.fs==null){s.fs=p.x<o.x?-1:1;const e=inside(p.room,o.x+s.fs*s.flank,o.z+.06);if(abs(e[0]-o.x)<s.flank*.8)s.fs=-s.fs}tx=o.x+s.fs*s.flank;tz=o.z+.06}
   if(s.side){const sx=o.x+o.dz*s.side,sz=o.z-o.dx*s.side,ex=o.x-o.dz*s.side,ez=o.z+o.dx*s.side;const w=sz>=ez;tx=w?sx:ex;tz=w?sz:ez}
   if(s.away){if(s.x==null){const c=this.spot(p.room);s.x=c[0];s.z=c[1]}tx=s.x;tz=s.z}
   p.out=!!s.exit||p.out&&(()=>{const q=inside(p.room,p.x,p.z);return abs(q[0]-p.x)+abs(q[1]-p.z)>.02})()
   if(!s.exit&&!s.exact&&!p.out)[tx,tz]=inside(p.room,tx,tz)
   let dx=tx-p.x,dz=tz-p.z,d=sqrt(dx*dx+dz*dz)
   if(d<=near||el>110){if(s.k==='tail'){stop();const ax=o.x-p.x,az=o.z-p.z;az<-.2*(abs(ax)+abs(az))?face(p.x+(ax<0?-3:3),p.z-.2,2.4):face(o.x,o.z,3);return}if(d>near&&s.exit){p.x=tx;p.z=tz}return this.done(i)}
   // 길을 막은 상대를 옆으로 돌아간다
   if(o.room===p.room&&!s.other&&s.k!=='tail'&&o.y===0&&el<30){const ax=o.x-p.x,az=o.z-p.z,al=(ax*dx+az*dz)/d;if(al>0&&al<min(d,1.3)){const px=ax-dx/d*al,pz=az-dz/d*al,pd=sqrt(px*px+pz*pz);if(pd<.58){let nx=-dz/d,nz=dx/d;if(px*nx+pz*nz>0){nx=-nx;nz=-nz}const w=(.62-pd)*1.6;tx=p.x+dx/d*.8+nx*w;tz=p.z+dz/d*.8+nz*w}}}
   // 친구나 벽에 막혀 제자리걸음이면 다른 일을 한다
   {const mv=abs(p.x-(p.lx??1e9))+abs(p.z-(p.lz??1e9));p.stk=mv<.02&&p.v>.15?(p.stk||0)+1:0;p.lx=p.x;p.lz=p.z;if(p.stk>8){p.stk=0;p.v=0;p.carry=null;const c=this.spot(p.room);this.set(i,'wander',[{k:'go',x:c[0],z:c[1],g:'walk'},this.pose('stand',1.5,'around')]);return}}
   const mx=SPEED[i][g],al=face(tx,tz,g==='run'?5.5:3.6),want=al<-.1?.04:mx*clamp(.25+.75*al,.1,1)*(g==='run'?1:clamp((d-near)*2.2+.25,.25,1))
   p.v+=clamp(want-p.v,-DT*5,DT*3.2);p.x+=p.dx*p.v*DT;p.z+=p.dz*p.v*DT;if(!p.out&&!s.exit&&!s.exact)[p.x,p.z]=inside(p.room,p.x,p.z);return}
  if(s.k==='door'){const e=rooms[s.to].exits[s.from];p.room=s.to;p.x=e[0];p.z=e[1];const c=rooms[s.to].poly,mx=(c[0][0]+c[2][0])/2-e[0],mz=(c[0][1]+c[2][1])/2-e[1],L=sqrt(mx*mx+mz*mz);p.dx=mx/L;p.dz=mz/L;p.out=true;return this.done(i)}
  if(s.k==='up'||s.k==='down'||s.k==='hop'){const T=.8
   if(!p.air){if(s.k==='up'){if(o.y>0&&o.room===p.room&&abs(o.x-s.x)<.7&&abs(o.z-s.z)<.4)s.x+=o.x<s.x?.35:-.35;if(el<1.2&&face(s.x,s.z,4)<.93){stop();pose('stand');return}}
    if(s.k==='down'&&p.y===0)return this.done(i)
    let to=s.k==='up'?[s.x,s.y,s.z]:s.k==='hop'?[p.x,0,p.z]:null;if(!to){const q=inside(p.room,p.x*.9,p.z+.6);to=[q[0],0,q[1]];if(o.room===p.room&&o.y===0&&abs(o.x-to[0])<.75&&abs(o.z-to[2])<.7){const g=inside(p.room,o.x+(o.x>rooms[p.room].sun[0]?-.95:.95),to[2]);to=[g[0],0,g[1]]}p.dx=0.05;p.dz=sqrt(1-.0025)}
    pose('stand');p.v=0;p.air={t0:this.now,T,x:p.x,y:p.y,z:p.z,to,h:s.h||(.24+max(0,to[1]-p.y)*.5)}}
   const a=p.air,q=(this.now-a.t0)/a.T;if(q>=1){[p.x,p.y,p.z]=a.to;p.air=null;if(s.dir){p.dx=.8*s.dir;p.dz=.6}return this.done(i)}p.x=a.x+(a.to[0]-a.x)*q;p.z=a.z+(a.to[2]-a.z)*q;p.y=a.y+(a.to[1]-a.y)*q;return}
  if(s.k==='pose'){if(s.p==='yawn'&&p.pose!=='yawn'&&o.room===p.room&&['sit','lie','loaf'].includes(o.pose)&&o.q[0]?.k==='pose'&&this.rnd()<.6)o.q.unshift(this.pose(o.pose,this.range(1.2,2.4),'other'),this.pose('yawn',2.5,null)),o.st=null;stop();if(p.v>.05){p.x+=p.dx*p.v*DT;p.z+=p.dz*p.v*DT}pose(s.p);p.look=s.look;p.m=s.m?1:0
   const t=target(s.look);if(t&&el<1.6&&['other','ball','viewer','bowl0','bowl1','item'].includes(s.look)&&!['sleep','side','lie','loaf','belly'].includes(s.p)&&!(p.y>0)){
    // 바라보는 상대가 화면 안쪽이면 몸은 비스듬히 두고 고개만 돌린다 (뒷모습만 보이지 않게)
    const ax=t[0]-p.x,az=t[1]-p.z,al=sqrt(ax*ax+az*az)||1;if(az/al<-.2&&s.look!=='viewer'&&['sit','stand','tilt','watch'].includes(s.p))face(p.x+(ax<0?-3:3),p.z-.2,2.6);else face(t[0],t[1],2.6)}
   // 쉬거나 잘 때는 얼굴이 보이는 쪽으로 몸을 돌려 눕는다
   if(!t&&el<2.2&&p.act!=='cuddle'&&['lie','loaf','sit','groom','sleep','side','stretch','yawn'].includes(s.p)&&p.dz<.3)face(p.x+(p.dx<0?-2:2),p.z+1.6,2.2)
   // 자다가: 덜 졸리면 일찍 깬다. 친구가 옆에서 뛰면 잠깐 고개를 든다
   if(s.fx==='sleep'&&el>60&&p.energy>.96&&this.night()<.3)return this.done(i)
   if(s.fx==='sleep'&&this.night()>.7&&p.arouse<.05&&el>s.t-1){p.st=this.now-this.range(0,60);if(this.rnd()<.55){s.p=s.p==='sleep'?'side':'sleep';if(p.y>0)s.p='sleep'}else if(this.rnd()<.4)return this.done(i);return}
   if(el>=s.t)this.done(i);return}
  if(s.k==='face'){stop();pose('stand');const t=target(s.to);p.look=s.to==='back'?null:s.to;if(!t||face(t[0],t[1],3.6)>.96||el>2)this.done(i);return}
  if(s.k==='align'){if(el>1.5||o.room!==p.room)return this.done(i);let k=o.dz<-.3&&!(p.dx*o.dx+p.dz*o.dz>.5)?-1:p.dx*o.dx+p.dz*o.dz<0?-1:1;face(p.x+o.dx*k*3,p.z+o.dz*k*3,3);return}
  if(s.k==='nudge'){if(S.ball.room===p.room){const b=this.ballAt(),dx=p.dx+this.range(-.6,.6),dz=p.dz+this.range(-.6,.6),e=inside(p.room,b[0]+dx*s.d,b[1]+dz*s.d,.1);const L=abs(e[0]-b[0])+abs(e[1]-b[1]);if(L<.35){const c=this.spot(p.room);this.kick(c[0],c[1],1.2,.15,i)}else this.kick(e[0],e[1],1.1,.12,i)}return this.done(i)}
  if(s.k==='newball'){const b=S.ball;Object.assign(b,{room:p.room,x0:p.x,z0:p.z+.4,x1:p.x,z1:p.z+.4,t0:this.now,T:.1,h:0});return this.done(i)}
  if(s.k==='throw'){const c=this.spot(p.room);S.ball.x0=S.ball.x1;this.kick(c[0],c[1]-.6,1.2,.9,-1);return this.done(i)}
  if(s.k==='grab'){if(el<.4){stop();pose('sniff');return}p.carry=S.ball.room===p.room?'ball':null;S.ball.by=p.carry?i:-1;return this.done(i)}
  if(s.k==='drop'){if(p.carry){const b=S.ball;b.room=p.room;b.x0=p.x+p.dx*.62*(i?.7:1);b.z0=p.z+p.dz*.62*(i?.7:1);const e=inside(p.room,b.x0+p.dx*.25,b.z0+p.dz*.25);b.x1=e[0];b.z1=e[1];b.t0=this.now;b.T=.8;b.h=.1;b.by=-1;p.carry=null}return this.done(i)}
  if(s.k==='invite'){ // 놀자는 신청. 솜이는 기분에 따라 받아 주거나 모른 척한다
   if(o.room===p.room&&this.now>o.hold&&o.y===0){const yes=this.rnd()<.25+.7*(1-o.fun)*o.energy;if(yes){const q=[],w=[];for(let k=0;k<4+floor(this.rnd()*3);k++){const c=this.spot(p.room);q.push({k:'go',x:c[0],z:c[1],g:'run',near:.3,fx:'fun'})}for(let k=0;k<3;k++)w.push({k:'go',other:1,near:.95,g:'run',fx:'fun'},this.pose('crouch',.7,'other'));const lead=this.rnd()<.5;const end=[this.pose('sit',3,'other'),this.pose(i?'loaf':'lie',6,'other')];this.set(lead?i:1-i,'chase',[...q,...end.map(x=>({...x}))]);this.set(lead?1-i:i,'chase',[...w,...end]);return}
    this.set(1-i,'watchother',[{k:'face',to:'other'},this.pose(1-i===CAT?(this.rnd()<.3?'hiss':'watch'):'sit',2.5,'other'),{k:'go',away:1,g:'walk'},this.pose('sit',4,'around')])}
   return this.done(i)}
  if(s.k==='mutual'){if(o.room===p.room&&this.now>o.hold&&!['sleep','side','eat','drink'].includes(o.pose)&&o.y===0)this.set(1-i,'greet',[{k:'face',to:'other'},this.pose('sniff',2,'other',{fx:'social'}),this.pose('stand',1.5,'other')]);return this.done(i)}
  if(s.k==='startle'){if(o.room===p.room&&this.now>o.hold&&o.y===0)this.set(1-i,'chase',[this.pose('alert',.7,'other'),{k:'go',other:1,near:.7,g:'run',fx:'fun'},this.pose('bow',2,'other'),this.pose('sit',3,'other')]);return this.done(i)}
  this.done(i)
 }
}
const SIM=new Set(['visit','care','gift','call','throw','night'])
// 실제 시각에 맞춰 돌리고, 늦게 도착한 상대방의 기록은 조금 되감아 다시 계산한다.
export class World{
 constructor(events,now){this.load(events,now)}
 load(events,now){this.day=dayStart(now);const ev=events.filter(e=>SIM.has(e.kind)).sort((a,b)=>a.stamp-b.stamp||a.id-b.id);this.past=ev.filter(e=>e.stamp<this.day);this.ev=ev.filter(e=>e.stamp>=this.day);this.key=this.ev.map(e=>e.id).join();this.life=new Life(this.day,this.past);this.snaps=[[0,this.life.clone(),JSON.stringify(this.life.habit)]];this.prev=null;this.advance(now)}
 merge(events,now){if(dayStart(now)!==this.day)return this.load(events,now),true;const ev=events.filter(e=>SIM.has(e.kind)&&e.stamp>=this.day).sort((a,b)=>a.stamp-b.stamp||a.id-b.id),key=ev.map(e=>e.id).join();if(key===this.key)return false
  let k=0;while(k<ev.length&&k<this.ev.length&&ev[k].id===this.ev[k].id)k++;const from=Math.min(ev[k]?.stamp??Infinity,this.ev[k]?.stamp??Infinity),n=Math.floor((from-this.day)/1000/DT)-1;this.ev=ev;this.key=key
  if(n<this.life.s.n){while(this.snaps.length>1&&this.snaps[this.snaps.length-1][0]>n)this.snaps.pop();const s=this.snaps[this.snaps.length-1];this.life.s=JSON.parse(JSON.stringify(s[1]));this.life.habit=JSON.parse(s[2])}
  this.advance(now);return true}
 advance(now){if(dayStart(now)!==this.day)return false;const L=this.life,to=Math.floor((now-this.day)/1000/DT);while(L.s.n<=to){if(L.s.n>=to-1)this.prev=this.view();L.tick(this.ev);if(L.s.n%300===0){this.snaps.push([L.s.n,L.clone(),JSON.stringify(L.habit)]);if(this.snaps.length>40)this.snaps.splice(1,1)}}return true}
 view(){return this.life.s.p.map(p=>({room:p.room,x:p.x,y:p.y,z:p.z,dx:p.dx,dz:p.dz,v:p.v}))}
}
