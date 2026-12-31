/* Round 3 of the trial design (Dec 26 2026), from two reels Omri sent: four motions and a dark look.
   Everything here sits on top of the app: it watches the screen and adds to it, and changes no data, no save and no upload.
   1. the light/dark switch, with the new look spreading from the switch like ink (plain switch where the phone can't, or asks for less motion)
   2. one marker that slides between tabs
   3. the shape of the screen while it loads, in place of the word "טוען…"
   4. the video button fills as its exercise's videos go up, then is a button again
   5. permanent deletion of a client: after the existing "are you sure" step, press and hold instead of a tap */
(function(){
  'use strict';
  const R=document.documentElement,KEY='appMode';
  const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$=(s,r)=>Array.from((r||document).querySelectorAll(s));

  // ---------- 1. light / dark ----------
  let want=R.dataset.mode==='dark'?'dark':'light',vt=null,busy=false,guard=0,pend=false;const INK=1600; // ms, both directions
  function apply(m){
    want=m;
    if(m==='dark')R.dataset.mode='dark';else delete R.dataset.mode;
    R.dataset.look=m==='dark'?'midnight':'petrol'; // Dec 30 night, his decision: light is petrol, dark is midnight blue
    try{marks()}catch(e){} // the tab markers take the new colour at once (they kept the old one until the next tab change)
    try{localStorage.setItem(KEY,m)}catch(e){}
    const sw=document.getElementById('modesw');if(sw){sw.setAttribute('aria-checked',String(m==='dark'))}
    const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=getComputedStyle(R).getPropertyValue('--g1').trim()||(m==='dark'?'#04060f':'#042a31'); // the look's own top colour when there is one
  }
  const shown=()=>R.dataset.mode==='dark'?'dark':'light';
  // a ring with a liquid edge: the same number of points in every frame, so the browser can move between them
  function blob(cx,cy,r,ph,N){const p=[];for(let j=0;j<N;j++){const a=j/N*Math.PI*2;
      const w=1+.11*Math.sin(3*a+ph)+.06*Math.sin(7*a-ph*1.7)+.035*Math.sin(13*a+ph*2.3);
      p.push((cx+Math.cos(a)*r*w).toFixed(1)+'px '+(cy+Math.sin(a)*r*w).toFixed(1)+'px')}
    return'polygon('+p.join(',')+')'}
  // One change at a time. While the ink spreads, the switch takes no taps (a tap there does nothing at all), so there is never a second
  // change on top of a first. The state is cleared when the ink ends, when the browser drops it (leaving the page, hiding the app),
  // and in any case a little after the 1.6 s, so the switch can never stay stuck. If the browser refuses the ink, it is a plain switch.
  let ink=null; // the running ink animation: always cancelled when its change ends, however it ends. A leftover one, still aimed at the
  // change's picture after the browser dropped the change (screen resized, app sent to the background), crashed the test browser the
  // moment the next change started (reproduced: zz_resize, zz_two)
  function end(t){if(t&&vt!==t)return;busy=false;vt=null;clearTimeout(guard);if(ink){try{ink.cancel()}catch(e){}ink=null}
    const sw=document.getElementById('modesw');if(sw)sw.removeAttribute('aria-busy');
    if(pend){pend=false;requestAnimationFrame(()=>flip(true))}} // a tap made during the ink: the next change starts only after this one has fully ended
  // Dec 31 (his ask: he likes tapping it again and again): a tap during the ink is no longer lost. It is kept (a second tap takes it back),
  // and the running ink speeds up to finish in about 0.2 s; the next change then starts on its own. Still never two changes at once.
  function flip(fast){
    if(busy){pend=!pend;if(ink){try{ink.playbackRate=Math.max(ink.playbackRate||1,6)}catch(e){}}return}
    const to=shown()==='dark'?'light':'dark';
    if(!document.startViewTransition||reduce()||document.visibilityState!=='visible'){apply(to);return}
    const swb=document.getElementById('modesw'),b=swb.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
    // the far corner is covered only when the ring's narrowest point passes it (about 0.8 of its radius), so the ring grows to 1.3 times
    // that distance and at an even pace: the edge is seen crossing the screen for nearly the whole 1.6 s (his ask: slow enough to take in)
    const far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))*1.27;
    busy=true;swb.setAttribute('aria-busy','true');
    let t;try{t=document.startViewTransition(()=>apply(to))}catch(e){end();apply(to);return}
    vt=t;guard=setTimeout(()=>{if(shown()!==to)apply(to);try{t.skipTransition()}catch(e){}end(t)},INK+2500); // a change the phone left hanging blocks every tap: end it too (Dec 27)
    const fix=()=>{if(vt===t&&shown()!==to)apply(to)};   // the browser refused or dropped it: the new look still comes, plainly (only while this change is still the current one: once it was ended, a later change may already be on screen)
    t.updateCallbackDone.catch(fix);
    t.finished.then(()=>{fix();end(t)},()=>{fix();end(t)});
    t.ready.then(()=>{if(vt!==t)return;const K=12,F=[];for(let k=0;k<=K;k++){const o=k/K,f=Math.pow(o,.85); /* the covered area grows at a near-even pace */F.push({clipPath:blob(x,y,Math.max(1,far*f),k*.55,48),offset:o})}
      try{ink=R.animate(F,{duration:INK,easing:'linear',pseudoElement:'::view-transition-new(root)'});if(fast||pend)ink.playbackRate=6}catch(e){ink=null}}).catch(fix);
  }
  // the app goes to the background or the page is left while the ink runs: drop the ink, keep the new look
  // (the browser drops the change by itself there; this only clears our side, it never cuts a change short itself)
  const drop=()=>{if(vt){const t=vt;if(shown()!==want)apply(want);end(t)}};
  addEventListener('pagehide',drop);document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')drop()});
  const SUN='<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
  const MOON='<svg class="moon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  function addSwitch(){const h=document.querySelector('header');if(!h||document.getElementById('modesw'))return;
    const b=document.createElement('button');b.id='modesw';b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-label','החלפה בין בהיר לכהה');
    b.setAttribute('aria-checked',String(want==='dark'));b.innerHTML='<span class="knob">'+SUN+MOON+'</span>';
    b.addEventListener('click',ev=>{ev.stopPropagation();flip()});
    const before=document.getElementById('chpw')||document.getElementById('logout');before&&before.parentNode===h?h.insertBefore(b,before):h.appendChild(b)}
  // another tab or window changed it
  addEventListener('storage',e=>{if(e.key===KEY&&e.newValue&&e.newValue!==shown()){drop();apply(e.newValue)}});

  // ---------- 2. the sliding tab marker ----------
  const GROUPS=[['nav','button[aria-current=page]:not([hidden])'],['.ctabs','.ctab[aria-selected=true]'],['.chips','.chip[aria-pressed=true]']];
  const last=new Map();
  function keyOf(g,sel){if(sel==='nav')return'nav';if(sel==='.ctabs')return'ctabs';
    return'chips:'+(g.getAttribute('aria-label')||(g.querySelector('[data-range]')?'range':g.querySelector('[data-sample]')?'sample':g.querySelector('[data-day]')?'day':'x'))}
  const tm=p=>'translateX('+p.x+'px) scaleX('+(p.w/100)+')'; // the marker is 100px wide; position and width are one transform
  document.addEventListener('touchstart',()=>{},{passive:true});
  function marks(){
    for(const [sel,act] of GROUPS)for(const g of $$(sel)){
      const a=g.querySelector(':scope>'+act);let m=g.querySelector(':scope>.tmark');
      if(!a||!g.offsetParent&&getComputedStyle(g).position!=='fixed'){if(m){m.remove();g.classList.remove('hasmark')}continue}
      if(!g.classList.contains('hasmark'))g.classList.add('hasmark'); // first: the class makes the row the marker's frame, and the position is read in that frame
      const k=keyOf(g,sel),pos={x:a.offsetLeft,w:a.offsetWidth};
      if(!m){m=document.createElement('span');m.className='tmark';m.setAttribute('aria-hidden','true');g.classList.add('hasmark');g.appendChild(m);
        const p=last.get(k)||pos;m.style.transition='none';m.style.transform=tm(p);m.getBoundingClientRect();m.style.transition=''}
      m.style.color=getComputedStyle(a).color;
      if(m._x!==pos.x||m._w!==pos.w){m._x=pos.x;m._w=pos.w;m.style.transform=tm(pos)}
      last.set(k,pos)}
  }

  // ---------- 3. the loading shape ----------
  const CARD='<span class="skc"><span></span><span></span><span></span></span>';
  function skel(){for(const e of $$('.empty')){if(e.classList.contains('skel'))continue;const t=(e.textContent||'').trim();if(!/^טוען/.test(t))continue;
      e.classList.add('skel');e.setAttribute('role','status');
      const s=document.createElement('span');s.className='skt';while(e.firstChild)s.appendChild(e.firstChild);e.appendChild(s);
      const b=document.createElement('span');b.className='skb';b.setAttribute('aria-hidden','true');
      b.innerHTML=(e.parentNode&&e.parentNode.id==='main'&&!document.querySelector('#main>.chead')?'<span class="skh"><span></span></span>':'')+CARD+CARD+CARD;e.appendChild(b)}}

  // ---------- 4. upload progress that moves smoothly ----------
  // The queue reports progress in steps (a piece at a time). Every bar and number here instead moves on its own, at the speed the upload
  // is running (from the queue's own time-left estimate, or from the steps so far), and is corrected each time the real figure arrives.
  // To stay true it never runs more than 2.5 seconds (and 12 points) ahead of the real figure, never shows 100% before the file is in, goes back only when the real figure itself goes back
  // (an upload that starts a piece over),
  // and stands still while an upload waits or has stopped.
  const SM=new Map();let raf=0,lastT=0;
  function track(now){const Q=window.APP_QUEUE,items=Q&&Q.list?Q.list():[];const live=new Set();
    for(const m of items){live.add(m.qid);const p=+m.pct||0;let s=SM.get(m.qid);
      if(!s){s={d:p,pct:p,t:now,rate:m.state==='up'&&m.left>0?(100-p)/m.left:0};SM.set(m.qid,s)}
      if(p!==s.pct){const dt=(now-s.t)/1000,r=dt>.05?(p-s.pct)/dt:0;
        s.rate=m.state==='up'&&m.left>0?(100-p)/m.left:(s.rate?s.rate*.6+Math.max(0,r)*.4:Math.max(0,r));s.pct=p;s.t=now}
      s.state=m.state;s.gone=0}
    for(const [q,s] of SM)if(!live.has(q)){if(!s.gone)s.gone=now;if(now-s.gone>1500)SM.delete(q)}
    return items}
  function step(s,now,dt){
    if(s.gone){s.d=Math.min(100,s.d+(100-s.d)*Math.min(1,dt*8)+dt*40);return s.d}         // in: run to 100
    const cap=Math.min(99,s.pct+12);if(s.d>cap+.5){s.d+=(cap-s.d)*Math.min(1,dt*6);return s.d} // the upload started a piece over (real figure went back): follow it down, never stay far ahead
    if(s.state==='err'||s.state==='wait'){s.d=Math.max(s.d,s.pct);return s.d}               // stopped or waiting: no guessing
    const pred=Math.min(99,s.pct+Math.max(0,Math.min(s.rate*(now-s.t)/1000,s.rate*2.5,12))); // at most 2.5 s, and 12 points, ahead of the last real figure
    const tgt=Math.max(s.d,pred,s.pct);s.d+= (tgt-s.d)*Math.min(1,dt*5);return s.d}
  const pc=v=>Math.floor(v)+'%';
  // busy: something still moves. A line that stands still (a slow or stuck piece) stops the frame-by-frame work; the queue's own signal, once a second and at every step, starts it again
  function paintUp(now,dt){const items=track(now);let busy=false;
    for(const s of SM.values()){const d0=s.d;step(s,now,dt);if((s.gone&&s.d<100)||(!s.gone&&s.d>Math.min(99,s.pct+12)+.5)||((s.state==='up'||s.state==='prep')&&(!dt||s.d-d0>.002||(s.rate>0&&now-s.t<2500))))busy=true}
    // the add button of each exercise
    for(const l of $$('label.vup').filter(l=>{const i=l.querySelector('input[data-vup]');return i&&!/\|/.test(i.dataset.vup)})){ /* the add button only, not each video's own replace button */
      const box=l.closest('section[data-e]')||l.closest('.ex')||l.parentNode;
      const qs=new Set([...$$('[data-qwait]',box).map(x=>x.dataset.qwait),...$$('video[src^="queue:"],img[src^="queue:"]',box).map(x=>x.getAttribute('src').slice(6))]);
      for(const q of l._qs||[])if(SM.has(q)&&SM.get(q).gone)qs.add(q); // a video that just finished: show it reach 100 first
      const act=items.filter(m=>qs.has(m.qid)&&m.state!=='err'&&m.state!=='done'),fin=[...qs].filter(q=>SM.has(q)&&SM.get(q).gone&&SM.get(q).d<100);
      let p=l.querySelector(':scope>.vprog');
      if(!act.length&&!fin.length){if(p){p.remove();l.classList.remove('upng')}l._qs=null;continue}
      l._qs=[...qs];const all=[...act.map(m=>m.qid),...fin],n=act.length||1;
      const d=all.reduce((a,q)=>a+SM.get(q).d,0)/all.length;
      const t=!act.length?'הועלה':act.every(m=>m.state==='wait')?'בתור':(act.some(m=>m.state==='up')?'מעלה':'מכין')+(n>1?' '+n:''); /* short, so it fits the small button: 'מעלה 45%', 'מעלה 2 · 30%' */
      if(!p){p=document.createElement('span');p.className='vprog';p.setAttribute('aria-hidden','true');p.innerHTML='<b></b>';l.appendChild(p);l.classList.add('upng')}
      const txt=t==='בתור'||t==='הועלה'?t:t+(n>1?' · ':' ')+pc(d);if(p.firstChild.textContent!==txt)p.firstChild.textContent=txt;p.style.setProperty('--p',d.toFixed(2)+'%')}
    // the home card, the small pill above the menu, and the line under each video
    for(const e of $$('.upbar[data-q]')){const s=SM.get(e.dataset.q);if(!s)continue;const i=e.querySelector('i');if(i)i.style.width=s.d.toFixed(2)+'%';e.setAttribute('aria-valuenow',String(Math.floor(s.d)))}
    for(const e of $$('[data-qt],[data-qwait]')){const s=SM.get(e.dataset.qt||e.dataset.qwait);if(!s||s.gone)continue;const t=e.textContent,u=t.replace(/\d+%/,pc(s.d));if(u!==t)e.textContent=u}
    const pill=document.getElementById('uppill');if(pill){const a=[...SM.values()].filter(s=>!s.gone);if(a.length){const t=pill.textContent,u=t.replace(/\d+%$/,pc(a.reduce((x,s)=>x+s.d,0)/a.length));if(u!==t)pill.textContent=u}}
    return busy}
  function loop(now){const dt=Math.min(.1,lastT?(now-lastT)/1000:0);lastT=now;raf=0;if(paintUp(now,dt))raf=requestAnimationFrame(loop);else lastT=0}
  function upFill(){const now=performance.now();if(!raf){paintUp(now,0);raf=requestAnimationFrame(loop)}else paintUp(now,0)}
  addEventListener('uploadq',upFill); // runs right after the app's own repaint, so a fresh repaint never shows the older figure

  // ---------- 5. press and hold to delete for good ----------
  const HOLD=1500;
  // a plain tap (or Enter, or anything that only clicks) never reaches the app's delete: only a finished hold does
  addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-delgo]');if(b&&!b._held){e.stopImmediatePropagation();e.preventDefault();if(!b.classList.contains('holding'))say(b,'צריך להחזיק לחוץ עד שהפס מתמלא')}},true);
  function say(b,t){const s=b.querySelector('span');if(s)s.textContent=t;clearTimeout(b._st);b._st=setTimeout(()=>{if(!b.classList.contains('holding')&&s)s.textContent=b._label},2200)}
  function start(b){if(b.disabled||b._timer)return;b.classList.add('holding');const s=b.querySelector('span');if(s)s.textContent='ממשיכים להחזיק…';
    b._timer=setTimeout(()=>{b._timer=null;b.classList.remove('holding');if(!b.isConnected||b.disabled)return;if(s)s.textContent=b._label;
      try{navigator.vibrate&&navigator.vibrate(25)}catch(e){}b._held=true;try{b.click()}finally{b._held=false}},HOLD)}
  function stop(b){if(!b._timer)return;clearTimeout(b._timer);b._timer=null;b.classList.remove('holding');say(b,'שחררת מוקדם, לא נמחק')}
  function holdBtns(){for(const b of $$('[data-delgo]')){if(b.classList.contains('hold'))continue;
      b.classList.add('hold');b.style.setProperty('--hold',HOLD+'ms');b._label='להחזיק לחוץ למחיקה לצמיתות';
      b.innerHTML='<span>'+b._label+'</span>';b.setAttribute('aria-label','מחיקה לצמיתות: להחזיק לחוץ שנייה וחצי');
      b.addEventListener('pointerdown',e=>{if(e.button===0){try{b.setPointerCapture(e.pointerId)}catch(_){}start(b)}});
      b.addEventListener('pointerup',()=>stop(b));b.addEventListener('pointercancel',()=>stop(b));
      b.addEventListener('lostpointercapture',()=>stop(b));
      b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();if(e.clientX<r.left-12||e.clientX>r.right+12||e.clientY<r.top-12||e.clientY>r.bottom+12)stop(b)});
      b.addEventListener('contextmenu',e=>e.preventDefault());
      b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();start(b)}});
      b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')stop(b)});
      b.addEventListener('blur',()=>stop(b))}}

  // ---------- the top bar: one row when everything fits, two rows during a workout or with a long name ----------
  const vis=e=>e&&!e.hidden&&e.offsetWidth>0;
  function bar(){const h=document.querySelector('header');if(!h)return;
    const clock=vis(document.getElementById('hclock'));let two=clock;
    if(!two){const who=h.querySelector('.who'),nm=[document.getElementById('clname'),document.getElementById('cl')].find(vis);
      if(who&&nm){const cs=getComputedStyle(h),gap=parseFloat(cs.columnGap)||0,pad=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight);
        const others=[...h.children].filter(e=>e!==who&&vis(e)&&getComputedStyle(e).position!=='absolute');
        const avail=h.clientWidth-pad-others.reduce((a,e)=>a+e.offsetWidth+gap,0);
        const wg=parseFloat(getComputedStyle(who).columnGap)||0,parts=[...who.children].filter(e=>vis(e)&&getComputedStyle(e).position!=='absolute');
        const need=parts.reduce((a,e)=>a+(e===nm?e.scrollWidth:e.offsetWidth),0)+wg*Math.max(0,parts.length-1); // logo, any mark, and the whole name
        two=need>avail+1}}
    if(h.classList.contains('two')!==two)h.classList.toggle('two',two);
    const hh=h.offsetHeight+'px';if(R.style.getPropertyValue('--hh')!==hh)R.style.setProperty('--hh',hh)}
  if(window.ResizeObserver)addEventListener('DOMContentLoaded',()=>{const h=document.querySelector('header');if(h)new ResizeObserver(()=>soon(['bar'])).observe(h)});

  // ---------- wiring: one pass per frame after the screen changes ----------
  let q=false;
  // ---------- the app's name and logo on the sign-in screens ----------
  // the sign-in, sign-up and new-password screens are built by the app each time; the photo on top gets the logo and the name at its
  // bottom corner, from the one place they are set (brand.json, written into the page's app-brand line and the top bar's logo)
  function brandLogin(){const L=document.getElementById('login');if(!L||L.querySelector(':scope>.lphoto'))return;
    const m=document.querySelector('meta[name=app-brand]'),name=m?m.content:'',lg=document.querySelector('header .logo');
    const d=document.createElement('div');d.className='lphoto';
    d.innerHTML='<p class="lbrand" dir="ltr"><span class="lmark" aria-hidden="true"></span><b></b></p>';
    if(lg)d.querySelector('.lmark').innerHTML=lg.innerHTML;d.querySelector('b').textContent=name;
    L.insertBefore(d,L.firstChild);L.classList.add('hasphoto')}
  // ---------- his back photo behind the top of the home screen (his pick, design rounds 13 to 21) ----------
  // only on the client's home: the photo sits behind the greeting and the first card, and scrolls away with the page
  function homePhoto(){const on=!!document.querySelector('nav [data-tab=home][aria-current=page]')&&!!document.querySelector('#main>.hero:first-child')&&!document.querySelector('#main .nscr');
    if(document.body.classList.contains('homeph')!==on)document.body.classList.toggle('homeph',on);
    if(on){const h=document.querySelector('#main>.hero:first-child');if(h&&!h.querySelector(':scope>.hsh')){const i=document.createElement('i');i.className='hsh';i.setAttribute('aria-hidden','true');h.insertBefore(i,h.firstChild)}heroMove()}}
  // the photo scrolls slower than the page (0.55 of its speed) and darkens after 270 px, so the page rises over it; with less motion asked for, it simply scrolls
  let hf=0;function heroMove(){if(!document.body.classList.contains('homeph'))return;const h=document.querySelector('#main>.hero:first-child');if(!h)return;
    const s=Math.max(0,scrollY);h.style.setProperty('--hy',(reduce()?0:s*.45).toFixed(1)+'px');h.style.setProperty('--hd',Math.min(1,Math.max(0,(s-270)/160)).toFixed(2))}
  addEventListener('scroll',()=>{if(!hf&&document.body.classList.contains('homeph'))hf=requestAnimationFrame(()=>{hf=0;heroMove()})},{passive:true});
  // Each part runs only when its own piece of the screen changed (it used to run all of them over the whole screen after every change,
  // its own small changes included, which then started a second pass for nothing). A resize, the fonts arriving and the first pass run all.
  const ALL=['sw','login','bar','skel','hold','up','marks'];
  let need=new Set(ALL);
  function pass(){q=false;const n=need;need=new Set();homePhoto();
    if(n.has('sw'))addSwitch();if(n.has('login'))brandLogin();if(n.has('bar'))bar();if(n.has('skel'))skel();if(n.has('hold'))holdBtns();if(n.has('up'))upFill();if(n.has('marks'))marks()}
  function soon(parts){(parts||ALL).forEach(x=>need.add(x));if(!q){q=true;requestAnimationFrame(pass)}}
  // what this file adds to the screen itself, and the classes it sets: never a reason for another pass
  const OWN='.tmark,.vprog,.lphoto,.skt,.skb,#modesw,.hsh',MC=new Set(['hasmark','upng','holding','homeph','two','skel','hold','hasphoto']);
  const GSEL=GROUPS.map(g=>g[0]).join(','),UPSEL='label.vup,.upbar[data-q],[data-qt],[data-qwait],#uppill';
  const has=(e,sel)=>e.matches(sel)||!!e.querySelector(sel);
  function look(recs){const p=new Set(),hd=document.querySelector('header');
    for(const r of recs){const t=r.target;if(t.nodeType!==1)continue;
      if(r.type==='attributes'){
        if(r.attributeName==='class'){const o=new Set((r.oldValue||'').split(/\s+/).filter(Boolean)),c=new Set(t.classList);let other=false;
          for(const x of o)if(!c.has(x)&&!MC.has(x))other=true;for(const x of c)if(!o.has(x)&&!MC.has(x))other=true;if(!other)continue}
        if(t.closest(OWN))continue;
        if(hd&&(hd.contains(t)||t.contains(hd))){p.add('bar');p.add('sw')}
        if(t.closest(GSEL)||t.querySelector(GSEL))p.add('marks');
        if(t.querySelector(UPSEL))p.add('up');
        continue}
      // children added or removed
      const added=[...r.addedNodes].filter(x=>x.nodeType===1),gone=[...r.removedNodes].filter(x=>x.nodeType===1);
      if(added.length+gone.length&&[...added,...gone].every(x=>x.matches(OWN)))continue;   // only this file's own pieces came or went
      if(t.closest(OWN))continue;
      if(hd&&(hd.contains(t)||added.some(x=>x.contains(hd)))){p.add('bar');p.add('sw')}
      if(t.closest(GSEL))p.add('marks');
      if(t.closest(UPSEL))p.add('up'); // the app wrote its own (stepwise) figure into an upload line: put the smooth one back at once
      for(const x of added){if(x.matches(OWN))continue;
        if(has(x,GSEL))p.add('marks');if(has(x,'#login')||t.closest('#login'))p.add('login');if(has(x,'.empty'))p.add('skel');
        if(has(x,'[data-delgo]'))p.add('hold');if(has(x,UPSEL)||has(x,'video[src^="queue:"],img[src^="queue:"]'))p.add('up')}}
    if(p.size)soon([...p]);else if(!q)homePhoto()}
  new MutationObserver(look).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['aria-current','aria-selected','aria-pressed','hidden','class']});
  addEventListener('resize',()=>soon());
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>soon());
  pass();
})();
