// 아이 키우기: 고를 수 있는 아이, 20단계, 몸의 비율, 할 줄 아는 일. 화면과 무관하다.
export const KIDS=[
 [{id:'gold',ko:'골든',nm:'보리',lid:0xf2b260},{id:'snow',ko:'하양이',nm:'구름',lid:0xf3eee6,tone:['#cfc8bf','#ffffff']},{id:'choco',ko:'초코',nm:'초코',lid:0x7a4a30,tone:['#4a2a1c','#a0694a'],dark:1},{id:'shiba',ko:'누렁이',nm:'감자',lid:0xd98a45,tone:['#c06a2c','#f0a050'],white:1},{id:'spot',ko:'얼룩이',nm:'바둑',lid:0x3b3433,tone:['#efe8df','#ffffff'],spot:'#3b3433'}],
 [{id:'rag',ko:'랙돌',nm:'솜이',lid:0x7a5644},{id:'black',ko:'까망이',nm:'밤이',lid:0x2f2a30,tone:['#1d1a20','#4a444e'],eye:'gold',dark:1},{id:'tabby',ko:'치즈',nm:'치즈',lid:0xe39a4c,tone:['#d9822f','#ffd9a3'],stripe:'#c96f22',eye:'green'},{id:'grey',ko:'회색이',nm:'먼지',lid:0x7f8796,tone:['#59606e','#b9c0cc'],eye:'gold'},{id:'tux',ko:'턱시도',nm:'까치',lid:0x2f2a30,tone:['#211d24','#3d3842'],white:1,eye:'green',dark:1}]
]
// [이름, 배우는 것(강아지), 배우는 것(고양이)]
export const STAGES=[
 ['꼬물이','꼬물꼬물 기기','꼬물꼬물 기기'],['실눈이','눈을 반쯤 뜨기','눈을 반쯤 뜨기'],['초롱이','눈을 뜨고 냄새 맡기','눈을 뜨고 냄새 맡기'],['첫걸음','비틀비틀 걷기, 마당 나가기','비틀비틀 걷기, 마당 나가기'],['아장이','졸졸 따라다니기, 제 집과 상자','얼굴 비비기, 제 집과 상자'],
 ['뒤뚱이','뒹굴기, 장난 걸기','털 고르기, 장난 걸기'],['옹알이','처음으로 멍! 부르면 오기','처음으로 야옹! 부르면 오기'],['장난꾸러기','공놀이','공놀이, 창밖 구경'],['우다다','뛰기, 추격전','뛰기, 추격전'],['호기심쟁이','땅 파서 돌 찾기','나비 쫓기, 살금살금'],
 ['폴짝이','소파와 침대 오르기','소파와 침대 오르기'],['탐험가','연못, 모닥불, 새 물건 구경','연못, 모닥불, 새 물건 구경'],['심부름꾼','재료 물어 오기','재료 물어 오기'],['길쭉이','공 물어 오기','캣타워 정복'],['날쌘돌이','점프대 넘기','점프대 넘기'],
 ['등반가','놀이가 더 힘차져','블록 2층 오르기'],['듬직이','별조각을 더 잘 찾아','블록 꼭대기 오르기'],['일꾼','나무 흔들어 재료 모으기','덤불에서 재료 모으기'],['다 컸어요','어른의 몸','어른의 몸'],['우리의 단짝','별 목걸이, 별조각 선물','별 목걸이, 별조각 선물']
]
export const NEED=[0,12,26,45,75,115,170,240,330,440,570,720,890,1080,1300,1550,1830,2150,2520,2950],LAST=STAGES.length
// 돌봄: [점수, 다시 점수가 되기까지(분)]. 가만히 있어도 한 시간에 1점씩 자란다
export const CARE={eat:[12,240],water:[6,240],love:[3,20],play:[4,30],night:[10,960],make:[6,60]}
export const xpOf=(p,now)=>p?p.x+Math.max(0,now-p.b)/36e5:0
export const stageOf=xp=>{let n=1;while(n<LAST&&xp>=NEED[n])n++;return n}
export const part=xp=>{const n=stageOf(xp);return n>=LAST?1:(xp-NEED[n-1])/(NEED[n]-NEED[n-1])}
// 언제부터 할 수 있는지. 적혀 있지 않은 행동은 처음부터 한다
const MIN={sniff:3,drink:3,follow:5,greet:4,lick:5,rub:5,groom:6,scratch:5,house:5,box:5,beside:4,item:4,roll:6,tail:6,play:6,ball:8,window:11,zoom:9,chase:9,dig:10,butterfly:10,stalk:10,loaf:4,rest:2,pond:12,fire:12,toy:12,bring:13,fetch:14,tower:14,hurdle:15,climb:16,help:18}
export const canDo=(n,act)=>n>=(MIN[act]||1)
// 걸음 빠르기와 뛸 수 있는지
export const legs=n=>n<4?[.22,0]:n<9?[.5+(n-4)*.09,0]:[Math.min(1.12,.86+(n-9)*.03),1]
// ---------- 몸의 비율. 지금까지의 모습(모두 1)은 10~11단계쯤이다 ----------
// s 전체 크기, h 머리, l 다리, b 몸통 굵기, z 몸길이, n 목, e 귀, t 꼬리
const KEY={dog:[[1,{s:.52,h:1.12,l:.52,b:.92,z:.82,n:.7,e:.62,t:.5}],[4,{s:.64,h:1.12,l:.70,b:.98,z:.86,n:.8,e:.74,t:.62}],[8,{s:.82,h:1.07,l:.88,b:1.02,z:.94,n:.92,e:.92,t:.85}],[11,{s:1,h:1,l:1,b:1,z:1,n:1,e:1,t:1}],[15,{s:1.10,h:.90,l:1.24,b:.94,z:1.10,n:1.18,e:1.0,t:1.14}],[20,{s:1.20,h:.82,l:1.38,b:1.04,z:1.20,n:1.34,e:1.0,t:1.30}]],
 cat:[[1,{s:.54,h:1.10,l:.50,b:.92,z:.80,n:.7,e:.55,t:.45}],[4,{s:.66,h:1.12,l:.70,b:.95,z:.86,n:.8,e:.78,t:.6}],[8,{s:.82,h:1.07,l:.88,b:.98,z:.94,n:.92,e:1.0,t:.84}],[11,{s:1,h:1,l:1,b:1,z:1,n:1,e:1,t:1}],[15,{s:1.08,h:.88,l:1.28,b:.88,z:1.12,n:1.15,e:1.06,t:1.12}],[20,{s:1.18,h:.80,l:1.36,b:.98,z:1.22,n:1.28,e:1.02,t:1.24}]]}
