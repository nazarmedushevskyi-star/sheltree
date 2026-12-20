import json, numpy as np, scipy.io.wavfile as w
SR=48000; sr,x=w.read('audio/vo_raw.wav'); x=x.astype(np.float32)/32768
W=json.load(open('audio/vo_raw.json'))
txt=open('audio/script.txt').read().split()   # display words with punctuation
assert len(txt)==len(W),(len(txt),len(W))
counts=[2,4,5,3,4,4,7,3,6,6,2,8,5,2,4]          # caption groups
assert sum(counts)==len(W)
gid=[];[gid.extend([i]*c) for i,c in enumerate(counts)]
starts=np.cumsum([0]+counts)[:-1]
OFF=.30; extra={int(starts[2]):.25, int(starts[9]):.25, int(starts[12]):.20}
# cut points: split raw audio at midpoint of silence before word k
out=np.zeros(int(31*SR),np.float32); words=[]; shift=OFF; prev=0.0
bounds=sorted(extra)+[len(W)]
seg_start_w=0
for b in bounds:
    a_t=0 if seg_start_w==0 else (W[seg_start_w-1]['t']+W[seg_start_w-1]['d']+W[seg_start_w]['t'])/2
    b_t=len(x)/SR if b==len(W) else (W[b-1]['t']+W[b-1]['d']+W[b]['t'])/2
    seg=x[int(a_t*SR):int(b_t*SR)].copy(); f=int(.015*SR); seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    i=int((a_t+shift)*SR); out[i:i+len(seg)]+=seg
    for k in range(seg_start_w,b): words.append({'w':txt[k],'t':round(W[k]['t']+shift,3),'d':W[k]['d'],'g':gid[k]})
    if b in extra: shift+=extra[b]
    seg_start_w=b
end=words[-1]['t']+words[-1]['d']; DUR=30.0
out=out[:int(DUR*SR)]; out/=np.abs(out).max(); out*=.9
w.write('audio/vo.wav',SR,(out*32767).astype(np.int16))
json.dump({'dur':DUR,'words':words},open('words.json','w'),indent=0)
print('speech end',round(end,2)); print(' '.join(f"{q['t']:.2f}:{q['w']}" for q in words))
