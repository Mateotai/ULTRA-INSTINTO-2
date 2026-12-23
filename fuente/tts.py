import wave,json,sys,numpy as np
from piper import PiperVoice
from piper.config import SynthesisConfig
L=[("hook","¿Y si construyéramos una torre de dos kilómetros?"),
("hook","Más del doble que el edificio más alto del mundo."),
("peso","Primer problema: su propio peso."),
("peso","Un pilar recto de esa altura cargaría en su base cuarenta y siete megapascales."),
("peso","El hormigón corriente aguanta unos treinta."),
("cono","La solución es una base enorme, que se estrecha al subir, como una montaña."),
("asc","Segundo problema: el ascensor."),
("asc","A partir de unos quinientos metros, el cable de acero pesa demasiado."),
("asc","Tendrías que hacer transbordo, como en el metro. Tres cambios hasta arriba."),
("viento","Tercero: el viento."),
("viento","Al rodear la torre forma remolinos, a un lado y al otro, y la hace oscilar."),
("viento","Por eso gira y cambia de forma: para desordenarlos."),
("cima","¿Y vivir arriba?"),
("cima","Haría trece grados menos que en la calle, con un veinte por ciento menos de presión."),
("sol","Y el sol se pondría unos seis minutos más tarde."),
("sol","Abajo ya es de noche. Arriba, todavía es de día.")]
name=sys.argv[1]; v=PiperVoice.load(name+".onnx"); sr=v.config.sample_rate
out=[np.zeros(int(.15*sr))];t=.15;meta=[];prev=None
for s,x in L:
    if prev and prev!=s: out.append(np.zeros(int(.28*sr)));t+=.28
    a=np.concatenate([c.audio_float_array for c in v.synthesize(x,SynthesisConfig(length_scale=.92))])
    i=np.where(abs(a)>.01)[0];a=a[max(0,i[0]-400):i[-1]+1200]
    meta.append(dict(scene=s,text=x,start=t,end=t+len(a)/sr));out+= [a,np.zeros(int(.14*sr))];t+=len(a)/sr+.14;prev=s
out.append(np.zeros(int(.7*sr)));a=np.concatenate(out);a=a/abs(a).max()*.9
w=wave.open(name+".wav","wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((a*32767).astype('<i2').tobytes())
from faster_whisper import WhisperModel
import subprocess
pcm=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",name+".wav","-ar","16000","-ac","1","-f","f32le","-"],capture_output=True,check=True).stdout,dtype=np.float32)
m=WhisperModel("small",device="cpu",compute_type="int8",cpu_threads=2)
segs,_=m.transcribe(pcm,language="es",word_timestamps=True)
W=[dict(w=w.word.strip(),s=w.start,e=w.end) for g in segs for w in g.words]
json.dump(dict(dur=len(a)/sr,lines=meta,words=W),open(name+".json","w"),ensure_ascii=False)
print(name,len(a)/sr," ".join(w["w"] for w in W)); 
for x in meta: print("%.2f %.2f %s"%(x["start"],x["end"],x["text"]))
