const T=THREE,world=new T.Scene(),cam=new T.OrthographicCamera(-4,4,64/9,-64/9,.1,80)
cam.position.set(0,15,24);cam.lookAt(0,0,0)
let view;try{view=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{view=software()}
view.setSize(760,1351,false)
const canvas=view.domElement
canvas.style='position:absolute;inset:0;width:100%;height:100%;touch-action:manipulation'
world.add(new T.HemisphereLight(0xfff6ed,0xffcfb0,1.95))
let sun=new T.DirectionalLight(0xfff1df,2.05);sun.position.set(-4,7,4);world.add(sun)
let rim=new T.DirectionalLight(0xffebba,2.1);rim.position.set(2,4,-5);world.add(rim)
let sphere=new T.SphereGeometry(1,24,16),mats={}
function group(o,x=0,y=0,z=0){let g=new T.Group();o.add(g);g.position.set(x,y,z);return g}
function blob(o,c,x,y,z,w,h,d,shape=sphere){
let m=mats[c]??=new T.MeshStandardMaterial({color:c,roughness:c===0x241520?.18:.82})
let b=new T.Mesh(shape,m);o.add(b);b.position.set(x,y,z);b.scale.set(w,h,d);return b}
const cream=0xfff4e1,choc=0x684139,ink=0x241520
let tex=document.createElement('canvas');tex.width=tex.height=128;let pen=tex.getContext('2d'),gradient=pen.createRadialGradient(64,64,0,64,64,64)
gradient.addColorStop(0,'#50250687');gradient.addColorStop(1,'#50250600');pen.fillStyle=gradient;pen.fillRect(0,0,128,128)
function shadow(p,w,d){let s=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false}));p.add(s);s.rotation.x=-Math.PI/2;s.position.y=.01;return s}
function animal(cat){
const root=group(world),body=group(root),fur=cat?0xffebd3:0xf3ac53,dark=cat?choc:0xbc652b
root.scale.setScalar(cat?.82:.95)
shadow(root,2.8,3.6)
blob(body,fur,0,.75,-.15,.69,.68,.99)
blob(body,cat?cream:0xffd38e,0,.78,.38,.55,.59,.53)
let head=group(body,0,1.52,.54),eyes=[],ears=[],legs=[],tail=[]
blob(head,fur,0,0,0,.96,.84,.82)
for(let s of [-1,1]){
 let ear=group(head,s*.68,.51,-.06);ears.push(ear)
 if(cat){
 let cone=new T.ConeGeometry(1,2,18);ear.rotation.z=-s*.32
 blob(ear,choc,0,.19,0,.39,.55,.31,cone)
 blob(ear,0xe39489,0,.18,.115,.27,.39,.24,cone)
 blob(head,0x906359,s*.33,.07,.523,.46,.48,.31)
 blob(head,0xfdf2de,s*.61,-.25,.32,.36,.32,.35)
 }else{
 blob(ear,dark,s*.21,-.48,0,.33,.68,.49).rotation.z=s*.2
 blob(head,0xffd68e,s*.38,.35,.69,.14,.055,.05).rotation.z=-s*.2
 }
 let eye=group(head,s*.385,.065,.776);eyes.push(eye)
 eye.rotation.y=s*.26
 blob(eye,cat?0x437cc1:0x64371d,0,0,0,.19,.223,.097)
 blob(eye,ink,-s*.017,.026,.042,.15,.18,.09)
 blob(eye,0xffffff,-.056,.11,.122,.05,.05,.026)
 blob(eye,0xffffff,.054,-.035,.133,.022,.022,.014)
 blob(head,cat?cream:0xffdb9f,s*.145,-.206,.79,.25,.195,.188)
 for(let f of [-1,1]){
 let hip=group(root,s*.4,.7,f*.51-.12);legs.push(hip)
 blob(hip,fur,0,-.22,0,.213,.39,.232)
 blob(hip,cat?cream:0xffc77d,0,-.49,.06,.253,.208,.29)
 }
}
let tongue=blob(head,0xf38187,0,-.397,.88,.122,.149,.07)
blob(head,cat?0x9e554e:ink,0,-.093,.978,cat?.11:.168,cat?.074:.116,.09)
blob(head,0xffffff,-.036,-.048,1.057,.032,.018,.015)
for(let i=0;i<3;i++)blob(head,fur,(i-1)*.115,.764,.13,.116,.15,.14).rotation.z=-.5
let collar=blob(body,cat?0x509994:0xbc493b,0,1.02,.42,.69,.13,.61)
blob(body,0xe8ac29,0,.91,1.016,.115,.132,.071)
let next=group(body,0,.79,-.9)
for(let i=0;i<6;i++){next=group(next,0,0,i?-.193:0);tail.push(next);let w=(cat?.177:.145)+.036*Math.sin(i*.8);blob(next,cat?choc:fur,0,0,-.09,w,w,.239)}
return {root,body,head,ears,eyes,legs,tail,tongue,petUntil:0,yaw:0}}
const pets=[animal(false),animal(true)]
const ball3=group(world),rubber=blob(ball3,0x9fbd49,0,0,0,.286,.286,.286)
blob(ball3,cream,0,0,0,.299,.045,.299)
const ballShade=shadow(world,1.2,1.2)
let start=0,prior=0,elapsed=0,customBall=null,mode='',reactions=[]
const path=[
 [0,'따라가기',[-1.6,5.1],[1.2,5.1]],[1.7,'인사',[-1.6,5.1],[1.2,5.1]],
 [4.6,'따라가기',[-1.5,2.7],[2.45,1.8]],
 [6.3,'킁킁',[.15,1.6],[2.48,1.6]],
 [8.6,'눈맞춤',[.15,1.6],[2.48,1.6]],
 [12.6,'산책',[2.27,5.5],[-1.72,6.05]],
 [15,'반가워',[1.55,6.4],[-1.65,6.4]],
 [18,'반가워',[1.55,6.4],[-1.65,6.4]],
 [21,'공놀이',[-1.4,2.6],[1.8,2.1]],
 [25,'공놀이',[1.95,4.65],[-1.55,2]],
 [29,'공놀이',[-1.85,4.9],[1.85,2.1]],
 [32,'쉬기',[-1.1,3.5],[2.2,4.2]],
 [35,'곁으로',[-1.1,3.5],[.66,3.65]],
 [42,'낮잠',[-1.1,3.5],[.66,3.65]],
 [45,'기지개',[-1.25,3.64],[1.15,3.9]],
 [48,'따라가기',[-1.6,5.1],[.95,4.8]]
]
function beginLive(){
 scene.prepend(canvas);elapsed=room==='bed'?31:room==='play'?18:0;customBall=null;prior=0
 for(let i=0;i<2;i++){pets[i].root.position.set(...[i?1.2:-1.6,0,5.1]);pets[i].yaw=0;pets[i].petUntil=0}
}
function emotion(i,a){if(!canvas.isConnected)return;let p=pets[i];p.petUntil=elapsed+2.5;p.action=a}
function move(t,dt){
 let time=t%48,k=path.findIndex(e=>e[0]>time),a=path[k-1],b=path[k],q=(time-a[0])/(b[0]-a[0]);q=q*q*(3-2*q)
 let play=room==='play'||(time>=18&&time<29),nap=room==='bed'||time>35&&time<42
 if(customBall&&customBall.until<t)customBall=null
 ball3.visible=ballShade.visible=!!customBall||play
 let bx=customBall?.x??2.55*Math.sin((time-20)*.77),bz=customBall?.z??4.1+Math.cos(time*.82)*1.52
 ball3.position.set(bx,.32+Math.abs(Math.sin(t*4))*.42,bz);ballShade.position.set(bx,.01,bz);ball3.rotation.z=t*3
 let goals=pets.map((p,i)=>{
 let x=a[i+2][0]+(b[i+2][0]-a[i+2][0])*q,z=a[i+2][1]+(b[i+2][1]-a[i+2][1])*q
 if(room==='home'&&time>1.7&&time<6.3&&!i){
 const follow=Math.min(1,(time-1.7)*1.8,(6.3-time)*1.5)
 x+=(pets[1].root.position.x-2.05-x)*follow
 z+=(pets[1].root.position.z+.5-z)*follow
 }
 if(room==='home'&&time>1.7&&time<14){
 const variation=Math.sin(Math.floor(t/48)*2.4)*Math.sin(Math.PI*(time-1.7)/12.3)
 z+=variation*.85
 }
 if(time>8.6&&time<12.6){z+=(i?1:-1)*1.35*Math.sin(q*Math.PI)}
 if(room==='bed'){x=i?.86:-.87;z=4;nap=t%18>4}
 if(room==='food'){x=i?1.02:-1.15;z=4.5+.5*Math.cos(t+i)}
 if(play||customBall){x=bx+(i?1:-1);z=bz-1.1+i*.28}
 if(p.petUntil>t){x=i?1.25:-1.25;z=6.4}
 return new T.Vector3(T.MathUtils.clamp(x,-2.56,2.56),0,z)
 })
 let d=goals[1].clone().sub(goals[0]);if(d.length()<1.83){d.normalize().multiplyScalar((1.83-d.length())*.5);goals[0].sub(d);goals[1].add(d)}
 pets.forEach((p,i)=>{
 let v=goals[i].sub(p.root.position),speed=Math.min(i?2.3:2.15,v.length()*4),walk=Math.min(1,speed*1.5),phase=t*10+i,joy=p.petUntil>t,sleep=nap&&!joy&&!play&&!customBall&&walk<.25
 p.root.position.addScaledVector(v.normalize(),dt*speed)
 let pos=p.root.position,offset=pos.clone().sub(pets[1-i].root.position)
 if(offset.length()<1.73)pos.addScaledVector(offset.normalize(),(1.73-pos.distanceTo(pets[1-i].root.position))*.65)
 pos.x=T.MathUtils.clamp(pos.x,-2.55,2.55)
 let dir=speed>.38?Math.atan2(v.x,v.z):time>6&&time<10?(i?-1:1):.13*Math.sin(t+i)
 if(joy)dir=0;else if((play||customBall)&&speed<.7)dir=Math.atan2(bx-pos.x,bz-pos.z)
 p.yaw+=Math.atan2(Math.sin(dir-p.yaw),Math.cos(dir-p.yaw))*Math.min(1,dt*6)
 p.root.rotation.y=p.yaw
 p.down=T.MathUtils.damp(p.down||0,sleep?1:0,5,dt)
 let low=p.down,bounce=walk*.085*Math.abs(Math.sin(phase))+.022*Math.sin(t*3+i)
 p.body.position.y=bounce-low*.41+(joy&&p.action==='쓰다듬기'?.2*Math.abs(Math.sin(t*6)):0)
 p.head.position.y=1.52-.37*low+.032*Math.sin(t*3+i)
 p.head.rotation.x=-.42+.07*Math.sin(t*2)+low*.23+((room==='food'||joy&&['밥','물'].includes(p.action))?.7*Math.max(0,Math.sin(t*3)):0)
 p.head.rotation.y=.16*Math.sin(t*1.9+i);p.head.rotation.z=(joy?.25:.087)*Math.cos(t*2+i)+(time>14&&time<18?.22:0)
 p.eyes.forEach(e=>e.scale.y=Math.max(.055,1-Math.max(low,Math.pow(Math.max(0,Math.cos(t*1.72+i)),240))))
 p.tongue.visible=!i&&!sleep;p.tongue.scale.y=.12+.025*Math.sin(t*9)
 p.legs.forEach((leg,j)=>{leg.rotation.x=.61*walk*Math.sin(phase+([0,3].includes(j)?0:Math.PI))+(j%2?-1:1)*low*1.15;leg.position.y=.70-low*.28})
 p.ears.forEach((ear,j)=>ear.rotation.x=(i?.14:.24)*Math.sin(phase+j)*walk+.055*Math.cos(3*t+j))
 p.tail.forEach((bone,j)=>{bone.rotation.x=(j===0?(i?1.16:.65):.095*Math.cos(t+j*.4))*(1-low);bone.rotation.y=(j===0?.54:.085)*Math.sin(t*(i?2:joy?14:8)-j*.27)*(1-low)+.34*low})
 })
}
function animate(now){requestAnimationFrame(animate);if(!canvas.isConnected||document.hidden||now-prior<32)return;let dt=Math.min(.06,(now-prior)/1000);prior=now;elapsed+=dt*(1+.11*Math.sin(elapsed*.19));move(elapsed,dt);view.render(world,cam)}
requestAnimationFrame(animate)
canvas.onclick=e=>{let b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,y=1-2*(e.clientY-b.top)/b.height,ray=new T.Raycaster()
ray.setFromCamera({x,y},cam)
for(let i=0;i<2;i++)if(ray.intersectObject(pets[i].root,true).length){pet(i);return}
customBall={x:Math.max(-2.3,Math.min(2.3,x*4)),z:Math.max(.3,Math.min(7,-y*13.4)),until:elapsed+4};sound(450)}
go('home')
function software(){
const domElement=document.createElement('canvas'),c=domElement.getContext('2d')
return {domElement,setSize(w,h){domElement.width=w;domElement.height=h},render(scene,camera){
scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
let list=[]
scene.traverseVisible(m=>{
 if(!m.isMesh)return
 let mat=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,m.matrixWorld),e=mat.elements
 let x=e[12],y=-e[13],z=e[14],u=e[0]**2+e[4]**2+e[8]**2,v=e[1]**2+e[5]**2+e[9]**2,w=-(e[0]*e[1]+e[4]*e[5]+e[8]*e[9]),d=Math.hypot(u-v,2*w)
 let a=Math.sqrt((u+v+d)/2),b=Math.sqrt(Math.max(.00001,(u+v-d)/2)),rot=Math.atan2(2*w,u-v)/2
 let depth=Math.hypot(e[2],e[6],e[10])
 if(m.geometry.type==='PlaneGeometry')z=-100
 list.push({m,x,y,z:z+.62*depth,a,b,rot,e})
})
c.setTransform(95,0,0,95,380,675.5);c.clearRect(-4,-8,8,16)
for(let {m,x,y,z,a,b,rot,e} of list.sort((a,b)=>a.z-b.z)){
 if(z< -70){let w=m===ballShade?.56:1.35;c.drawImage(tex,x-w,y-w*.55,w*2,w*1.1);continue}
 let col=m.material.color,g=c.createRadialGradient(x-a*.26,y-b*.35,.01,x,y,a*1.14)
 g.addColorStop(0,'#'+col.clone().lerp(new T.Color(0xfff5d5),col.r<.14?.016:.23).getHexString())
 g.addColorStop(.52,'#'+col.getHexString());g.addColorStop(1,'#'+col.clone().multiplyScalar(.52).getHexString())
 c.fillStyle=g;c.beginPath()
 if(m.geometry.type==='ConeGeometry'){c.moveTo(x+e[4],y-e[5]);c.lineTo(x-e[4]-e[0],y+e[5]+e[1]);c.lineTo(x-e[4]+e[0],y+e[5]-e[1]);c.closePath()}
 else c.ellipse(x,y,a,b,rot,0,Math.PI*2)
 c.fill()
}
}}
}
