// 기록: 이 휴대폰(localStorage) 또는 서버(events). 형식은 v3 와 같아서 예전 기록이 그대로 이어진다.
export const LOCAL=!!window.OURHOME_LOCAL,KST=9*36e5
export const store={get(k,d){try{return localStorage.getItem(k)??d}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}}
export const S={events:[],who:Number(store.get('person',0))||0,off:0,shift:0,fails:0},cb={change(){},say(){},status(){}}
export const now=()=>Date.now()+S.off+S.shift,hour=()=>((now()+KST)/36e5)%24,clock=(t=now())=>new Date(t+KST).toISOString().slice(11,16),date=(t=now())=>new Date(t+KST).toISOString().slice(0,10)
export const first=k=>S.events.find(e=>e.kind===k),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const list=k=>{try{const v=JSON.parse(first(k).value);return v&&typeof v==='object'?v:{}}catch{return{}}}
export const names=()=>{const n=list('names'),o=typeof n[0]==='string'&&typeof n[1]==='string'?[n[0],n[1]]:['보리','솜이'],k=list('build').k,t=first('names')?.stamp||0;if(Array.isArray(k))k.forEach((a,i)=>{if(i<2&&typeof a?.nm==='string'&&a.nm&&!(t>a.b))o[i]=a.nm.slice(0,10)});return o}
export const person=i=>{const n=list('people');return typeof n[i]==='string'&&n[i]?n[i]:['크림','세이지'][i]}
export const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xac00;return w+(c>=0&&c<11172&&c%28?a:b)}
const ONE=['names','people','memo','letter','photo','day','look','build'],db={list(){try{const l=JSON.parse(store.get('house','[]'));return Array.isArray(l)?l:[]}catch{return[]}},add(e){const l=this.list();e.id=(l[0]?.id||0)+1;e.stamp=Math.round(Date.now());l.unshift(e);const keep=new Set();store.set('house',JSON.stringify(l.filter(x=>ONE.includes(x.kind)?!keep.has(x.kind)&&keep.add(x.kind):true).slice(0,1500)))}}
let busy=Promise.resolve()
export function sync(kind,pet=0,value='',base){return busy=busy.then(async()=>{const who=S.who
 if(LOCAL){if(kind)db.add({who,kind,pet,value});S.events=db.list();cb.change();return true}
 try{const r=await fetch('events?since='+(S.events[0]?.id||0),kind?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({who,kind,pet,value,base})}:{});if(r.status===409)return null;if(!r.ok)throw Error(r.status);const d=await r.json();S.off=d.now-Date.now()
  if(d.events.length){const only=new Set(d.events.filter(e=>ONE.includes(e.kind)).map(e=>e.kind));S.events=[...d.events,...S.events.filter(e=>!only.has(e.kind))]}S.fails=0;cb.status('');cb.change();return true
 }catch{S.fails++;if(kind)cb.say('집에 연결하지 못했어. 잠시 후 다시 해 줘.');else if(S.fails>2)cb.status('연결을 기다리는 중');return false}})}
export const days=()=>list('day'),together=()=>{const d=days().met;return d?Math.floor((Date.parse(date())-Date.parse(d))/864e5)+1:0}
export function special(){const t=date(),md=t.slice(5),D=days(),n=together();if(D.met&&n>1){if(md===D.met.slice(5))return`우리가 함께한 지 ${+t.slice(0,4)-+D.met.slice(0,4)}년 되는 날`;if(n%100===0)return`함께한 지 ${n}일`}for(const i of[0,1])if(D['b'+i]&&md===D['b'+i].slice(5))return person(i)+'의 생일';return null}
export const nightOf=i=>S.events.find(e=>e.kind==='night'&&e.who===i&&now()-e.stamp<10*36e5)
export const cares=i=>S.events.filter(e=>e.kind==='care'&&e.pet===i).length
// 친밀도: 돌볼수록 오른다. [단계, 다음 단계까지 비율]
export const bond=i=>{const n=cares(i);let l=1,a=0,b=3;while(n>=b){l++;a=b;b+=2+l*2}return[l,(n-a)/(b-a)]}
export const LOOK=[{hair:'#33272b',top:'#ead8cb',bottom:'#2b2d42',skin:'#fbd2b8'},{hair:'#33272b',top:'#b9c5e8',bottom:'#272a45',skin:'#fddccd'}],HAIRS=['#33272b','#1f1a1c','#4a2e1f','#7a4a34','#b07a45','#d9a866','#b8685a'],TOPS=['#ead8cb','#b9c5e8','#ffffff','#7fbb8e','#f0a99c','#7ba3cc','#f3cc72','#4d4850','#c3aede','#c9524a'],BOTTOMS=['#2b2d42','#272a45','#efe2c8','#4f6d93','#8a6a52','#d8a7a0'],SKINS=['#fddccd','#fbd2b8','#eab88f','#cf9468']
const HEX=/^#[0-9a-f]{6}$/i;export const looks=()=>{const v=list('look');return LOOK.map((d,i)=>{const o={...d};for(const k in d)if(v.v===6&&HEX.test(v[i]?.[k]))o[k]=v[i][k];return o})}
