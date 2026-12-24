"""두 사람 캐릭터 (v2). 참고 시트의 픽셀 좌표를 기준으로 몸, 옷, 얼굴, 가닥 머리카락을 빚는다.
python3 tools/build_couple.py → assets/couple.bin, src/couple-meta.js
머리는 '머리 좌표'(시트 1px 단위, 두 눈의 가운데가 원점, +X 화면 오른쪽, +Z 앞)로 만들고 세계 좌표로 옮긴다."""
import json,os
import numpy as np
from skimage.measure import marching_cubes
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));A=np.array;rng=np.random.default_rng(7);PI=np.pi
SK=['sk%d'%i for i in range(8)]+['sl%d'%i for i in range(8)];HB=[s+str(i) for s in('hL','hC','hR') for i in range(3)]
BONES=['hips','spine','chest','upperarm.l','lowerarm.l','hand.l','upperarm.r','lowerarm.r','hand.r','head','upperleg.l','lowerleg.l','foot.l','upperleg.r','lowerleg.r','foot.r','neck']+SK+HB;BI={b:i for i,b in enumerate(BONES)}
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ell(p,c,r):
    q=(p-A(c))/A(r,float);k=np.linalg.norm(q,axis=-1);g=np.linalg.norm(q/A(r,float),axis=-1);return k*(k-1)/np.maximum(g,1e-9)
def cap(p,a,b,ra,rb):
    a=A(a,float);b=A(b,float);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def un(l,k):
    d=l[0]
    for e in l[1:]:
        h=np.clip(.5+.5*(e-d)/k,0,1);d=e+(d-e)*h-k*h*(1-h)
    return d
inter=lambda a,b,k:-un([-a,-b],k)
def march(f,lo,hi,h):
    n=[int(np.ceil((hi[i]-lo[i])/h))+1 for i in range(3)];g=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1);v,t,_,_=marching_cubes(f(g).astype(np.float32),0,spacing=(h,)*3);v=v.astype(float)+A(lo);e=h*.15
    gr=lambda v:np.stack([f(v+A(d)*e)-f(v-A(d)*e) for d in np.eye(3)],-1)/(2*e)
    for _ in range(3): # 표면에 다시 붙여 계단 무늬를 없앤다
        G=gr(v);v=v-G*(f(v)/np.maximum((G*G).sum(-1),.05))[:,None]
    N=gr(v);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;return v,N,fix(v,N,t)
def fix(v,N,t):
    c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);return t[:,::-1] if (c*N[t[:,0]]).sum(1).mean()<0 else t
def grid(P,flip=False,wrap=False): # P[i,j] → 메시
    n,m=P.shape[:2];ix=np.arange(n*m).reshape(n,m);i2=np.concatenate([ix,ix[:1]],0) if wrap else ix
    a,b,c,d=i2[:-1,:-1],i2[1:,:-1],i2[1:,1:],i2[:-1,1:];t=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([a,c,d],-1).reshape(-1,3)]);t=t[:,::-1] if flip else t
    v=P.reshape(-1,3);N=np.zeros_like(v);f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    for k in range(3):np.add.at(N,t[:,k],f)
    return v,N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12),t
def spline(P,n):
    P=A(P,float);P=np.concatenate([[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]);k=len(P)-3;u=np.linspace(0,k-1e-9,240);i=u.astype(int);t=(u-i)[:,None];a,b,c,d=P[i],P[i+1],P[i+2],P[i+3]
    q=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];s=np.linspace(0,L[-1],n);return np.stack([np.interp(s,L,q[:,j]) for j in range(3)],1)
class Set: # 같은 재질의 조각 모음
    def __init__(s): s.v=[];s.n=[];s.t=[];s.uv=[];s.c=[];s.g=[];s.k=0
    def add(s,v,n,t,uv=None,c=None,g=None):
        m=len(v);s.v.append(v);s.n.append(n);s.t.append(t+s.k);s.uv.append(np.zeros((m,2)) if uv is None else uv);s.c.append(np.ones(m) if c is None else np.broadcast_to(c,(m,)));s.g.append(np.zeros((m,3)) if g is None else g);s.k+=m
    def get(s): return [np.concatenate(x) for x in(s.v,s.n,s.t,s.uv,s.c,s.g)]
def ribbon(S,pts,w,th=.34,n=15,C=(0,20,0),tip=1.9,root=.45,shade=1.,seg=5,twist=0.,nb=.30):
    q=spline(pts,n);T=np.gradient(q,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);c=np.stack([np.zeros(n),np.minimum(q[:,1],C[1]),np.full(n,C[2])],1) if C is not None else q-A([0,0,1.])
    O=q-c;O-=(O*T).sum(1,keepdims=True)*T;O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9;B=np.cross(T,O);t=np.linspace(0,1,n)
    W=w*(root+(1-root)*sm(0,.25,t))*np.maximum(1-t**tip*.96,.03);a=np.linspace(0,2*PI,seg,endpoint=False)+PI/seg;tw=twist*t
    V=[];N=[];U=[]
    for k in a:
        x=np.cos(k+0*t);y=np.sin(k);x2=x*np.cos(tw)-y*th*np.sin(tw);y2=x*np.sin(tw)+y*th*np.cos(tw);V.append(q+B*(x2*W)[:,None]+O*(y2*W)[:,None]);m=B*(np.cos(k)*nb)+O*(.75+.35*np.sin(k));N.append(m/np.linalg.norm(m,axis=1,keepdims=True));U.append(np.stack([np.full(n,.5+.5*np.cos(k)),t],1))
    P=np.stack(V);v,_,tr=grid(P,wrap=True);N=np.stack(N).reshape(-1,3);S.add(v,N,fix(v,N,tr),np.stack(U).reshape(-1,2),shade,np.broadcast_to(T,(seg,n,3)).reshape(-1,3))
def front(f,X,Y,z0=300.): # 앞에서 비춘 표면의 Z
    p=np.stack([X,Y,np.full(X.shape,z0)],-1).astype(float)
    for _ in range(90):p[...,2]-=np.clip(f(p),-4,12)*.8
    return p[...,2]
