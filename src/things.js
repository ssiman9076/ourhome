// 재료와 만들 수 있는 것들. 화면과 무관하다. b: 바닥 반폭 [x,z], flat: 밟고 지나감, block: 쌓을 수 있음, small: 블록 위에 올릴 수 있음
export const MATS={w:'나무',s:'돌',f:'꽃',c:'솜',g:'별조각'},MK=Object.keys(MATS)
export const THINGS={
 bw:{ko:'나무 블록',c:{w:1},b:[.5,.5],block:1,g:'블록'},
 bs:{ko:'돌 블록',c:{s:1},b:[.5,.5],block:1,g:'블록'},
 bg:{ko:'꽃잔디 블록',c:{f:1},b:[.5,.5],block:1,g:'블록'},
 bc:{ko:'구름 블록',c:{c:1},b:[.5,.5],block:1,g:'블록'},
 bl:{ko:'등불 블록',c:{s:1,g:1},b:[.5,.5],block:1,glow:.5,g:'블록'},
 house:{ko:'강아지 집',c:{w:6,c:2},b:[1.25,1.2],g:'아이들',tip:'강아지가 들어가서 쉬어'},
 box:{ko:'고양이 상자',c:{w:1,c:1},b:[.65,.6],g:'아이들',tip:'고양이는 못 참지'},
 hurdle:{ko:'점프대',c:{w:2},b:[1,.15],g:'아이들',tip:'달려와서 훌쩍 뛰어넘어'},
 tent:{ko:'텐트',c:{w:3,c:5},b:[1.35,1.2],g:'아이들',tip:'누구든 먼저 눕는 쪽이 임자'},
 fire:{ko:'모닥불',c:{w:3,s:3},b:[.7,.7],glow:.7,g:'마당',tip:'저녁이면 하나둘 모여들어'},
 stool:{ko:'통나무 의자',c:{w:2},b:[.4,.4],g:'마당',tip:'우리가 앉을 수 있어'},
 table:{ko:'통나무 탁자',c:{w:3},b:[.75,.75],g:'마당'},
 lamp:{ko:'정원 등',c:{w:1,g:1},b:[.25,.25],small:1,glow:2.1,g:'마당',tip:'밤에 켜져'},
 pot:{ko:'꽃 화분',c:{f:2,w:1},b:[.65,.35],small:1,g:'마당'},
 fence:{ko:'울타리',c:{w:1},b:[.5,.12],g:'마당'},
 stone:{ko:'디딤돌',c:{s:1},b:[.5,.5],flat:1,g:'마당'},
 rug:{ko:'꽃 러그',c:{c:3,f:1},b:[1.4,1],flat:1,g:'마당',tip:'깔아 두면 눕는 아이가 있어'},
 wheel:{ko:'바람개비',c:{w:1,f:1},b:[.2,.2],small:1,g:'마당',tip:'빙글빙글, 한참을 구경해'},
 snow:{ko:'눈사람',c:{c:3,w:1},b:[.6,.6],g:'마당'}
}
export const MAXH=5,MAXN=150
// 바닥 네모 [x0,x1,z0,z1]
export const rect=(k,x,z,r)=>{const [a,b]=THINGS[k].b,o=r%2;return[x-(o?b:a),x+(o?b:a),z-(o?a:b),z+(o?a:b)]}
// 블록은 1칸, 나머지는 반 칸 간격에 맞춘다
export const snap=(k,x,z,r=0)=>{const T=THINGS[k],one=v=>Math.floor(v)+.5,half=v=>Math.round(v*2)/2;if(T.block||k==='stone'||k==='fence')return[one(x),one(z)];return[half(x),half(z)]}
// 마당에서 재료가 나오는 곳: [재료, x, z, 반지름, 종류]
export const flowerbeds=[[-3.6,13.6],[3.2,13.4],[9.6,13.6],[13.4,6.6],[-8.2,15.8]]
// ---------- 재료 그림 ----------
export const MI={w:'<rect x="3" y="8" width="18" height="9" rx="4.500" fill="#b9793f"/><ellipse cx="18" cy="12.500" rx="3.400" ry="4.500" fill="#f0c98f"/><ellipse cx="18" cy="12.500" rx="1.500" ry="2.200" fill="none" stroke="#c98f55" stroke-width="1"/>',s:'<path d="M3 17c0-5 3-10 8-11 5 0 10 5 10 11 0 2-18 2-18 0z" fill="#a9b0ba"/><path d="M7 11c1-2 3-3 5-3" stroke="#d5dae0" stroke-width="2" fill="none" stroke-linecap="round"/>',f:'<g fill="#ff9fb0"><circle cx="12" cy="6.500" r="4"/><circle cx="17.300" cy="10.500" r="4"/><circle cx="15.200" cy="16.800" r="4"/><circle cx="8.800" cy="16.800" r="4"/><circle cx="6.700" cy="10.500" r="4"/></g><circle cx="12" cy="12" r="3.200" fill="#ffd45e"/>',c:'<path d="M7 19a5 5 0 0 1-1-9.900A6 6 0 0 1 17.500 8 5.500 5.500 0 0 1 17 19z" fill="#fdf3ff" stroke="#c39ad6" stroke-width="1.800" stroke-linejoin="round"/><path d="M9 14.500c1-1.500 3-1.500 4 0" stroke="#dcc0e8" stroke-width="1.600" fill="none" stroke-linecap="round"/>',g:'<path d="M12 2l2.900 6.300 6.800.8-5 4.700 1.300 6.800L12 17.200 6 20.600l1.300-6.800-5-4.700 6.800-.8z" fill="#ffc93c" stroke="#e9a21f" stroke-width="1" stroke-linejoin="round"/>'}
export const mi=(k,c='')=>`<svg class="mi ${c}" viewBox="0 0 24 24" aria-label="${MATS[k]}">${MI[k]}</svg>`
