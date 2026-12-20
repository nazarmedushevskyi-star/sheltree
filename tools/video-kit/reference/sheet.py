import sys,glob
from PIL import Image, ImageDraw
fs=sorted(glob.glob(sys.argv[1]+'/t*.jpg')); cols=int(sys.argv[3]) if len(sys.argv)>3 else 4; w=480;h=270
s=Image.new('RGB',(cols*w,((len(fs)+cols-1)//cols)*h),'black'); d=ImageDraw.Draw(s)
for i,f in enumerate(fs):
    im=Image.open(f).resize((w,h)); s.paste(im,((i%cols)*w,(i//cols)*h)); d.text(((i%cols)*w+6,(i//cols)*h+4),f.split('/')[-1],fill='red')
s.save(sys.argv[2])
