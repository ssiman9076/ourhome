"""우리 두 사람 캐릭터(3등신) 생성기. 머리 모양 2종, 앉은 몸, 선 몸을 굽는다.
색은 넣지 않고 부위 번호만 저장하므로 머리색과 옷 색은 앱에서 바꿀 수 있다.
실행: python3 tools/build_people.py → assets/people.bin, src/people-meta.js"""
import json,sys
import numpy as np
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build_pets import Ell,Cap,lse,march,smooth,pair,flat,V,rot
ROOT=Path(__file__).resolve().parent.parent
SKIN,HAIR,TOP,BOTTOM,SOCK,PROP,CREAM=range(7)
def f_(groups): return lambda p:lse(np.stack([lse(np.stack([q.d(p) for q in g]),k) for g,k,_ in groups]),.004)
def bake(name,groups,lo,hi,h,out,parts,fur,comb,shade=None):
    f=f_(groups);v,n,t=march(f,lo,hi,h)
    d=np.stack([lse(np.stack([q.d(v) for q in g]),k) for g,k,_ in groups]);reg=np.array([r for *_,r in groups])[d.argmin(0)].astype(int)
    L=np.array([fur.get(r,0) for r in reg]);c=comb(v,n,reg);c-=n*np.einsum('ij,ij->i',c,n)[:,None];c/=np.linalg.norm(c,axis=1,keepdims=True)+1e-3
    # 부위 경계의 접힌 그늘
    s=np.sort(d,0);ao=np.clip(.80+.20*smooth(.0,.03,s[1]-s[0]),0,1) if len(s)>1 else np.ones(len(v));bl=np.zeros(len(v))
    if shade: ao,bl=shade(v,n,reg,ao,bl)
    def put(k,a,ty):
        b=np.ascontiguousarray(a.astype(ty))
        while len(out)%4: out.append(0)
        parts[name+'_'+k]=[len(out),int(b.size)];out.extend(b.tobytes())
    put('pos',np.round((v+1.2)/2.4*65535),'<u2');put('nrm',np.round(n*127),'i1');put('comb',np.round(c*127),'i1');put('reg',reg,'u1');put('ao',np.round(ao*255),'u1');put('bl',np.round(bl*255),'u1');put('len',np.round(np.clip(L/.15,0,1)*255),'u1');put('idx',t,'<u2')
    print(name,len(v),len(t))
def head(long):
    # 원점은 목. 얼굴은 +z
    skin=[Ell('h',(0,.205,.0),(.178,.172,.165)),Ell('h',(0,.150,.035),(.150,.110,.125)),pair(lambda s,n:Ell('h',(s*.075,.135,.075),(.075,.060,.070))),Ell('h',(0,.158,.168),(.0135,.011,.012)),pair(lambda s,n:Ell('h',(s*.176,.170,-.005),(.022,.036,.026))),Cap('h',(0,.05,-.01),(0,-.04,-.01),.052,.055)]
    hair=[Ell('h',(0,.238,-.034),(.196,.172,.172)),Ell('h',(0,.19,-.075),(.190,.165,.140))]
    rng=np.random.default_rng(7 if long else 3)
    if long:
        hair+=[Ell('h',(0,.03,-.115),(.175,.19,.085)),Ell('h',(0,-.12,-.105),(.150,.12,.070))]
        for s in(1,-1):
            for i in range(4): a=(s*(.165+.012*i),.22-.02*i,.055-.045*i);b=(s*(.196+.006*i),.02,.045-.045*i);c=(s*(.150+.018*i),-.17+.02*(i%2),.050-.04*i);hair+=[Cap('h',a,b,.040,.046),Cap('h',b,c,.046,.018)]
            hair+=[x for i in range(4) for x in(Cap('h',(.035+s*.012*i,.392-.010*i,.055-.012*i),(s*(.095+.022*i),.322-.012*i,.138-.030*i),.024,.027),Cap('h',(s*(.095+.022*i),.322-.012*i,.138-.030*i),(s*(.168+.010*i),.205-.03*i,.098-.034*i),.027,.008))]
        hair+=[Cap('h',(.05,.385,.065),(-.03,.318,.158),.024,.017),Cap('h',(-.03,.318,.158),(-.072,.262,.160),.017,.005)]
    else:
        for i,x in enumerate(np.linspace(-.155,.155,9)): m=(x*.95+.004,.345-abs(x)*.22,.140-abs(x)*.38);e=(x*1.10-.022+.012*np.sin(i*2.3),.258+.026*((i*3)%4)/3-abs(x)*.12,.176-abs(x)*.44);hair+=[Cap('h',(x*.45+.03,.392-abs(x)*.2,.050),m,.030,.030),Cap('h',m,e,.030,.005)]
        for i in range(14):
            a=rng.uniform(0,2*np.pi);u=rng.uniform(.25,1);p=V(np.cos(a)*u*.12,.37-.05*u,np.sin(a)*u*.12-.02);q=p+V(np.cos(a)*.085,.030-.05*u,np.sin(a)*.085);hair+=[Cap('h',tuple(p),tuple(q),.050,.010)]
        for s in(1,-1): hair+=[Cap('h',(s*.170,.27,.055),(s*.178,.150,.045),.030,.010),Cap('h',(s*.12,.12,-.12),(s*.09,.035,-.115),.05,.02)]
    def shade(v,n,reg,ao,bl):
        x,y,z=v.T;sk=reg==SKIN
        for s in(1,-1): bl=np.maximum(bl,sk*np.exp(-(((x-s*.098)/.034)**2+((y-.138)/.022)**2))*(z>.05))
        ao=np.where(reg==HAIR,ao*(.86+.14*smooth(.0,.35,y)),ao*(.90+.10*smooth(.02,.12,y)));return ao,bl
    def comb(v,n,reg):
        c=np.zeros_like(v);top=V(0,.42,-.03);c+=v-top;c[:,1]-=.12;return c
    return [(flat(skin),.016,SKIN),(flat(hair),.0045,HAIR)],shade,comb
