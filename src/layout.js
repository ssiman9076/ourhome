// 집과 마당의 배치. 그리기와 길찾기가 함께 쓴다. 단위는 대략 미터의 절반, x 오른쪽, z 앞쪽.
export const HOUSE={x0:-14,x1:14,z0:-8,z1:4},YARD={x0:-19,x1:19,z0:4,z1:18},WALL=4
export const zones={food:{ko:'주방',x0:-14,x1:-6,z0:-8,z1:4,c:[-10,1]},home:{ko:'거실',x0:-6,x1:6,z0:-8,z1:4,c:[0,-1.5]},bed:{ko:'침실',x0:6,x1:14,z0:-8,z1:4,c:[9.5,0]},play:{ko:'마당',x0:-19,x1:19,z0:4,z1:18,c:[0,10]}}
export const zoneAt=(x,z)=>z>4?'play':x<-6?'food':x>6?'bed':'home'
// 벽: [모델, x, z, 90도 회전 수, 벽 이름]
export const walls=[]
const W=(m,x,z,r,g)=>walls.push([m,x,z,r,g])
;[-12,-8,-4,0,4,8,12].forEach(x=>{W([-8,0,12].includes(x)?'wall_window_closed':'wall',x,-8.25,0,'N');W(x===0?'wall_doorway':[-10,-12,-4,4,10].includes(x)?'wall_window_closed':'wall',x,4.25,0,'S')})
;[-6,-2,2].forEach(z=>{W(z===-2?'wall_window_closed':'wall',-14.25,z,1,'W');W(z===-2?'wall_window_closed':'wall',14.25,z,1,'E');W(z===2?'wall_doorway':'wall',-6,z,1,'K');W(z===2?'wall_doorway':'wall',6,z,1,'B')})
// 가구: [모델, x, z, 회전(90도 단위), {y,s:크기,w:걸린 벽,b:길 막음 [반폭x,반폭z]}]
export const items=[
 ['couch_pillows',0,-6.3,0,{b:[1.6,.9]}],['rug_oval_A',0,-2.6,0,{s:1.9}],['armchair_pillows',-4.1,-5.2,.5,{b:[1.05,1.05]}],['lamp_standing',2.6,-6.9,0,{b:[.4,.4]}],
 ['cabinet_medium_decorated',4.5,-7.1,0,{b:[1.05,.65]}],['table_low',4.6,-2.6,1,{b:[.85,1.25],s:.9}],['cactus_medium_A',-5.2,-1.6,0,{b:[.5,.5]}],['cactus_medium_B',-2.6,3.2,0,{b:[.5,.5]}],
 ['pictureframe_large_B',-3.4,-7.9,0,{y:2.4,w:'N'}],['pictureframe_medium',3.3,-7.9,0,{y:2.7,w:'N'}],['pictureframe_small_A',4.7,-7.9,0,{y:2.5,w:'N'}],
 ['book_set',4.5,-2.3,1,{y:.45,s:.8}],['bowl',4.6,-3.1,0,{y:.45,s:.7}],
 // 주방
 ['kitchencounter_innercorner_backsplash',-13,-7,0,{b:[1,1]}],['kitchencounter_sink_backsplash',-11,-7,0,{b:[1,1]}],['stove_multi_decorated',-9,-7,0,{b:[1,1]}],['kitchencounter_straight_A_decorated',-7,-7,0,{b:[1,1]}],
 ['kitchencounter_straight_B_backsplash',-13,-5,1,{b:[1,1]}],['fridge_A_decorated',-13,-1.6,1,{b:[.95,1.2],s:.82}],['kitchencabinet',-11,-7.6,0,{y:2.5,w:'N'}],['extractorhood',-9,-7.4,0,{y:2.6,w:'N',s:.8}],['kitchencabinet_half',-7,-7.6,0,{y:2.5,w:'N'}],
 ['table_round_A_decorated',-10.1,-2.6,0,{b:[1.15,1.15],s:.92}],['chair_A',-8.4,-2.6,3,{b:[.45,.45]}],['chair_A',-10.1,-.9,0,{b:[.45,.45]}],['crate_carrots',-13.1,2.9,0,{b:[.7,.6],s:.8}],['crate_tomatoes',-11.8,3.1,.15,{b:[.6,.5],s:.7}],
 // 침실
 ['bed_double_A',11,-6.2,0,{b:[1.6,1.55]}],['cabinet_small_decorated',8.6,-7.2,0,{b:[.7,.6]}],['cabinet_small',13.3,-7.2,0,{b:[.55,.6]}],['lamp_table',13.3,-7.2,0,{y:1,s:.9}],['rug_rectangle_stripes_A',10.6,-1.6,0,{s:1.35}],
 ['cabinet_medium',13.2,1.4,3,{b:[.65,1.05]}],['cactus_small_A',13.2,1,0,{y:1}],['pictureframe_standing_A',13.2,1.9,3,{y:1}],['pictureframe_large_A',8.4,-7.9,0,{y:2.3,w:'N'}],['shelf_B_large_decorated',13.9,-4.4,3,{y:2.2,w:'E'}],['armchair_pillows',8,-3.4,1,{b:[.9,.95],s:.92}],
 // 마당
 ['bench',-5.5,6,0,{b:[1.2,.45],s:2.6}],['table_round_A',11,9,0,{b:[1.2,1.2]}],['chair_stool',9.2,9.2,1,{b:[.4,.4]}],['chair_stool',12.8,8.7,3,{b:[.4,.4]}],['food_dinner',11,9,0,{y:1,s:.9}],
 ['rock_single_A',-15.5,15.6,0,{s:2.6,b:[.8,.7]}],['rock_single_C',-13.9,16.2,1,{s:2.2,b:[.5,.5]}],['rock_single_B',16.6,6.2,1,{s:2.4,b:[.7,.7]}],['crate_carrots',15.8,15.2,.3,{b:[.8,.7]}],['crate_tomatoes',14.2,16,.1,{b:[.8,.7]}]
]
export const trees=[[-15.5,7,2.6],[-12,14.5,3.2],[16.5,12.5,3],[6.5,16.3,2.3],[-19.5,-3,3.4],[-18,-7.5,2.8],[19,-1,3.2],[18.5,-7,2.6],[-6,-12,3],[4,-12.5,3.4],[12,-12,2.8],[-13,-12.5,2.6]]
export const bushes=[[-9,5.2],[-11.6,5.2],[5.4,5.2],[8,5.2],[13.6,5.2],[-17.6,12]]
for(const [x,z] of trees)if(z>4)items.push(['',x,z,0,{b:[.7,.7]}])
for(const [x,z] of bushes)items.push(['',x,z,0,{b:[.6,.6]}])
// 직접 만든 소품 자리
export const spots={bowlFood:[-7.1,-1.1],bowlWater:[-7.1,-.2],dogBed:[-4,1.4],catTower:[4.9,-.35],couch:[0,-6.05,.62],couchL:[-.85,-6.05,.62],couchR:[.85,-6.05,.62],bed:[10.4,-5.4,.78],bed2:[11.7,-5.1,.78],armchair:[-4.0,-5.1,.62],window:[0,-7],front:[0,-1.2],dig:[-9,11.5],pond:[-14.2,11],sun:[2.4,-1.4],door:[0,4.2],bench:[-5.5,6.1],tower:[4.9,-.35,2.05]}
items.push(['',spots.catTower[0],spots.catTower[1],0,{b:[.75,.75]}],['',spots.pond[0]-1.6,spots.pond[1],0,{b:[1.5,1.2]}])
// ---------- 길찾기 ----------
const S=.5,X0=-19.5,Z0=-8.5,NX=78,NZ=54,grid=new Uint8Array(NX*NZ)
export function blocked(x,z){const i=Math.floor((x-X0)/S),j=Math.floor((z-Z0)/S);return i<0||j<0||i>=NX||j>=NZ||grid[j*NX+i]===1}
{const R=.30,box=(x0,x1,z0,z1)=>{for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+(i+.5)*S,z=Z0+(j+.5)*S;if(x>x0-R&&x<x1+R&&z>z0-R&&z<z1+R)grid[j*NX+i]=1}}
 box(-30,30,-9,-8);box(-14.6,-14,-9,4.5);box(14,14.6,-9,4.5);box(-30,-14.2,-9,4.5);box(14.2,30,-9,4.5);box(-19.6,-18.6,4,20);box(18.6,19.6,4,20);box(-20,20,17.6,19);box(-14.5,-.95,4,4.5);box(.95,14.5,4,4.5)
 for(const x of[-6,6]){box(x-.25,x+.25,-8,1.05);box(x-.25,x+.25,2.95,4.4)}
 for(const [,x,z,r,o] of items)if(o?.b){const k=r%2===1;box(x-(k?o.b[1]:o.b[0])*1,x+(k?o.b[1]:o.b[0]),z-(k?o.b[0]:o.b[1]),z+(k?o.b[0]:o.b[1]))}}
