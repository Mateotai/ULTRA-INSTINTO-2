const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
(async()=>{const root=__dirname,[mode,...a]=process.argv.slice(2);
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.setHeader('content-type',{'.js':'text/javascript','.html':'text/html','.json':'application/json'}[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('console',m=>/error/i.test(m.type())&&console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);await p.waitForFunction(()=>window.ready);await p.evaluate(()=>window.ready);
const s0=Date.now();
if(mode=='still'){for(const t of a)fs.writeFileSync(`st_${(+t).toFixed(2).padStart(5,'0')}.jpg`,Buffer.from(await p.evaluate(t=>grab(t),+t),'base64'));console.log(await p.evaluate(()=>dbg()));console.log((Date.now()-s0)/a.length,'ms/frame')}
else{const[f0,f1,o]=a;const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',o],{stdio:['pipe','inherit','inherit']});
for(let f=+f0;f<+f1;f++){const d=Buffer.from(await p.evaluate(t=>grab(t),f/30),'base64');if(!ff.stdin.write(d))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(o,'done',(Date.now()-s0)/1000)}
await b.close();srv.close()})();
