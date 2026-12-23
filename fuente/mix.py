import numpy as np,wave
sr=44100;D=46.9;n=int(D*sr);t=np.arange(n)/sr;L=np.zeros(n);rg=np.random.default_rng(3)
def add(x,at,g):
    i=int(at*sr);x=x[:max(0,n-i)];L[i:i+len(x)]+=x*g
f=lambda m:440*2**((m-69)/12)
ch=[(45,57,60,64,71),(41,57,60,65,69),(48,55,60,64,67),(43,55,59,62,69)];bar=2.4
for b in range(int(D/bar)+1):
    c=ch[b%4];u=np.arange(int((bar+.5)*sr))/sr;e=np.minimum(1,u/.35)*np.minimum(1,(bar+.5-u)/.5)
    for m in c: add(sum(np.sin(2*np.pi*f(m)*k*u*(1+.0006*k))/k**2 for k in(1,2,3))*e,b*bar,.022)
    for q in range(8):
        v=np.arange(int(.5*sr))/sr;m=c[1+[0,2,1,3,2,1,3,2][q]]+12;add(np.sin(2*np.pi*f(m)*v)*np.exp(-v*9)+.3*np.sin(4*np.pi*f(m)*v)*np.exp(-v*16),b*bar+q*bar/8,.045)
    for q in(0,2):
        v=np.arange(int(.35*sr))/sr;add(np.sin(2*np.pi*(48*v+5*(1-np.exp(-v*30))))*np.exp(-v*11),b*bar+q*bar/4,.16)
def lp(x,fc):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/sr);return np.fft.irfft(X/(1+(q/fc)**2),len(x))
for at in(5.0,13.4,17.2,26.8,35.7,40.4):
    v=np.linspace(0,1,int(.7*sr));x=rg.normal(size=len(v));add((x-lp(x,600))*np.sin(np.pi*v)**3,at-.3,.035)
for at in(1.75,2.9,9.45,11.7,20.2,25,25.35,25.7,36,37.5,39,41.9):
    v=np.arange(int(.12*sr))/sr;add(np.sin(2*np.pi*(500*v+1800*v*v))*np.exp(-v*32),at,.16)
v=np.arange(int(2.2*sr))/sr;add(lp(rg.normal(size=len(v)),180)*np.minimum(1,v/.05)*np.exp(-v*1.8),12.42,1.6)
v=np.arange(int(9*sr))/sr;add(lp(rg.normal(size=len(v)),500)*np.sin(np.pi*v/9)*(.6+.4*np.sin(2*np.pi*v/1.5)),26.9,.13)
L*=np.minimum(1,(D-t)/.8);w=wave.open('music.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(L,-1,1)*32767).astype('<i2').tobytes())
