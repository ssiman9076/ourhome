// 털·눈·코 셰이더. 털은 같은 메시를 결 방향으로 조금씩 밀어 여러 겹 그리는 셸 방식이다.
const T=window.THREE
export const light={
 dir:{value:new T.Vector3(-.45,.75,.5).normalize()},key:{value:new T.Color(.78,.67,.53)},
 sky:{value:new T.Color(.46,.42,.39)},ground:{value:new T.Color(.34,.23,.155)},
 rimDir:{value:new T.Vector3(.15,.55,-.85).normalize()},rim:{value:new T.Color(.95,.72,.42)},
}
// 털 가닥 하나하나의 위치와 굵기를 담은 3D 보로노이 (한 번만 만든다)
let noise
export function strands(N=64,C=16){
 if(noise)return noise
 const pt=new Float32Array(C*C*C*4);let s=1234567;const r=()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296
 for(let i=0;i<pt.length;i++)pt[i]=r()
 const d=new Uint8Array(N*N*N*2),k=C/N
 for(let z=0,o=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,o+=2){
  const fx=(x+.5)*k,fy=(y+.5)*k,fz=(z+.5)*k,ix=fx|0,iy=fy|0,iz=fz|0;let best=9,id=0,ws=0
  for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
   const q=(((iz+c+C)%C)*C*C+((iy+b+C)%C)*C+(ix+a+C)%C)*4
   const X=ix+a+.15+.7*pt[q]-fx,Y=iy+b+.15+.7*pt[q+1]-fy,Z=iz+c+.15+.7*pt[q+2]-fz,D=X*X+Y*Y+Z*Z
   const w=Math.exp(-14*D);id+=w*pt[q+3];ws+=w;if(D<best)best=D}
  d[o]=255*Math.max(0,1-Math.sqrt(best)*1.15);d[o+1]=255*id/ws}
 noise=new T.Data3DTexture(d,N,N,N);noise.format=T.RGFormat;noise.type=T.UnsignedByteType
 noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping;noise.minFilter=T.LinearMipmapLinearFilter;noise.magFilter=T.LinearFilter
 noise.generateMipmaps=true;noise.unpackAlignment=1;noise.needsUpdate=true;return noise}
