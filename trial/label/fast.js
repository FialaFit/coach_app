/* The label reader, quicker, with the same answers (Jan 2 2027). Loaded after reader.js and parse.js.
   1. When a second reader is asked to look again, what the first round already worked out on the very same picture is used again and not computed twice.
   2. Where the phone allows it, a second worker reads half of the lines at the same time (S.help). Without it everything runs as before. */
(function(G){'use strict';
const L=typeof module!=='undefined'?require('./parse.js'):G.LabelReader;
const hash=(d,s)=>{let a=2166136261^d.length,b=5381;const st=Math.max(1,(d.length/400000)|0);for(let i=0;i<d.length;i+=st){a=Math.imul(a^d[i],16777619);b=(Math.imul(b,33)+d[i]+i)|0}return s+'|'+d.length+'|'+(a>>>0)+'|'+(b>>>0)};
const det0=L.detect;
L.detect=async(S,im,side=1280,o)=>{const M=S.memo;if(!M)return det0(S,im,side,o);const k=hash(im.d,'d'+im.w+'x'+im.h+'|'+side+'|'+(o?.up||2)+'|'+(o?.th??'')+(o?.sc??'')+(o?.un??''));let p=M.get(k);if(!p){p=(S.help?.ok&&o?.aside?S.help.det(im,side,o).catch(()=>{S.help.ok=false;return det0(S,im,side,o)}):det0(S,im,side,o));M.set(k,p)}return(await p).map(b=>({...b}))};
// the same steps as L.heread of reader.js; only the running of the models is pulled out, so that it can be shared and remembered
L.heread=async(S,crops)=>{const K=Array.isArray(crops[0])?crops[0].length:1,cr=K>1?crops:crops.map(c=>[c]),out=new Array(cr.length),ord=cr.map((c,i)=>i).sort((a,b)=>cr[a][0].w-cr[b][0].w),bs=Math.max(4,Math.floor(12/K)),J=[];
  for(let s=0;s<ord.length;s+=bs){const B=ord.slice(s,s+bs),W=Math.ceil(Math.max(32,...B.map(i=>Math.min(640,cr[i][0].w)))/4)*4+8,x=new Float32Array(B.length*K*32*W);B.forEach((i,n)=>cr[i].forEach((c,z)=>{if(c.w>640)c=L.resize(c,640,32);const g=L.gray(c);for(let y=0;y<32;y++)for(let q=0;q<c.w;q++)x[((n*K+z)*32+y)*W+q]=g[y*c.w+q]}));J.push({B,W,x,dims:[B.length*K,1,32,W]})}
  const runs=[];for(const j of J){j.r=[];for(const m of S.he2?['he','he2']:['he'])runs.push({j,m,z:j.r.length}),j.r.push(null)}
  const todo=[];for(const r of runs){const M=S.memo,k=M&&hash(new Uint8Array(r.j.x.buffer),r.m+r.j.dims);if(M&&M.has(k))r.j.r[r.z]=M.get(k);else todo.push({...r,k})}
  const put=(r,v)=>{r.j.r[r.z]=v;if(S.memo)S.memo.set(r.k,v)},here=async r=>{const h=S[r.m],f={};f[h.inputNames[0]]=new S.ort.Tensor('float32',r.j.x,r.j.dims);const o=(await h.run(f))[h.outputNames[0]];return{data:o.data,dims:o.dims}};
  // the other worker takes the long lines, this one the short ones, until they meet; two are always waiting there, because this worker can't answer while it computes
  todo.sort((a,b)=>a.j.dims[0]*a.j.W-b.j.dims[0]*b.j.W);const H=S.help?.ok?S.help:null;let fly=0,all=[];
  const give=()=>{while(H&&H.ok&&fly<2&&todo.length>1){const r=todo.pop();fly++;all.push(H.rec(r.m,r.j.x,r.j.dims).catch(()=>{H.ok=false;return here(r)}).then(v=>{fly--;put(r,v);give()}))}};give();
  while(todo.length){const r=todo.shift();put(r,await here(r));if(H)await new Promise(k=>setTimeout(k,0))}
  while(all.length){const a=all;all=[];await Promise.all(a)}
  for(const{B,r:rs}of J){const[,T,C]=rs[0].dims,q=new Float32Array(C),KR=K*rs.length;
    B.forEach((i,n)=>{const cw=Math.min(640,cr[i][0].w),Tn=Math.min(T,Math.ceil(cw/4)+1);let last=0;const o=[];for(let u=0;u<Tn;u++){q.fill(0);for(const r of rs)for(let j=0;j<K;j++){const z=((n*K+j)*T+u)*C;let mv=-1e9,sm=0;for(let c=0;c<C;c++)if(r.data[z+c]>mv)mv=r.data[z+c];for(let c=0;c<C;c++)sm+=Math.exp(r.data[z+c]-mv);for(let c=0;c<C;c++)q[c]+=Math.exp(r.data[z+c]-mv)/sm/KR}let m=0,pv=-1;for(let c=0;c<C;c++)if(q[c]>pv){pv=q[c];m=c}
      if(m&&m!==last)o.push({ch:L.CH[m-1],p:pv,x:Math.min(1,(u*4+2)/cw)});else if(m&&m===last){const e=o[o.length-1];e.e=Math.min(1,(u*4+2)/cw);if(pv>e.p)e.p=pv}last=m}out[i]=o})}return out};
const auto0=L.auto;L.auto=async(S,im,o)=>{const Z={...S,memo:new Map()};try{return await auto0(Z,im,o)}finally{Z.memo.clear()}};
if(typeof module!=='undefined')module.exports=L})(typeof window!=='undefined'?window:globalThis);
