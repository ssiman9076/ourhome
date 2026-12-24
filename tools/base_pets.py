"""보리·솜이 메시 생성기. 부피(SDF)로 몸을 빚고 하나의 매끈한 메시로 만든 뒤
뼈 가중치, 털 색, 털 길이, 털 결을 정점마다 굽는다.
실행: pip install numpy scikit-image && python3 tools/build_pets.py
결과: assets/pets.bin, src/pets-meta.js"""
import json, sys
import numpy as np
from pathlib import Path
from skimage.measure import marching_cubes
ROOT=Path(__file__).resolve().parent.parent
V=lambda *a:np.array(a,float)
def rot(ax,ay,az):
    cx,sx,cy,sy,cz,sz=np.cos(ax),np.sin(ax),np.cos(ay),np.sin(ay),np.cos(az),np.sin(az)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
class Ell:
    def __init__(s,bone,c,r,R=(0,0,0)): s.b,s.c,s.r,s.R=bone,V(*c),V(*r),rot(*R)
    def d(s,p):
        q=(p-s.c)@s.R; a=np.linalg.norm(q/s.r,axis=-1); b=np.linalg.norm(q/s.r**2,axis=-1)
        return a*(a-1)/np.maximum(b,1e-6)
class Cap:
    def __init__(s,bone,a,b,ra,rb,flat=(1,1,1)): s.b,s.a,s.e,s.ra,s.rb,s.f=bone,V(*a),V(*b),ra,rb,V(*flat)
    def d(s,p):
        ba=s.e-s.a; pa=(p-s.a); h=np.clip((pa@ba)/(ba@ba),0,1)
        q=(pa-h[...,None]*ba)/s.f
        return (np.linalg.norm(q,axis=-1)-(s.ra+(s.rb-s.ra)*h))*min(s.f)
def lse(D,k): 
    m=D.min(0); return m-k*np.log(np.exp(-(D-m)/k).sum(0))
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mix(a,b,t): return a+(b-a)*np.asarray(t)[...,None]
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])**2.2
def pair(f): return [f(1,'L'),f(-1,'R')]
def flat(l):
    o=[]
    for x in l: o+=flat(x) if isinstance(x,list) else [x]
    return o

