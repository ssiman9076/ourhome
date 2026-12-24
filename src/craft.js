// 재료 주머니와 놓은 물건의 기록. 바뀐 것만 모아 두었다가, 최신 기록 위에 얹어 한 번에 저장한다(둘이 동시에 해도 덮어쓰지 않게).
import {S,first,sync,LOCAL} from './db.js'
import {THINGS,MATS,MK,MAXN,MAXH} from './things.js'
import {setMade} from './layout.js'
import {KIDS,CARE,xpOf,stageOf,temper,NEED} from './grow.js'
export const GOALS=[
 ['마당 나무를 흔들어 나무 5개 모으기',s=>[s.t.w||0,5],{s:4}],
 ['블록 3개 놓기',s=>[s.m.filter(m=>THINGS[m.k].block).length,3],{f:3}],
 ['블록을 2층 넘게 쌓기 (고양이가 올라가)',s=>[Math.max(0,...s.m.filter(m=>THINGS[m.k].block).map(m=>m.y+1)),2],{c:4}],
 ['고양이 상자 놓아 주기',s=>[s.m.filter(m=>m.k==='box').length,1],{w:4}],
 ['강아지 집 지어 주기',s=>[s.m.filter(m=>m.k==='house').length,1],{g:1}],
 ['저녁에 모일 모닥불 피우기',s=>[s.m.filter(m=>m.k==='fire').length,1],{g:2}],
 ['우리 집을 물건 30개로 채우기',s=>[s.m.length,30],{g:3}]
]
const START={w:12,s:8,f:5,c:6,g:1},num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b
export const built={b:{...START},m:[],t:{},g:0,k:[null,null]},on={change(){},made(){}}
let pend=[],sent=null,timer,busy=false,sig=''
const read=()=>{let v={};try{v=JSON.parse(first('build')?.value||'{}')||{}}catch{}const o={b:{...START},t:{},m:[],k:[null,null],g:num(v.g,0,99)?v.g:0};if(Array.isArray(v.k))[0,1].forEach(i=>{const a=v.k[i];if(!a||!KIDS[i].some(q=>q.id===a.k)||!num(a.b,1e12,1e14)||!num(a.x,0,1e6))return;const c={},l={};for(const w in CARE){c[w]=num(a.c?.[w],0,1e6)?a.c[w]:0;l[w]=num(a.l?.[w],0,1e14)?a.l[w]:0}o.k[i]={k:a.k,nm:typeof a.nm==='string'?a.nm.slice(0,10):'',b:a.b,x:a.x,c,l}});if(v.b)for(const k of MK){o.b[k]=num(v.b[k],0,9999)?v.b[k]:0;o.t[k]=num(v.t?.[k],0,1e7)?v.t[k]:0}
 if(Array.isArray(v.m))for(const a of v.m.slice(0,MAXN))if(Array.isArray(a)&&Object.hasOwn(THINGS,a[1])&&num(a[2],-19,19)&&num(a[3],-9,18)&&num(a[4],0,MAXH)&&num(a[5],0,3)&&typeof a[0]==='string')o.m.push({id:a[0],k:a[1],x:a[2],z:a[3],y:a[4]|0,r:a[5]|0});return o}
const pay=(s,c,n)=>{for(const k in c)s.b[k]=Math.max(0,(s.b[k]||0)+c[k]*n)}
const run=(s,o)=>{if(o.o==='get'){s.b[o.k]=(s.b[o.k]||0)+o.n;s.t[o.k]=(s.t[o.k]||0)+o.n}else if(o.o==='put'){if(s.m.length<MAXN&&!s.m.some(m=>m.id===o.m.id)){s.m.push(o.m);pay(s,THINGS[o.m.k].c,-1)}}else if(o.o==='del'){const i=s.m.findIndex(m=>m.id===o.id);if(i>=0)pay(s,THINGS[s.m.splice(i,1)[0].k].c,1)}else if(o.o==='move'){const m=s.m.find(m=>m.id===o.id);if(m)Object.assign(m,{x:o.x,z:o.z,y:o.y,r:o.r})}else if(o.o==='adopt'){if(!s.k[o.i])s.k[o.i]={k:o.k,nm:o.nm,b:o.t,x:0,c:{},l:{}}}else if(o.o==='care'){const p=s.k[o.i],[n,m]=CARE[o.w];if(p&&Math.abs(o.t-(p.l[o.w]||0))>=m*6e4){p.x+=n;p.l[o.w]=o.t;p.c[o.w]=(p.c[o.w]||0)+1}}else if(o.o==='goal'&&s.g===o.n){s.g++;pay(s,GOALS[o.n][2],1)}return s}
const pack=s=>JSON.stringify({b:s.b,t:s.t,g:s.g,k:s.k,m:s.m.map(m=>[m.id,m.k,m.x,m.z,m.y,m.r])})
// 기록이 바뀔 때마다 부른다
export function refresh(){if(sent&&first('build')?.value===sent.v){pend.splice(0,sent.n);sent=null}const s=pend.reduce(run,read());Object.assign(built,s);const k=JSON.stringify(s.m);if(k!==sig){sig=k;setMade(s.m);on.made(s.m)}on.change()}
export function op(o){pend.push(o);refresh();clearTimeout(timer);timer=setTimeout(flush,1200)}
export async function flush(){clearTimeout(timer);if(busy||!pend.length)return;busy=true;try{for(let q=0;q<6&&pend.length;q++){if(!LOCAL&&!await sync())return;const n=pend.length;sent={n,v:pack(pend.reduce(run,read()))};const r=await sync('build',0,sent.v,first('build')?.id||0);if(r)break;sent=null;if(r===false)return;await new Promise(f=>setTimeout(f,80+Math.random()*300))}}finally{busy=false;if(pend.length)timer=setTimeout(flush,1200)}}
export const id=()=>Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,5)
export const can=k=>Object.entries(THINGS[k].c).every(([m,n])=>built.b[m]>=n)
// ---------- 아이들 ----------
export const time=()=>Date.now()+S.off,kid=i=>built.k[i],xp=i=>xpOf(built.k[i],time()),stage=i=>built.k[i]?stageOf(xp(i)):0,mood=i=>temper(built.k[i],stage(i))
export const ready=(i,w)=>!!built.k[i]&&time()-(built.k[i].l[w]||0)>=CARE[w][1]*6e4
export const care=(i,w)=>{if(ready(i,w))op({o:'care',i,w,t:time()})}
export {MATS,MK}
