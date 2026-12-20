import json, numpy as np, scipy.io.wavfile as w, scipy.signal as ss
J=json.load(open('words.json')); WD=J['words']; DUR=30.0; SR=48000; N=int(DUR*SR); rng=np.random.default_rng(3)
def T(word,n=1):
    k=0
    for q in WD:
        if ''.join(c for c in q['w'].lower() if c.isalpha() or c=='-')==word:
            k+=1
            if k==n: return q['t']
    raise KeyError(word)
B=.61; T0=3.15; beat=lambda n:T0+n*B
C1,C3,C4,C5,C6,C7=3.15,beat(4),beat(14),beat(24),beat(33),beat(37)
sr,vo=w.read('audio/vo.wav'); vo=vo.astype(np.float32)/32768; vo=np.pad(vo,(0,max(0,N-len(vo))))[:N]
musL=np.zeros(N,np.float32); musR=np.zeros(N,np.float32); sfx=np.zeros(N,np.float32)
def place(buf,x,t,g=1.0):
    i=int(round(t*SR)); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(buf)-i)
    if n>0: buf[i:i+n]+=x[:n]*g
def mplace(x,t,g=1.0,pan=0.0):
    place(musL,x,t,g*(1-pan)*.9); place(musR,x,t+ (0.004 if pan<0 else 0),g*(1+pan)*.9)
mid=lambda m:440*2**((m-69)/12)
tt_=lambda d:np.arange(int(d*SR))/SR
def epiano(f,d,a=.2):
    t=tt_(d); mod=np.sin(2*np.pi*f*t)*2.2*np.exp(-t*4)
    y=np.sin(2*np.pi*f*t+mod)*np.exp(-t*2.2)+.3*np.sin(2*np.pi*2*f*t)*np.exp(-t*5)
    y*=np.minimum(1,t/.004)*np.clip((d-t)/.15,0,1); return (y*a).astype(np.float32)
def pluck(f,d,a=.2):
    t=tt_(d); y=(np.sin(2*np.pi*f*t)+.45*np.sin(4*np.pi*f*t)*np.exp(-t*9)+.2*np.sin(6*np.pi*f*t)*np.exp(-t*14))*np.exp(-t*6)
    return (y*np.minimum(1,t/.003)*a).astype(np.float32)
def pad(f,d,a=.1,att=.4):
    t=tt_(d); y=sum(np.sin(2*np.pi*f*k*t+ph)/(1+i) for i,(k,ph) in enumerate([(1,0),(1.004,1),(.996,2),(2.002,.5),(3.001,1.3)]))
    y*=np.minimum(1,t/att)*np.clip((d-t)/.6,0,1); return (y*a/2).astype(np.float32)
def bass(f,d,a=.25):
    t=tt_(d); y=np.tanh(1.8*np.sin(2*np.pi*f*t))*np.exp(-t*2.5)*np.minimum(1,t/.006); return (y*a).astype(np.float32)
def bell(f,d,a=.1):
    t=tt_(d); y=(np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*6)+.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*10))*np.exp(-t*3)
    return (y*np.minimum(1,t/.002)*a).astype(np.float32)
def kick(a=.8,lo=48):
    t=tt_(.4); f=lo+120*np.exp(-t*35); return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8)*a).astype(np.float32)
def nb(d,lo,hi,dec,a):
    n=int(d*SR); x=rng.standard_normal(n); b,aa=ss.butter(2,[lo/(SR/2),min(hi/(SR/2),.99)],'band'); x=ss.lfilter(b,aa,x)
    return (x/np.abs(x).max()*np.exp(-np.arange(n)/SR*dec)*np.minimum(1,np.arange(n)/SR/.002)*a).astype(np.float32)
def whoosh(d,a,up=True,lo=250,hi=7000):
    n=int(d*SR); x=rng.standard_normal(n); out=np.zeros(n); fc=np.geomspace(lo,hi,n) if up else np.geomspace(hi,lo,n)
    for i in range(0,n,512):
        f=fc[i]; b,aa=ss.butter(2,[max(f*.6,40)/(SR/2),min(f*1.6,20000)/(SR/2)],'band'); out[i:i+512]=ss.lfilter(b,aa,x[i:i+512])
    env=np.sin(np.linspace(0,np.pi,n))**1.5 if up else np.sin(np.linspace(0,np.pi,n))**2
    return (out/np.abs(out).max()*env*a).astype(np.float32)
def sweep(f0,f1,d,a,dec=8):
    t=tt_(d); f=np.geomspace(f0,f1,len(t)); return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*dec)*np.minimum(1,t/.002)*a).astype(np.float32)
def plop(t,a=1.0):
    place(sfx,sweep(300,1300,.09,.35*a,25),t); place(sfx,nb(.25,800,6000,22,.12*a),t+.01); place(sfx,sweep(700,1800,.06,.12*a,40),t+.07)