def patch(f,cx,cy,hx,hy,n,m,off,dome=0.,un_=1.):
    u,v=np.meshgrid(np.linspace(-1,1,n),np.linspace(-1,1,m),indexing='ij');X=cx+u*hx;Y=cy+v*hy;Z=front(f,X,Y)+off+dome*np.clip(1-(u*u+v*v)*.75,0,1);v3,N,t=grid(np.stack([X,Y,Z],-1));N*=np.where(N[:,2:]<0,-1,1);return v3,N,fix(v3,N,t),np.stack([(u*hx/un_).ravel(),(v*hy/un_).ravel()],1)
mir=lambda f:(lambda p:f(np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1)))
def tab(d): k=sorted(d);return lambda y:np.interp(y,k,[d[i] for i in k])

# ======================= 치수 =======================
D=[dict(u=.002866,hu=.002637,chin=(585,110),J=dict(hips=(0,.875,0),spine=(0,1.00,0),chest=(0,1.22,0),neck=(0,1.62,-.01),head=(0,1.70,0),upperarm=(.215,1.500,0),lowerarm=(.500,1.500,0),hand=(.785,1.500,0),upperleg=(.125,.845,0),lowerleg=(.135,.490,.012),foot=(.140,.150,-.01))),
   dict(u=.002482,hu=.002656,chin=(674,95),J=dict(hips=(0,1.10,0),spine=(0,1.24,0),chest=(0,1.38,0),neck=(0,1.60,-.01),head=(0,1.70,0),upperarm=(.142,1.525,0),lowerarm=(.425,1.525,0),hand=(.705,1.525,0),upperleg=(.078,1.055,0),lowerleg=(.082,.600,.010),foot=(.084,.125,-.01)))]
for d in D:d['eye']=d['chin'][0]*d['u']+d['chin'][1]*d['hu'];d['hz']=-.105 if d is D[0] else -.055 # 귀가 목 위에 오도록
# ======================= 머리 =======================
def skull(g):
    if g:
        h=mir(lambda p:un([ell(p,(0,42,20),(98,118,108)),ell(p,(0,-23,36),(87,72,88)),ell(p,(0,-54,74),(50,37,45))],16))
        nose=lambda p:un([ell(p,(0,-29,129),(7.5,6,9)),cap(p,(0,6,119),(0,-24,126),5,6)],11);soc=mir(lambda p:ell(p,(49,0,142),(35,29,24)))
        ear=mir(lambda p:un([inter(ell(p,(102,-28,0),(14,28,23)),-ell(p,(116,-24,7),(10,18,13)),5),ell(p,(105,-32,8),(5,8,6))],5))
    else:
        h=mir(lambda p:un([ell(p,(0,44,36),(113,140,139)),ell(p,(0,-29,54),(104,80,118)),ell(p,(0,-62,104),(62,44,56))],18))
        nose=lambda p:un([ell(p,(0,-34,175),(9,7.5,12)),cap(p,(0,8,167),(0,-28,172),6.5,7.5)],13);soc=mir(lambda p:ell(p,(62,0,196),(41,32,32)))
        ear=mir(lambda p:un([inter(ell(p,(124,-14,0),(24,44,27)),-ell(p,(147,-8,10),(17,30,16)),7),ell(p,(129,-22,10),(7,13,8))],6))
    head=lambda p:-un([-un([h(p),nose(p)],9 if g else 11),soc(p)],12);return head,ear
def shell(S,P,k,top,low): # 다발 사이로 뒤가 비치지 않게 막는 속머리
    ph=np.linspace(0,360,49);G=A([[P(a,top+(low(np.cos(np.radians(a)))-top)*t,k) for t in np.linspace(0,1,14)] for a in ph]);v,_,t=grid(G);O=v-A([0,40,0]);O/=np.linalg.norm(O,axis=1,keepdims=True);S.add(v,O,fix(v,O,t),np.stack([np.repeat(np.linspace(0,24,49),14),np.tile(np.linspace(0,.4,14),49)],1),.6,np.tile(A([0,-1.,0]),(len(v),1)))
