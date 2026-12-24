// 사람 캐릭터(KayKit Adventurers, CC0)에서 무기와 망토를 빼고 쓸 동작만 남긴다: node tools/people.mjs <키트 폴더>
import {NodeIO} from '@gltf-transform/core';import {prune,resample,dedup,quantize} from '@gltf-transform/functions';import {KHRONOS_EXTENSIONS} from '@gltf-transform/extensions'
const K=process.argv[2]+'/Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf/',io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS)
const KEEP=['Idle','Walking_A','Running_A','Sit_Chair_Down','Sit_Chair_Idle','Sit_Chair_StandUp','Sit_Floor_Down','Sit_Floor_Idle','Sit_Floor_StandUp','Lie_Down','Lie_Idle','Lie_StandUp','PickUp','Interact','Use_Item','Throw','Cheer','Jump_Full_Short'],DROP=/Cape|Hat|Knife|Crossbow|Throwable|Spellbook|Wand|Staff/
for(const [src,out,anim] of[['Mage','boy',1],['Rogue','girl',0]]){const d=await io.read(K+src+'.glb'),r=d.getRoot();for(const a of r.listAnimations())if(!anim||!KEEP.includes(a.getName())){a.listChannels().forEach(c=>c.dispose());a.listSamplers().forEach(c=>c.dispose());a.dispose()}for(const n of r.listNodes())if(n.getMesh()&&DROP.test(n.getName()))n.dispose();for(const t of r.listTextures())t.dispose();await d.transform(resample(),prune({keepAttributes:true}),dedup());await io.write('game/assets/'+out+'.glb',d);console.log(out,r.listNodes().filter(n=>n.getMesh()).map(n=>n.getName()).join(),r.listAnimations().length)}

// ---- 모험가를 우리 두 사람으로: 순한 눈썹, 큰 눈, 벨트와 귀걸이 없애기, 평상복 색 ----
import {comps} from './comp.mjs'
const UV={boy:{Body:{'2,2':'0,1','5,0':'0,1','4,0':'0,2'},Arm:{'4,0':'0,2'}},girl:{Body:{'5,0':'0,1','6,0':'1,1','3,0':'1,1'},Arm:{'5,2':'0,0','5,0':'1,1'}}}
for(const c of['boy','girl']){const d=await io.read('game/assets/'+c+'.glb');for(const n of d.getRoot().listNodes()){if(!n.getMesh())continue;const nm=n.getName(),pr=n.getMesh().listPrimitives()[0],P=pr.getAttribute('POSITION'),U=pr.getAttribute('TEXCOORD_0'),I=pr.getIndices(),e=[],drop=new Set()
 const K=comps(pr);for(const k of K){const s=Object.keys(k.sw)[0],one=Object.keys(k.sw).length===1,mid=k.lo.map((x,i)=>(x+k.hi[i])/2)
  if(/Body/.test(nm)&&k.v.length<100||/Head/.test(nm)&&s==='3,0')k.v.forEach(i=>drop.add(i))
  if(/Head/.test(nm)&&one&&s==='1,0'&&k.v.length<70){const sd=Math.sign(mid[0]);for(const i of k.v){P.getElement(i,e);let x=(e[0]-mid[0])*.92,y=(e[1]-mid[1])*.62,a=-sd*.52,X=x*Math.cos(a)-y*Math.sin(a),Y=x*Math.sin(a)+y*Math.cos(a);P.setElement(i,[mid[0]+X+sd*.012,mid[1]+Y+.055,e[2]-.012])}}
  if(/Head/.test(nm)&&one&&s==='2,0')for(const i of k.v){P.getElement(i,e);P.setElement(i,[mid[0]+(e[0]-mid[0])*1.18,mid[1]-.012+(e[1]-mid[1])*1.42,e[2]])}
  if(/Head/.test(nm)&&one&&s==='0,0'&&k.hi[2]>.5)for(const i of k.v){P.getElement(i,e);P.setElement(i,[e[0]*.72,mid[1]-.03+(e[1]-mid[1])*.55,mid[2]+(e[2]-mid[2])*.72-.02])}}
 if(/Head/.test(nm))for(let i=0;i<P.getCount();i++){P.getElement(i,e);if(e[2]<-.47)P.setElement(i,[e[0]*.9,e[1],-.47+(e[2]+.47)*.12]);if(Math.abs(e[0])<.17&&e[1]>1.27&&e[1]<1.43&&e[2]>.30)P.setElement(i,[e[0],e[1],Math.min(e[2],.405-Math.abs(e[0])*.25)])}
 const map=/Body/.test(nm)?UV[c].Body:/Arm/.test(nm)?UV[c].Arm:null;if(map)for(let i=0;i<U.getCount();i++){U.getElement(i,e);const a=Math.min(7,Math.floor(e[0]*8)),b=Math.min(3,Math.floor(e[1]*4)),t=map[a+','+b];if(t){const [x,y]=t.split(',').map(Number);U.setElement(i,[e[0]+(x-a)/8,e[1]+(y-b)/4])}}
 if(drop.size){const a=I.getArray(),o=[];for(let i=0;i<a.length;i+=3)if(!drop.has(a[i]))o.push(a[i],a[i+1],a[i+2]);I.setArray(new Uint16Array(o))}}
 await d.transform(prune({keepAttributes:true}));await io.write('game/assets/'+c+'.glb',d)}