def thud(t,a=1.0):
    place(sfx,kick(.9*a,38),t); place(sfx,nb(.35,60,400,10,.35*a),t); place(sfx,nb(.4,1000,5000,14,.05*a),t+.01)
def inflate(t,d,a=1.0):
    place(sfx,sweep(90,260,d,.25*a,1.5),t); place(sfx,whoosh(d,.12*a,True,150,1500),t)
def tok(t,m,a=1.0):
    place(sfx,pluck(mid(m),.4,.16*a),t); place(sfx,nb(.03,1500,5000,90,.08*a),t)

# ---------- MUSIC ----------
# intro: dark drone (D minor color) 0..C1
for f,a in [(mid(38),.10),(mid(45),.06),(mid(50),.04),(mid(53),.035)]:
    x=pad(f,C1+.6,a,1.2); mplace(x,0,1,(-.3 if f<mid(45) else .3))
place(musL,whoosh(2.2,.06,True,100,1800),0.9); place(musR,whoosh(2.2,.06,True,120,2000),0.9)
for tb in [0.43,1.25,2.05]: mplace(kick(.35,36),tb,1)   # slow heartbeat
# main: D major I-vi-IV-V, bars of 4 beats from C1
prog=[(50,[62,66,69,74]),(47,[59,62,66,71]),(43,[59,62,67,71]),(45,[61,64,69,73])]
nb_total=int((DUR-T0)/B)+2
for bar in range(nb_total//4+1):
    tb=beat(bar*4)
    if tb>=DUR: break
    root,ch=prog[bar%4]
    if tb>=C7-.01: root,ch=(50,[62,66,69,74,78])
    sec=0 if tb<C3 else 1 if tb<C4 else 2 if tb<C5 else 3 if tb<C6 else 4 if tb<C7 else 5
    pa=[.05,.06,.06,.07,.09,.09][sec]
    for i,m in enumerate(ch): mplace(pad(mid(m),4*B+.5,pa,.35),tb,1,(-.4+.8*i/len(ch)))
    if sec>=1 or True:
        for i,m in enumerate(ch[:4]): mplace(epiano(mid(m),1.6,[.05,.06,.065,.07,.075,.08][sec]),tb+i*.012,1,.2)
    for k in range(4):
        tk=tb+k*B
        if tk>=DUR: break
        if sec>=1 or k in(0,): mplace(bass(mid(root-12),B*.95,[.18,.2,.22,.24,.24,.22][sec]),tk,1)
        if 1<=sec<=4 and k in (0,2): mplace(kick([0,.55,.6,.7,.7,0][sec]),tk,1)
        if 2<=sec<=4 and k in (1,3): mplace(nb(.18,1200,7000,22,[0,0,.12,.15,.15,0][sec]),tk,1,.15)
        arp=ch+[ch[1]+12]
        for e in range(2 if sec<3 else 4):
            te=tk+e*B/(2 if sec<3 else 4)
            if te>=DUR-.2: break
            if sec==5 and tk>C7+B*2: continue
            mplace(pluck(mid(arp[(k*2+e)%len(arp)]+12),.5,[.05,.06,.06,.055,.06,.05][sec]),te,1,(.35 if e%2 else -.35))
        if sec>=3 and sec<=4:
            for e in range(4): mplace(nb(.04,6000,15000,80,.035),tk+e*B/4,1,.4)
# end chord bloom
for m,pn in [(50,-.2),(62,.2),(66,-.3),(69,.3),(74,0),(81,.1)]: mplace(pad(mid(m),DUR-C7+.2,.07,.2),C7,1,pn)
mplace(bell(mid(86),2.5,.07),C7,1,.3); mplace(bell(mid(93),2.2,.04),C7+.05,1,-.3)

# ---------- SFX ----------
tH,tL,tP,tBl=T('heavy'),T('legs'),T('puffy'),T('bloated')
thud(tH-.2+.24,1.0); thud(tL-.18+.24,.85)
inflate(tP-.12,.45,.9); inflate(tBl-.12,.6,1.1); place(sfx,sweep(120,90,.5,.2,4),tBl+.35)
place(sfx,sweep(2400,900,.5,.05,3),2.62)            # drop fall whistle
plop(3.12,1.2); place(sfx,nb(1.4,200,3000,3,.06),3.12)
place(sfx,whoosh(.8,.16,True,120,3000),C1+.02); place(sfx,kick(.5,40),C1+.8)   # box rise + settle
place(sfx,bell(mid(81),1.2,.06),T('sheltree')); place(sfx,bell(mid(88),1.0,.04),T('sheltree')+.06)
for i,c in enumerate('Lymphatic'): place(sfx,nb(.02,2500,9000,150,.035),T('lymphatic')-.1+i*.035)
place(sfx,whoosh(.5,.12,False),C3-.35)
place(sfx,kick(.7,45),T('five')); place(sfx,nb(.3,400,3000,14,.1),T('five'))
for t,m in zip([T('cleavers'),T('red'),T('stillingia'),T('prickly'),T('dandelion')],[74,78,81,83,86]): tok(t,m)
place(sfx,whoosh(.5,.14,True,200,5000),C4-.6)
place(sfx,sweep(2400,900,.42,.05,3),C4-.42); plop(C4,1.0)
for i in range(9): place(sfx,nb(.015,3000,9000,250,.06),T('fifteen')-.12+i*.045)
place(sfx,pluck(mid(86),.4,.1),T('twenty')); place(sfx,nb(.05,1500,6000,50,.08),T('twenty'))
plop(T('drops')+.05,.5)
place(sfx,whoosh(.35,.08,True,500,6000),T('twice')-.15); place(sfx,bell(mid(90),.6,.05),T('twice')+.2)
place(sfx,whoosh(.45,.12,True,300,6000),14.5)       # card flip
for t in [T('vegan'),T('alcohol-free'),T('pleasant')]:
    place(sfx,kick(.45,60),t-.15+.22); place(sfx,nb(.06,800,4000,40,.08),t-.15+.22); place(sfx,pluck(mid(81),.3,.06),t-.15+.22)
place(sfx,whoosh(.7,.24,True,200,9000),C5-.38)      # whip pan
for i,t in enumerate([T('less',1),T('less',2),T('less',3)]):
    place(sfx,whoosh(.4,.08,True,400,6000),t-.2); place(sfx,bell(mid(88+i*2),.7,.05),t+.05)
place(sfx,whoosh(.9,.12,True,300,8000),C6-.5); place(sfx,nb(1.5,4000,14000,2.5,.025),C6)
for i in range(16): place(sfx,bell(mid(93+(i%5)*2),.3,.016),T('lymphatic',2)-.1+i*.05)
place(sfx,bell(mid(93),1.2,.05),T('naturally'))
place(sfx,whoosh(.5,.14,True,200,5000),C7-.3); place(sfx,kick(.5,42),C7); place(sfx,nb(2.0,100,1200,2,.06),C7)
place(sfx,bell(mid(86),1.5,.07),T('sheltree',2)); place(sfx,bell(mid(93),1.3,.04),T('sheltree',2)+.08)
for i in range(10): place(sfx,bell(mid(98+(i%4)*2),.4,.012),T('feel',2)+i*.06)

# ---------- MIX ----------
ir=rng.standard_normal(int(1.6*SR))*np.exp(-np.arange(int(1.6*SR))/SR*3.2); ir/=np.abs(ir).sum()/5
ir2=rng.standard_normal(int(1.6*SR))*np.exp(-np.arange(int(1.6*SR))/SR*3.2); ir2/=np.abs(ir2).sum()/5
mL=musL+.35*ss.fftconvolve(musL,ir)[:N]; mR=musR+.35*ss.fftconvolve(musR,ir2)[:N]
sx=sfx+.18*ss.fftconvolve(sfx,ir)[:N]; sxR=sfx+.18*ss.fftconvolve(sfx,ir2)[:N]
# voice: light EQ (presence + low cut) and compression
b,a=ss.butter(2,90/(SR/2),'high'); v=ss.lfilter(b,a,vo)
b,a=ss.butter(2,[2500/(SR/2),6000/(SR/2)],'band'); v=v+.25*ss.lfilter(b,a,v)
env=np.abs(v); b,a=ss.butter(1,10/(SR/2)); env=ss.lfilter(b,a,env); g=1/np.maximum(1,(env/.12)**.4); v=v*g; v/=np.abs(v).max()
vr=.06*ss.fftconvolve(v,ir[:int(.5*SR)]*np.exp(-np.arange(int(.5*SR))/SR*8))[:N]
duck=np.clip(ss.lfilter(*ss.butter(1,6/(SR/2)),np.abs(vo))/.08,0,1)
mL*=1-.55*duck; mR*=1-.55*duck
L=v*.78+vr+mL*.85+sx*.75; R=v*.78+vr+mR*.85+sxR*.75
fi=int(.02*SR); L[:fi]*=np.linspace(0,1,fi); R[:fi]*=np.linspace(0,1,fi)
fo=int(1.0*SR); L[-fo:]*=np.linspace(1,0,fo)**1.6; R[-fo:]*=np.linspace(1,0,fo)**1.6
st=np.stack([L,R],1); st=np.tanh(st*1.15)/np.tanh(1.15); st/=np.abs(st).max()/.94
w.write('audio/mix.wav',SR,(st*32767).astype(np.int16))
w.write('audio/music_only.wav',SR,(np.stack([mL,mR],1)/max(1e-6,np.abs(np.stack([mL,mR])).max())*.9*32767).astype(np.int16))
print('ok peak', np.abs(st).max(), 'rms db', 20*np.log10(np.sqrt((st**2).mean())))