def dog():
    B={'hips':(0,.42,-.25),'spine':(0,.42,-.04),'chest':(0,.43,.17),'neck':(0,.52,.23),'head':(0,.68,.31),'jaw':(0,.655,.43)}
    tail=[(0,.50,-.40),(0,.57,-.49),(0,.67,-.545),(0,.77,-.55),(0,.86,-.51),(0,.925,-.44)]
    main=[Ell('chest',(0,.42,.17),(.19,.205,.185)),Ell('spine',(0,.42,-.04),(.172,.170,.21)),Ell('hips',(0,.42,-.25),(.175,.18,.17)),
      Ell('chest',(0,.40,.29),(.13,.15,.10)),
      Cap('neck',(0,.50,.21),(0,.64,.29),.165,.15),
      Ell('head',(0,.775,.335),(.232,.205,.205)),Ell('head',(0,.84,.33),(.19,.145,.18)),
      pair(lambda s,n:Ell('head',(s*.118,.705,.395),(.130,.118,.128))),
      pair(lambda s,n:Ell('head',(s*.085,.845,.44),(.085,.07,.075))),
      Ell('head',(0,.735,.51),(.105,.086,.13)),
      pair(lambda s,n:Ell('head',(s*.056,.694,.590),(.082,.066,.074))),
      Ell('head',(0,.73,.625),(.052,.046,.055))]
    def leg(s,n):
        return [Cap('F'+n+'0',(s*.115,.38,.20),(s*.12,.22,.225),.088,.078),Cap('F'+n+'1',(s*.12,.22,.225),(s*.122,.085,.235),.076,.070),
          Ell('F'+n+'2',(s*.122,.068,.275),(.088,.066,.108)),[Ell('F'+n+'2',(s*.122+t*.041,.052,.352-abs(t)*.012),(.032,.046,.04)) for t in(-1.35,-.45,.45,1.35)],
          Ell('H'+n+'0',(s*.13,.335,-.255),(.105,.155,.145)),Cap('H'+n+'1',(s*.138,.21,-.24),(s*.14,.09,-.315),.088,.074),
          Ell('H'+n+'2',(s*.14,.062,-.275),(.09,.062,.11)),[Ell('H'+n+'2',(s*.14+t*.038,.048,-.195-abs(t)*.012),(.03,.042,.038)) for t in(-1.35,-.45,.45,1.35)]]
    main=flat(main+pair(leg))
    for s,n in((1,'L'),(-1,'R')):
        B['F'+n+'0']=(s*.115,.40,.19);B['F'+n+'1']=(s*.12,.22,.215);B['F'+n+'2']=(s*.122,.085,.235)
        B['H'+n+'0']=(s*.13,.40,-.27);B['H'+n+'1']=(s*.138,.225,-.215);B['H'+n+'2']=(s*.14,.09,-.315)
        B['ear'+n]=(s*.185,.885,.32);B['tip'+n]=(s*.25,.745,.335)
    ears=flat(pair(lambda s,n:[Ell('ear'+n,(s*.225,.83,.325),(.045,.12,.105),(0,0,s*.45)),Ell('tip'+n,(s*.272,.67,.345),(.040,.155,.115),(0,0,s*.10))]))
    tl=[Cap('T%d'%i,tail[i],tail[i+1],[.05,.055,.06,.058,.048][i],[.055,.06,.058,.048,.022][i]) for i in range(5)]
    for i in range(5): B['T%d'%i]=tail[i]
    jaw=[Ell('jaw',(0,.634,.535),(.068,.034,.088))]
    eye=dict(p=(.108,.782,.52),r=.079)
    def paint(p,bone):
        x,y,z=p.T; ax=abs(x); is_=lambda*k:sum(bone[q] for q in k)
        gold,light,dark,cream=hexc('F3BC82'),hexc('FCE3BF'),hexc('D8995D'),hexc('FAE3BB')
        c=np.tile(gold,(len(p),1)); L=np.full(len(p),.080)
        head=is_('head','jaw'); body=is_('hips','spine','chest','neck'); ear=is_('earL','tipL','earR','tipR'); t=is_('T0','T1','T2','T3','T4')
        paw=is_('FL2','FR2','HL2','HR2'); leg=is_('FL1','FR1','HL1','HR1')
        c=mix(c,light,.75*body*smooth(.05,.30,z)*smooth(.62,.36,y)); L+=body*.022*smooth(.1,.3,z)
        c=mix(c,dark,.28*body*smooth(.5,.62,y)*smooth(.2,-.1,z))
        c=mix(c,light,.55*body*smooth(.33,.22,y))
        c=mix(c,light,head*.75*smooth(.47,.58,z)*smooth(.80,.72,y)); c=mix(c,light,head*.5*np.exp(-((ax/.035)**2))*smooth(.72,.80,y)*smooth(.40,.48,z))
        c=mix(c,cream,head*.55*smooth(.70,.64,y)*smooth(.38,.52,z))
        c=mix(c,dark,head*.30*smooth(.88,.98,y))
        L=L*(1-head)+head*(.066-.050*smooth(.42,.56,z)+.020*smooth(.90,.98,y)+.022*smooth(.72,.62,y)*smooth(.5,.38,z))
        # 눈썹
        for s in(1,-1): c=mix(c,light,head*.55*np.exp(-(((x-s*.092)/.034)**2+((y-.875)/.017)**2)))
        c=mix(c,dark,ear*(.72+.28*smooth(.75,.6,y))); L=L*(1-ear)+ear*(.056+.045*smooth(.72,.56,y))
        c=mix(c,light,t*.55*smooth(-.50,-.58,z)); c=mix(c,light,t*.6*smooth(.85,.95,y)); L=L*(1-t)+t*(.075+.05*smooth(.55,.8,y))
        c=mix(c,light,.55*paw+.25*leg); L=L*(1-paw-leg)+paw*.026+leg*.055
        c=mix(c,hexc('7A4B2C'),paw*.55*smooth(.03,.0,y))
        return c,L
    return dict(name='dog',scale=1,B=B,groups=[(main,.020),(ears,.02),(tl,.02),(jaw,.01)],eye=eye,paint=paint,h=.0240,
      nose=[Ell('head',(0,.757,.676),(.047,.032,.029)),Ell('head',(0,.738,.678),(.025,.027,.022))],nk=.008,
      mouth=[[(0,.722),(0,.690)],[(0,.690),(.020,.675),(.046,.668),(.072,.674),(.092,.690)],[(0,.690),(-.020,.675),(-.046,.668),(-.072,.674),(-.092,.690)]],mw=.0046,tail=tail)

