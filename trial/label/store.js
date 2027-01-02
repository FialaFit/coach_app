/* The label reader's four big files, kept on the phone (about 10 MB on the way down). Jan 2 2027.
   Started by the page as a worker: fetches what is missing, one file after another, and says it is done.
   Loaded by label/worker.js: gives the reader a kept file instead of asking the net.
   - In small pieces with a breath between them, so on a weak line a save or a screen never waits behind a big file; the page says "hold" when it uses the net itself. What came is kept, so closing the app in the middle loses at most one piece of a megabyte.
   - A picture taken while a file is still on its way: that file goes on at full speed, and is not fetched twice.
   - A file is kept under the fingerprint of what is in it, so a new version of the app downloads it again only if the file itself changed.
   - Whatever goes wrong here (no room, private window, an old browser, a fingerprint that does not fit), the reader fetches by itself as before. */
(()=>{'use strict';const FILES={'ort-wasm-simd-threaded.wasm':['4b884c203b0fa48d',3792479],'find.onnx':['b965c621589613c3',3580861],'read.onnx':['ffd5ff02f046a9f7',1529881],'read2.onnx':['5a92781019c2e74e',1529908]}; // name: [fingerprint, size of the packed copy]
const DIR=new URL('.',self.location.href),NAME='label-files '+DIR.pathname,net=self.fetch.bind(self),MB=1<<20,now=()=>performance.now(),nap=ms=>new Promise(r=>setTimeout(r,ms));
const box=()=>self.caches.open(NAME),key=(n,i)=>new URL(n+'?h='+FILES[n][0]+(i===undefined?'':'&p='+i),DIR).href;
const has=async(n,i)=>{try{return await(await box()).match(key(n,i))}catch{}};
const alone=(n,f,ms)=>{if(!self.navigator.locks)return f();const a=new AbortController(),t=ms&&setTimeout(()=>a.abort(),ms);return self.navigator.locks.request(NAME+n,ms?{signal:a.signal}:{},()=>{clearTimeout(t);return f()})};
const hex=async b=>[...new Uint8Array(await self.crypto.subtle.digest('SHA-256',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
let hurry=false,hold=0,size=65536;
const bring=async n=>{if(await has(n))return;const[h,N]=FILES[n],c=await box(),parts=[];
  for(let i=0;i*MB<N;i++){const end=Math.min(N,(i+1)*MB);let k=await has(n,i);if(k){parts.push(await k.blob());continue}
    const bits=[];let at=i*MB;
    while(at<end){for(let w=0;!hurry&&now()<hold&&w<40;w++)await nap(250);
      const to=Math.min(end,at+(hurry?MB:size)),x=new AbortController(),t=setTimeout(()=>x.abort(),30000);let r,b,a;
      try{r=await net(new URL(n+'.gz?h='+h,DIR).href,{headers:{Range:'bytes='+at+'-'+(to-1)},cache:'no-store',priority:hurry?'auto':'low',signal:x.signal});if(!r.ok)throw new Error(n+' '+r.status);a=now();b=await r.blob()}finally{clearTimeout(t)}
      if(r.status===200){if(b.size!==N)throw new Error(n+' size');parts.length=0;parts.push(b);i=N;at=end;bits.length=0;break} // a server that gives no pieces gave it all
      if(b.size!==to-at)throw new Error(n+' piece');bits.push(b);at=to;const ms=now()-a+1;
      if(!hurry){size=Math.round(Math.max(32768,Math.min(524288,size*Math.max(.5,Math.min(2,250/ms)))));await nap(Math.max(60,ms/2))}}
    if(bits.length){const b=new Blob(bits);parts.push(b);await c.put(key(n,i),new Response(b))}}
  const b=await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().catch(()=>null),good=b&&await hex(b)===h;
  if(good)await c.put(key(n),new Response(b,{headers:{'content-type':/wasm$/.test(n)?'application/wasm':'application/octet-stream'}}));
  for(let i=0;i*MB<N;i++)await c.delete(key(n,i));if(!good)throw new Error(n+' differs')};
const able=self.caches&&self.crypto&&self.crypto.subtle&&typeof DecompressionStream!=='undefined';
const wire=typeof BroadcastChannel!=='undefined'?new BroadcastChannel(NAME):null;
if(/store\.js$/.test(self.location.pathname)){
  self.onmessage=()=>{hold=now()+1500};if(wire)wire.onmessage=()=>{hurry=true};
  (async()=>{if(!able)throw new Error('old browser');for(const n in FILES)await alone(n,()=>bring(n));const c=await box(),keep=Object.keys(FILES).map(n=>key(n));for(const q of await c.keys())if(!keep.includes(q.url))await c.delete(q);
  for(const f of['reader.js','zxing_reader.wasm'])await net(new URL('../zxing/'+f,DIR).href,{cache:'force-cache',priority:'low'}).then(r=>r.blob()).catch(()=>{})})() // the barcode reader, half a megabyte, reads the same picture; the browser keeps it
  .then(()=>self.postMessage({ok:1}),e=>self.postMessage({ok:0,stop:!able||/quota/i.test(e&&e.name||'')||/differs|size/.test(e&&e.message||''),why:String(e&&e.message||e)}));return}
hurry=true;
self.fetch=async(u,o)=>{const a=new URL(typeof u==='string'?u:u.url||u,DIR),n=a.pathname.slice(DIR.pathname.length);
  if(able&&a.origin===DIR.origin&&FILES[n]){let r=await has(n);if(!r){if(wire)wire.postMessage(1);await alone(n,()=>bring(n),45000).catch(()=>{});r=await has(n)}if(r)return r}
  return net(u,o)};
})();
