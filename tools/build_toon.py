"""카툰 보리·솜이 메시. base_pets.py 의 뼈대 위에 매끈하고 통통한 몸과 털뭉치를 빚는다.
python3 tools/build_toon.py → assets/pets.bin, src/pets-meta.js"""
import json,sys,os
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import base_pets as B
from base_pets import Ell,Cap,lse,march,smooth,mix,hexc,pair,flat,V,grad
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def fat(g,d,skip=()):
    for q in g:
        if q.b in skip: continue
        if isinstance(q,Ell): q.r=q.r+d
        else: q.ra+=d;q.rb+=d
def step(a,b,x,w=.35): # 경계를 또렷하게
    m=(a+b)/2;h=(b-a)*w/2;return smooth(m-h,m+h,x)
def dog():
    S=B.dog();m,e,t,j=[g for g,_ in S['groups']];LG=('FL2','FR2','HL2','HR2','FL0','FR0','FL1','FR1','HL1','HR1');fat(m,.034,LG);fat([q for q in m if q.b in LG[4:]],.008);fat([q for q in m if q.b in('FL2','FR2','HL2','HR2')],.012);fat(e,.018);fat(t,.050);fat(j,.006)
    # 정수리, 볼, 가슴 털뭉치
    m+=[Cap('head',(0,.99,.36),(.03,1.07,.43),.062,.020),Cap('head',(-.05,.98,.34),(-.085,1.045,.41),.052,.017),Cap('head',(.05,.98,.34),(.10,1.035,.40),.048,.017)]
    m+=flat(pair(lambda s,n:[Cap('head',(s*.20,.68,.36),(s*.262,.615,.40),.078,.024),Cap('head',(s*.17,.63,.38),(s*.205,.565,.42),.072,.022)]))
    m+=[Ell('chest',(0,.45,.31),(.135,.13,.085))]
    t+=[Cap('T4',(0,.90,-.47),(0,1.03,-.42),.085,.014),Cap('T3',(0,.84,-.55),(0,.93,-.66),.075,.012),Cap('T2',(0,.72,-.57),(0,.76,-.70),.070,.012)]
    e+=flat(pair(lambda s,n:[Cap('tip'+n,(s*.27,.60,.35),(s*.285,.485,.38),.055,.012),Cap('tip'+n,(s*.27,.60,.30),(s*.29,.51,.27),.050,.012)]))
    S['groups']=[(m,.016),(e,.012),(t,.012),(j,.010)]
    def paint(p,b):
        x,y,z=p.T;ax=abs(x);g=lambda*k:sum(b[q] for q in k)
        gold,cream,dark,white=hexc('F6B763'),hexc('FFE6BE'),hexc('D98A3D'),hexc('FFF3DC')
        head=g('head','jaw');body=g('hips','spine','chest','neck');ear=g('earL','tipL','earR','tipR');t=g('T0','T1','T2','T3','T4');paw=g('FL2','FR2','HL2','HR2');leg=g('FL1','FR1','HL1','HR1')
        c=np.tile(gold,(len(p),1));c=mix(c,cream,body*step(.30,.40,z)*step(.60,.52,y));c=mix(c,cream,body*step(.30,.24,y))
        muz=np.exp(-(((ax)/.155)**2+((y-.70)/.105)**2)**2)*step(.44,.54,z);blaze=np.exp(-(ax/.045)**4)*step(.46,.50,z)*step(.95,.88,y)
        c=mix(c,cream,head*np.maximum(muz,blaze));c=mix(c,cream,head*step(.66,.60,y)*step(.42,.50,z))
        for s in(1,-1): c=mix(c,cream,head*np.exp(-(((x-s*.10)/.042)**2+((y-.905)/.022)**2)**2)*step(.40,.44,z))
        c=mix(c,dark,step(.35,.65,ear,1));c=mix(c,cream,step(.4,.6,t,1)*step(.86,.93,y));c=mix(c,cream,step(.35,.65,paw,1))
        for s in(1,-1): c=mix(c,hexc('F7977F'),head*.55*np.exp(-(((x-s*.185)/.045)**2+((y-.70)/.032)**2)))
        return c*(.90+.10*smooth(0,.35,y))[:,None],np.zeros(len(p))
    S.update(paint=paint,h=.0192,mw=.0085);S['nose']=[Ell('head',(0,.765,.705),(.056,.038,.032)),Ell('head',(0,.745,.705),(.030,.032,.024))];S['eye']=dict(p=(.125,.80,.54),r=.078);return S
