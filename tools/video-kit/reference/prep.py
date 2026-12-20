from PIL import Image, ImageDraw, ImageFilter, ImageOps
import numpy as np
A='assets/'
def face(i,box,out):
    Image.open(f'{A}pdf{i}_0.jpeg').convert('RGB').crop(box).resize((360,1060),Image.LANCZOS).save(A+out,quality=93)
face(5,(310,127,658,1148),'f_front.jpg')
face(7,(300,142,630,1142),'f_side1.jpg')
face(8,(379,270,621,1008),'f_side2.jpg')
# herb medallions
src=Image.open(A+'pdf4_0.jpeg').convert('RGB')
for n,(cx,cy) in dict(cleavers=(160,320),dandelion=(157,500),redclover=(157,695),stillingia=(160,890),pricklyash=(160,1076)).items():
    r=92; im=src.crop((cx-r,cy-r,cx+r,cy+r)).resize((368,368),Image.LANCZOS)
    m=Image.new('L',(368,368),0); ImageDraw.Draw(m).ellipse((6,6,362,362),fill=255); m=m.filter(ImageFilter.GaussianBlur(2))
    im.putalpha(m); im.save(f'{A}h_{n}.png')
# hero cutout (white bg flood)
h=Image.open(A+'pdf0_0.jpeg').convert('RGB'); a=np.asarray(h).astype(int)
yy=np.arange(a.shape[0])[:,None]; white=(a.min(2)>238)|((yy>1170)&(a.min(2)>170)&(a.max(2)-a.min(2)<14))
from scipy import ndimage
lab,_=ndimage.label(white); edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
bg=np.isin(lab,list(edge))
alpha=(~bg).astype(np.float32)
alpha=ndimage.gaussian_filter(alpha,1.0)
out=np.dstack([a,(alpha*255)]).astype(np.uint8)
Image.fromarray(out,'RGBA').save(A+'hero.png')
print('done')