const lights=`uniform vec3 lDir,lKey,lSky,lGround,lRimDir,lRim;
vec3 shade(vec3 alb,vec3 n,vec3 v,float wrap,float fuzz){
 float d=clamp((dot(n,lDir)+wrap)/(1.+wrap),0.,1.);d*=d*(1.4-.4*d);
 vec3 amb=mix(lGround,lSky,n.y*.5+.5);
 float f=pow(1.-clamp(dot(n,v),0.,1.),2.4);
 float back=clamp(dot(n,lRimDir)*.6+.4,0.,1.);
 return alb*(amb+lKey*d)+fuzz*f*back*lRim*mix(alb,vec3(1),.28);}
vec3 tone(vec3 c){c=c*(1.+c*.12)/(1.+c*.24);return pow(clamp(c,0.,1.),vec3(1./2.2));}`
const lu={lDir:light.dir,lKey:light.key,lSky:light.sky,lGround:light.ground,lRimDir:light.rimDir,lRim:light.rim}
export function furMaterial(bones,o){
 return new T.ShaderMaterial({glslVersion:T.GLSL3,alphaToCoverage:true,uniforms:{...lu,bones:{value:bones},noise:{value:strands()},freq:{value:o.freq},clip:{value:new T.Vector4(0,0,0,1)},sheen:{value:o.sheen||0},wind:{value:new T.Vector3()},droop:{value:new T.Vector3(0,-1,0)},shells:{value:18}},
 vertexShader:`#define B ${bones.length/16}
 uniform mat4 bones[B];uniform vec3 wind,droop;uniform float shells;
 in vec3 comb;in vec3 col;in float len;in vec4 si;in vec4 sw;in float shell;
 out vec3 vR,vN,vW,vC,vG,vK;out float vH,vL;
 void main(){
  float h=shell/(shells-1.);vec3 p0=position*2.4-1.2;
  mat4 m=bones[int(si.x)]*sw.x+bones[int(si.y)]*sw.y+bones[int(si.z)]*sw.z+bones[int(si.w)]*sw.w;m/=max(m[3][3],.001);
  vec3 p=(m*vec4(p0,1.)).xyz,n=normalize(mat3(m)*normal),g=mat3(m)*comb;
  float L=len*.15;
  float bend=.16+.52*h;vec3 dir=n*(1.-.62*bend)+g*bend*.95;
  p+=dir*L*h+(wind*.5+droop*.16)*L*h*h;
  vec4 w=modelMatrix*vec4(p,1.);vR=p0;vK=comb;vC=col*col;vH=h;vL=L;vN=normalize(mat3(modelMatrix)*n);vG=normalize(mat3(modelMatrix)*(g+n*.001));vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`precision highp float;precision highp sampler3D;
 in vec3 vR,vN,vW,vC,vG,vK;in float vH,vL;out vec4 o;uniform sampler3D noise;uniform float freq;uniform vec4 clip;uniform float sheen;${lights}
 void main(){
  if(dot(vW,clip.xyz)+clip.w<0.)discard;
  vec2 s=texture(noise,vR*freq).rg,b=texture(noise,vR*freq*.23+.37).rg;
  float lenv=mix(.58,1.,s.g*s.g*1.2)*mix(.70,1.,smoothstep(.1,.75,b.r)),h=vH/lenv+(s.g-.5)*.05*step(.001,vH),a=1.;
  if(vH>0.){float r=mix(.10,.80,h*h);a=smoothstep(r-.13,r+.13,s.r+.05)*step(h,1.);if(a<.12)discard;}
  // 결을 따라 늘인 무늬: 가닥이 모여 흐르는 느낌
  vec3 q=vR*freq*1.05;vec3 kd=vK*.030*freq;float st=(texture(noise,q).g+texture(noise,q+kd).g+texture(noise,q-kd).g+texture(noise,q+kd*2.).g)*.25;st=clamp((st-.5)*2.2+.5,0.,1.);
  vec3 v=normalize(cameraPosition-vW),n=normalize(vN+vG*(s.g-.5)*.16+cross(vG,vN)*(st-.5)*.62*smoothstep(.01,.06,vL)+vG*.15*vH+(b.g-.5)*vG*.35*smoothstep(.008,.04,vL));
  float thick=smoothstep(.004,.05,vL),ao=mix(1.,mix(.68,1.10,smoothstep(0.,.8,vH)),thick*.9+.1);
  vec3 alb=vC*mix(1.,mix(.93,1.07,s.g),thick)*mix(1.,mix(.86,1.12,st),thick)*mix(1.,mix(.90,1.08,b.g),thick);alb=pow(alb,vec3(1.+.75*(1.-min(ao,1.))));
  vec3 c=shade(alb,n,v,.55,1.05*thick*vH)*mix(1.,ao,.72);
  float sp=pow(clamp(1.-abs(dot(vG,normalize(v+lDir))),0.,1.),7.);c+=alb*lKey*sp*.16*vH*thick;c+=sheen*step(.06,vK.x*vK.x+vK.y*vK.y+vK.z*vK.z)*smoothstep(.004,.02,vL)*lKey*vec3(1.,.82,.66)*pow(sp,1.6)*mix(.35,1.,st)*smoothstep(-.1,.7,n.y);
  o=vec4(tone(c),a);}`})
}
export function skinMaterial(o){ // 코, 눈꺼풀, 소품
 return new T.ShaderMaterial({uniforms:{...lu,color:{value:new T.Color(o.color)},gloss:{value:o.gloss||0},fuzz:{value:o.fuzz||0},map:{value:o.map||null}},defines:{...(o.map?{MAP:1}:{}),...(o.lash?{LASH:1}:{})},side:o.side??T.FrontSide,
 vertexShader:`varying vec3 vN,vW;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vN,vW;varying vec2 vU;uniform vec3 color;uniform float gloss,fuzz;uniform sampler2D map;${lights}
 void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(!gl_FrontFacing)n=-n;vec3 a=color;
 #ifdef MAP
 vec3 q=texture2D(map,vU).rgb;a*=q*q;
 #endif
 #ifdef LASH
 a=mix(vec3(.035,.014,.008),a,smoothstep(.05,.13,vU.y));
 #endif
 vec3 c=shade(a,n,v,.4,fuzz);
 c+=gloss*(pow(max(dot(n,normalize(lDir+v)),0.),38.)*.9+smoothstep(.55,1.,n.y)*.13)*lKey;gl_FragColor=vec4(tone(c),1.);}`})
}
export function eyeMaterial(cat){
 return new T.ShaderMaterial({uniforms:{...lu,gaze:{value:new T.Vector2()},pupil:{value:1},side:{value:1}},
 vertexShader:`varying vec3 vL;varying vec3 vN,vW;void main(){vL=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vL,vN,vW;uniform vec2 gaze;uniform float pupil,side;${lights}
 float spot(vec3 n,vec2 p,float r){return smoothstep(r,r*.72,acos(clamp(dot(n,normalize(vec3(p,1.))),-1.,1.)));}
 void main(){vec3 n=normalize(vL),g=normalize(vec3(gaze,1.));float a=acos(clamp(dot(n,g),-1.,1.));vec3 q=n-g*dot(n,g);
 float R=${cat?'.80':'.84'},P=${cat?'.43':'.45'}*pupil;
 vec3 white=vec3(.86,.81,.76);
 vec3 edge=${cat?'vec3(.012,.055,.20)':'vec3(.035,.012,.005)'},mid=${cat?'vec3(.05,.24,.70)':'vec3(.20,.075,.022)'},low=${cat?'vec3(.22,.60,1.)':'vec3(.72,.32,.10)'};
 float up=clamp(.5-q.y*.8,0.,1.);
 float ray=.9+.1*sin(atan(q.y,q.x)*34.);
 vec3 iris=mix(mid,low,up*up*smoothstep(R*1.02,P,a+.12))*ray;iris=mix(iris,edge,smoothstep(R*.80,R*.98,a));
 vec3 c=mix(iris,vec3(.004,.003,.004),smoothstep(P+.05,P-.05,a));
 c=mix(c,white,smoothstep(R-.03,R+.05,a));
 c*=mix(1.,.45,smoothstep(.25,.95,n.y)); c=mix(c,vec3(.03,.012,.008),smoothstep(1.02,1.22,acos(clamp(n.z,-1.,1.))));
 vec3 lit=lSky*.8+lKey*.62;c*=lit;
 float hi=spot(n,vec2(-.34+gaze.x*.35,.40+gaze.y*.3),.235)+.75*spot(n,vec2(.30+gaze.x*.5,-.34+gaze.y*.5),.105);
 c+=hi*vec3(1.)*min(1.2,.35+lKey.g);
 gl_FragColor=vec4(tone(c),1.);}`})
}
