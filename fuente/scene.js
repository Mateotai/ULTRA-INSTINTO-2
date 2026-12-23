import * as THREE from 'three';
const W=1080,H=1920,V=THREE.Vector3;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), S=(a,b,t)=>{t=cl((t-a)/(b-a));return t*t*(3-2*t)}, mix=(a,b,t)=>a+(b-a)*t;
const pop=(a,t)=>{let x=cl((t-a)/.35);return x<=0?0:1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)};
let seed=7;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const U={uSun:{value:0},uShadow:{value:-999},uHaze:{value:new THREE.Color('#dfe6e4')}};
const VS=`attribute vec3 color;attribute vec2 aUv;attribute vec2 aSize;attribute float aWin;attribute float aTw;
uniform float uSway,uGrow,uTwist;varying vec3 vC,vN,vP;varying vec2 vU,vS;varying float vW;
void main(){vec3 p=position,n=normal;float a=aTw*uTwist,c=cos(a),s=sin(a);p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;
float y0=p.y;p.y=min(p.y,uGrow);vU=aUv;if(abs(n.y)<.5)vU.y-=y0-p.y;vS=aSize;
vec4 w=modelMatrix*vec4(p,1.);w.z+=uSway*pow(max(w.y,0.)/200.,2.);vC=color;vN=normalize(mat3(modelMatrix)*n);vP=w.xyz;vW=aWin;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`uniform float uSun,uShadow,uAlpha,uStress,uGlow;uniform vec3 uHaze;varying vec3 vC,vN,vP;varying vec2 vU,vS;varying float vW;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 n=normalize(vN);float d=distance(vP,cameraPosition);
float sh=.74+.26*clamp(dot(n,normalize(vec3(.75,.35,.55)))*1.6,-.35,1.)+max(n.y,0.)*.1;
vec3 c=vC;if(uStress>0.){float k=clamp((200.-vP.y)/200.*47./30.,0.,1.6);vec3 q=k<1.?mix(vec3(.75,.84,.88),vec3(1.,.8,.35),k*k):mix(vec3(1.,.5,.25),vec3(.88,.14,.12),clamp((k-1.)*2.5,0.,1.));c=mix(c,q,uStress);}
float lit=0.;
if(vW>0.&&abs(n.y)<.5){float per=vW;vec2 g=vec2(vU.x/(per*.9),vU.y/per);float f=max(fwidth(g.x),fwidth(g.y));float fade=1.-smoothstep(.25,.7,f);
 float st=smoothstep(.38,.44,fract(g.y))*(1.-smoothstep(.86,.92,fract(g.y)));c=mix(c,mix(c*.8,mix(c*.42,vec3(.18,.27,.38),.5),st),mix(.35,1.,fade)*.75);
 float r=h(floor(g)+floor(vP.xz*.02));float win=step(.12,fract(g.x))*step(fract(g.x),.88)*st;lit=mix(.16,step(.55,r)*win,fade);}
