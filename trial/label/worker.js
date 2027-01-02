/* The label reader runs here, beside the page, so the screen never freezes. Nothing leaves the phone: the picture comes in as pixels, the numbers go out.
   Jan 2 2027: a second, smaller worker (?help) computes half of the work at the same time where the phone allows it; if it fails or is missing, everything is done here as before. */
'use strict';let S=null;
const V=self.location.search.replace(/[?&]help=1/,''),HELP=/[?&]help=1/.test(self.location.search);
importScripts('store.js'+V,'ort.wasm.min.js'+V,'reader.js'+V,'parse.js'+V,'fast.js'+V);const L=self.LabelReader;
const get=async f=>{const r=await fetch(f+V);if(!r.ok)throw new Error('label '+r.status);return new Uint8Array(await r.arrayBuffer())};
const mem=self.navigator?.deviceMemory,two=!HELP&&typeof Worker!=='undefined'&&(self.navigator?.hardwareConcurrency||2)>=4&&!(mem&&mem<4);
// if the page died in the middle of a reading twice (an old phone with little memory), the second worker is not started on this phone any more
const note=async(k,v)=>{try{const c=await caches.open('label-reader'),u=new URL('note-'+k,self.location.href).href;if(v===undefined){const r=await c.match(u);return r?+(await r.text()):0}if(v===0)await c.delete(u);else await c.put(u,new Response(String(v)))}catch{}return 0};
const may=async()=>{if(!two)return false;let d=await note('died');if(await note('busy')){await note('busy',0);d++;await note('died',d)}return d<2};
const helper=()=>{let w,n=0;const wait=new Map(),H={ok:false},die=()=>{H.ok=false;for(const p of wait.values())p[1](new Error('helper'));wait.clear();try{w.terminate()}catch{}};
  const ask=(m,tr)=>new Promise((ok,no)=>{const id=++n,t=setTimeout(()=>{if(wait.has(id))die()},25000);wait.set(id,[v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);no(e)}]);w.postMessage({...m,id},tr||[])});
  try{w=new Worker(self.location.pathname+(V?V+'&':'?')+'help=1');w.onmessage=e=>{const p=wait.get(e.data.id);if(!p)return;wait.delete(e.data.id);e.data.err?p[1](new Error(e.data.err)):p[0](e.data.r)};w.onerror=e=>{e.preventDefault&&e.preventDefault();die()};
    H.rec=(m,x,dims)=>{const c=x.slice();return ask({rec:m,x:c,dims},[c.buffer])};H.det=(im,side,o)=>ask({det:1,im:{w:im.w,h:im.h,d:im.d.slice()},side});
    ask({warm:1}).then(()=>{H.ok=true},()=>{})}catch{}return H};
const open=()=>S||(S=(async()=>{const o=self.ort;o.env.wasm.numThreads=1;const at=f=>new URL(f+V,self.location.href).href;o.env.wasm.wasmPaths={mjs:at('ort-wasm-simd-threaded.js'),wasm:at('ort-wasm-simd-threaded.wasm')};const[a,b,c]=await Promise.all([get('find.onnx'),get('read.onnx'),get('read2.onnx').catch(()=>null)]),q={executionProviders:['wasm'],graphOptimizationLevel:'all'};const s={ort:o,det:await o.InferenceSession.create(a,q),he:await o.InferenceSession.create(b,q),he2:c?await o.InferenceSession.create(c,q):null};if(await may())s.help=helper();return s})().catch(e=>{S=null;throw e}));
self.onmessage=async e=>{const m=e.data;try{const s=await open();if(m.warm){postMessage({id:m.id,ready:1,r:1});return}
  if(m.rec){const h=s[m.rec],f={};f[h.inputNames[0]]=new s.ort.Tensor('float32',m.x,m.dims);const o=(await h.run(f))[h.outputNames[0]],d=o.data.slice();postMessage({id:m.id,r:{data:d,dims:o.dims}},[d.buffer]);return}
  if(m.det){postMessage({id:m.id,r:await L.detect({...s,memo:null},m.im,m.side)});return}
  const n=m.w*m.h,d=new Uint8ClampedArray(n*3),a=m.d;for(let i=0;i<n;i++){d[i*3]=a[i*4];d[i*3+1]=a[i*4+1];d[i*3+2]=a[i*4+2]}
  if(m.front){postMessage({id:m.id,lines:await L.front({...s,he2:null},{w:m.w,h:m.h,d})});return}
  const T=Date.now(),im={w:m.w,h:m.h,d};if(s.help?.ok)await note('busy',1);let A;try{A=await L.auto(s,im)}finally{if(s.help)note('busy',0)}const r=A.r,q=A.d;const v={...q.v};if(r.v.po!=null)v.po=r.v.po;postMessage({id:m.id,v,low:q.low,fit:q.fit,miss:q.miss,col:q.col,alt:q.alt,st:q.st,serv:q.serv,un:q.un,hint:q.hint,kc:r.kc||0,k1:!r.kc&&q.v.k==null&&(r.col==='100'||r.col==='swap')&&r.v.k>0&&r.v.k<=920?r.v.k:null,ml:r.ml,ms:Date.now()-T,ev:{n:A.n,ratio:r.ratio||null,c100:r.col==='100',two:!!s.help?.ok}})}catch(x){postMessage({id:m.id,err:String(x&&x.message||x)})}};
