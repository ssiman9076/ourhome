// 배경 그림마다 카메라 각도와 높이를 맞춘 값. 그림 속 위치(u,v: 0~1)를 바닥 좌표로 바꾼다.
// 두 휴대폰의 계산 결과가 비트 단위로 같아야 하므로 sin, tan 값을 숫자로 적어 둔다.
export const TH=.1405408347,ASPECT=941/1672,TW=TH*ASPECT // 세로 화각 16도
const cam=(deg,s,c,h)=>({deg,s,c,h})
export const rooms={
 home:{ko:'거실',art:'/home',cam:cam(21.6,.3681245526,.9297764859,7.3),walk:[[.10,.36],[.90,.36],[.92,.84],[.08,.84]],lamp:[.9,.17],win:[.33,.0,.76,.14],
  exits:{food:[-.32,.52],bed:[1.32,.52],play:[-.34,.78]},sun:[.36,.36],rug:[.5,.355],window:[.60,.35]},
 food:{ko:'주방',art:'/food',cam:cam(29,.4848096202,.8746197071,9.3),walk:[[.36,.50],[.90,.44],[.92,.84],[.12,.84],[.14,.63]],lamp:null,win:[.1,.05,.36,.26],
  exits:{home:[1.32,.62]},sun:[.62,.52],bowls:[[.158,.522],[.158,.522]]},
 bed:{ko:'침실',art:'/bed',cam:cam(26,.4383711468,.8987940463,8.6),walk:[[.10,.42],[.90,.44],[.92,.84],[.08,.84]],lamp:[.34,.13],win:[.08,.05,.22,.2],
  exits:{home:[-.32,.56]},sun:[.45,.5],bed:[.535,.254,.30],bed2:[.615,.298,.30],side:[.30,.44]},
 play:{ko:'마당',art:'/play',cam:cam(26,.4383711468,.8987940463,8.6),walk:[[.14,.36],[.86,.36],[.86,.76],[.14,.78]],lamp:[.7,.12],win:null,
  exits:{home:[1.34,.56]},sun:[.3,.42],flowers:[[.16,.42],[.84,.44],[.8,.72]]}
}
// 높이 y 에 있으면서 화면 (u,v)에 보이는 점
export function at(room,u,v,y=0){const c=rooms[room].cam,yc=(1-2*v)*TH,t=(c.h-y)/(c.s-yc*c.c);return[(2*u-1)*TW*t,-(c.c+yc*c.s)*t]}
for(const k in rooms){const r=rooms[k];r.poly=r.walk.map(p=>at(k,p[0],p[1]));for(const e in r.exits)r.exits[e]=at(k,...r.exits[e]);for(const n of['sun','rug','window','side'])if(r[n])r[n]=at(k,...r[n]);
 for(const n of['bowls','flowers'])if(r[n])r[n]=r[n].map(p=>at(k,...p));for(const n of['bed','bed2'])if(r[n])r[n]=[...at(k,...r[n]),r[n][2]]}
rooms.home.sofa=[...at('home',.50,.224,.24),.24];rooms.home.sofa2=[...at('home',.60,.226,.24),.24]
rooms.home.feet=[at('home',.40,.345),at('home',.66,.345)] // 소파에 앉은 두 사람의 발치
rooms.home.items=[at('home',.17,.46),at('home',.83,.47)]
// 볼록 다각형 안으로 밀어 넣기
export function inside(room,x,z,m=0){const p=rooms[room].poly,n=p.length;for(let q=0;q<2;q++)for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],ex=b[0]-a[0],ez=b[1]-a[1],L=Math.sqrt(ex*ex+ez*ez),nx=-ez/L,nz=ex/L,d=(x-a[0])*nx+(z-a[1])*nz-m;if(d<0){x-=nx*d;z-=nz*d}}return[x,z]}