def hair_her(S,B,f):
    W=tab({192:0,188:28,180:55,160:92,130:122,90:142,40:152,0:150,-30:150,-60:162,-110:180,-160:188,-210:186,-255:176,-295:156,-335:118,-365:70,-380:25});DB=tab({192:0,188:26,180:50,150:98,100:135,50:150,0:155,-60:160,-120:168,-180:172,-230:168,-280:155,-330:125,-380:70});DF=tab({192:0,180:55,150:105,110:135,60:150,0:120})
    def P(ph,y,k=1.,dx=0.):
        a=np.radians(ph);c=np.cos(a);return (np.sin(a)*W(y)*k+dx-6*(y<-60),y,c*(DF(y) if c>0 else DB(y))*k)
    zf=lambda x,y:float(front(f,A([float(np.clip(x,-86,86))]),A([float(y)]))[0])
    # 뒤로 흐르는 긴 웨이브: 안쪽부터 바깥쪽으로 세 겹
    for L,(k,n,w,lo) in enumerate([(.86,11,36,-352),(.93,12,34,-348),(1.0,15,27,-338)]):
        for i in range(n):
            q=(i+.5+.3*rng.uniform(-1,1))/n;ph=94+172*q;c=1-abs(2*q-1)**2.2;end=lo*(.70+.30*c)+rng.uniform(-14,30);fr=rng.uniform(-.28,.28)+abs(q-.5)*6.5+L*1.1;am=(7.2+1.6*rng.random())*(1 if q<.5 else -1);pts=[P(94+172*q,189,.9,3)]
            ys=[176,140,85,25,-35,-85,-130,-172,-212,-250,-285,-315,-345,-372]
            for y in ys:
                if y<end:break
                b=sm(40,-150,y);pts.append(P(ph+am*b*np.sin(y/29.+fr)*(1 if L!=1 else .8),y,k+.060*b*np.sin(y/29.+fr+1.5)+(0 if y>60 else 0)))
            e=pts[-1];s=np.sign(np.sin(end/29.+fr)) or 1;pts.append((e[0]+s*6,end-13,e[2]*.97));pts.append((e[0]+s*19,end-20,e[2]*.92));ribbon(S,pts,w*rng.uniform(.85,1.12),.30,24,tip=3.4,shade=rng.uniform(.82,1.12)*(.80+.1*L))
    # 가르마에서 좌우로 넘어가 귀 뒤로 흐르는 옆머리
    part=lambda p:spline([(27,122,zf(27,122)+5),(30,148,102),(28,170,78),(21,187,34),(10,192,-12)],21)[int(round(p*20))]
    L0=[(-6,102,8),(-34,60,12),(-74,30,14),(-106,12,None,26),(-117,-20,None,-27),(-134,-76,None,-26),(-150,-128,None,-22),(-140,-180,None,-18),(-156,-232,None,-28),(-138,-284,None,-36),(-150,-318,None,-46)]
    L1=[(-48,176,None,46),(-104,142,None,40),(-138,88,None,28),(-150,36,None,-2),(-154,-14,None,-42),(-164,-76,None,-52),(-184,-130,None,-44),(-178,-184,None,-46),(-188,-234,None,-50),(-160,-286,None,-60),(-168,-326,None,-70)]
    R0=[(46,106,8),(68,68,11),(83,34,13),(107,13,None,24),(117,-20,None,-28),(130,-74,None,-28),(142,-124,None,-24),(134,-174,None,-20),(148,-224,None,-28),(128,-270,None,-38),(140,-300,None,-46)]
    R1=[(78,172,None,44),(122,134,None,36),(144,82,None,24),(150,32,None,-4),(152,-18,None,-44),(162,-78,None,-54),(178,-132,None,-46),(170,-186,None,-48),(180,-234,None,-52),(152,-282,None,-62),(158,-318,None,-72)]
    X=lambda a:A([a[0],a[1],zf(a[0],a[1])+a[2] if a[2] is not None else a[3]],float)
    for U,V in((L0,L1),(R0,R1)):
        U=A([X(a) for a in U]);V=A([X(a) for a in V])
        for lay in(0,1):
            n=11 if lay else 8
            for i in range(n):
                p=i/(n-1);b=1-p if False else p;s=part(min(1,p*.95));m=U*(1-b)+V*b;m[1:4]+= (m[1:4]-A([0,20,10]))*(.10*np.sin(PI*b))[...,None] if False else 0
                m=m+rng.normal(0,2.2,m.shape);m[5:]+=np.stack([11*np.sin(np.arange(len(m)-5)*2.0+i*.16),0*m[5:,1],8*np.cos(np.arange(len(m)-5)*2.0+i*.16)],1);m=m*(1 if lay else A([.955,1,.93]));cut=len(m)-(0 if rng.random()<.6 else 1 if rng.random()<.6 else 2)
                ribbon(S,[s]+list(m[:cut]),(25 if lay else 28)*(.52+.48*sm(0,.45,p))*rng.uniform(.85,1.12),.32,23,tip=3.6,root=.5,shade=rng.uniform(.84,1.14)*(1 if lay else .8))
    # 잔머리
    for a,w in([(18,112),(0,96),(-12,74),(-24,52)],3.0),([(14,114),(-10,98),(-28,72),(-46,48)],3.6),([(34,112),(48,96),(58,78)],2.4):ribbon(S,[(x,y,zf(x,y)+7) for x,y in a],w,.45,10,shade=1.05)
    for s in(-1,1):
        ribbon(S,[(s*98,18,46),(s*103,-4,42),(s*101,-34,36),(s*93,-66,40),(s*97,-88,38)],4.2,.45,14,shade=.95)
        ribbon(S,[(s*112,-20,-18),(s*120,-60,2),(s*112,-105,18),(s*118,-145,14),(s*110,-172,8)],6.5,.4,14,shade=1.0)
    for i in range(9):
        a=rng.uniform(100,260);ribbon(S,[P(a,188,1.0),P(a,150,1.035),P(a,60,1.045),P(a+6,-40,1.05),P(a-4,-130,1.06),P(a+5,-210,1.05),P(a-3,-280,1.03)],3.2,.5,20,shade=1.15)
    # 안쪽을 채우는 어두운 속머리
    ph=np.linspace(97,263,40);y=np.linspace(60,-318,26);G=A([[P(a,b-(26*(abs((a-180)/83)**2)) if b<-200 else b,.80+.02*np.cos(np.radians(a*9))) for b in y] for a in ph]);v,N,t=grid(G);O=v*A([1,0,1]);t=fix(v,O,t);v,N,_=(v,np.where((N*O).sum(1,keepdims=True)<0,-N,N),0);S.add(v,N,t,np.stack([np.repeat(np.linspace(0,30,40),26),np.tile(np.linspace(0,1,26),40)],1),.42,np.tile(A([0,-1.,0]),(len(v),1)))
    shell(S,P,.80,184,lambda c:122 if c>.15 else 40)
    hl=lambda p:119-.0098*(p[...,0]-26)**2-np.where(p[...,0]>26,.0010*(p[...,0]-26)**2,0)
    v,N,t=march(lambda p:np.maximum(f(p)-6,np.minimum((hl(p)-p[...,1])*.7,np.maximum(p[...,2]-16+.0*p[...,1],0*p[...,1]+(8-p[...,1]-60)*.0+(p[...,2]-16)))),(-125,-80,-110),(125,150,150),7.5);S.add(v,N,t,np.stack([np.arctan2(v[:,0],v[:,2])*9,v[:,1]*.004],1),.55,np.stack([-v[:,0]*0,0*v[:,0]-1,0*v[:,0]],1))
    for s in(-1,1): ribbon(B,[(s*23,50,zf(23,50)+2),(s*34,55,zf(34,55)+3),(s*47,55,zf(47,55)+3),(s*60,49,zf(60,49)+3),(s*71,40,zf(71,40)+2)],4.3,.5,14,C=None,tip=2.2,root=.55)