def body(sit): # 1 앉음, 0 컵 들고 섬, 2 걷기
    # 원점은 엉덩이 바닥
    g=[]
    if sit==1:
        top=[Ell('b',(0,.20,.0),(.125,.150,.105)),Ell('b',(0,.10,.0),(.140,.095,.120)),Ell('b',(0,.315,.0),(.085,.055,.075)),pair(lambda s,n:[Cap('b',(s*.105,.285,.0),(s*.165,.185,.055),.056,.054),Cap('b',(s*.165,.185,.055),(s*.122,.190,.195),.054,.042)])]
        bottom=[Ell('b',(0,.065,.02),(.145,.075,.125)),pair(lambda s,n:[Cap('b',(s*.065,.07,.05),(s*.070,.075,.235),.072,.060),Cap('b',(s*.070,.075,.235),(s*.072,-.06,.265),.058,.050)])]
        sock=pair(lambda s,n:[Cap('b',(s*.072,-.06,.265),(s*.074,-.135,.270),.040,.040),Ell('b',(s*.076,-.150,.305),(.045,.036,.070))])
        hand=pair(lambda s,n:Ell('b',(s*.112,.200,.240),(.027,.031,.030)));collar=[Ell('b',(0,.352,.0),(.068,.026,.062))]
        prop=[Ell('b',(0,.15,.0),(.02,.02,.02))]
    else:
        top=[Ell('b',(0,.42,.0),(.125,.145,.100)),Ell('b',(0,.33,.0),(.135,.090,.110)),Ell('b',(0,.535,.0),(.085,.055,.075)),pair(lambda s,n:[Cap('b',(s*.105,.505,.0),(s*.170,.395,.03),.055,.052),Cap('b',(s*.170,.395,.03),(s*.072,.395,.150),.052,.042)])]
        bottom=[Ell('b',(0,.265,.0),(.128,.075,.105)),pair(lambda s,n:Cap('b',(s*.064,.25,.0),(s*.070,.065,.0),.066,.056))]
        sock=pair(lambda s,n:Ell('b',(s*.072,.035,.030),(.052,.038,.078)));hand=pair(lambda s,n:Ell('b',(s*.050,.400,.175),(.031,.031,.031)));collar=[Ell('b',(0,.572,.0),(.068,.026,.062))]
        prop=[Cap('b',(0,.385,.195),(0,.435,.195),.042,.046)]
    if sit==2: # 걷고 쓰다듬는 몸: 팔을 내린다
        top=top[:3]+pair(lambda s,n:[Cap('b',(s*.112,.500,.0),(s*.168,.395,.0),.052,.049),Cap('b',(s*.168,.395,.0),(s*.182,.305,.020),.049,.040)])
        hand=pair(lambda s,n:Ell('b',(s*.184,.268,.026),(.029,.034,.031)));prop=[Ell('b',(0,.40,.0),(.02,.02,.02))]
    g=[(flat(top),.018,TOP),(flat(bottom),.016,BOTTOM),(flat(sock),.012,SOCK),(flat(hand),.01,SKIN),(collar,.01,TOP),(prop,.006,PROP)]
    def comb(v,n,reg): return np.tile(V(0,-1,.1),(len(v),1))
    return g,None,comb
if __name__=='__main__':
    out=bytearray();parts={}
    for nm,lg in(('short',0),('long',1)):
        g,s,c=head(lg);bake(nm,g,(-.32,-.36,-.32),(.32,.52,.32),.0120,out,parts,{HAIR:.026},c,s)
    for nm,st in(('sit',1),('stand',0),('free',2)):
        g,s,c=body(st);bake(nm,g,(-.32,-.30,-.24),(.32,.70,.46),.0140,out,parts,{TOP:.020,SOCK:.014,BOTTOM:.006},c,s)
    (ROOT/'assets/people.bin').write_bytes(bytes(out));(ROOT/'src/people-meta.js').write_text('// tools/build_people.py 가 만든 파일\nexport default '+json.dumps(parts)+'\n');print(len(out),'bytes')