def cat():
    B={'hips':(0,.30,-.21),'spine':(0,.30,-.04),'chest':(0,.31,.12),'neck':(0,.38,.16),'head':(0,.485,.215),'jaw':(0,.455,.31)}
    tail=[(0,.345,-.325),(0,.38,-.41),(0,.45,-.47),(0,.54,-.49),(0,.625,-.465),(0,.685,-.40)]
    main=[Ell('chest',(0,.30,.12),(.142,.15,.138)),Ell('spine',(0,.30,-.04),(.138,.133,.17)),Ell('hips',(0,.30,-.21),(.138,.138,.132)),
      Ell('chest',(0,.30,.20),(.105,.12,.075)),Cap('neck',(0,.36,.15),(0,.45,.20),.125,.12),
      Ell('head',(0,.545,.235),(.195,.158,.155)),Ell('head',(0,.585,.23),(.165,.13,.14)),
      pair(lambda s,n:Ell('head',(s*.105,.49,.275),(.105,.09,.10))),
      Ell('head',(0,.515,.345),(.06,.05,.055)),pair(lambda s,n:Ell('head',(s*.033,.475,.385),(.045,.035,.036))),
      pair(lambda s,n:Ell('head',(s*.075,.60,.32),(.065,.05,.055)))]
    def leg(s,n):
        return [Cap('F'+n+'0',(s*.085,.27,.145),(s*.09,.16,.16),.066,.057),Cap('F'+n+'1',(s*.09,.16,.16),(s*.092,.062,.168),.056,.051),
          Ell('F'+n+'2',(s*.092,.05,.195),(.069,.05,.083)),[Ell('F'+n+'2',(s*.092+t*.029,.039,.25-abs(t)*.009),(.023,.034,.029)) for t in(-1.35,-.45,.45,1.35)],
          Ell('H'+n+'0',(s*.10,.24,-.205),(.082,.12,.115)),Cap('H'+n+'1',(s*.105,.155,-.19),(s*.107,.066,-.25),.066,.055),
          Ell('H'+n+'2',(s*.107,.046,-.215),(.066,.046,.083)),[Ell('H'+n+'2',(s*.107+t*.028,.036,-.155-abs(t)*.009),(.022,.031,.028)) for t in(-1.35,-.45,.45,1.35)]]
    main=flat(main+pair(leg))
    for s,n in((1,'L'),(-1,'R')):
        B['F'+n+'0']=(s*.085,.29,.135);B['F'+n+'1']=(s*.09,.16,.152);B['F'+n+'2']=(s*.092,.064,.168)
        B['H'+n+'0']=(s*.10,.29,-.215);B['H'+n+'1']=(s*.105,.165,-.17);B['H'+n+'2']=(s*.107,.066,-.25)
        B['ear'+n]=(s*.125,.655,.22);B['tip'+n]=(s*.155,.735,.215)
    ears=flat(pair(lambda s,n:[Cap('ear'+n,(s*.122,.645,.222),(s*.152,.74,.212),.078,.044,(1,1,.42)),Cap('tip'+n,(s*.152,.74,.212),(s*.176,.82,.205),.044,.009,(1,1,.42))]))
    tl=[Cap('T%d'%i,tail[i],tail[i+1],[.042,.047,.052,.052,.045][i],[.047,.052,.052,.045,.02][i]) for i in range(5)]
    for i in range(5): B['T%d'%i]=tail[i]
    jaw=[Ell('jaw',(0,.438,.352),(.040,.024,.045))]
    eye=dict(p=(.086,.543,.375),r=.068)
    def paint(p,bone):
        x,y,z=p.T; ax=abs(x); is_=lambda*k:sum(bone[q] for q in k)
        cream,white,choc,tan,pink=hexc('F9EAD6'),hexc('FFFAF2'),hexc('5E3D2E'),hexc('CDAE92'),hexc('D9A08C')
        c=np.tile(cream,(len(p),1)); L=np.full(len(p),.074)
        head=is_('head','jaw'); body=is_('hips','spine','chest','neck'); ear=is_('earL','tipL','earR','tipR'); t=is_('T0','T1','T2','T3','T4')
        paw=is_('FL2','FR2','HL2','HR2'); leg=is_('FL1','FR1','HL1','HR1')
        c=mix(c,tan,.42*body*smooth(.36,.46,y)*smooth(.1,-.2,z)); c=mix(c,white,.7*body*smooth(.05,.22,z)); L+=body*.028*smooth(.08,.2,z)
        front=smooth(.22,.30,z)
        mask=np.zeros(len(p))
        for s in(1,-1): mask=np.maximum(mask,np.exp(-1.0*(((x-s*.092)/.105)**2+((y-.545-.12*(ax-.09))/.088)**2)**2))
        mask=np.maximum(mask,.95*np.exp(-1.0*((ax/.075)**2+((y-.512)/.062)**2)**2)); mask*=front*(.45+.55*smooth(.455,.51,y))
        up=smooth(.60,.68,y)*smooth(.055,.12,ax)*.8
        c=mix(c,choc,head*np.clip(mask**.65*.95+up*.85,0,1)**.75*.95)
        c=mix(c,hexc('A98872'),head*.55*np.exp(-((ax/.05)**2+((y-.468)/.03)**2))*smooth(.34,.38,z))
        c=mix(c,white,head*.6*smooth(.45,.42,y))
        L=L*(1-head)+head*(.056-.044*smooth(.28,.385,z)+.036*smooth(.10,.19,ax)*smooth(.58,.48,y)+.014*smooth(.65,.71,y))
        axx=.128+(y-.65)*.28; inner=ear*smooth(.225,.238,z+(y-.645)*.06)*np.exp(-((ax-axx)/(.042-(y-.65)*.16).clip(.008))**4)*smooth(.785,.75,y)
        c=mix(c,choc,ear*.97); c=mix(c,pink,inner*.62); L=L*(1-ear)+ear*(.022-.012*inner)
        c=mix(c,choc,t*.95); L=L*(1-t)+t*(.085+.045*smooth(.40,.58,y))
        c=mix(c,tan,.45*leg); c=mix(c,white,paw); L=L*(1-paw-leg)+paw*.021+leg*.044
        return c,L
    return dict(name='cat',scale=.72,B=B,groups=[(main,.016),(ears,.012),(tl,.016),(jaw,.008)],eye=eye,paint=paint,h=.0182,
      nose=[Ell('head',(0,.502,.424),(.017,.0105,.011)),Ell('head',(0,.494,.424),(.009,.011,.010))],nk=.004,
      mouth=[[(0,.490),(0,.470)],[(0,.470),(.014,.459),(.031,.456),(.047,.461),(.056,.470)],[(0,.470),(-.014,.459),(-.031,.456),(-.047,.461),(-.056,.470)]],mw=.0042,tail=tail)