export const shapeOf=(cat,n)=>{const K=KEY[cat?'cat':'dog'];n=Math.max(1,Math.min(LAST,n));let i=0;while(i<K.length-2&&n>K[i+1][0])i++;const [a,A]=K[i],[b,B]=K[i+1],q=(n-a)/(b-a),o={};for(const k in A)o[k]=A[k]+(B[k]-A[k])*q;return o}
// 눈: 1단계는 감고, 2단계는 실눈
export const lidOf=n=>n<=1?0:n===2?.42:1
// 성격: 어떻게 돌봤는지에 따라. 8단계부터 드러난다
export const TEMPER={play:['장난꾸러기',{play:1.4,chase:1.4,ball:1.4,zoom:1.4,stalk:1.3,hurdle:1.4,tail:1.3}],love:['껌딱지',{me:1.5,follow:1.4,cuddle:1.3,beside:1.4,rub:1.4,lick:1.3}],eat:['먹보',{eat:1.3,bring:1.5,nap:1.15,rest:1.2}],make:['탐험가',{toy:1.6,climb:1.4,house:1.2,box:1.3,sniff:1.3,dig:1.4,pond:1.4}]}
export const temper=(p,n)=>{if(!p||n<8)return null;const c=p.c||{},v=[['play',(c.play||0)],['love',(c.love||0)*.8],['eat',(c.eat||0)*2+(c.water||0)],['make',(c.make||0)*2.2]].sort((a,b)=>b[1]-a[1]);return v[0][1]>0?v[0][0]:null}