vec2 e=min(vU,vS-vU)/max(fwidth(vU),vec2(1e-5));float ed=1.-smoothstep(1.,2.3,min(e.x,e.y));if(vS.x<=0.)ed=0.;ed*=1.-smoothstep(300.,650.,d);
c*=sh;c=mix(c,vec3(.10,.13,.2),ed*.85);
vec3 gold=c*vec3(1.22,.93,.6)+vec3(.1,.04,0.);c=mix(c,gold,uSun);
float ng=uSun*(1.-smoothstep(uShadow-3.,uShadow+3.,vP.y));
vec3 nn=c*vec3(.2,.24,.46)+vec3(.012,.02,.06)+lit*vec3(1.,.74,.32)*.95;c=mix(c,nn,ng);
c+=uGlow*vec3(.4,.28,.05);
float fg=smoothstep(280.,1500.,d);c=mix(c,mix(uHaze,uHaze*vec3(.3,.3,.5),ng*.75),fg*.92);
float a=mix(uAlpha,max(uAlpha,.75),ed);gl_FragColor=vec4(c,a);}`;
const mat=(o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide,transparent:!!o.tr,uniforms:{...U,uAlpha:{value:1},uStress:{value:0},uGlow:{value:o.glow||0},uSway:{value:0},uGrow:{value:9999},uTwist:{value:1}}});
class B{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.s=[];this.w=[];this.t=[]}
 quad(q,n,col,w,h,win,tw){for(const i of[0,1,2,0,2,3]){this.p.push(...q[i]);this.n.push(...n);this.c.push(col.r,col.g,col.b);this.u.push([0,w,w,0][i],[0,0,h,h][i]);this.s.push(w,h);this.w.push(win);this.t.push(tw)}}
 prism(cx,cz,y0,y1,r0,r1,k,rot,col,win=0,tw=0,sx=1,sz=1,cap){const P=(r,y,i)=>{const a=rot+i*2*Math.PI/k;return[cx+Math.cos(a)*r*sx,y,cz+Math.sin(a)*r*sz]};
  for(let i=0;i<k;i++){const a=P(r0,y0,i),b=P(r0,y0,i+1),c=P(r1,y1,i+1),d=P(r1,y1,i);const m=rot+(i+.5)*2*Math.PI/k;const n=[Math.cos(m)/sx,0,Math.sin(m)/sz],l=Math.hypot(...n);
   this.quad([a,b,c,d],n.map(v=>v/l),col,Math.hypot(b[0]-a[0],b[2]-a[2]),y1-y0,win,tw);
   for(const v of[[cx,y1,cz],d,c]){this.p.push(...v);this.n.push(0,1,0);const q=cap||col;this.c.push(q.r,q.g,q.b);const ed=v[0]===cx&&v[2]===cz;this.u.push(5,ed?5:0);this.s.push(10,10);this.w.push(0);this.t.push(tw)}}}
 box(x,z,y0,y1,w,d,col,win=0,cap){this.prism(x,z,y0,y1,Math.SQRT1_2,Math.SQRT1_2,4,Math.PI/4,col,win,0,w,d,cap)}
 mesh(m){const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('aUv',this.u,2);f('aSize',this.s,2);f('aWin',this.w,1);f('aTw',this.t,1);const o=new THREE.Mesh(g,m);o.frustumCulled=false;return o}}
// colores en sRGB directo
THREE.ColorManagement.enabled=false;
const C=s=>new THREE.Color(s);
const gl=document.createElement('canvas');const ren=new THREE.WebGLRenderer({canvas:gl,antialias:true,preserveDrawingBuffer:true});
ren.outputColorSpace=THREE.LinearSRGBColorSpace;ren.setPixelRatio(1);ren.setSize(W,H,false);
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,W/H,.3,6000);
// cielo
const sky=new THREE.Mesh(new THREE.SphereGeometry(5000,32,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 q;void main(){q=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform float uSun;uniform vec3 uHaze;varying vec3 q;void main(){float y=clamp(q.y*1.9,0.,1.);vec3 d=mix(uHaze,vec3(.38,.65,.9),pow(y,.6));vec3 s=mix(vec3(1.,.66,.34),vec3(.36,.33,.58),pow(y,.65));gl_FragColor=vec4(mix(d,s,uSun),1.);}`}));sky.renderOrder=-1;sc.add(sky);
// suelo y ciudad
const city=new B();
city.quad([[-4000,0,-4000],[4000,0,-4000],[4000,0,4000],[-4000,0,4000]],[0,1,0],C('#dcc28e'),0,0,0,0);
{const pal=['#f3c6c0','#bfe0d3','#f6dfa6','#c9c7ea','#b9d8ee','#f1b99a','#d4e6b4','#e8e2d6','#a9c4d8'];
const st=C('#8d95a3');city.prism(0,0,0,.05,458,458,48,0,st);
for(let i=-46;i<=46;i++)for(let j=-46;j<=46;j++){const x=i*10+5,z=j*10+5,r=Math.hypot(x,z);if(r>450)continue;
 if(r<43){if(Math.max(Math.abs(x),Math.abs(z))<42)city.box(x,z,.06,.3,8.6,8.6,C((i+j)&1?'#a9cf8c':'#e6dcc0'));continue}
 const v=R();if(v<.07){city.box(x,z,.06,.4,8.6,8.6,C('#97c47d'));continue}
 const near=cl(1-(r-40)/200);let h=3+R()*7+near*R()*R()*20;const w=5+R()*2.8,d=5+R()*2.8,c=C(pal[R()*pal.length|0]);
 const cap=c.clone().lerp(C('#fff'),.35);city.box(x,z,.06,h,w,d,c.clone().multiplyScalar(.93),1.1,cap);
 if(R()<.5)city.box(x+(R()-.5)*2,z+(R()-.5)*2,h,h+.9,1.6,1.4,C('#cfd4da'));
 if(near>.2&&R()<.35)city.box(x,z,h,h*1.25+1,w*.6,d*.6,c.clone().multiplyScalar(.88),1.1,cap)}}
