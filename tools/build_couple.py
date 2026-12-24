"""두 사람 캐릭터 메시. KayKit 뼈대(쉬는 자세 좌표) 위에 머리, 머리카락, 옷을 새로 빚는다.
python3 tools/build_couple.py → assets/couple.bin, src/couple-meta.js"""
import json,os
import numpy as np
from skimage.measure import marching_cubes
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BONES=['hips','spine','chest','upperarm.l','lowerarm.l','hand.l','upperarm.r','lowerarm.r','hand.r','head','upperleg.l','lowerleg.l','foot.l','upperleg.r','lowerleg.r','foot.r'];BI={b:i for i,b in enumerate(BONES)}
A=np.array
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ell(p,c,r):
    q=(p-A(c))/A(r);k=np.linalg.norm(q,axis=-1);g=np.linalg.norm(q/A(r),axis=-1);return k*(k-1)/np.maximum(g,1e-6)
def cap(p,a,b,ra,rb,sq=(1,1,1)):
    s=A(sq,float);p=p/s;a=A(a,float)/s;b=A(b,float)/s;d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def chain(p,pts,rs,k=.03,sq=(1,1,1)): return un([cap(p,pts[i],pts[i+1],rs[i],rs[i+1],sq) for i in range(len(pts)-1)],k)
def un(l,k=.03):
    d=l[0]
    for e in l[1:]:
        h=np.clip(.5+.5*(e-d)/k,0,1);d=e+(d-e)*h-k*h*(1-h)
    return d
def inter(a,b,k=.02): return -un([-a,-b],k)
def march(f,lo,hi,h):
    n=[int(np.ceil((hi[i]-lo[i])/h))+1 for i in range(3)];g=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1);v,t,_,_=marching_cubes(f(g).astype(np.float32),0,spacing=(h,)*3);v+=A(lo)
    e=1e-3;N=np.stack([f(v+A(d)*e)-f(v-A(d)*e) for d in np.eye(3)],-1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    # 삼각형 방향을 법선에 맞춘다
    c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);
    if (c*N[t[:,0]]).sum(1).mean()<0:t=t[:,::-1]
    return v,N,t
def W(p,kind):
    x,y,z=p.T;w=np.zeros((len(p),len(BONES)));s=lambda n,v:w.__setitem__((slice(None),BI[n]),w[:,BI[n]]+v)
    L=x>=0;ax=abs(x)
    def arm(m):
        lo=sm(.40,.51,ax);h=sm(.70,.78,ax)
        for sd,k in(('l',L),('r',~L)): s('upperarm.'+sd,m*k*(1-lo));s('lowerarm.'+sd,m*k*lo*(1-h));s('hand.'+sd,m*k*h)
    def leg(m,foot=True):
        k=sm(.36,.23,y);f=sm(.16,.11,y) if foot else 0*y;q=sm(-.06,.06,x)
        for sd,u in(('l',q),('r',1-q)): s('upperleg.'+sd,m*u*(1-k));s('lowerleg.'+sd,m*u*k*(1-f));s('foot.'+sd,m*u*k*f)
    if kind=='head':s('head',1.)
    if kind=='hair':t=sm(1.22,.80,y)*.8;s('head',1-t);s('chest',t)
    if kind=='torso':
        a=sm(.13,.30,ax)*np.maximum(sm(.84,.97,y),sm(.25,.31,ax)*sm(.80,.90,y));arm(a);c=sm(.72,.98,y);h=sm(.68,.50,y);s('chest',(1-a)*c);s('hips',(1-a)*(1-c)*h);s('spine',(1-a)*(1-c)*(1-h))
    if kind=='arm':arm(np.ones(len(p)))
    if kind=='leg':t=sm(.42,.56,y);s('hips',t);leg(1-t)
    if kind=='skirt':
        t=sm(.64,.34,y);q=sm(-.2,.2,x);k=sm(.30,.16,y)*.65;s('hips',1-t)
        for sd,u in(('l',q),('r',1-q)): s('upperleg.'+sd,t*u*(1-k));s('lowerleg.'+sd,t*u*k)
    return w