def hair_him(S,B,f):
    W=tab({248:0,244:34,236:70,215:118,180:154,140:172,95:174,50:159,20:139,0:126,-20:120,-60:96,-110:52});DF=tab({248:0,244:40,236:85,215:145,180:198,140:228,95:236,50:222,20:200,0:150});DB=tab({248:0,244:34,236:62,215:92,180:116,140:134,95:145,50:141,20:128,-10:105,-40:76,-70:48,-110:18})
    def P(ph,y,k=1.):
        a=np.radians(ph);c=np.cos(a);return (np.sin(a)*W(y)*k-4,y,c*(DF(y) if c>0 else DB(y))*k)
    zf=lambda x,y:float(front(f,A([float(np.clip(x,-104,104))]),A([float(y)]))[0])
    lowend=lambda a:np.interp(abs((a+180)%360-180),[0,55,72,84,100,125,150,180],[40,34,22,30,18,-30,-72,-104])
    # 뒤와 옆: 아래층부터 기와처럼 겹친다
    for r,(y0,ln,k,n,w) in enumerate([(70,130,.90,20,27),(112,130,.95,18,29),(150,130,.985,16,31),(188,125,1.01,14,32),(222,112,1.02,11,32)]):
        for i in range(n):
            a=68+224*(i+.5+rng.uniform(-.3,.3))/n;e=max(lowend(a)+rng.uniform(-6,8),y0-ln*rng.uniform(.85,1.2));d=(1 if a>180 else -1)*rng.uniform(6,20)*(1 if r>1 else .5)
            pts=[P(a-d*.8,min(245,y0+18),k*.93),P(a-d*.3,y0-4,k*1.02),P(a+d*.6,(y0+e)/2+4,k*1.035),P(a+d*.7,e+ (y0-e)*.2,k*(1.02 if r>1 else .95)),P(a+d*.2,e,k*(.99 if r>1 else .86))];ribbon(S,pts,w*rng.uniform(.8,1.12),.42,10,tip=2.6,shade=rng.uniform(.82,1.12)*(.84+.04*r))
    # 정수리에서 퍼지는 윗머리
    for i in range(20):
        a=i*18+rng.uniform(-5,5);d=rng.uniform(8,24)*(1 if i%2 else -1);y1=rng.uniform(120,170);ribbon(S,[(-14+rng.uniform(-10,10),243,-20+rng.uniform(-12,12)),P(a-d*.5,238,1.0),P(a,214,l:=rng.uniform(1.03,1.10)),P(a+d*.7,(214+y1)/2,l+.03),P(a+d*.2,y1,1.02)],30*rng.uniform(.8,1.12),.46,11,tip=2.3,shade=rng.uniform(.9,1.15))
    # 겉에서 도드라지는 굵은 곱슬 다발
    for i in range(46):
        r=i%4;y0=[238,214,184,150][r]+rng.uniform(-8,8);a=(i*137.5)%360
        if r>1 and np.cos(np.radians(a))>.55:continue
        d=(1 if (a%360)>180 else -1)*rng.uniform(14,30)*(1 if i%3 else -.7);ln=rng.uniform(62,92);l=rng.uniform(1.04,1.10);ribbon(S,[P(a-d*.5,y0+6,.97),P(a-d*.1,y0-ln*.25,l),P(a+d*.65,y0-ln*.6,l+.012),P(a+d*.75,y0-ln*.9,1.03),P(a+d*.45,y0-ln,1.0)],rng.uniform(14,21),.55,11,tip=2.2,shade=rng.uniform(.75,1.3),nb=.75)
    # 앞머리: 왼쪽 가르마(-62)에서 오른쪽으로 크게 쓸어 넘긴다
    for lay,(n,off,w,k) in enumerate([(14,20,24,.90),(9,30,29,.97),(8,42,28,1.02)]):
        for i in range(n):
            p=(i+rng.uniform(-.25,.25))/(n-1);p=min(max(p,0),1);x2=-46+186*p;ty=34+rng.uniform(-9,12)+lay*9-(10 if .25<p<.6 else 0)+(6 if p<.08 else 0);x0=-58+118*p**1.1;zt=zf(x2,ty)+12+lay*5 if x2<104 else 118-(x2-104)*1.5
            zs=lambda x,y,q:float(DF(y)*np.sqrt(max(.02,1-min(.97,abs(x/W(y)))**2))*q);xm=x0+(x2-x0)*.30;xn=x0+(x2-x0)*.68
            ribbon(S,[(x0-3,226-26*(1-p)-lay*0,zs(x0,222,.72*k)),(xm-6,188,zs(xm,188,k*.98)),(xm+4,138,zs(xm,138,k*1.0)),(xn,84,zs(xn,84,k*.99)),(x2,ty+14,max(zt+10,zs(x2*.97,ty+14,k*.90)) if x2<104 else zt+6),(x2+9,ty-4,zt)],w*rng.uniform(.6,1.25),.42,12,tip=2.1,shade=rng.uniform(.84,1.14)*(.84+.08*lay))
    for lay,(n,k,w) in enumerate([(5,.93,28),(5,1.0,27)]):
        for i in range(n):
            p=i/(n-1);x2=-84-54*p;ty=(62 if p<.2 else 34-46*(p-.2))+rng.uniform(-6,6)+lay*8;zs=lambda x,y,q:float(DF(y)*np.sqrt(max(.02,1-min(.97,abs(x/W(y)))**2))*q);zt=zf(x2,ty)+12 if x2>-104 else 92-(abs(x2)-104)*1.6
            ribbon(S,[(-54-10*p,218-6*p,zs(-54,218,.72*k)),(-74-24*p,182,zs(-80-22*p,182,k*.97)),(-90-48*p,130,zs(-92-46*p,130,k)),(-92-60*p,(130+ty)/2-6,zs(-94-52*p,90,k*.97)),(x2-4,ty+12,zt+8),(x2+4,ty-6,zt)],w*rng.uniform(.85,1.1),.38,12,tip=2.5,shade=rng.uniform(.84,1.12)*(.9+.06*lay))
    # 귀 앞 옆머리
    for s in(-1,1):
        for i in range(9):ribbon(S,[(s*(146-1.0*i),96,118-14*i),(s*(137-.8*i),56,110-12.5*i),(s*(126-.5*i),18,100-10*i),(s*(116-.2*i),-14+(6*(i-4) if i>4 else 0),92-8.5*i),(s*110,-38+[14,2,0,4,10,22,34,44,50][i],86-8*i)],15,.36,12,tip=2.2,shade=.86+.05*(i%3))
    # 삐친 잔가닥
    for i in range(26):
        a=rng.uniform(0,360);y=rng.uniform(120,236);d=rng.uniform(-22,22);ribbon(S,[P(a,y,1.03),P(a+d*.5,y-14,1.05),P(a+d,y-34,1.055),P(a+d*1.2,y-52,1.075)],2.4,.6,10,shade=1.0)
    shell(S,P,.86,242,lambda c:118 if c>.45 else 52)
    hl=lambda p:96-.0042*(p[...,0]+30)**2
    v,N,t=march(lambda p:np.maximum(f(p)-9-15*sm(70,130,p[...,1]),np.minimum((hl(p)-p[...,1])*.7,np.maximum(p[...,2]-34,(-95-p[...,1]+.0*p[...,0])+.012*p[...,0]**2*(1)))),(-140,-125,-130),(140,175,200),8.5);S.add(v,N,t,np.stack([np.arctan2(v[:,0],v[:,2])*9,v[:,1]*.004],1),.55,np.stack([0*v[:,0],0*v[:,0]-1,0*v[:,0]],1))
    for s in(-1,1): ribbon(B,[(s*40,46,zf(40,46)+3),(s*54,51,zf(54,51)+4),(s*70,50,zf(70,50)+4),(s*86,43,zf(86,43)+4),(s*98,34,zf(97,34)+3)],6.0,.5,14,C=None,tip=2.4,root=.6)
