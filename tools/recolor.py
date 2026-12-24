"""팔레트 색을 우리 집 분위기로 바꾼다. 한 칸은 128x256, 위에서 아래로 그라데이션."""
import os,sys
import numpy as np
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],float)
def paint(src,out,sw,size=256):
    a=np.array(Image.open(src).convert('RGB')).astype(float)
    for (c,r),(t,b) in sw.items():
        k=np.linspace(0,1,256)[:,None,None];a[r*256:r*256+256,c*128:c*128+128]=h(t)*(1-k)+h(b)*k
    Image.fromarray(a.clip(0,255).astype('uint8')).resize((size,size),Image.BOX).save(f'{R}/assets/{out}.png')
A=R+'/tools/src/src-'
wood=('D99A66','A8683C');dark=('B5764A','8A5230')
paint(A+'furniturebits_texture.png','tex-furniture',{(0,0):dark,(1,0):dark,(2,0):wood,(3,0):wood,(4,0):dark,(5,0):('F6D3A0','E3B073'),(0,1):('FFC9A8','EE8F72'),(1,1):('FFC9A8','EE8F72'),(2,1):('A9DCC9','6FB59C'),(3,1):('A9DCC9','6FB59C')})
paint(A+'restaurantbits_texture.png','tex-kitchen',{(4,1):('FFFAF0','FFF2E0'),(2,1):('C6E6CC','9CCBAA'),(3,1):('FFF6E2','F6DFBC'),(5,0):('E0A36C','B8743F'),(3,0):('E9EDF0','B9C4CC')})
paint(A+'hexagons_medieval.png','tex-nature',{})
paint(A+'citybits_texture.png','tex-city',{})