mir=lambda f:(lambda p:f(np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1)))
phi=lambda p:np.arctan2(p[...,0],p[...,2])
def person(girl):
    P=[];add=lambda n,f,lo,hi,h,k,shade=None:P.append((n,f,lo,hi,h,k,shade))
    hw=(.445,.435,.405) if girl else (.45,.44,.41)
    head=mir(lambda p:un([ell(p,(0,1.645,0),hw),ell(p,(.145,1.45,.115),(.225,.185,.235)),ell(p,(0,1.355,.14),(.165,.115,.185))],.10))
    ear=mir(lambda p:np.maximum(ell(p,(.455,1.57,-.01),(.055,.10,.075)),-ell(p,(.515,1.575,.03),(.035,.06,.045))))
    add('skin',lambda p:un([head(p),ear(p) if not girl else head(p)+.05,ell(p,(0,1.545,.415),(.034,.028,.034))],.018),(-.56,1.14,-.5),(.56,2.14,.5),.026,'head')
    add('skin',lambda p:cap(p,(0,1.05,0),(0,1.28,.01),.125,.13),(-.2,1.0,-.2),(.2,1.34,.2),.03,'head')
    ar=.074 if girl else .086
    add('skin',mir(lambda p:un([cap(p,(.39,1.107,0),(.74,1.105,0),ar,ar*.93),ell(p,(.845,1.10,.0),(.115,.082,.095)),cap(p,(.80,1.11,.06),(.86,1.12,.115),.036,.032)],.03)),(-1.0,.95,-.18),(1.0,1.25,.2),.024,'arm')
    # 윗옷
    tx,tz=(.262,.215) if girl else (.300,.240);sl=.485;se=lambda p:cap(p,(.13,1.075,0),(.52,1.103,0),.150 if girl else .160,.142 if girl else .158)
    body=lambda p:cap(p,(0,.60,0),(0,.985,0),1,.93,(tx,1.0*.18,tz))*tz
    top=mir(lambda p:un([body(p),inter(se(p),p[...,0]-sl)],.05));tee=lambda p:inter(inter(top(p),p[...,1]-1.185,.03),(.64 if girl else .475)-p[...,1],.02)
    add('top',tee,(-.56,.42,-.36),(.56,1.26,.36),.025,'torso')
    add('trim',mir(lambda p:inter(se(p)-.009,np.abs(p[...,0]-(sl-.022 if girl else sl-.035))-(.030 if girl else .011),.006)),(-.56,.88,-.24),(.56,1.32,.24),.017,'torso')
    ring=lambda p,y,rx,rz,t,til=.32:np.sqrt((np.sqrt((p[...,0]/rx)**2+(p[...,2]/rz)**2)*rx-rx)**2+(p[...,1]-y+til*p[...,2])**2)-t
    if girl: add('trim',lambda p:ring(p,1.165,.178,.165,.036),(-.3,1.0,-.3),(.3,1.34,.3),.016,'torso')
    else:
        add('top',lambda p:ring(p,1.185,.180,.168,.050,.25),(-.3,1.0,-.3),(.3,1.38,.3),.018,'torso')
        add('trim',lambda p:ring(p,1.225,.181,.169,.019,.25),(-.3,1.08,-.3),(.3,1.40,.3),.0125,'torso')
        add('trim',lambda p:inter(body(p)-.012,np.maximum(np.abs(p[...,0])-.026,np.maximum(.925-p[...,1],np.maximum(p[...,1]-1.16,-p[...,2]))),.006),(-.08,.88,0),(.08,1.2,.36),.0125,'torso')
        add('trim',lambda p:inter(body(p)-.010,np.maximum(np.abs(p[...,0]+.15)-.045,np.maximum(np.abs(p[...,1]-.56)-.026,-p[...,2])),.006),(-.24,.5,0),(-.06,.62,.36),.0125,'torso')
    # 아래옷과 신발
    if girl:
        def skirt(p):
            y=p[...,1];t=np.clip((.70-y)/.50,0,1);r=1+.80*t**.85+.050*np.cos(phi(p)*13)*t;d=(np.sqrt((p[...,0]/.262)**2+(p[...,2]/.222)**2)-r)*.20;return inter(inter(d,y-.715,.03),.195-y,.02)
        add('bottom',skirt,(-.56,.14,-.50),(.56,.77,.50),.022,'skirt')
        add('skin',mir(lambda p:cap(p,(.155,.42,0),(.168,.10,-.01),.080,.066)),(-.28,.02,-.12),(.28,.52,.12),.024,'leg')
        add('band',lambda p:np.sqrt((np.sqrt(p[...,1]**2*0+(p[...,1]-1.106)**2+p[...,2]**2)-.088)**2+(p[...,0]-.665)**2)-(.040+.010*np.cos(9*np.arctan2(p[...,1]-1.106,p[...,2]))),(.58,.94,-.17),(.75,1.27,.17),.015,'arm')
    else: add('bottom',mir(lambda p:inter(un([ell(p,(0,.50,0),(.288,.145,.228)),cap(p,(.150,.47,0),(.166,.14,-.005),.138,.118)],.03),.075-p[...,1],.015)),(-.34,.04,-.28),(.34,.68,.28),.024,'leg')
    add('shoe',mir(lambda p:inter(un([ell(p,(.170,.085,.055),(.118,.088,.180)),ell(p,(.168,.11,-.045),(.098,.095,.095))],.03),.004-p[...,1],.012)),(-.34,-.03,-.2),(.34,.26,.28),.024,'leg')
    # 머리카락
    if girl:
        def hair(p):
            x,y,z=p[...,0],p[...,1],p[...,2];f=phi(p);rid=.013*np.cos(f*15+2.2*np.sin(y*7.5))
            c=ell(p,(0,1.705,-.035),(.500,.470,.470));part=np.exp(-((x-.055)/.022)**2)*sm(1.95,2.1,y)*sm(-.25,.05,z)*.030
            wv=.045*np.sin(y*8.5);q=p.copy();q[...,0]=x+wv*np.where(x>0,1,-1)*sm(1.3,1.0,y)
            back=un([cap(q,(0,1.62,-.13),(0,1.12,-.235),.415,.375,(1,1,.62)),cap(q,(0,1.12,-.235),(0,.76,-.235),.375,.27,(1,1,.52))],.05)
            # 얼굴이 보이는 창
            wy=np.where(y>1.62,(y-1.62)/.345,(y-1.62)/.62);win=(np.sqrt(((x-.03)/(.372-.05*np.clip(wy,0,1)))**2+wy**2)-1)*.33;win=np.maximum(win,.05-z)
            d=un([c+part,back],.06);d=-un([-d,win],.035) if False else np.maximum(d,-win)
            lk=[]
            for s in(-1,1):
                for (o,r0,ph) in((0,.082,0),(.055,.062,1.3)):
                    pts=[(.055+s*.03,2.105,.22),(s*(.265+o*.4),1.985,.300-o),(s*(.418+o*.4),1.73,.215-o),(s*(.440+o*.5),1.45,.130-o),(s*(.375+o*.6),1.20,.180-o),(s*(.330+o*.9),1.00,.235-o*1.5),(s*(.270+o),.80,.250-o*1.5)];pts=[(a+.022*np.sin(i*2.1+ph)*(i>3),b,c_) for i,(a,b,c_) in enumerate(pts)];lk.append(chain(p,pts,[.045,r0,r0*1.02,r0,r0*1.02,r0*.86,.022],.025))
            curls=[cap(q,(a*.33,.92,-.235-.10*(1-abs(a))),(a*.36+.03*np.sin(i*2.),.665+.05*(i%2),-.20-.12*(1-abs(a))),.085,.022) for i,a in enumerate(np.linspace(-1,1,7))]
            return un([d]+lk+curls,.022)-rid*sm(2.12,1.95,y)
        add('hair',hair,(-.68,.60,-.66),(.68,2.24,.52),.0215,'hair')
    else:
        def hair(p):
            x,y,z=p[...,0],p[...,1],p[...,2];f=np.abs(phi(p));c=ell(p,(0,1.735,-.035),(.500,.450,.470));yb=np.interp(f,[0,.75,1.12,1.35,1.62,1.95,2.3,np.pi],[1.84,1.81,1.69,1.53,1.60,1.55,1.40,1.35])
            d=inter(c-.012*np.cos(phi(p)*11+1.5*np.sin(y*6)),yb-y,.03);cl=[]
            # 이마를 덮는 앞머리와 헝클어진 윗머리
            for i,(a,e,r) in enumerate([(-1.10,1.70,.098),(-.80,1.735,.108),(-.48,1.765,.112),(-.16,1.750,.114),(.18,1.775,.112),(.52,1.760,.112),(.84,1.735,.106),(1.10,1.70,.098)]):
                b=a+.10;cl.append(chain(p,[(.04+np.sin(a)*.08,2.115,.02+np.cos(a)*.08),(np.sin(a)*.30,2.045,-.02+np.cos(a)*.29),(np.sin(b)*.435,1.895,-.02+np.cos(b)*.418),(np.sin(b+.04)*.452,e+.035,-.015+np.cos(b+.04)*.436)],[.07,r*.86,r*.78,.046],.03))
            for i in range(9):
                a=1.35+i*(2*np.pi-2.7)/8;cl.append(chain(p,[(np.sin(a)*.06,2.12,-.02+np.cos(a)*.06),(np.sin(a)*.27,2.055,-.03+np.cos(a)*.26),(np.sin(a+.12)*.435,1.88,-.035+np.cos(a+.12)*.41)],[.07,.085,.045],.03))
            return un([d]+cl,.022)
        add('hair',hair,(-.62,1.24,-.62),(.62,2.32,.60),.0215,'hair')
    return P