# ======================= 가중치 =======================
def W(p,kind,d,g):
    x,y,z=p.T;w=np.zeros((len(p),len(BONES)));J=d['J'];ax=abs(x);L=x>=0
    def s(n,v):w[:,BI[n]]+=v
    sx,ex,hx=J['upperarm'][0],J['lowerarm'][0],J['hand'][0];ky,ay,hy=J['lowerleg'][1],J['foot'][1],J['upperleg'][1]
    def arm(m):
        lo=sm(ex-.055,ex+.055,ax);h=sm(hx-.03,hx+.03,ax)
        for sd,k in(('l',L),('r',~L)): s('upperarm.'+sd,m*k*(1-lo));s('lowerarm.'+sd,m*k*lo*(1-h));s('hand.'+sd,m*k*h)
    def leg(m):
        k=sm(ky+.07,ky-.07,y);f=sm(ay+.03,ay-.03,y);q=sm(-.02,.02,x)
        for sd,u in(('l',q),('r',1-q)): s('upperleg.'+sd,m*u*(1-k));s('lowerleg.'+sd,m*u*k*(1-f));s('foot.'+sd,m*u*k*f)
    if kind=='head':s('head',1.)
    if kind=='neck':t=sm(J['neck'][1]-.03,J['head'][1]+.03,y);s('head',t);s('chest',1-t)
    if kind=='torso':
        a=sm(sx-.085,sx+.075,ax)*np.maximum(sm(J['upperarm'][1]-.20,J['upperarm'][1]-.06,y),sm(sx+.03,sx+.10,ax));arm(a);c=sm(J['spine'][1],J['chest'][1]+.04,y);h=sm(J['spine'][1]+.02,J['hips'][1]+.02,y);s('chest',(1-a)*c);s('hips',(1-a)*(1-c)*h);s('spine',(1-a)*(1-c)*(1-h))
    if kind=='arm':arm(np.ones(len(p)))
    if kind=='leg':t=sm(hy-.10,hy+.05,y);s('hips',t);leg(1-t)
    if kind=='foot':
        for sd,k in(('l',L),('r',~L)):s('foot.'+sd,k*1.)
    if kind=='skirt':
        t=sm(1.265,1.10,y);k=sm(.80,.50,y);s('hips',1-t);a=np.arctan2(x,z)/(PI/4);i=np.floor(a).astype(int);fr=a-i;fr=fr*fr*(3-2*fr)
        for o,u in((0,1-fr),(1,fr)):
            j=(i+o)%8;w[np.arange(len(p)),BI['sk0']+j]+=t*(1-k)*u;w[np.arange(len(p)),BI['sl0']+j]+=t*k*u
    if kind=='hair' and g:
        Y=(y-d['eye'])/d['hu'];t=[sm(-20,-110,Y),sm(-125,-205,Y),sm(-220,-300,Y)];c=[1-t[0],t[0]*(1-t[1]),t[0]*t[1]*(1-t[2]),t[0]*t[1]*t[2]];s('head',c[0]);q=x/.30;l=sm(.1,.8,q);r=sm(.1,.8,-q)
        for n,u in(('hL',l),('hR',r),('hC',1-l-r)):
            for i in range(3):s(n+str(i),u*c[i+1])
    elif kind=='hair':s('head',1.)
    return w
