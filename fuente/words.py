import json,re,difflib,unicodedata
d=json.load(open("es_ES-davefx-medium.json"))
n=lambda s:re.sub(r'\W','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
A=[]
for i,l in enumerate(d["lines"]):
    ws=l["text"].split();tot=sum(len(n(w))+1.5+(3 if w[-1] in ",.:" else 0) for w in ws);c=0
    for w in ws:
        k=len(n(w))+1.5+(3 if w[-1] in ",.:" else 0)
        A.append(dict(w=w.strip("¿?.,:"),s=l["start"]+(l["end"]-l["start"])*c/tot,li=i));c+=k
sm=difflib.SequenceMatcher(None,[n(a["w"]) for a in A],[n(w["w"]) for w in d["words"]],False)
for b in sm.get_matching_blocks():
    for k in range(b.size): A[b.a+k]["m"]=d["words"][b.b+k]["s"]
L=d["lines"]
for i,a in enumerate(A):
    if "m" in a and L[a["li"]]["start"]-.2<=a["m"]<=L[a["li"]]["end"] and abs(a["m"]-a["s"])<.6:a["s"]=a["m"]
    a["s"]=max(a["s"],L[a["li"]]["start"]-.05)
for i in range(1,len(A)):A[i]["s"]=max(A[i]["s"],A[i-1]["s"]+.09)
for i,a in enumerate(A):
    e=L[a["li"]]["end"]+.1;a["e"]=min(A[i+1]["s"],e) if i+1<len(A) else e
json.dump(dict(dur=d["dur"],words=[dict(w=a["w"],s=round(a["s"],3),e=round(a["e"],3)) for a in A]),open("words.json","w"),ensure_ascii=False)
print(" ".join("%s@%.2f"%(a["w"],a["s"]) for a in A))