sc.add(city.mesh(mat()));
// torre de referencia 828 m
const ref=new B();{const c=C('#c5b9a4');let y=0;const hs=[14,28,40,51,60,68];hs.forEach((h,i)=>{const r=7.6-i*1.15;ref.prism(-40,34,y,h,r,r,6,.2,c.clone().multiplyScalar(.9+.03*(i%2)),1.3,0,1,1,C('#e6dcc9'));y=h});ref.prism(-40,34,68,82.8,.8,.1,6,0,C('#aaa08e'))}
const refM=ref.mesh(mat());sc.add(refM);
// torre 2 km (20 pisos girados)
const N=20,rad=y=>5.5+25*Math.pow(1-y/200,1.55),tower=new B();
for(let i=0;i<N;i++){const y=i*10,r=rad(y+1),c=C(i%2?'#7fa9c9':'#93bbd6');tower.prism(0,0,y,y+9.3,r,r*.985,4,Math.PI/4+.35,c,1.6,i*.115,1,1,C('#dfeaf0'));tower.prism(0,0,y+9.3,y+10,r*.94,r*.94,4,Math.PI/4+.35,C('#f1efe6'),0,i*.115)}
const tM=mat({tr:true}),tw=tower.mesh(tM);tw.renderOrder=5;sc.add(tw);
// pilar recto
const col=new B();for(let i=0;i<20;i++)col.prism(0,0,i*10,i*10+10,11,11,4,Math.PI/4+.35,C('#c9ced2'));const cM=mat(),colM=col.mesh(cM);sc.add(colM);
const chunks=[];for(let i=0;i<20;i++)for(let k=0;k<4;k++){const b=new B();b.box(0,0,-4.8,4.8,7.4,7.4,C(i<7?'#d8493a':i<12?'#e5a45a':'#c9ced2'));const m=b.mesh(mat());sc.add(m);const a=k*Math.PI/2+.35+Math.PI/4;chunks.push({m,x:Math.cos(a)*5.4,z:Math.sin(a)*5.4,y:i*10+5,vx:(R()-.5)*16+Math.cos(a)*(i<8?20:7),vz:(R()-.5)*16+Math.sin(a)*(i<8?20:7),rx:(R()-.5)*3,rz:(R()-.5)*3,d:Math.abs(i-4)*.035})}
// nubes
const blob=(k=1)=>{const g=new THREE.IcosahedronGeometry(1,2).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=Math.sin(x*12.9+y*7.2+z*5.1+k)*.09+1;p.setXYZ(i,x*h,y*h,z*h)}g.computeVertexNormals();const n=p.count,f=(a,v,s)=>g.setAttribute(a,new THREE.BufferAttribute(new Float32Array(n*s).fill(v),s));f('color',.97,3);f('aUv',0,2);f('aSize',0,2);f('aWin',0,1);f('aTw',0,1);return g};
const bg=[blob(1),blob(2),blob(4)],clM=mat(),clouds=[];
for(let i=0;i<64;i++){const g=new THREE.Group(),a=R()*6.283,r=75+Math.sqrt(R())*520,s=5+R()*7;for(let k=0;k<5;k++){const m=new THREE.Mesh(bg[k%3],clM);m.position.set((k-2)*s*.95,R()*s*.25,(R()-.5)*s);const q=s*(1.15-Math.abs(k-2)*.27);m.scale.set(q*1.2,q*.5,q*.9);g.add(m)}g.position.set(Math.cos(a)*r,118+R()*58,Math.sin(a)*r);g.userData.x=g.position.x;sc.add(g);clouds.push(g)}
const dust=[];for(let i=0;i<34;i++){const m=new THREE.Mesh(bg[i%3],mat());const a=R()*6.283;m.userData={a,v:.5+R()*.7,s:5+R()*9};sc.add(m);dust.push(m)}
// ascensores
const lift=new THREE.Group();sc.add(lift);const solid=(b,g=0)=>{const m=b.mesh(mat({glow:g}));lift.add(m);return m};
const X=[-3,-1,1,3],shafts=X.map((x,i)=>{const b=new B();b.box(x*1.0,0,i*50,i*50+50,.35,.35,C('#4b5a6b'));return solid(b)});
const lob=[50,100,150].map(y=>{const b=new B(),r=rad(y)+2.4;b.prism(0,0,-.9,.9,r,r,4,Math.PI/4+.35+y/10*.115,C('#ffc22e'));const m=solid(b,.25);m.position.y=y;return m});
const cb=new B();cb.box(0,0,-2.6,2.6,3.2,3.2,C('#ff7a1a'),0,C('#ffb169'));const car=solid(cb,.35);
const kb=new B();kb.box(0,0,0,1,1,1,C('#e03527'));const cable=solid(kb,.15);
// viento
const wind=new THREE.Group();sc.add(wind);const wm=o=>new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
const spiral=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(40)].map((_,i)=>{const a=i/39*4.4*Math.PI,r=.08+i/39*.95;return new V(Math.cos(a)*r,0,Math.sin(a)*r)})),110,.085,6);
const vort=[];for(let L=0;L<5;L++)for(let k=0;k<9;k++){const m=new THREE.Mesh(spiral,wm(0));wind.add(m);vort.push({m,L,k})}
const streams=[];for(let L=0;L<5;L++)for(const s of[-1,1])for(let q=0;q<2;q++){const y=34+L*36,r=rad(y)+2+q*5;const pts=[];for(let i=0;i<=30;i++){const x=-190+i*7;const z=s*(q*7+2+(r-2)*Math.exp(-Math.pow(Math.min(x+2,0)/28,2)));pts.push(new V(x,y,z))}
 const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,.42,5);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},o:{value:1}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float t,o;varying vec2 u;void main(){float f=fract(u.x*1.5-t);gl_FragColor=vec4(1.,1.,1.,smoothstep(.35,.95,f)*o*smoothstep(0.,.15,u.x)*smoothstep(1.,.85,u.x));}`});const me=new THREE.Mesh(g,m);wind.add(me);streams.push({m,ph:R()})}
wind.traverse(o=>o.renderOrder=10);
// cima
const top=new THREE.Group();sc.add(top);const AT=Math.PI/4+.35+19*.115,ppl=[];{const b=new B();b.prism(0,0,200,200.12,5.7,5.7,4,AT,C('#e9dfc6'));
 const cor=i=>new V(Math.cos(AT+i*Math.PI/2)*5.6,200,Math.sin(AT+i*Math.PI/2)*5.6);for(let i=0;i<4;i++){const a=cor(i),d=cor(i+1);for(let k=0;k<26;k++){const p=a.clone().lerp(d,k/26);b.box(p.x,p.z,200.1,200.62,.05,.05,C('#5b6b7c'))}
  const m=a.clone().add(d).multiplyScalar(.5),r=new B();r.box(0,0,0,.07,a.distanceTo(d),.09,C('#ffc22e'));const o=r.mesh(mat());o.position.set(m.x,200.62,m.z);o.rotation.y=-Math.atan2(d.z-a.z,d.x-a.x);top.add(o)}
 top.add(b.mesh(mat()));
 const cs=['#e4572e','#2e86ab','#f2b134','#6a4c93','#3a9d6e','#d1495b','#457b9d'];const skin=['#f0c39e','#a86f4a','#d9a27a','#7a4d33'];
 for(let i=0;i<9;i++){const b=new B(),c=C(cs[i%7]);b.box(-.07,0,0,.3,.1,.12,C('#2d3748'));b.box(.07,0,0,.3,.1,.12,C('#2d3748'));b.prism(0,0,.27,.68,.2,.13,8,0,c);b.prism(0,0,.66,.74,.15,.15,8,0,C(cs[(i+3)%7]));b.box(-.2,0,.34,.62,.08,.1,c);b.box(.2,0,.34,.62,.08,.1,c);b.prism(0,0,.96,1.06,.17,.08,8,0,C(cs[(i+2)%7]));const g=new THREE.Group();g.add(b.mesh(mat()));
  const hg=bg[0].clone(),hc=C(skin[i%4]),ca=hg.attributes.color;for(let k=0;k<ca.count;k++)ca.setXYZ(k,hc.r,hc.g,hc.b);const h=new THREE.Mesh(hg,mat());h.scale.setScalar(.155);h.position.y=.88;g.add(h);
  const u=[-2.3,-1.5,-.85,-.2,.45,1.1,1.9,-.55,.75][i],w=i<7?3.0+R()*.4:2.1;const a=AT+Math.PI/4;g.position.set(Math.cos(a)*w-Math.sin(a)*u,200.12,Math.sin(a)*w+Math.cos(a)*u);g.rotation.y=R()*6;g.scale.setScalar(.95+R()*.15);g.userData={x:g.position.x,p:R()*9};top.add(g);ppl.push(g)}}
// overlay
const out=document.createElement('canvas');out.width=W;out.height=H;document.body.appendChild(out);const g=out.getContext('2d');
function rr(x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
function label(txt,wp,k,{dx=0,dy=0,col='#ffcf4a',size=60,line=true}={}){if(k<=0)return;const p=wp.clone().project(cam),x=(p.x*.5+.5)*W,y=(.5-p.y*.5)*H;g.font=`800 ${size}px M`;const w=g.measureText(txt).width+size*.9,h=size*1.6;let cx=cl(x+dx,w/2+30,W-w/2-30),cy=y+dy;
 if(line&&(dx||dy)){g.globalAlpha=cl(k);g.strokeStyle=col;g.lineWidth=5;g.beginPath();g.moveTo(x,y);g.lineTo(cx,cy);g.stroke();g.fillStyle=col;g.beginPath();g.arc(x,y,10,0,7);g.fill();g.globalAlpha=1}
 g.save();g.translate(cx,cy);g.scale(k,k);g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=24;g.shadowOffsetY=6;g.fillStyle='rgba(24,28,36,.9)';rr(-w/2,-h/2,w,h,size*.4);g.fill();g.shadowColor='transparent';g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,0,size*.05);g.restore()}
const P=(p,l)=>{cam.position.set(...p);cam.up.set(0,1,0);cam.lookAt(...l)};
const lp=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
let words=[];
window.draw=t=>{
 U.uSun.value=0;U.uShadow.value=-999;U.uHaze.value.set('#dfe6e4');tM.uniforms.uAlpha.value=1;tM.uniforms.uSway.value=0;tM.uniforms.uTwist.value=1;tM.uniforms.uGrow.value=9999;tM.depthWrite=true;cM.uniforms.uStress.value=0;
 tw.visible=true;refM.visible=false;colM.visible=false;lift.visible=wind.visible=top.visible=false;chunks.forEach(c=>c.m.visible=false);dust.forEach(c=>c.visible=false);
 clouds.forEach((c,i)=>{c.position.x=c.userData.x+t*(.5+i%3*.3);c.visible=true});
 const L=[];
 if(t<5.1){refM.visible=true;tM.uniforms.uGrow.value=200*S(-.35,2.1,t)+.01;const k=S(0,2.7,t),a=mix(.95,.42,k)-.03*(t-2);const r=mix(190,372,k);P([Math.sin(a)*r,mix(26,118,k),Math.cos(a)*r],[mix(0,-6,k),mix(38,92,k),0]);
  L.push(['2.000 m',new V(0,200,0),pop(1.75,t),{dx:210,dy:-20,size:70}],['828 m',new V(-40,82.8,34),pop(2.9,t),{dy:-110,dx:-30}])}
 else if(t<13.52){tw.visible=false;const c=t<12.45;colM.visible=c;cM.uniforms.uGrow.value=200*S(5.1,6.5,t)+.01;cM.uniforms.uStress.value=S(7.4,9.4,t);const k=S(5.1,8.5,t),z=S(8.7,10.6,t),q=S(11.9,13,t);const a=.55-(t-5)*.035;let r=mix(mix(250,370,k),255,z);r=mix(r,360,q);const sh=t>12.3?Math.sin(t*70)*2.2*(1-S(12.3,13.5,t)):0;
  P([Math.sin(a)*r+sh,mix(mix(40,120,k),72,z)+sh,Math.cos(a)*r],[0,mix(mix(60,92,k),56,z)+q*22,0]);
  if(t<12.35)L.push(['47 MPa',new V(5,3,9),pop(9.45,t),{dx:270,dy:-70,col:'#ff6b57',size:74}],['Límite: 30 MPa',new V(5,72.6,9),pop(11.7,t),{dx:230,dy:-130,size:56}]);
  if(!c)chunks.forEach(o=>{const s=Math.max(0,t-12.45-o.d*.5);o.m.visible=true;o.m.position.set(o.x+o.vx*s*1.3,Math.max(4,o.y-130*s*s-(o.y>70?25*s:0)),o.z+o.vz*s*1.3);o.m.rotation.set(o.rx*s*1.6,0,o.rz*s*1.6)});
  if(t>12.4)dust.forEach(m=>{const s=t-12.4,u=m.userData,rr=8+u.v*62*Math.sqrt(s);m.visible=true;m.position.set(Math.cos(u.a)*rr,3+s*7,Math.sin(u.a)*rr);m.scale.setScalar(u.s*Math.min(1.5,s*2.6))})}
 else if(t<17.3){tM.uniforms.uGrow.value=200*S(13.5,16.2,t)+.01;const k=S(13.5,16.6,t),a=.1+(t-13.5)*.17,r=mix(170,385,k);P([Math.sin(a)*r,mix(48,125,k),Math.cos(a)*r],[0,mix(24,92,k),0])}
 else if(t<26.92){lift.visible=true;const xr=S(17.4,18.3,t);tM.uniforms.uAlpha.value=mix(1,.17,xr);tM.depthWrite=xr<.02;
  const m=S(22.7,24.3,t),a=.3+(t-17.3)*.02,r=mix(mix(330,170,S(17.3,19.3,t)),375,m);P([Math.sin(a)*r,mix(mix(100,42,S(17.3,19.3,t)),112,m),Math.cos(a)*r],[0,mix(mix(90,34,S(17.3,19.3,t)),92,m),0]);
  shafts.forEach((s,i)=>s.visible=t>22.9+i*.12);lob.forEach((o,i)=>{const k=i==0?pop(20.6,t):pop(23.7+i*.2,t);o.visible=k>0;o.scale.setScalar(Math.max(k,.01))});
  let y,i=0;if(t<23.2)y=mix(3+43*S(18.6,20.2,t),4,S(20.7,22.4,t));else{const q=cl((t-23.7)/3)*4;i=Math.min(3,q|0);y=i*50+3+44*S(0,.88,q-i);if(t<23.7)y=3}
  car.position.set(X[i],y,0);const wd=t<23.2?mix(.5,2.1,S(20.7,22.5,t)):.4;cable.position.set(X[i],y+2,0);cable.scale.set(wd,Math.max(.1,(i+1)*50-y-2),wd);const j=t<23&&t>21.9?Math.sin(t*60)*.25:0;car.position.x+=j;cable.position.x+=j;
  if(t<23)L.push(['500 m',new V(rad(50),50,0),pop(20.2,t),{dx:200,dy:-90,size:72}]);
  else for(let n=0;n<3;n++)L.push([String(n+1),new V(rad(50*n+50)+2,50*n+50,0),pop([25.0,25.35,25.7][n],t),{dx:190,dy:0,size:72}])}
 else if(t<35.85){wind.visible=true;const fix=S(32.9,34.6,t);tM.uniforms.uTwist.value=fix;const w=2*Math.PI/1.5,am=11*S(28.2,30.5,t)*(1-.93*S(33.1,35,t));tM.uniforms.uSway.value=am*Math.sin(t*w);
  const a=1.60-(t-27)*.012,r=370;P([Math.sin(a)*r,205-(t-27)*3,Math.cos(a)*r],[0,88,0]);clouds.forEach(c=>c.visible=c.position.x<-60);
  streams.forEach(s=>{s.m.uniforms.t.value=t*.9+s.ph;s.m.uniforms.o.value=.85*S(27,27.8,t)});
  vort.forEach(({m,L,k})=>{const off=fix*L*.31,T=.75,b=Math.floor((t-off)/T)-k,age=t-off-b*T,s=b&1?1:-1,y=34+L*36,born=b*T+off;const r0=rad(y),big=(1-.62*fix);m.visible=born>27.7&&age<6;m.position.set(r0*.6+age*25,y,s*(r0*.75+4+age*1.5));m.rotation.y=s*age*4.2;const q=(4+Math.min(age,2.2)*4.6)*big;m.scale.set(q,q,s*q);m.material.opacity=.92*S(0,.3,age)*(1-S(2.2,4.4,age))})}
 else if(t<40.5){top.visible=true;U.uHaze.value.set('#e4ecef');const k=(t-35.85)/4.65,a=AT+Math.PI/4+Math.PI+.1-.22*k,r=mix(3.2,4.3,k);P([Math.cos(a)*r,206.6+k*.6,Math.sin(a)*r],[-Math.cos(a)*3,203.2+k*.3,-Math.sin(a)*3]);
  ppl.forEach(p=>p.position.x=p.userData.x+Math.sin(t*46+p.userData.p)*.012*S(37,37.5,t));
  L.push(['2.000 m',null,pop(36.0,t),{x:540,y:215,size:76}],['−13 °C',null,pop(37.5,t),{x:300,y:385,size:84,col:'#8fd8ff'}],['−20 % presión',null,pop(39.0,t),{x:700,y:545,size:62}])}
 else{const s=S(40.5,41.6,t);U.uSun.value=s;U.uShadow.value=mix(-12,132,S(41.0,45.4,t));U.uHaze.value.copy(C('#dfe6e4').lerp(C('#f3b27a'),s));const a=.25+(t-40.5)*.045,r=375-(t-40.5)*4;P([Math.sin(a)*r,122,Math.cos(a)*r],[0,92,0]);
  L.push(['+6 min',new V(3,200,0),pop(41.9,t),{dx:220,dy:10,size:76}])}
 ren.render(sc,cam);g.drawImage(gl,0,0);
 for(const[a,b,k,o]of L){if(b)label(a,b,k,o);else{const v=new V(o.x/W*2-1,1-o.y/H*2,.5).unproject(cam);label(a,v,k,{...o,line:false})}}
 const w=words.find(w=>t>=w.s&&t<w.e);if(w){const k=.86+.14*S(0,.09,t-w.s);g.save();g.translate(W/2,1235);g.scale(k,k);g.font='800 104px M';const m=g.measureText(w.w).width;if(m>960)g.scale(960/m,960/m);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=26;g.strokeStyle='#0b0d12';g.strokeText(w.w,0,0);g.fillStyle='#fff';g.fillText(w.w,0,0);g.restore()}
};
window.dbg=()=>vort.filter(v=>v.m.visible&&v.L==1).map(v=>[v.k,...v.m.position.toArray().map(x=>+x.toFixed(1)),+v.m.material.opacity.toFixed(2),+v.m.scale.z.toFixed(1)].join(' ')).join(' | ');
window.ready=(async()=>{const f=new FontFace('M','url(/node_modules/@fontsource/montserrat/files/montserrat-latin-800-normal.woff2)');await f.load();document.fonts.add(f);words=(await(await fetch('/words.json')).json()).words;return 1})();
window.grab=async t=>{draw(t);const b=await new Promise(r=>out.toBlob(r,'image/jpeg',.94));const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