# ======================= 몸과 옷 =======================
def person(g):
    d=D[g];J=d['J'];out=[];hu=d['hu'];E=A([0,d['eye'],d['hz']])
    def add(name,kind,v,n,t,uv=None,c=None,gr=None):out.append((name,kind,v,n,t,np.zeros((len(v),2)) if uv is None else uv,np.ones(len(v)) if c is None else np.broadcast_to(c,(len(v),)),np.zeros((len(v),3)) if gr is None else gr))
    H=lambda v:v*hu+E
    f,ear=skull(g);full=lambda p:un([f(p),ear(p)],5);b=(125,125,150) if g else (155,155,205)
    v,N,t=march(full,(-b[0],-108 if g else -122,-95 if g else -110),(b[0],135 if g else 158,b[2]),7.2 if g else 8.4);add('face','head',H(v),N,t,v[:,:2]/100,np.clip(v[:,2]/100,-1,2))
    S=Set();B=Set();(hair_her if g else hair_him)(S,B,f);v,N,t,uv,c,gr=S.get();add('hair','hair',H(v),N,t,uv,c,gr);v,N,t,uv,c,gr=B.get();add('brow','head',H(v),N,t,uv,c,gr)
    ex,eh=(49.5,28) if g else (62.5,31)
    for s in(-1,1):
        v,N,t,uv=patch(f,s*ex,-2,eh*1.42,eh*1.30,20,17,1.2,5.5,eh);uv[:,0]*=s;add('eye','head',H(v),N,t,uv,s)
        L=Set()
        for i in range(4 if g else 3):
            a=[.60,.80,.97,1.06][i];e=[.60,.44,.24,.06][i];x0=s*(ex+eh*a);y0=eh*e;z0=float(front(f,A([x0]),A([y0]))[0])+3.5;l=(eh*(.30-.03*i)) if g else eh*.20;ribbon(L,[(x0-s*2,y0-1,z0),(x0+s*l*.5,y0+l*.32,z0+1.0),(x0+s*l,y0+l*(.95-.18*i),z0-1.5)],1.7 if g else 1.9,.7,6,C=None,tip=1.5,root=1)
        v,N,t,_,_,_=L.get();add('lash','head',H(v),N,t)
    my=-60 if g else -65;v,N,t,uv=patch(f,0,my,46 if g else 52,22 if g else 25,22,9,1.0,0,30. if g else 34.);add('mouth','head',H(v),N,t,uv)
    # 목, 팔, 손
    nr=.060 if g else .104;ny=J['neck'][1];v,N,t=march(lambda p:un([cap(p,(0,ny-.10,-.012),(0,ny+.16,-.02),nr*1.1,nr)]+([ell(p,(0,1.553,.002),(.112,.050,.094))] if g else []),.045),(-.2,ny-.26,-.2),(.2,ny+.28,.2),.02);add('skin','neck',v,N,t)
    sx,sy=J['upperarm'][:2];ex_,hx=J['lowerarm'][0],J['hand'][0];ra,rb,rc=(.047,.043,.034) if g else (.066,.060,.047);q=1. if g else 1.30
    def hand(p):
        f_=[cap(p,(hx+.078*q,sy-.002,z*q),(hx+.118*q,sy-.010,z*1.12*q),.0135*q,.0128*q) for z in(-.034,-.0115,.0115,.034)]+[cap(p,(hx+.118*q,sy-.010,z*1.12*q),(hx+(.150-.35*abs(z+.004))*q,sy-.026*q,z*1.12*q),.0128*q,.0105*q) for z in(-.034,-.0115,.0115,.034)]
        th=un([cap(p,(hx+.018*q,sy-.004,.028*q),(hx+.052*q,sy-.010,.058*q),.0165*q,.0145*q),cap(p,(hx+.052*q,sy-.010,.058*q),(hx+.082*q,sy-.018,.066*q),.0145*q,.0115*q)],.006);pm=un([ell(p,(hx+.048*q,sy-.002,0),(.052*q,.023*q,.046*q)),ell(p,(hx+.075*q,sy-.003,0),(.026*q,.019*q,.045*q))],.02);return un([un([un(f_[:4],.003),un(f_[4:],.003)],.006),pm,th],.012)
    armf=mir(lambda p:un([un([cap(p,(sx+.05,sy,0),(ex_,sy,0),ra,rb),cap(p,(ex_,sy,0),(hx+.01,sy,0),rb,rc),ell(p,(ex_+.09,sy-.004,0),(.11,rb*1.02,rb*1.0))],.03),hand(p)],.022))
    X1=hx+.18*q;v,N,t=march(armf,(sx-.03,sy-.12,-.13),(X1,sy+.12,.13),.0122 if g else .015);v2=v*A([-1,1,1]);add('skin','arm',np.r_[v,v2],np.r_[N,N*A([-1,1,1])],np.r_[t,t[:,::-1]+len(v)])
    # 윗옷
    if g: ya=tab({1.20:.128,1.28:.130,1.38:.142,1.47:.146,1.55:.118,1.62:.070});yb=tab({1.20:.100,1.28:.100,1.38:.122,1.45:.126,1.55:.092,1.62:.070});top,bot=1.602,1.262;sr0,sr1,se=.071,.069,.305;zc=.0
    else: ya=tab({.94:.232,1.0:.250,1.2:.246,1.40:.238,1.50:.190,1.62:.118});yb=tab({.94:.200,1.0:.214,1.2:.212,1.40:.196,1.52:.150,1.62:.118});top,bot=1.612,1.030;sr0,sr1,se=.103,.104,.455;zc=.0
    tor=lambda p:(np.sqrt((p[...,0]/ya(p[...,1]))**2+((p[...,2]-zc)/yb(p[...,1]))**2)-1)*np.minimum(ya(p[...,1]),yb(p[...,1]))*.92
    slv=lambda p:cap(p,(sx-.045,sy-.018,0),(se+.05,sy-.004,0),sr0,sr1)
    wr=lambda p:(.0030 if g else .0014)*np.sin(p[...,1]*34+3*np.sin(p[...,0]*13))*np.sin(p[...,0]*16+p[...,2]*9)
    body=lambda p:inter(un([inter(tor(p),np.maximum(p[...,1]-top+(.36*p[...,2]+.022 if g else 0),bot-p[...,1]),.030),mir(lambda q_:inter(slv(q_),q_[...,0]-se,.010))(p)],.045),p[...,1]-top-.004+(.36*p[...,2]+.022 if g else 0),.012)+wr(p)
    v,N,t=march(body,(-se-.03,bot-.03,-.25),(se+.03,top+.05,.25),.0195 if g else .026);add('top','torso',v,N,t)
    def band(x0,x1,inf,nm,h=.0098):
        a=np.linspace(0,2*PI,37);u=[0,.0,.12,.5,.88,1,1];o=[-.012,.4*inf,inf,inf*1.15,inf,.4*inf,-.012];ax=lambda x:sy-.018+.014*np.clip((x-sx+.045)/(se-sx+.095),0,1);rd=lambda x:sr0+(sr1-sr0)*np.clip((x-sx+.045)/(se-sx+.095),0,1)
        G=A([[(x0+(x1-x0)*q,ax(x0+(x1-x0)*q)+np.cos(b)*(rd(x0+(x1-x0)*q)+k),np.sin(b)*(rd(x0+(x1-x0)*q)+k)) for q,k in zip(u,o)] for b in a]);v,N,t=grid(G);O=v-A([0,sy-.01,0]);O[:,0]=0;N=np.where((N*O).sum(1,keepdims=True)<-.2*np.linalg.norm(O,axis=1,keepdims=True),-N,N);t=fix(v,O,t);m=A([-1,1,1]);add(nm,'torso',np.r_[v,v*m],np.r_[N,N*m],np.r_[t,t[:,::-1]+len(v)])
    def tube(nm,kind,pts,r,seg=10,closed=False,flat=1.,m=None):
        P=A(pts,float);n=len(P);T=np.gradient(np.r_[P[-1:],P,P[:1]],axis=0)[1:-1] if closed else np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);c=P.mean(0) if m is None else A(m);O=P-c;O-=(O*T).sum(1,keepdims=True)*T;O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9;Bn=np.cross(T,O);r=np.broadcast_to(r,(n,));a=np.linspace(0,2*PI,seg,endpoint=False);G=A([P+O*(np.cos(k)*r*flat)[:,None]+Bn*(np.sin(k)*r)[:,None] for k in a])
        if closed:G=np.concatenate([G,G[:,:1]],1)
        v,_,t=grid(G,wrap=True);N=A([O*np.cos(k)+Bn*np.sin(k)*flat for k in a]);N=np.concatenate([N,N[:,:1]],1) if closed else N;N=N.reshape(-1,3);N/=np.linalg.norm(N,axis=1,keepdims=True);add(nm,kind,v,N,fix(v,N,t))
    an=np.linspace(0,2*PI,56,endpoint=False);fy=lambda x,y,off=.0:float(cfront(lambda p:body(p)*100,A([x]),A([y]),.4)[0])+off
    def cfront(fn,X,Y,z0):
        p=np.stack([X,Y,np.full(X.shape,z0)],-1).astype(float)
        for _ in range(80):p[...,2]-=np.clip(fn(p)/100,-.01,.03)*.8
        return p[...,2]
    if g:
        band(se-.040,se+.004,.0045,'trim')
        tube('trim','torso',[(np.sin(a)*.106,1.577-.36*np.cos(a)*.092,-.002+np.cos(a)*.092) for a in an],.0165,10,True,.62)
    else:
        band(se-.052,se+.004,.0065,'top',.012);band(se-.028,se-.013,.0095,'trim')
        # 밑단 시보리
        G=A([[(np.sin(a)*(r_*.232/.232),y,np.cos(a)*r_*.93) for r_,y in((.236,1.052),(.243,1.040),(.243,1.0),(.239,.968),(.228,.962))] for a in np.linspace(0,2*PI,65)]);v,N,t=grid(G);O=v*A([1,0,1]);N=np.where((N*O).sum(1,keepdims=True)<0,-N,N);add('rib','torso',v,N,fix(v,N,t),np.stack([np.repeat(np.linspace(0,1,65),5),np.tile(np.linspace(0,1,5),65)],1))
        # 카라: 세웠다가 접어 내린 깃, 앞은 벌어진다
        aa=np.radians(np.linspace(9,351,72));G=[]
        for a in aa:
            c=max(0,np.cos(a));fr=c**6;row=[]
            for k,(r_,y) in enumerate([(.113,1.590),(.117,1.640),(.122,1.660),(.133,1.655),(.156,1.618),(.177,1.588-.040*fr)]):
                tl=.020*np.cos(a);row.append((np.sin(a)*r_*1.02+np.sign(np.sin(a))*(.078*fr*(k-2)/3 if k>2 else 0),y-tl*.75-(.014*fr if k<3 else .012*fr),np.cos(a)*r_*(.96+.10*c*(k>2))+(.010+.018*fr)*(k>2)-.008))
            G.append(row)
        G=A(G);v,N,t=grid(G);uv=np.stack([np.repeat(np.linspace(0,1,72),6),np.tile(np.linspace(0,1,6),72)],1)
        # 깃을 촘촘히
        G2=np.stack([spline(r,14) for r in G]);v,N,t=grid(G2);add('collar','torso',v,N,t,np.stack([np.repeat(np.degrees(aa)/360,14),np.tile(np.linspace(0,1,14),72)],1))
        def fpatch(nm,x0,x1,y0,y1,off,n=5,m=12):
            X,Y=np.meshgrid(np.linspace(x0,x1,n),np.linspace(y0,y1,m),indexing='ij');Z=cfront(lambda p:body(p)*100,X,Y,.4);ed=np.minimum(np.minimum((X-x0),(x1-X)),np.minimum(Y-y0,y1-Y))>1e-6;v,N,t=grid(np.stack([X,Y,Z+np.where(ed,off,-.004)],-1));N*=np.where(N[:,2:]<0,-1,1);add(nm,'torso',v,N,fix(v,N,t))
        fpatch('top',-.030,.034,1.335,1.565,.0065,7,16);fpatch('trim',-.002,.022,1.425,1.560,.0095,5,12)
        for y in(1.405,1.535):
            v,N,t=march(lambda p:ell(p,(.010 if y<1.5 else -.018,y,fy(.0,y)+.010),(.0125,.0125,.006)),(-.04,y-.02,.05),(.04,y+.02,.30),.004);add('button','torso',v,N,t)
    # 아래옷
    if g:
        v,N,t=march(lambda p:inter(tor(p*A([1,1,1]))-.0075,np.maximum(1.232-p[...,1],p[...,1]-1.292),.006),(-.17,1.21,-.14),(.17,1.31,.14),.012);add('band','hips',v,N,t)
        nu,nv=161,30;a=np.linspace(0,2*PI,nu);tt=np.linspace(0,1,nv)**.92;y=1.262+(.326-1.262)*tt;G=np.zeros((nu,nv,3));ph=a+.10*np.sin(3*a)
        pl=np.cos(ph*17);pl=np.sign(pl)*np.abs(pl)**.8
        for j in range(nv):
            q_=tt[j];w=.128+.034*sm(0,.12,q_)+(.425-.162)*q_**.93;dz=.098+.030*sm(0,.12,q_)+(.385-.128)*q_**.93;am=(.0055+.034*q_**.8)*sm(0,.06,q_);G[:,j,0]=np.sin(a)*(w+am*pl);G[:,j,2]=np.cos(a)*(dz+am*pl);G[:,j,1]=y[j]+.007*np.cos(ph*17)*q_
        v,N,t=grid(G);O=v*A([1,0,1]);N=np.where((N*O).sum(1,keepdims=True)<0,-N,N);add('skirt','skirt',v,N,fix(v,N,t),np.stack([np.repeat(a/(2*PI),nv),np.tile(tt,nu)],1),(np.repeat(.62+.46*(pl*.5+.5),nv)*.75+.25*1.0))
        legs=lambda p:un([cap(p,(.078,1.05,0),(.082,.60,.008),.082,.058),cap(p,(.082,.60,.008),(.084,.10,-.008),.058,.040),ell(p,(.083,.44,-.012),(.055,.15,.056)),ell(p,(.086,.056,.045),(.043,.046,.098))],.03);v,N,t=march(legs,(-.02,.0,-.12),(.19,1.14,.17),.021)
        m=A([-1,1,1]);add('skin','leg',np.r_[v,v*m],np.r_[N,N*m],np.r_[t,t[:,::-1]+len(v)])
        # 메리제인: 구두, 굽, 끈, 버클
        sh=lambda p:inter(inter(un([ell(p,(.086,.042,.062),(.057,.052,.108)),ell(p,(.086,.055,-.030),(.050,.058,.056))],.03),-ell(p,(.086,.122,.026),(.047,.078,.086)),.010),.012-p[...,1],.008);sole=lambda p:inter(un([ell(p,(.086,.02,.062),(.058,.06,.110)),ell(p,(.086,.02,-.032),(.050,.06,.056))],.03),np.maximum(p[...,1]-.016-.0*p[...,2],-.004-p[...,1]),.004);heel=lambda p:inter(ell(p,(.086,.02,-.045),(.046,.08,.042)),np.maximum(p[...,1]-.03,-.004-p[...,1]),.004)
        def both(nm,fn,lo,hi,h):v,N,t=march(fn,lo,hi,h);add(nm,'foot',np.r_[v,v*m],np.r_[N,N*m],np.r_[t,t[:,::-1]+len(v)])
        both('shoe',sh,(.01,-.01,-.11),(.17,.13,.19),.0105);both('sole',lambda p:np.minimum(sole(p),heel(p)),(.01,-.02,-.11),(.17,.05,.19),.0125)
        for s in(-1,1):
            arc=[(s*(.086+.056*np.cos(k)),.040+.074*np.sin(k),.030-.006*np.sin(k)) for k in np.linspace(-.05,PI+.05,20)];tube('shoe','foot',arc,.0125,8,False,.4,(s*.086,.04,.03));c=(s*.140,.062,.030);tube('gold','foot',[(c[0]+s*.004*np.cos(k)*0+s*.003,c[1]+.017*np.sin(k),c[2]+.017*np.cos(k)) for k in np.linspace(0,2*PI,18,endpoint=False)],.0042,6,True)
        # 오른쪽 손목 곱창밴드 (본인의 오른손 = 화면 왼쪽 = -x)
        r_=.047;tube('scr','arm',[(-(hx-.035)+.009*np.sin(9*k),sy+np.cos(k)*(r_+.006*np.cos(9*k)),np.sin(k)*(r_+.006*np.cos(9*k))) for k in np.linspace(0,2*PI,90,endpoint=False)],[.0215*(1+.26*np.cos(9*k+1)) for k in np.linspace(0,2*PI,90,endpoint=False)],12,True)
    else:
        pf=lambda p:un([ell(p,(0,.93,0),(.236,.17,.186)),cap(p,(.118,.80,0),(.134,.49,.006),.119,.103),cap(p,(.134,.49,.006),(.142,.10,-.008),.103,.093)],.05);cr=lambda p:.006*np.exp(-((p[...,0]-.135)/.012)**2)*(p[...,2]>0)*sm(.82,.7,p[...,1])
        v,N,t=march(mir(lambda p:inter(inter(pf(p),.075-p[...,1],.012),p[...,1]-.99,.01)-cr(p)+.0035*np.sin(p[...,1]*52+2)*sm(.24,.12,p[...,1])),(-.27,.05,-.23),(.27,1.01,.23),.025);add('bottom','leg',v,N,t)
        m=A([-1,1,1])
        def both(nm,fn,lo,hi,h):v,N,t=march(fn,lo,hi,h);add(nm,'foot',np.r_[v,v*m],np.r_[N,N*m],np.r_[t,t[:,::-1]+len(v)])
        up=lambda p:inter(un([ell(p,(.146,.050,.085),(.082,.074,.135)),ell(p,(.143,.085,-.030),(.078,.098,.090)),cap(p,(.143,.10,.005),(.146,.145,-.005),.066,.062)],.04),.030-p[...,1],.012);so=lambda p:inter(un([ell(p,(.146,.03,.085),(.090,.09,.144)),ell(p,(.143,.03,-.030),(.085,.09,.098))],.04),np.maximum(p[...,1]-.042,-.004-p[...,1]),.007)
        both('shoe',up,(.03,.0,-.15),(.26,.23,.25),.0155);both('sole',so,(.03,-.02,-.15),(.26,.07,.25),.016)
        for s in(-1,1):
            for i in range(4):
                z=.050+.030*i;yy=.158-.0125*i-.0016*i*i;c=[(s*.146+(q_-.5)*.074,yy-.055*(q_-.5)**2*4*.4+.004*(1 if i%2 else -1)*(q_-.5),z+.010*(q_-.5)*(1 if i%2 else -1)) for q_ in np.linspace(0,1,7)];tube('lace','foot',c,.0062,6,False,1.,(s*.146,0,z))
    # 무리로 묶기
    G={}
    for nm,kind,v,n,t,uv,c,gr in out:
        w=W(v,kind,d,g) if kind!='hips' else W(v*0+A([0,1.0,0]),'skirt',d,g)*0+np.eye(len(BONES))[0]
        G.setdefault(nm,[]).append((v,n,t,uv,c,gr,w))
    return {k:[np.concatenate([a[i] if i!=2 else a[i]+sum(len(b[0]) for b in L[:j]) for j,a in enumerate(L)]) for i in range(7)] for k,L in G.items()}