def cat():
    S=B.cat();m,e,t,j=[g for g,_ in S['groups']];LG=('FL2','FR2','HL2','HR2','FL0','FR0','FL1','FR1','HL1','HR1');fat(m,.027,LG);fat([q for q in m if q.b in LG[4:]],.006);fat([q for q in m if q.b in('FL2','FR2','HL2','HR2')],.009);fat(e,.010);fat(t,.050);fat(j,.004)
    m+=flat(pair(lambda s,n:[Cap('head',(s*.18,.52,.25),(s*.262,.488,.275),.066,.020),Cap('head',(s*.165,.47,.27),(s*.225,.418,.295),.064,.020)]))
    m+=[Ell('chest',(0,.33,.225),(.105,.10,.065))]
    m+=[Cap('head',(0,.70,.26),(.018,.765,.31),.045,.008),Cap('head',(-.03,.695,.25),(-.055,.745,.295),.038,.008)]
    t+=[Cap('T4',(0,.665,-.43),(0,.79,-.39),.085,.012),Cap('T3',(0,.60,-.49),(0,.67,-.60),.075,.010),Cap('T2',(0,.49,-.50),(0,.52,-.62),.070,.010)]
    S['groups']=[(m,.013),(e,.008),(t,.011),(j,.008)]
    def paint(p,b):
        x,y,z=p.T;ax=abs(x);g=lambda*k:sum(b[q] for q in k)
        cream,white,choc,pink=hexc('FFF1DC'),hexc('FFFDF8'),hexc('7A5644'),hexc('F5A9A0')
        head=g('head','jaw');body=g('hips','spine','chest','neck');ear=g('earL','tipL','earR','tipR');t=g('T0','T1','T2','T3','T4');paw=g('FL2','FR2','HL2','HR2')
        c=np.tile(cream,(len(p),1));c=mix(c,white,body*step(.16,.24,z));m=np.zeros(len(p))
        for s in(1,-1): m=np.maximum(m,np.exp(-(((x-s*.105)/.105)**2+((y-.565-.22*(ax-.10))/.098)**2)**2.5*1.2))
        m*=step(.20,.27,z);m=np.maximum(m,step(.075,.11,ax)*step(.665,.70,y)*(z<.36)*.95);c=mix(c,choc,head*step(.35,.65,m,1))
        c=mix(c,white,head*np.exp(-((ax/.085)**2+((y-.475)/.05)**2)**2)*step(.34,.38,z))
        ex=.13+(y-.65)*.28;inn=ear*step(.236,.246,z+(y-.645)*.06)*np.exp(-((ax-ex)/(.040-(y-.65)*.15).clip(.008))**4)*step(.80,.77,y)
        c=mix(c,choc,step(.35,.65,ear,1));c=mix(c,pink,inn);c=mix(c,choc,step(.3,.6,t,1));c=mix(c,white,step(.35,.65,paw,1))
        for s in(1,-1): c=mix(c,hexc('F7A79A'),head*.6*np.exp(-(((x-s*.165)/.036)**2+((y-.475)/.024)**2)))
        return c*(.92+.08*smooth(0,.25,y))[:,None],np.zeros(len(p))
    S.update(paint=paint,h=.0150,mw=.0058);S['nose']=[Ell('head',(0,.514,.447),(.022,.0135,.014)),Ell('head',(0,.504,.447),(.012,.014,.012))];S['eye']=dict(p=(.098,.565,.40),r=.072);return S
if __name__=='__main__':
    out=bytearray();meta={};B.build(dog(),out,meta);B.build(cat(),out,meta)
    open(R+'/assets/pets.bin','wb').write(bytes(out));open(R+'/src/pets-meta.js','w').write('// tools/build_toon.py 가 만든 파일\nexport default '+json.dumps(meta)+'\n');print(len(out)//1024,'KB')
