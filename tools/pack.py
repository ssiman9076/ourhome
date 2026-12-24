"""KayKit(CC0) 가구를 게임용 한 파일로 묶는다. python3 tools/pack.py <키트 폴더>
결과: assets/kit.bin, src/kit-meta.js, assets/tex-*.webp"""
import json,glob,os,sys,base64
import numpy as np
from PIL import Image
K=sys.argv[1];R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIST='''couch_pillows armchair_pillows bed_double_A bed_double_B table_low table_medium table_medium_long table_small cabinet_medium_decorated cabinet_medium cabinet_small_decorated cabinet_small shelf_B_large_decorated shelf_B_small_decorated shelf_A_big rug_oval_A rug_rectangle_A rug_rectangle_stripes_A lamp_standing lamp_table cactus_medium_A cactus_medium_B cactus_small_A cactus_small_B pictureframe_large_A pictureframe_large_B pictureframe_medium pictureframe_small_A pictureframe_small_B pictureframe_standing_A book_set book_single chair_A chair_stool pillow_A pillow_B armchair couch
wall wall_window_open wall_window_closed wall_doorway door_A kitchencounter_sink_backsplash kitchencounter_straight_A_backsplash kitchencounter_straight_A_decorated kitchencounter_straight_B_backsplash kitchencounter_innercorner_backsplash kitchencabinet kitchencabinet_half fridge_A_decorated stove_multi_decorated oven kitchentable_A_large_decorated kitchentable_A table_round_A table_round_A_decorated extractorhood bowl bowl_small food_stew food_dinner jar_A_medium jar_B_medium pot_A crate_carrots crate_tomatoes plate papertowel
tree_single_A tree_single_B bush bench cloud_big cloud_small rock_single_A rock_single_B rock_single_C fence_wood_straight streetlight'''.split()
CT={5120:'<i1',5121:'<u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d=np.dtype(CT[a['componentType']]);n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or d.itemsize*n
    raw=np.frombuffer(B[v['buffer']],np.uint8);idx=o+np.arange(a['count'])[:,None]*st+np.arange(d.itemsize*n)
    return raw[idx].copy().view(d).reshape(a['count'],n)
def q2m(q): x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
out=bytearray();meta={};tex={}
def put(a):
    while len(out)%4: out.append(0)
    o=len(out);out.extend(a.tobytes());return [o,int(a.size)]
for name in LIST:
    c=sorted(glob.glob(f'{K}/**/{name}.gltf',recursive=True))
    if not c: print('없음',name);continue
    p=c[0];d=os.path.dirname(p);j=json.load(open(p));B=[base64.b64decode(b['uri'].split(',')[1]) if b['uri'].startswith('data:') else open(os.path.join(d,b['uri']),'rb').read() for b in j['buffers']]
    P,N,U,I=[],[],[],[];base=0;tx=None
    def walk(i,M):
        global tx,base
        n=j['nodes'][i];L=np.eye(4)
        if 'matrix' in n: L=np.array(n['matrix']).reshape(4,4).T
        else: L[:3,:3]=q2m(n.get('rotation',[0,0,0,1]))*np.array(n.get('scale',[1,1,1]));L[:3,3]=n.get('translation',[0,0,0])
        M=M@L
        if 'mesh' in n:
            for q in j['meshes'][n['mesh']]['primitives']:
                v=acc(j,B,q['attributes']['POSITION']).astype(float);nn=acc(j,B,q['attributes']['NORMAL']).astype(float);uv=acc(j,B,q['attributes']['TEXCOORD_0']).astype(float)
                P.append(v@M[:3,:3].T+M[:3,3]);w=nn@np.linalg.inv(M[:3,:3]);N.append(w/np.maximum(np.linalg.norm(w,axis=1,keepdims=True),1e-9));U.append(uv);I.append(acc(j,B,q['indices']).ravel().astype(int)+base);base+=len(v)
                m=j['materials'][q['material']];t=j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];tx=os.path.join(d,j['images'][t]['uri'])
        for ch in n.get('children',[]): walk(ch,M)
    for r in j['scenes'][j.get('scene',0)]['nodes']: walk(r,np.eye(4))
    P,N,U,I=map(np.concatenate,(P,N,U,I));key=os.path.basename(tx).split('.')[0];tex[key]=tx
    lo,hi=P.min(0),P.max(0)
    meta[name]=dict(t=key,p=put(P.astype('<f4')),n=put(np.round(N*127).astype('i1')),u=put((np.clip(U,0,1)*65535).round().astype('<u2')),i=put(I.astype('<u2')),lo=[round(float(x),3) for x in lo],hi=[round(float(x),3) for x in hi])
open(R+'/assets/kit.bin','wb').write(out)
for k,p in tex.items(): Image.open(p).convert('RGB').save(f'{R}/tools/src/src-{k}.png');print(k,p.split('/')[-1])
open(R+'/src/kit-meta.js','w').write('// tools/pack.py 가 만든 파일\nexport default '+json.dumps(meta)+'\n');print(len(meta),'종',len(out)//1024,'KB')
