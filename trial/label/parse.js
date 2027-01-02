/* From read lines to named values: rows by their Hebrew (or English) name, the column that stands under "100", checks on the numbers. */
(function(G){'use strict';
const N_=typeof module!=='undefined',L=N_?require('./reader.js'):G.LabelReader;
const FIN={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'},HE=/[א-ת]/,med=a=>{if(!a.length)return 0;const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
const nz=s=>s.replace(/[ךםןףץ]/g,c=>FIN[c]).replace(/[^א-תa-z ]/g,' ').replace(/\s+/g,' ').trim();
const NEAR={};for(const g of['רדכ','מסט','ונזרי','חהת','בכנ','גנ','עצש','פכ','לכ','תמ','קפ','גנ'])for(const a of g)for(const b of g)NEAR[a+b]=.5;
const sub=(a,b)=>a===b?0:NEAR[a+b]??1;
const dist=(t,w)=>{const n=w.length,m=t.length;let p=new Array(m+1).fill(0);for(let i=1;i<=n;i++){const q=[i];for(let j=1;j<=m;j++)q[j]=Math.min(p[j-1]+sub(w[i-1],t[j-1]),p[j]+(w[i-1]===' '?.3:1),q[j-1]+(t[j-1]===' '?.3:.8));p=q}return Math.min(...p)};
const near=(t,w)=>t?Math.max(0,1-dist(t,w)/w.length):0;
const ROWS={k:['אנרגיה קלוריות','אנרגיה','ערכ קלורי','קלוריות','energy','calories'],f:['סכ השומנימ','שומנימ','סכ הכל שומנימ','שומנ','total fats','total fat'],sf:['חומצות שומנ רוויות','שומנ רווי','שומנימ רוויימ','saturated fatty acids','saturated'],tf:['חומצות שומנ טראנס','חומצות שומנ טרנס','שומנ טרנס','trans fatty acids','trans fat'],uf:['חד בלתי רוויות','רב בלתי רוויות'],ch:['כולסטרול','cholesterol'],na:['נתרנ','סודיומ','sodium'],c:['סכ הפחמימות','פחמימות','סכ הכל פחמימות','total carbohydrates','carbohydrates'],su:['סוכרימ','סכ הסוכרימ','sugars'],ts:['כפיות סוכר','sugar teaspoons'],po:['רב כהלימ','רב כוהליימ','polyols'],st:['עמילנ'],fi:['סיבימ תזונתיימ','סיבימ','dietary fiber','dietary fibre'],p:['חלבונימ','חלבונ','proteins','protein'],ca:['סידנ'],fe:['ברזל'],vi:['ויטמינ','אבצ','מגנזיומ','אשלגנ','זרחנ','חומצה פולית','vitamin','ניאצינ']};
const HEAD=['סימונ תזונתי','ערכימ תזונתיימ','ערכ תזונתי','מידע תזונתי'];
const MAIN=['k','f','sf','na','c','su','fi','p'],KEYS=Object.keys(ROWS);
L.name=t=>{const s=nz(t).replace(/(^| )(גרמ|גר|ג|מג|gr|g|mg)(?= |$)/g,' ').replace(/\s+/g,' ').trim(),len=s.replace(/ /g,'').length;if(len<3)return null;const hd=Math.max(...HEAD.map(w=>near(s,w)));let b=null;const o={};for(const k of KEYS){let m=0;for(const w of ROWS[k]){const lw=w.replace(/ /g,'').length,q=near(s,w),cv=Math.min(1,lw/len*1.7),v=q*(.6+.4*cv)-(lw<5?.04:0);if(v>m)m=v}o[k]=m;if(!b||m>b.s)b={k,s:m}}
  // the general word "fat" also sits inside "saturated fat"
  if(hd>.7&&hd>=b.s)return null;
  if(b.k==='f'&&Math.max(o.sf,o.tf,o.uf)>.72)b=['sf','tf','uf'].map(k=>({k,s:o[k]})).sort((x,y)=>y.s-x.s)[0];return{...b,o}};
// ---- a read line is cut into pieces: names, numbers, "less than" and words of headings
L.pieces=(b,r)=>{const P=[],W=[];let w=null;for(const c of r){if(c.ch===' '||c.ch==='¤'){w=null;if(c.ch==='¤')W.push({t:'¤',a:c.x,z:c.e??c.x,p:c.p,n:1});continue}
    if(w&&c.x-w.z>1.25*b.h/b.w&&(c.x-w.lx)>1.25*b.h/b.w)w=null;if(!w){w={t:'',a:c.x,p:0,n:0,mn:1};W.push(w)}w.t+=c.ch;w.z=w.lx=c.x;w.p+=c.p;w.n++;w.mn=Math.min(w.mn,c.p)}
  const at=(a,z)=>{const m=((a+z)/2-.5)*b.w,q=(z-a)*b.w+b.h*.45;return{cx:b.cx+m*Math.cos(b.t),cy:b.cy+m*Math.sin(b.t),w:q,h:b.h,t:b.t}};
  let g=null;const flush=()=>{if(g){P.push({...at(g.a,g.z),kind:'he',txt:g.ws.map(q=>/[א-ת]/.test(q.t)?[...q.t].reverse().join(''):q.t).reverse().join(' '),en:g.ws.map(q=>q.t).join(' '),ws:g.ws.map(q=>{const a=at(q.a,q.z);return{t:q.t,cx:a.cx,cy:a.cy}}),p:g.p/g.n,b})}g=null};
  for(const q of W){if(q.t==='¤'){flush();continue}
    const s=q.t.replace(/[oO]/g,'0');let m=/^[<>~*]*(\d{1,4}(?:[.,]\d{1,2})?)[<>*,.:'"|-]*$/.exec(s),lt=/[<>]/.test(s);
    const mm=!m&&/^(\d{1,3}(?:\.\d)?)-?-?[מםנט]$/.exec(s);if(mm){m=mm;lt=true}
    if(m&&!(/^0\d/.test(m[1]))||m&&/^0[05]$/.test(m[1])){flush();P.push({...at(q.a,q.z),kind:'n',txt:s,v:+m[1].replace(',','.'),dot:/[.,]/.test(m[1]),lt,p:q.p/q.n,mn:q.mn,b,q});continue}
    if(/^0\d/.test(s)&&m){flush();P.push({...at(q.a,q.z),kind:'n',txt:s,v:null,odd:true,p:q.p/q.n,mn:q.mn,b,q});continue}
    if(!g)g={a:q.a,ws:[],p:0,n:0};g.ws.push(q);g.z=q.z;g.p+=q.p;g.n+=q.n}
  flush();
  for(let i=0;i<P.length;i++)if(P[i].kind==='he'&&/פחות|less than/.test(P[i].txt+P[i].en)||P[i].kind==='he'&&near(nz(P[i].txt),'פחות מ')>.75&&nz(P[i].txt).length<9){P[i].kind='lt';if(P[i-1]?.kind==='n')P[i-1].lt=true}
  return P};
// ---- rows and columns
L.table=(Bx)=>{const he=Bx.filter(p=>p.kind==='he'),n=Bx.filter(p=>p.kind==='n');for(const p of he){p.nm=L.name(p.txt);p.head=!p.nm&&Math.max(...HEAD.map(w=>near(nz(p.txt),w)))>.7;const e=/[a-z]{3}/.test(p.en)?L.name(p.en):null;if(e&&(!p.nm||e.s>p.nm.s))p.nm=e;p.isen=!!e&&p.nm===e}
  let R=he.filter(p=>p.nm&&p.nm.s>.62&&p.p>.5);const H=R.filter(p=>!p.isen);const E=R.filter(p=>p.isen);if(H.length>=3||H.length>=E.length)R=H;else R=E;if(R.length<2)return{ok:false,why:'no table',R:R.length};
  const h=med(R.map(p=>p.h)),tilt=med(R.map(p=>p.t)),heb=!R[0].isen;
  // the numbers usually follow the names in reading order; some packages print Hebrew names on the left and the numbers on their right
  const sd={l:0,r:0};for(const p of n)for(const q of R)if(q.b!==p.b){const dx=p.cx-q.cx,y=q.cy+dx*Math.tan(q.t);if(Math.abs(p.cy-y)<.45*h){sd[dx<0?'l':'r']++;break}}
  const usual=heb?sd.l:sd.r,othr=heb?sd.r:sd.l,right=othr>=5&&usual<=1?!heb:heb;
  const ex=p=>heb?p.cx+Math.cos(p.t)*p.w/2:p.cx-Math.cos(p.t)*p.w/2;
  // two blocks side by side: the names start at two far apart edges
  const S=[...R].sort((a,b)=>ex(b)-ex(a)),G=[];for(const p of S){const g=G[G.length-1];if(g&&g.x-ex(p)<Math.max(4.5*h,med(R.map(q=>q.w))*.6)){g.r.push(p);g.x=ex(p)}else G.push({x:ex(p),x0:ex(p),r:[p]})}
  let pan=G.filter(g=>g.r.length>1||g.r[0].nm.s>.85);if(!pan.length)pan=[G[0]];
  if(pan.length>1){const big=Math.max(...pan.map(g=>g.r.length));pan=pan.filter(g=>g.r.length>=Math.max(2,big*.3))}
  pan.sort((a,b)=>right?b.x0-a.x0:a.x0-b.x0);const val={},T=[];
  pan.forEach((g,gi)=>{const nx=pan[gi+1],r=g.r.sort((a,b)=>a.cy-b.cy);{const i=r.findIndex(p=>p.nm.k==='k'&&p.nm.s>.85);if(i>0&&i<=r.length/2)r.splice(0,i)}const y0=r[0].cy-1.4*h,y1=r[r.length-1].cy+1.6*h;
    const inn=p=>right?p.cx<med(r.map(q=>q.cx))+h&&(!nx||p.cx>nx.x0-h):p.cx>med(r.map(q=>q.cx))-h&&(!nx||p.cx<nx.x0+h);
    const C=n.filter(p=>p.h<2.4*h&&p.h>.4*h&&inn(p)&&p.cy>y0-3*h&&p.cy<y1+3*h&&!p.odd&&!(p.v===100&&r[0].nm.k==='k'&&p.cy-(p.cx-r[0].cx)*Math.tan(r[0].t)<r[0].cy-.6*h)&&!(r.some(q=>q.b===p.b&&Math.abs(p.cx-q.cx)<q.w/2)));
    // columns: the slant and the gap that split the numbers best. Two numbers on one row can't share a column
    const core=C.filter(p=>p.cy>y0&&p.cy<y1&&p.v!=null);let bs=null;
    const k0=-Math.tan(tilt); // columns run about straight across the rows; the picture's perspective moves them a little
    for(const e of[0,-.5,.5])for(let k=-.6;k<=.601;k+=.02)for(const th of[.55,.8,1.1]){const xs=core.map(p=>({p,x:p.cx+e*p.w-k*p.cy})).sort((a,b)=>a.x-b.x),cl=[];for(const q of xs){const c=cl[cl.length-1];if(c&&q.x-c.l<th*h){c.i.push(q);c.l=q.x}else cl.push({i:[q],l:q.x})}
      let s=Math.max(0,Math.abs(k-k0)-.08)*4+(e?.15:0);for(const c of cl){const m=med(c.i.map(q=>q.x)),ys=c.i.map(q=>q.p.cy).sort((a,b)=>a-b);if(c.i.length<2){s+=1.1;continue}s+=.35;for(const q of c.i)s+=Math.min(1,((q.x-m)/h)**2)*.6;for(let i=1;i<ys.length;i++)if(ys[i]-ys[i-1]<.45*h)s+=1.5}
      if(!bs||s<bs.s)bs={s,k,cl,e}}
    const k=bs?bs.k:0,ee=bs?bs.e:0,X=p=>p.cx+ee*p.w-k*p.cy,cl=bs?bs.cl:[];
    let cols=cl.map(c=>({x:med(c.i.map(q=>q.x)),n:c.i.length,i:c.i.map(q=>q.p)})).filter(c=>c.n>=Math.max(2,r.length*.34));if(!cols.length&&cl.length){const c=[...cl].sort((a,b)=>b.i.length-a.i.length)[0];cols=[{x:med(c.i.map(q=>q.x)),n:c.i.length,i:c.i.map(q=>q.p)}]}
    // a column with nothing beside calories, protein, carbs and fat is the vitamins' own, not another serving
    {const M=r.filter(p=>MAIN.includes(p.nm.k)&&p.nm.s>.7),hit=c=>M.filter(m=>c.i.some(p=>Math.abs(p.cy-m.cy-(p.cx-m.cx)*Math.tan(m.t))<.6*h)).length,H=cols.map(hit),top=Math.max(0,...H);if(top>=3)cols=cols.filter((c,i)=>H[i]>=top*.34)}
    cols.sort((a,b)=>right?b.x-a.x:a.x-b.x);
    T.push({g,r,C,cols,k,X,y0,y1,h})});
  // which column: "100" in the heading above it, otherwise the one nearest the names
  const SW=[['d',['יבש','יבשה','יבשימ','יבשות','לפני','גולמי','dry','uncooked']],['p',['מוכנ','מוכנה','מוכנימ','מוכנות','מבושל','מבושלת','מבושלות','מבושלימ','לאחר','אחרי','prepared','cooked']]],stw=w=>{const q=nz([...w].reverse().join('')),z=nz(w);for(const[k,L_]of SW)for(const o of L_)if([q,z].some(x=>x.length>2&&Math.abs(x.length-o.length)<=(o.length>4?1:0)&&near(x,o)>=(o.length>4?.8:.99)))return k;return null};
  for(const t of T){t.pick=0;if(t.cols.length>1){const top=(t.r.find(p=>p.nm.k==='k'&&p.nm.s>.8)||t.r.find(p=>MAIN.includes(p.nm.k)&&p.nm.s>.8)||t.r[0]).cy,W=[];
      for(const p of Bx){if(p.cy>top+.4*t.h||p.cy<top-7*t.h)continue;for(const w of p.ws||(p.kind==='n'?[{t:p.txt,cx:p.cx,cy:p.cy}]:[])){const q=[...w.t].reverse().join(''),is100=/(^|\D)100(\D|$)/.test(w.t)||/(^|\D)100(\D|$)/.test(q),oth=!is100&&(/^\D{0,3}\d{2,3}([.,]\d)?\D{0,4}$/.test(w.t)&&/\d{2,3}/.test(w.t)||['מנה','במנה','למנה','ליחידה','ביחידה','יחידה','בכפ','כפ','בכוס','בגביע','גביע','בפרוסה','פרוסה','בשקית','באריזה','לגביע','קוביות'].some(o=>nz(q)&&nz(q).length>2&&near(nz(q),o)>.8&&Math.abs(nz(q).length-o.length)<2));const st=stw(w.t);if(st)(t.sw=t.sw||[]).push({st,x:w.cx-t.k*w.cy,cy:w.cy});if(is100||oth)W.push({is100,x:w.cx-t.k*w.cy,cy:w.cy,t:w.t})}}
      const far=t.cols[t.cols.length-1].x,a=W.filter(w=>w.is100&&(right?w.x>far-1.8*t.h:w.x<far+1.8*t.h)),b=W.filter(w=>!w.is100);t.hd=W;
      if(a.length){let bd=1e9,A=a[0];for(const q of a)t.cols.forEach((c,i)=>{const d=Math.abs(q.x-c.x);if(d<bd){bd=d;t.pick=i;A=q}});{const I=t.cols.map((c,i)=>i).filter(i=>a.some(q=>Math.abs(q.x-t.cols[i].x)<1.1*t.h));if(I.length>1&&bd<1.1*t.h)t.pick=I[0]} // two columns say 100 (as sold and prepared, two flavours): the first is the product as it is sold
        const near2=bd<Math.min(1.6*t.h,Math.abs(t.cols[0].x-t.cols[1].x)*.6);
        if(!near2&&t.cols.length===2&&b.length){ // the heading runs as one line: its order gives the order of the columns
          const o=b.sort((p,q)=>Math.abs(p.cy-A.cy)-Math.abs(q.cy-A.cy)||Math.abs(p.x-A.x)-Math.abs(q.x-A.x))[0];t.pick=(o.x<A.x)===right?0:1;t.by=100}
        else if(near2)t.by=100;else t.pick=0}}}
  // two columns that are both for 100 (as sold and prepared): the second one is read as well. Two different headings of 100, or a word for dry over one and for prepared over the other
  for(const t of T)if(t.cols.length>1){const at=x=>{let b=0;t.cols.forEach((c,i)=>{if(Math.abs(c.x-x)<Math.abs(t.cols[b].x-x))b=i});const g=Math.min(...t.cols.filter((_,i)=>i!==b).map(c=>Math.abs(c.x-t.cols[b].x)));return Math.abs(t.cols[b].x-x)<.56*g?b:-1},A=(t.hd||[]).filter(w=>w.is100),I=[...new Set(A.map(w=>at(w.x)))].filter(i=>i>=0),B={};for(const w of t.sw||[]){const i=at(w.x);if(i>=0)(B[i]=B[i]||{d:0,p:0})[w.st]++}
    const stc=i=>B[i]&&B[i].d!==B[i].p?(B[i].d>B[i].p?'d':'p'):null,J=Object.keys(B).map(Number).filter(stc),cand=I.length>1?I:J.length>1&&A.length&&new Set(J.map(stc)).size>1?J:null;
    if(cand){if(!cand.includes(t.pick))t.pick=Math.min(...cand);t.alt=cand.filter(i=>i!==t.pick).sort((a,b)=>a-b)[0];t.st=stc(t.pick)||(stc(t.alt)?(stc(t.alt)==='d'?'p':'d'):null)}}
  for(const t of T){const top=(t.r.find(p=>p.nm.k==='k'&&p.nm.s>.8)||t.r[0]).cy;t.h100=false;t.sz=[];for(const p of Bx){if(p.cy>top-.45*t.h||p.cy<top-9*t.h)continue;for(const w of p.ws||[{t:p.txt}]){const q=[...w.t].reverse().join('');if(/(^|\D)(100|1oo)(\D|$)/.test(w.t)||/(^|\D)100(\D|$)/.test(q))t.h100=true;for(const m of w.t.matchAll(/\d{1,3}(?:[.,]\d)?/g)){const x=+m[0].replace(',','.');if(x>=5&&x<=500&&x!==100)t.sz.push(x)}}}}
  if(T.length>1&&T[0].by===100)for(const t of T)if(t.by!==100&&t.cols.length===T[0].cols.length)t.pick=T[0].pick;
  for(const t of T){if(!t.cols.length)continue;const c=t.cols[t.pick],other=t.cols.filter((_,i)=>i!==t.pick),gap=other.length?Math.min(...other.map(o=>Math.abs(o.x-c.x))):8*h;
    const cell=t.C.filter(p=>Math.abs(t.X(p)-c.x)<Math.min(gap*.45,2.2*h)||p.lt&&Math.abs(t.X(p)-c.x)<gap*.75).sort((a,b)=>a.cy-b.cy);
    const step=med(t.r.slice(1).map((p,i)=>p.cy-t.r[i].cy).filter(d=>d>.4*h))||1.2*h,slope=med(t.r.map(p=>Math.tan(p.t)));
    const at=p=>p.cy+(c.x+t.k*p.cy-p.cx)*(.5*slope+.5*Math.tan(p.t));
    let best=null;for(let o=-1.3;o<=1.301;o+=.1){for(const sc of[-.06,-.03,0,.03,.06]){const mid=med(t.r.map(at)),M=align(t.r.map(p=>{const y=at(p);return y+o*step+(y-mid)*sc}),cell.map(q=>q.cy),Math.min(step*.6,h*1.1));const s=M.s-Math.abs(o)*.25-Math.abs(sc)*2;if(!best||s>best.s)best={...M,s,o}}}
    t.off=best?.o;t.cell=cell;t.r.forEach((p,i)=>{const j=best?.m[i];if(j==null)return;const e={k:p.nm.k,ks:p.nm.s,c:cell[j],row:p,gap,t};if(!val[e.k]||val[e.k].ks<e.ks-.15)val[e.k]=e});
    // the column beside it (a serving): same rows, one fixed ratio. Kept to check the numbers against
    if(other.length){const oc=[...other].sort((a,b)=>b.n-a.n)[0];for(const e of Object.values(val))if(e.t===t){let bq=null;const sl=.5*slope+.5*Math.tan(e.c.t);for(const p of oc.i){const d=Math.abs(p.cy+(e.c.cx-p.cx)*sl-e.c.cy);if(d<.45*step&&(!bq||d<bq.d))bq={d,p}}if(bq&&bq.p.v!=null)e.o=bq.p}}
    if(t.alt!=null)for(const e of Object.values(val))if(e.t===t){let bq=null;const sl=.5*slope+.5*Math.tan(e.c.t);for(const p of t.cols[t.alt].i){const d=Math.abs(p.cy+(e.c.cx-p.cx)*sl-e.c.cy);if(d<.45*step&&(!bq||d<bq.d))bq={d,p}}if(bq&&bq.p.v!=null)e.a=bq.p}}
  return{ok:true,val,T,R,h}};
const align=(R,C,tol)=>{const n=R.length,m=C.length,D=Array.from({length:n+1},()=>new Float64Array(m+1)),W=(i,j)=>{const d=Math.abs(R[i]-C[j]);return d>tol?-1:1-.6*(d/tol)**2};for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)D[i][j]=Math.max(D[i-1][j],D[i][j-1],D[i-1][j-1]+W(i-1,j-1));const mt=new Array(n).fill(null);let i=n,j=m;while(i&&j){if(D[i][j]===D[i-1][j])i--;else if(D[i][j]===D[i][j-1])j--;else{mt[i-1]=j-1;i--;j--}}return{s:D[n][m],m:mt}};
// every number one misread digit away, or with one digit too many
L.near1=t=>{const o=new Set();for(let i=0;i<t.length;i++){if(!/\d/.test(t[i]))continue;for(let d=0;d<10;d++)o.add(t.slice(0,i)+d+t.slice(i+1));if(t.length>1)o.add(t.slice(0,i)+t.slice(i+1))}o.delete(t);return[...new Set([...o].filter(x=>/^\d+(\.\d+)?$/.test(x)&&!/^0\d/.test(x)).map(Number))]};
// the checksum: on Israeli labels the calories are worked out from the other lines, so they agree to about one percent, once the fibre is counted the way that maker counts it
L.fits=v=>{const q=L.kcal(v);if(!q)return null;const s=q.sum,f=v.fi||0,po=v.po||0,d=Math.min(...[s,s-2*f,s-4*f,s+2*f,...(po?[s-1.6*po,s-1.6*po-2*f,s-1.6*po+2*f]:[])].map(x=>Math.abs(x-q.k)));return d<=1.6+.009*q.k};
// what the screen shows: the numbers, which of them to check and why. Nothing that was not confirmed by a second fact stays unmarked
L.decide=(r,dim)=>{const v={},low=new Set(),M=['k','p','c','f'],S=['su','sf','fi','na'];for(const k of[...M,...S])if(r.v[k]!=null&&isFinite(r.v[k])&&r.v[k]>=0&&r.v[k]<=(k==='k'?920:k==='na'?40000:100))v[k]=r.v[k];
  const val=r.best?.t?.val||{},have=M.filter(k=>v[k]!=null),miss=M.filter(k=>v[k]==null),fit=L.fits(r.v)===true&&!miss.length,weak=k=>{const e=val[k];return!e||e.c.v!==r.v[k]||e.c.p<.95||e.c.mn<.85||(r.seen||[]).some(a=>a.t.ok&&a.t.val?.[k]&&a.t.val[k].c.v!==r.v[k])},side=k=>{const e=val[k];return!!(r.ratio&&e?.o&&e.o.v>0&&v[k]>0&&!r.odd.includes(k)&&Math.abs(v[k]*r.ratio-e.o.v)<=Math.max(.06,.035*e.o.v))};
  const sum=4*(v.p||0)+4*(v.c||0)+9*(v.f||0),clash=v.k!=null&&miss.length>0&&sum>v.k*1.1+10;
  // when a number was put right so that the sum comes out, the sum proves nothing any more
  if(!fit||r.forced)for(const k of have)low.add(k);
  // it adds up, but a digit was hard to see or the serving column says another number: that one is still marked
  else for(const k of M){const e=val[k];if(!e||e.c.v!==r.v[k]||e.c.mn<.8&&L.near1(String(v[k])).some(x=>String(x).replace(/\D/g,'').length===String(v[k]).replace(/\D/g,'').length&&L.fits({...r.v,[k]:x}))||r.ratio&&e.o&&e.o.v>0&&v[k]>0&&!side(k)&&Math.abs(v[k]*r.ratio-e.o.v)>.6||r.low.includes(k)&&(r.seen||[]).some(a=>a.t.ok&&a.t.val?.[k]&&a.t.val[k].c.v!==r.v[k]&&a.t.val[k].c.p>.5))low.add(k)}
  const ts=r.v.ts;for(const k of S)if(v[k]!=null){const ok=fit&&(side(k)||k==='su'&&ts!=null&&Math.abs(v.su/4-ts)<=.27&&v.su>0||k==='fi'&&v.fi>=2&&L.fits({...v,fi:0})===false||!weak(k));if(!ok||r.low.includes(k)&&!side(k))low.add(k)}
  if(v.su>v.c+.1)low.add('su'),low.add('c');if(v.sf>v.f+.1)low.add('sf'),low.add('f');
  const sus=have.filter(k=>r.low.includes(k)||weak(k)).length,h=r.best?.t?.h||0,sc=r.best?.g&&dim?1:1,rows=Array.isArray(r.best?.t?.R)?r.best.t.R.length:0;
  // too little to stand on: ask for another picture rather than fill the form with guesses
  const bad=have.length<2||miss.length>0&&have.some(k=>val[k]&&val[k].c&&(val[k].c.p<.6||val[k].c.mn<.5))||miss.length>=2||clash&&miss.length||!fit&&!miss.length&&(sus>=4||Math.abs(sum-v.k)>.6*v.k+15);let hint=null;
  if(bad){const g=r.best?.g,P=r.best?.P||[],T=Array.isArray(r.best?.t?.R)?r.best.t.R:[],e=g?Math.max(3,.35*h):0,cut=g&&!r.best.two&&P.filter(p=>T.some(q=>Math.abs(q.cy-p.cy)<h*.7)&&(p.cx-p.w/2<e||p.cx+p.w/2>g.w-e)).length>=3;hint=!rows?'none':cut?'cut':h&&h<15?'far':'blur'}
  const col=r.col==='100'||r.col==='swap'?null:r.col==='one'?'one':'two';if(col==='two'&&r.col==='?')for(const k of MAIN)if(v[k]!=null)low.add(k);return{alt:bad?null:r.alt||null,st:r.st||null,serv:r.serv||null,un:r.un||null,v:bad?{}:v,low:bad?[]:[...low],fit,miss,col:bad?null:col,hint}};
// one reader first. Only when something is in doubt the second one reads too, their votes are added up, and what they saw differently is marked
L.auto=async(S,im,o)=>{const one={...S,he2:null},r1=await L.label(one,im,o),d1=L.decide(r1,im);if(!S.he2||r1.ms>(o?.slow||15000)||d1.fit&&!r1.forced&&!d1.col&&!d1.low.length)return{r:r1,d:d1,n:1};
  const r2=await L.label(S,im,o),d2=L.decide(r2,im),good=(d,r)=>(d.hint?0:4)+(d.fit&&!r.forced?8:0)-d.miss.length-d.low.length*.1-(r.kc?1.5:0),two=good(d2,r2)>=good(d1,r1),d=two?d2:d1,e=two?d1:d2,re=two?r1:r2,low=new Set(d.low);
  const sure=d.fit&&!(two?r2:r1).forced;for(const k in d.v){const x=re.v[k];if(x!=null&&x!==d.v[k]&&!(sure&&['k','p','c','f'].includes(k)))low.add(k)}
  // both read it, both add up, and the numbers are not the same: not one of them is a fact
  if(d1.fit&&d2.fit&&['k','p','c','f'].some(k=>d1.v[k]!==d2.v[k]))for(const k of['k','p','c','f'])if(d1.v[k]!==d2.v[k])low.add(k);
  return{r:two?r2:r1,d:{...d,low:[...low].filter(k=>d.v[k]!=null)},n:2,ms:r1.ms+r2.ms}};
L.MAIN=MAIN;L.med=med;L.nz=nz;
L.kcal=v=>v.k!=null&&v.p!=null&&v.c!=null&&v.f!=null?{sum:4*v.p+4*v.c+9*v.f,fib:4*v.p+4*Math.max(0,v.c-(v.fi||0))+9*v.f+2*(v.fi||0),k:v.k}:null;
L.adds=v=>{const q=L.kcal(v);if(!q)return null;const d=Math.min(Math.abs(q.sum-q.k),Math.abs(q.fib-q.k),Math.abs(q.sum+2*(v.fi||0)-q.k),v.po?Math.abs(q.sum-1.6*v.po-q.k):1e9);return d<=Math.max(8,q.k*.07)};
// how much of 100 g the serving column is, when most rows agree on it; the rows that do not are the ones to look at
L.ratio=(val,v)=>{const P=[];for(const[k,e]of Object.entries(val))if(e.o&&v[k]===e.c.v&&v[k]>0&&e.o.v>0&&!e.c.lt&&!e.o.lt)P.push({k,a:v[k],b:e.o.v,q:e.o.v/v[k]});if(P.length<4)return null;let b=null;for(const c of P){if(c.a<3&&c.b<3)continue;const ok=P.filter(p=>Math.abs(p.a*c.q-p.b)<=Math.max(.06,.06*p.b)||Math.abs(p.a*c.q-p.b)<=.5&&Number.isInteger(p.b)&&p.b>=5);const er=ok.reduce((t,p)=>t+Math.abs(p.a*c.q-p.b)/p.b,0);if(!b||ok.length>b.n||ok.length===b.n&&er<b.er-1e-9)b={n:ok.length,er,r:c.q,odd:P.filter(p=>!ok.includes(p)).map(p=>p.k)}}return b&&b.n>=Math.max(3,P.length*.6)&&b.r<8?b:null};
// a lost decimal point: put back only when the row had none, and exactly one way of putting it back makes the calories add up (or keeps a part inside its whole)
L.mend=(v,raw)=>{const nd=k=>v[k]!=null&&v[k]>=10&&!/[.,]/.test(raw[k]||''),fits=w=>{const q=L.kcal(w);return Math.min(Math.abs(q.sum-q.k),Math.abs(q.fib-q.k),Math.abs(q.sum+2*(w.fi||0)-q.k))<=Math.max(6,q.k*.05)},out=[];
  if(L.adds(v)===false){const C=[];for(const k of['p','c','f'])if(nd(k))for(const m of[10,100])if(v[k]/m>=.1&&fits({...v,[k]:v[k]/m}))C.push([k,m]);if(!C.length){const N=['p','c','f'].filter(nd);for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++)if(fits({...v,[N[i]]:v[N[i]]/10,[N[j]]:v[N[j]]/10}))C.push([N[i],10,N[j],10])}if(C.length===1){const c=C[0];for(let i=0;i<c.length;i+=2){v[c[i]]=+(v[c[i]]/c[i+1]).toFixed(2);out.push(c[i])}}}
  if(v.k>=20)for(const[a,q]of[['p',4],['c',4],['f',9],['su',4],['sf',9]])if(nd(a)&&v[a]*q>v.k*1.2+10&&v[a]/10*q<=v.k){v[a]=+(v[a]/10).toFixed(2);if(!out.includes(a))out.push(a)}
  for(const[a,b]of[['sf','f'],['su','c']])if(v[a]!=null&&v[b]!=null&&v[a]>v[b]+.05&&nd(a)&&v[a]/10<=v[b]){v[a]=+(v[a]/10).toFixed(2);out.push(a)}
  {const q=L.kcal(v);if(q&&nd('fi')&&Math.abs(q.sum-q.k)<=q.k*.05&&2*v.fi>q.k*.15&&v.fi>v.c*.5){v.fi=+(v.fi/10).toFixed(2);out.push('fi')}}
  if(v.fi>v.c+v.k/2&&nd('fi')){v.fi=+(v.fi/10).toFixed(2);out.push('fi')}return out};
const VOTE=(typeof process==='undefined'||process.env.VOTE!=='0');
// two or three numbers one under the other that were caught in one frame
L.split=B=>{const m=med(B.filter(b=>b.w>b.h*1.8).map(b=>b.h));if(!m)return B;return B.flatMap(b=>{const n=Math.round(b.h/m);if(n<2||n>4||b.h<1.75*m||b.w>2.6*m||b.w>b.h)return[b];const h=b.h/n;return Array.from({length:n},(_,i)=>({...b,h:h*1.06,cy:b.cy+(i-(n-1)/2)*h}))})};
L.pass=async(S,im,o={})=>{const B=L.split((await L.detect(S,im,o.side||1280,o)).filter(b=>b.w>5&&b.h>6));const R=await L.heread(S,B.map(b=>VOTE?[L.crop(im,b,32,.02),L.crop(o.g||im,b,32,.02,1.1),L.crop(im,b,32,.02,.92)]:L.crop(im,b,32,.02)));const P=[];B.forEach((b,i)=>P.push(...L.pieces(b,R[i])));return{B,R,P,t:L.table(P)}};
const score=q=>q.t.ok?Object.values(q.t.val).reduce((s,e)=>s+(MAIN.includes(e.k)?1:.3)*e.ks,0)+q.t.R.length*.1:0;
const MODE=(typeof process!=='undefined'&&process.env.MODE)||'even';
L.label=async(S,im0,o={})=>{const T0=Date.now(),big=Math.max(im0.w,im0.h);
  // small look first: is it lying on its side, are the letters light or dark
  const sm=big>760?L.resize(im0,Math.round(im0.w*736/big),Math.round(im0.h*736/big)):im0,E0=L.even(sm,Math.max(12,Math.round(Math.max(sm.w,sm.h)*.028))),pr=await(async()=>{const b=L.detect(S,E0[1],736,{aside:1}),a=L.detect(S,E0[0],736);return[await a,await b]})(),sz=B=>B.reduce((a,b)=>a+b.w*b.h*b.s,0),dark=sz(pr[1])>sz(pr[0])*1.03?1:0,pre=pr[dark];
  const wb=pre.filter(b=>b.w>b.h*2.2),tl=wb.length>4?med(wb.map(b=>Math.tan(b.t||0))):0;if(o.flat!==false&&Math.abs(tl)>.09&&Math.abs(tl)<.6&&!(pre.filter(b=>b.h>b.w*1.5).length>wb.length))return L.label(S,L.shear(im0,tl),{...o,flat:false});
  const tall=pre.filter(b=>b.h>b.w*1.5).length,wide=pre.filter(b=>b.w>b.h*1.5).length,turns=tall>wide*1.2?[1,3]:[0];let best=null;const seen=[];
  const look=async(g,q,op)=>{const m=MODE==='raw'?g:L.even(g,Math.max(14,Math.round((op.h||Math.max(g.w,g.h)*.028)*1.1)))[dark],a=await L.pass(S,m,{...op,g});a.g=g;a.q=q;a.v={};if(a.t.ok)for(const[k,e]of Object.entries(a.t.val))a.v[k]=e.c.v;a.add=L.adds(a.v);a.s=score(a)+(a.add?1.5:a.add===false?-.7:0);seen.push(a);return a};
  for(const q of turns){const a=await look(L.rot(im0,q),q,o);if(!best||a.s>best.s)best=a}
  if(best.t.ok&&best.t.T.length){const h=best.t.h,Q=[...best.t.R,...best.P.filter(p=>p.head&&best.t.R.some(q=>Math.abs(q.cy-p.cy)<25*h&&Math.abs(q.cx-p.cx)<q.w+p.w)),...best.t.T.flatMap(t=>t.cols.flatMap(c=>c.i)),...best.t.T.flatMap(t=>(t.hd||[]).map(w=>({cx:w.x+t.k*w.cy,cy:w.cy,w:3*h,h})))];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of Q){x0=Math.min(x0,p.cx-p.w/2);x1=Math.max(x1,p.cx+p.w/2);y0=Math.min(y0,p.cy-p.h);y1=Math.max(y1,p.cy+p.h)}x0-=2*h;x1+=2*h;y0-=4*h;y1+=3*h;const g=best.g;x0=Math.max(0,x0|0);y0=Math.max(0,y0|0);x1=Math.min(g.w,Math.ceil(x1));y1=Math.min(g.h,Math.ceil(y1));
    if(Math.max(x1-x0,y1-y0)<.8*Math.max(g.w,g.h)||h*1280/Math.max(g.w,g.h)<20){const c=L.cut(g,x0,y0,x1-x0,y1-y0),a=await look(c,best.q,{...o,h:h*1.6,side:Math.min(1280,Math.max(c.w,c.h)*Math.max(1,26/h)),up:3});a.two=1;if(a.s>best.s*.97)best=a}}
  let forced=false,kc=0;const v={},low=[],raw={},say=(k,e)=>{v[k]=e.c.v;raw[k]=e.c.txt;const i=low.indexOf(k);if(i>=0)low.splice(i,1);if(e.c.p<.8||e.c.mn<.55||e.c.lt&&MAIN.includes(k))low.push(k)};if(best.t.ok)for(const[k,e]of Object.entries(best.t.val))say(k,e);
  // the other looks: a line only they read is taken from them, and where they disagree the numbers that add up win
  const oth=seen.filter(a=>a!==best&&a.t.ok&&a.q===best.q);for(const a of oth)for(const[k,e]of Object.entries(a.t.val))if(v[k]==null&&e.c.v!=null&&Object.keys(a.v).filter(z=>v[z]!=null&&a.v[z]===v[z]).length>=2){say(k,e);if(!low.includes(k))low.push(k)}
  if(oth.length){const M=['k','p','c','f'],C=M.map(k=>[best,...oth].map(a=>a.t.val[k]).filter(e=>e&&e.c.v!=null)),dis=M.filter((k,i)=>new Set(C[i].map(e=>e.c.v)).size>1);if(dis.length&&C.every(c=>c.length)){let b=null;const go=(i,w,es)=>{if(i===4){if(L.adds(w)){const q=L.kcal(w),d=Math.min(Math.abs(q.sum-q.k),Math.abs(q.fib-q.k))/Math.max(20,q.k),z=es.reduce((t,e)=>t+e.c.p,0)-12*d;if(!b||z>b.z)b={z,es}}return}for(const e of C[i])go(i+1,{...w,[M[i]]:e.c.v},[...es,e])};go(0,{...v},[]);if(b)M.forEach((k,i)=>{if(v[k]!==b.es[i].c.v)say(k,b.es[i])});for(const k of dis)if(!low.includes(k))low.push(k)}}
  // one of the four main lines has no readable name: a leftover number in the same column that makes the calories add up, if there is only one, is it
  {const miss=['p','c','f'].filter(k=>v[k]==null);if(best.t.ok&&miss.length===1&&v.k>20){const k=miss[0],C=[];for(const a of[best,...oth])if(!C.length)for(const t of a.t.T){const used=new Set(Object.values(a.t.val).map(e=>e.c));for(const c of t.cell||[])if(!used.has(c)&&c.v!=null&&!c.lt&&c.v<=100&&(c.v>2||v.k<60)){const q=L.kcal({...v,[k]:c.v});if(Math.min(Math.abs(q.sum-q.k),Math.abs(q.fib-q.k))<=Math.max(5,q.k*.03))C.push(c)}}if(new Set(C.map(c=>c.v)).size===1){forced=true;v[k]=C[0].v;raw[k]=C[0].txt;low.push(k)}}}
  const rat=L.ratio(best.t.ok?best.t.val:{},v);let odd=[];if(rat){odd=rat.odd=rat.odd.filter(k=>{const o=best.t.val[k].o.v,t=v[k]*rat.r;return!(Math.abs(t-o/10)<=Math.max(.06,.035*o/10)&&Number.isInteger(o)&&o>=10)});for(const k of odd){if(L.fits(v)&&['k','p','c','f'].includes(k))continue;const e=best.t.val[k],fit=x=>x>=.1&&Math.abs(x*rat.r-e.o.v)<=Math.max(.06,.08*e.o.v),C=[...new Set([...oth.map(a=>a.t.val[k]?.c.v).filter(x=>x!=null&&x!==v[k]),...(/[.,]/.test(raw[k]||'')?[]:[v[k]/10,v[k]/100])].map(x=>+x.toFixed(2)))].filter(fit);if(C.length===1)v[k]=C[0];else if(!C.length&&!e.c.lt){const D=L.near1(String(v[k])).filter(x=>x>=.1&&Math.abs(x*rat.r-e.o.v)<=(/\./.test(String(e.o.v))?.06:.55)+rat.r*.06&&!(k==='sf'&&x>v.f)&&!(k==='su'&&x>v.c)&&(!MAIN.includes(k)||L.adds({...v,[k]:x})!==false));if(D.length===1)v[k]=D[0]}if(!low.includes(k))low.push(k)}}
  // calories against the serving column: one digit off, and the main values say which
  {const e=rat&&best.t.val.k,R=rat&&rat.r;if(e&&e.o&&e.o.v>0&&v.k!=null&&Math.abs(v.k*R-e.o.v)>R*.6+.6+.004*e.o.v){const q=L.kcal(v),x=q&&Math.round(q.sum),A=String(v.k),B=String(x);if(!low.includes('k'))low.push('k');if(q&&(A.length===B.length&&[...A].filter((c,i)=>c!==B[i]).length===1||L.adds(v)===false)&&Math.abs(x*R-e.o.v)<=R*.6+.6)v.k=x}}
  const fix=o.mend===false?[]:L.mend(v,raw);if(fix.some(k=>'pcf'.includes(k)&&k.length===1))forced=true;for(const k of fix)if(!low.includes(k))low.push(k);
  // no calories read, the other three are: worked out from them, and marked to check
  if(v.k==null&&best.t.ok&&['p','c','f'].every(k=>v[k]!=null&&!low.includes(k))){forced=true;kc=1;v.k=Math.round(4*v.p+4*v.c+9*v.f);low.push('k')}
  // which column is it. The serving's size in the heading must be the ratio between the two columns; the other way round means the serving column was taken
  const TT=best.t.ok?best.t.T:[],two=TT.some(t=>t.cols.length>1),R0=rat&&rat.r,szs=TT.flatMap(t=>t.sz||[]),nr=(a,b)=>Math.abs(a-b)<=.06*b;let col=!TT.length?'?':two?(TT.some(t=>t.by===100)?'100':'?'):TT.some(t=>t.h100)?'100':'one';
  // the second 100 column
  let alt=null,ast=null,serv=null,un=null;{const t=TT.find(t=>t.alt!=null);if(t){const a={},al=[];for(const[k,e]of Object.entries(best.t.val))if(e.a){a[k]=e.a.v;if(e.a.p<.9||e.a.mn<.75)al.push(k)}if(a.k!=null&&['p','c','f'].filter(k=>a[k]!=null).length>=2){const full=['p','c','f'].every(k=>a[k]!=null);if(full&&L.fits(a)===false&&L.adds(a)===false)for(const k of['k','p','c','f'])if(!al.includes(k))al.push(k);{const q=v.k>0&&a.k>0?v.k/a.k:0,near0=(k)=>v[k]>0&&a[k]>0&&Math.abs(v[k]/a[k]/q-1)<.1,sm=['c','p','f'].filter(near0).length; // cooked in water, every number is divided by about the same: one that is not was misread in one of the two
      if(q&&sm>=1)for(const k of MAIN)if(k!=='na'&&k!=='k'&&v[k]!=null&&a[k]!=null&&Math.abs(v[k]-a[k]*q)>Math.max(.6,.25*a[k]*q,q*.11)){if(!low.includes(k))low.push(k);if(!al.includes(k))al.push(k)}}
      alt={v:a,low:al};ast=t.st;col='100'}}}
  if(!alt&&R0){const n=szs.filter(n=>nr(R0,n/100)).sort((a,b)=>Math.abs(R0-a/100)-Math.abs(R0-b/100))[0];if(n){serv=n;const W=TT.flatMap(t=>(t.hd||[]).map(w=>nz([...w.t].reverse().join(''))));un=[['פרוסה','פרוסה'],['יחידה','יחידה'],['כפ','כף'],['כוס','כוס']].find(([a])=>W.some(w=>w.length>=a.length&&w.length<=a.length+1&&w.endsWith(a)))?.[1]||'מנה'}}
  if(alt);else if(R0&&szs.some(n=>nr(R0,n/100)))col='100';else if(R0&&szs.some(n=>n<95&&nr(R0,100/n)||n>105&&nr(R0,100/n))){for(const[k,e]of Object.entries(best.t.val))if(e.o&&e.o.v!=null&&v[k]!=null)v[k]=e.o.v;else delete v[k];col='swap'}
  // three columns, or a 100 over two of them (dry and cooked, two flavours): only the person knows which one was eaten
  if(!alt&&TT.some(t=>t.cols.length>2||(t.hd||[]).length&&new Set(t.hd.filter(w=>w.is100).map(w=>{let b=0;t.cols.forEach((c,i)=>{if(Math.abs(c.x-w.x)<Math.abs(t.cols[b].x-w.x))b=i});return Math.abs(t.cols[b].x-w.x)<1.6*t.h?b:-1}).filter(i=>i>=0)).size>1))col='?';
  // calories come out of the other three almost to the digit. If they do not, and changing one digit somewhere makes them, that is the digit
  if(L.fits(v)===false&&!two||L.fits(v)===false&&R0){const C=[];for(const k of['k','p','c','f'])for(const x of L.near1(String(v[k]))){if(k!=='k'&&x>100||k==='k'&&x>920)continue;const w={...v,[k]:x};if(L.fits(w)!==true||w.su>w.c+.1||w.sf>w.f+.1)continue;const e=best.t.val[k];if(R0&&e?.o&&e.o.v!=null){const now=Math.abs(v[k]*R0-e.o.v),then=Math.abs(x*R0-e.o.v);if(then>.6+.06*e.o.v||now<=.6+.6*R0&&then>now)continue}C.push([k,x])}if(C.length===1&&C[0][0]==='k'){if(!low.includes('k'))low.push('k')}else if(C.length===1){forced=true;v[C[0][0]]=C[0][1];if(!low.includes(C[0][0]))low.push(C[0][0]);fix.push(C[0][0])}}
  return{v,seen,col,alt,st:ast,serv,un,forced,kc,low,raw,fix,adds:L.adds(v),ratio:rat&&rat.r,odd,best,ml:seen.some(a=>a.P.some(p=>p.kind==='he'&&/100|001/.test(p.txt)&&/(^|[^א-ת])מ["'״׳]{0,2}ל($|[^א-ת])/.test(p.txt)&&!/גר/.test(p.txt))),ms:Date.now()-T0,why:best.t.why}};
// the front of the package: the biggest lines of letters, top to bottom
L.right=r=>{let t='',run='';for(const c of[...r].reverse()){if(/[0-9a-z.,%]/.test(c.ch)){run=c.ch+run;continue}t+=run+(c.ch==='¤'?' ':c.ch);run=''}return(t+run).replace(/\s+/g,' ').trim()};
L.front=async(S,im)=>{const B=(await L.detect(S,im,960,{})).filter(b=>b.w>b.h*1.1&&b.h>9).sort((a,b)=>b.h-a.h).slice(0,24),R=await L.heread(S,B.map(b=>[L.crop(im,b,32,.02),L.crop(im,b,32,.02,.9)]));return B.map((b,i)=>({t:L.right(R[i]),h:b.h,y:b.cy,x:b.cx,p:R[i].reduce((a,c)=>a+c.p,0)/Math.max(1,R[i].length)})).filter(q=>q.t&&q.p>.55)};
if(N_)module.exports=L})(typeof window!=='undefined'?window:globalThis);