out=bytearray();meta=[]
def put(a):
    while len(out)%4:out.append(0)
    o=len(out);out.extend(a.tobytes());return[o,a.size]
for girl in(0,1):
    L=[];tot=0
    for n,f,lo,hi,h,k,_ in person(girl):
        v,N,t=march(f,lo,hi,h*(1.38 if h>.02 else 1.15));w=W(v,k);ix=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1)
        y=v[:,1];s=np.ones(len(v))
        if n=='hair':
            el=v[:,1]-1.98-.02*np.cos(np.arctan2(v[:,0],v[:,2])*15);s=.86+.22*sm(1.1,2.1,y)+1.9*np.exp(-(el/.042)**2)*sm(-.2,.25,v[:,2])*(.7+.3*np.cos(np.arctan2(v[:,0],v[:,2])*9))
        if n=='top':s=.90+.12*sm(.5,1.0,y)
        if n=='bottom':s=.82+.2*sm(.1,.6,y)
        if n=='skin' and k=='head':s=.97+.05*sm(1.2,1.5,y)
        assert len(v)<65536;L.append(dict(n=n,p=put(v.astype('<f4')),m=put(np.round(N*127).astype('i1')),i=put(ix.astype('u1')),w=put(q.astype('u1')),s=put(np.clip(s*64,0,255).astype('u1')),t=put(t.astype('<u2'))));tot+=len(t)
    meta.append(L);print('girl' if girl else 'boy',len(L),'parts',tot,'tris')
open(R+'/assets/couple.bin','wb').write(out);open(R+'/src/couple-meta.js','w').write('// tools/build_couple.py 생성물\nexport const bones='+json.dumps(BONES)+'\nexport const parts='+json.dumps(meta,separators=(',',':'))+'\n');print(len(out)//1024,'KB')