export function free(x,z){if(!blocked(x,z))return[x,z];const i0=Math.floor((x-X0)/S),j0=Math.floor((z-Z0)/S);let b=null,bd=1e9;for(let r=1;r<9&&!b;r++)for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){if(i<0||j<0||i>=NX||j>=NZ||grid[j*NX+i])continue;const px=X0+(i+.5)*S,pz=Z0+(j+.5)*S,d=(px-x)**2+(pz-z)**2;if(d<bd){bd=d;b=[px,pz]}}return b||[0,0]}
export function clear(ax,az,bx,bz){const d=Math.sqrt((bx-ax)**2+(bz-az)**2),n=Math.ceil(d/.18);for(let k=1;k<=n;k++)if(blocked(ax+(bx-ax)*k/n,az+(bz-az)*k/n))return false;return true}
const gs=new Float32Array(NX*NZ),from=new Int32Array(NX*NZ)
export function path(ax,az,bx,bz){[ax,az]=free(ax,az);[bx,bz]=free(bx,bz);if(clear(ax,az,bx,bz))return[[bx,bz]]
 const I=(x,z)=>Math.floor((z-Z0)/S)*NX+Math.floor((x-X0)/S),s=I(ax,az),t=I(bx,bz),tx=t%NX,tz=(t/NX)|0;gs.fill(1e9);gs[s]=0;from[s]=-1;const H=[[0,s]];const up=()=>{let i=H.length-1;while(i){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[c],H[i]]=[H[i],H[c]];i=c}}return r}
 let ok=false;while(H.length){const [,c]=pop();if(c===t){ok=true;break}const x=c%NX,z=(c/NX)|0;for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const i=x+dx,j=z+dz;if(i<0||j<0||i>=NX||j>=NZ)continue;const n=j*NX+i;if(grid[n]||dx&&dz&&(grid[z*NX+i]||grid[j*NX+x]))continue;const g=gs[c]+(dx&&dz?1.4142:1);if(g<gs[n]-1e-4){gs[n]=g;from[n]=c;H.push([g+Math.sqrt((i-tx)**2+(j-tz)**2),n]);up()}}}
 if(!ok)return[];const P=[];for(let c=t;c!==s&&c>=0;c=from[c])P.push([X0+(c%NX+.5)*S,Z0+(((c/NX)|0)+.5)*S]);P.reverse();P[P.length-1]=[bx,bz]
 const out=[];let px=ax,pz=az,k=0;while(k<P.length){let m=k;for(let q=P.length-1;q>k;q--)if(clear(px,pz,P[q][0],P[q][1])){m=q;break}out.push(P[m]);[px,pz]=P[m];k=m+1}return out}
