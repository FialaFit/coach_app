/* The label reader runs here, beside the page, so the screen never freezes. Nothing leaves the phone: the picture comes in as pixels, the numbers go out. */
'use strict';let S=null;
const V=self.location.search;
importScripts('ort.wasm.min.js'+V,'reader.js'+V,'parse.js'+V);const L=self.LabelReader;
const get=async f=>{const r=await fetch(f+V);if(!r.ok)throw new Error('label '+r.status);return new Uint8Array(await r.arrayBuffer())};
const open=()=>S||(S=(async()=>{const o=self.ort;o.env.wasm.numThreads=1;const at=f=>new URL(f+V,self.location.href).href;o.env.wasm.wasmPaths={mjs:at('ort-wasm-simd-threaded.js'),wasm:at('ort-wasm-simd-threaded.wasm')};const[a,b]=await Promise.all([get('find.onnx'),get('read.onnx')]),q={executionProviders:['wasm'],graphOptimizationLevel:'all'};return{ort:o,det:await o.InferenceSession.create(a,q),he:await o.InferenceSession.create(b,q)}})().catch(e=>{S=null;throw e}));
self.onmessage=async e=>{const m=e.data;try{const s=await open();if(m.warm){postMessage({id:m.id,ready:1});return}const n=m.w*m.h,d=new Uint8ClampedArray(n*3),a=m.d;for(let i=0;i<n;i++){d[i*3]=a[i*4];d[i*3+1]=a[i*4+1];d[i*3+2]=a[i*4+2]}
  if(m.front){postMessage({id:m.id,lines:await L.front(s,{w:m.w,h:m.h,d})});return}
  const r=await L.label(s,{w:m.w,h:m.h,d});postMessage({id:m.id,v:r.v,low:r.low,raw:r.raw,adds:r.adds,ml:r.ml,ms:r.ms,why:r.why,unsure:r.unsure,rows:r.best?.t?.R?.length||0})}catch(x){postMessage({id:m.id,err:String(x&&x.message||x)})}};