def field(groups,p):
    return lse(np.stack([lse(np.stack([q.d(p) for q in g]),k) for g,k in groups]),.006)
def march(f,lo,hi,h):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)]; g=np.stack(np.meshgrid(*ax,indexing='ij'),-1)
    v,t,_,_=marching_cubes(f(g),0,spacing=(h,)*3); v+=np.array(lo)
    for _ in range(3):
        n=grad(f,v); v-=n*f(v)[:,None]*.8
    n=grad(f,v)
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if (np.einsum('ij,ij->i',np.cross(b-a,c-a),n[t[:,0]])).mean()<0: t=t[:,::-1]
    return v,n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9),t
def grad(f,v,e=.002):
    n=np.stack([f(v+np.eye(3)[i]*e)-f(v-np.eye(3)[i]*e) for i in range(3)],-1); return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def build(S,out,meta):
    names=list(S['B']); f=lambda p:field(S['groups'],p)
    v,n,t=march(f,(-.42,-.03,-.75),(.42,1.1,.80),S['h'])
    # 가중치
    gd=np.stack([lse(np.stack([q.d(v) for q in g]),k) for g,k in S['groups']]); gw=np.exp(-(gd-gd.min(0))/.006); gw/=gw.sum(0)
    W=np.zeros((len(v),len(names)))
    for gi,(g,k) in enumerate(S['groups']):
        D=np.stack([q.d(v) for q in g]); kk=.030*S['scale']; w=np.exp(-(D-D.min(0))/kk); w/=w.sum(0)
        for q,ww in zip(g,w): W[:,names.index(q.b)]+=gw[gi]*ww
    top=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,top,1); w4/=w4.sum(1,keepdims=True)
    bone={q:W[:,i] for i,q in enumerate(names)}
    col,L=S['paint'](v,bone)
    # 털 결
    x,y,z=v.T; c=np.zeros_like(v); hd=V(*S['B']['head']); nose=S['nose'][0].c
    head=bone['head']+bone['jaw']; a=v-nose; a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-6; a[:,1]-=.30; a[:,0]*=1.3
    c+=head[:,None]*a
    for q in names:
        if q in('head','jaw'): continue
        d=V(0,-.55,-1.)
        if q[0]in'FH' and len(q)==3: d=V(0,-1,-.25) if q[2]!='2' else V(0,-.35,1)
        if q in('chest','neck'): d=V(0,-1,-.35)
        if q[:3]in('ear','tip'): d=V(0,-1,-.15) if S['name']=='dog' else V(0,1,-.2)
        if q[0]=='T': i=int(q[1]); d=V(*S['tail'][i+1])-V(*S['tail'][i]); d/=np.linalg.norm(d); d=np.tile(d,(len(v),1))+n*.35
        c+=bone[q][:,None]*d
    c-=n*np.einsum('ij,ij->i',c,n)[:,None]; c/=np.linalg.norm(c,axis=1,keepdims=True)+1e-3
    # 눈 자리
    e=V(*S['eye']['p']); r=S['eye']['r']; d=e-(hd+V(0,.08,0)*S['scale']); d/=np.linalg.norm(d); s=e-d*.1
    for _ in range(60): s=s+d*np.clip(f(s[None])[0]*-1,-.01,.01)
    en=grad(f,s[None])[0]; en=en*.45+V(.18,.03,.98)*.55; en/=np.linalg.norm(en); ec=s-en*r*.72
    for sg in(1,-1):
        q=ec*V(sg,1,1); dist=np.linalg.norm(v-q,axis=1)/r
        rim=np.exp(-((dist-1.0)/.16)**2)*(head>.5); L*=smooth(.98,1.75,dist)*.93+.07
        col=mix(col,hexc('3A2118' if S['name']=='dog' else '2B1B17'),np.clip(rim*.85,0,1))
    # 코
    nv,nn,nt=march(lambda p:lse(np.stack([q.d(p) for q in S['nose']]),S['nk']),S['nose'][0].c-.06,S['nose'][0].c+.06,.0052*(.6 if S['name']=='cat' else 1))
    # 입 선
    mv,mt=[],[]
    for ln in S['mouth']:
        P=np.array(ln); tt=np.linspace(0,len(P)-1,(len(P)-1)*5+1); P=np.stack([np.interp(tt,range(len(P)),P[:,i]) for i in(0,1)],1)
        pts=np.stack([P[:,0],P[:,1],np.full(len(P),.75)],1)
        for _ in range(200): pts[:,2]-=np.clip(field(S['groups'][:1],pts),0,.01)*.8
        pts+=grad(lambda p:field(S['groups'][:1],p),pts)*S['mw']*2.3
        tg=np.gradient(pts,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True); b0=len(mv)
        for i,(q,u) in enumerate(zip(pts,tg)):
            a=np.cross(u,V(0,0,1)); a/=np.linalg.norm(a)+1e-9; b=np.cross(u,a); w=S['mw']*(1 if len(ln)==2 else 1-.65*(i/(len(pts)-1))**2)
            for k in range(6): mv.append(q+w*(a*np.cos(k*np.pi/3)+b*np.sin(k*np.pi/3)))
            if i:
                for k in range(6):
                    o=b0+(i-1)*6;m=(k+1)%6;mt+= [[o+k,o+k+6,o+m],[o+m,o+k+6,o+m+6]]
    parts={}
    def put(key,arr,ty):
        b=np.ascontiguousarray(arr.astype(ty)); 
        while len(out)%4: out.append(0)
        parts[key]=[len(out),int(b.size)]; out.extend(b.tobytes())
    put('pos',np.round((v+1.2)/2.4*65535),'<u2'); put('nrm',np.round(n*127),'i1'); put('comb',np.round(c*127),'i1')
    put('col',np.round(np.clip(col,0,1)**.5*255),'u1'); put('len',np.round(np.clip(L/.15,0,1)*255),'u1')
    put('si',top,'u1'); put('sw',np.round(w4*255),'u1'); put('idx',t,'<u2')
    put('nosep',nv,'<f4'); put('nosen',nn,'<f4'); put('nosei',nt,'<u2'); put('mouthp',np.array(mv),'<f4'); put('mouthi',np.array(mt),'<u2')
    meta[S['name']]=dict(scale=S['scale'],bones=[[k,*map(float,S['B'][k])] for k in names],eye=[*map(lambda q:round(float(q),4),ec)],eyeDir=[*map(lambda q:round(float(q),4),en)],eyeR=r,parts=parts,tail=S['tail'])
    print(S['name'],len(v),'verts',len(t),'tris; eye',ec.round(3),en.round(2))
if __name__=='__main__':
  out=bytearray(); meta={}
  build(dog(),out,meta); build(cat(),out,meta)
  (ROOT/'assets/pets.bin').write_bytes(bytes(out)); (ROOT/'src/pets-meta.js').write_text('// tools/build_pets.py 가 만든 파일\nexport default '+json.dumps(meta)+'\n'); print(len(out),'bytes')