if __name__=='__main__':
    out=bytearray();meta=[]
    def put(a):
        while len(out)%4:out.append(0)
        o=len(out);out.extend(a.tobytes());return[o,a.size]
    for g in(0,1):
        L={};tot=0
        for nm,(v,n,t,uv,c,gr,w) in person(g).items():
            assert len(v)<65536,(nm,len(v));ix=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1)
            L[nm]=dict(p=put(v.astype('<f4')),n=put(np.round(np.clip(n,-1,1)*127).astype('i1')),i=put(ix.astype('u1')),w=put(q.astype('u1')),u=put(uv.astype('<f4')),c=put(c.astype('<f4')),t=put(t.astype('<u2')));tot+=len(t)
            if nm in('hair','brow'):L[nm]['g']=put(np.round(gr*127).astype('i1'))
        meta.append(dict(parts=L,joints=D[g]['J'],eye=D[g]['eye'],hu=D[g]['hu'],hz=D[g]['hz']));print('her' if g else 'him',tot,'tris',{k:len(v['t'])and v['t'][1]//3 for k,v in L.items()})
    open(R+'/assets/couple.bin','wb').write(out);open(R+'/src/couple-meta.js','w').write('// tools/build_couple.py 생성물\nexport const bones='+json.dumps(BONES)+'\nexport const people='+json.dumps(meta,separators=(',',':'))+'\n');print(len(out)//1024,'KB')
