// Connects the app to its own database (Supabase): sign-in, data, live updates between phones, photos and videos.
// The app talks to window.claude.use('db' | 'assets' | 'user'), the same interface it had before, so the app code barely changes.
(function(){
  const C=window.APP_CONFIG||{};
  const ready=C.url&&C.key&&!/YOUR_/.test(C.url+C.key);
  // read before the client below clears it: a password-reset link brings the person back with type=recovery, an old one with an error code
  const RESET=/(^|[#&?])type=recovery(&|$)/.test(location.hash),RESET_BAD=/error_code=otp_expired|error=access_denied/.test(location.hash);
  const sb=ready&&window.supabase?window.supabase.createClient(C.url,C.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
    // a request that hangs on a weak connection gives up after 20 seconds, so it can be tried again. The sign-in's own requests too: every
    // other request waits for a sign-in that is being renewed, so one that hangs held up the opening and every save
    global:{fetch:(u,o={})=>{if(!/\/(rest|auth)\/v1\//.test(String(u))||o.signal)return fetch(u,o);const a=new AbortController(),t=setTimeout(()=>a.abort(),/\/auth\//.test(String(u))?45000:20000);return fetch(u,{...o,signal:a.signal}).finally(()=>clearTimeout(t))}}}):null;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const parent=p=>p.replace(/\/[^/]+$/,''),idOf=p=>p.slice(p.lastIndexOf('/')+1);

  // ---------- sign-in screen ----------
  const KEY_RE=/^k[a-z0-9]{6,}$/; // the personal key at the end of a client's link
  function pendingKey(){const h=decodeURIComponent(location.hash.slice(1));if(KEY_RE.test(h)){try{localStorage.setItem('pkey',h)}catch{}return h}try{return localStorage.getItem('pkey')}catch{return null}}
  function overlay(html){let o=document.getElementById('login');if(!o){o=document.createElement('div');o.id='login';document.body.appendChild(o)}o.innerHTML=html;return o}
  const CSS='#login{position:fixed;inset:0;z-index:100;background:var(--bg,#fff);color:var(--ink,#111);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto}'+
    '#login .box{width:100%;max-width:380px}#login h1{font:800 28px Rubik,Heebo,sans-serif;margin:0 0 4px}#login p{color:var(--mut,#666);margin:0 0 16px}'+
    '#login label{display:block;font-size:14px;margin:10px 0 4px}#login input{width:100%;box-sizing:border-box;min-height:48px;font-size:16px;border:1px solid var(--line,#ccc);border-radius:12px;padding:10px 12px;background:var(--field,#fff);color:inherit}'+
    '#login button{width:100%;min-height:50px;border:0;border-radius:14px;font:700 17px Heebo,sans-serif;margin-top:16px;cursor:pointer}#login .pri{background:var(--acc,#ff5a1f);color:#fff}#login .lnk{background:none;color:var(--acc,#ff5a1f);margin-top:10px;min-height:40px;font-weight:600}'+
    '#login .eye{width:auto;min-height:44px;margin-top:0;padding:0 4px;font-size:15px}#login .err{color:var(--dn,#c62828);font-size:14px;min-height:20px;margin-top:8px}#logout,#chpw{background:none;border:0;color:var(--mut,#666);font-size:13px;padding:6px;cursor:pointer;white-space:nowrap}';
  function css(){if(!document.getElementById('logincss')){const st=document.createElement('style');st.id='logincss';st.textContent=CSS;document.head.appendChild(st)}}
  const EYE='<button class="eye" type="button" id="leye" aria-pressed="false" aria-label="הצגת הסיסמה"></button>';
  const EY=on=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>'+(on?'':'<path d="M4 4l16 16"/>')+'</svg>';
  // closed at the bottom of the sign-up. A DRAFT: what the app keeps, in plain words. The legal wording itself waits for a lawyer
  const LEGAL='<details class="lgl"><summary>מה נשמר ומי רואה</summary><p>האפליקציה שומרת את מה שממלאים בה: משקל, תזונה, שינה, אימונים, תשובות, תמונות וסרטונים. המאמן רואה את המידע כדי ללוות אותך. אפשר לבקש מהמאמן לראות, לתקן או למחוק אותו. זו טיוטה, הנוסח המלא עוד לא מוכן.</p></details>';
  function signInScreen(){
    css();
    return new Promise(done=>{
      let mode=pendingKey()?'up':'in';
      const draw=(msg)=>{const up=mode==='up',em0=document.getElementById('lem')?.value||'';const o=overlay('<form class="box" novalidate><h1>'+(up?'הרשמה':'כניסה')+'</h1>'+(up?'':'<p>עם האימייל והסיסמה שבחרת בהרשמה.</p>')+
        '<label for="lem">אימייל</label><input id="lem" type="email" autocomplete="email" inputmode="email" dir="ltr" required>'+
        '<label for="lpw">סיסמה'+(up?', לפחות 6 תווים':'')+'</label><div class="pwf"><input id="lpw" type="password" autocomplete="'+(up?'new-password':'current-password')+'" dir="ltr" autocapitalize="none" autocorrect="off" spellcheck="false" required>'+EYE+'</div>'+
        '<div class="err" role="alert">'+esc(msg||'')+'</div><button class="pri" type="submit">'+(up?'הרשמה וכניסה':'כניסה')+'</button>'+
        '<button class="lnk" type="button" id="lsw">'+(up?'יש לי כבר חשבון, כניסה':'עוד לא נרשמתי, להרשמה')+'</button>'+
        (up?'':'<button class="lnk" type="button" id="lforgot" style="margin-top:0">שכחתי סיסמה</button>')+(up?LEGAL:'')+'</form>');
        eye(o);o.querySelector('#lem').value=em0; // the address typed before switching between sign-in and sign-up stays
        const fg=o.querySelector('#lforgot');if(fg)fg.onclick=async()=>{const em=o.querySelector('#lem').value.trim(),er=o.querySelector('.err');
          if(!em){er.textContent='קודם כותבים את האימייל, ואז לוחצים שוב על "שכחתי סיסמה".';o.querySelector('#lem').focus();return}
          fg.disabled=true;er.textContent='';let e;try{e=(await sb.auth.resetPasswordForEmail(em,{redirectTo:'https://fialafit.github.io/coach_app/'})).error}catch(x){e=x}fg.disabled=false;
          er.textContent=!e?'אם האימייל הזה רשום, נשלח אליו קישור לבחירת סיסמה חדשה.':/rate|seconds|limit/i.test(e.message||'')||e.status===429?'נשלחו יותר מדי בקשות. אפשר לנסות שוב מאוחר יותר.':'השליחה לא הצליחה. אפשר לפנות למאמן.'};
        o.querySelector('#lsw').onclick=()=>{mode=up?'in':'up';draw()};
        o.querySelector('form').onsubmit=async e=>{e.preventDefault();const em=o.querySelector('#lem').value.trim(),pw=o.querySelector('#lpw').value,b=o.querySelector('.pri'),er=o.querySelector('.err');
          if(!em||!pw){er.textContent='צריך למלא אימייל וסיסמה';return}b.disabled=true;b.textContent='רגע…';
          let r;try{r=up?await sb.auth.signUp({email:em,password:pw}):await sb.auth.signInWithPassword({email:em,password:pw})}catch(x){r={error:x}}
          if(r.error||!r.data?.session){b.disabled=false;b.textContent=up?'הרשמה וכניסה':'כניסה';
            const m=(r.error?.message||'').toLowerCase();
            er.textContent=!r.error&&up?'ההרשמה התקבלה, אבל צריך לאשר אותה במייל. אפשר לבקש מהמאמן לבדוק את ההגדרות.':
              netErr(r.error)?'אין חיבור לאינטרנט כרגע. אפשר לנסות שוב עוד רגע.':/rate|too many|seconds/.test(m)||r.error?.status===429?'היו יותר מדי ניסיונות. אפשר לנסות שוב בעוד כמה דקות.':/not confirmed/.test(m)?'ההרשמה עוד לא אושרה במייל. אפשר לבדוק את תיבת המייל, גם בספאם, או לפנות למאמן.':
              /already|registered|exists/.test(m)?'האימייל הזה כבר רשום. אפשר לעבור לכניסה.':/invalid login|credentials/.test(m)?'האימייל או הסיסמה לא נכונים.':/password/.test(m)?'הסיסמה צריכה להיות לפחות 6 תווים.':/email/.test(m)?'האימייל לא נראה תקין.':'משהו לא הצליח. אפשר לנסות שוב.';return}
          o.remove();done(r.data.session)}};
      draw(RESET_BAD?'הקישור לאיפוס כבר לא תקף. אפשר לבקש קישור חדש ב"שכחתי סיסמה".':'');
    });
  }
  function eye(o){o.querySelector('#leye').onclick=()=>{const i=o.querySelector('#lpw'),b=o.querySelector('#leye'),show=i.type==='password';i.type=show?'text':'password';b.setAttribute('aria-label',show?'הסתרת הסיסמה':'הצגת הסיסמה');b.innerHTML=EY(show);b.setAttribute('aria-pressed',show)};o.querySelector('#leye').innerHTML=EY(false)}
  // after a reset link: choose a new password, then go on into the app
  function newPasswordScreen(inApp){css();return new Promise(done=>{
    const o=overlay('<form class="box" novalidate><h1>סיסמה חדשה</h1><p>'+(inApp?'מהיום נכנסים עם הסיסמה הזו בכל מכשיר.':'בוחרים סיסמה חדשה וממשיכים לאפליקציה.')+'</p><label for="lpw">סיסמה (לפחות 6 תווים)</label><div class="pwf"><input id="lpw" type="password" autocomplete="new-password" dir="ltr" autocapitalize="none" autocorrect="off" spellcheck="false" required>'+EYE+'</div><div class="err" role="alert"></div><button class="pri" type="submit">'+(inApp?'שמירת הסיסמה':'שמירה וכניסה')+'</button>'+(inApp?'<button class="lnk" type="button" id="lback">ביטול</button>':'')+'</form>');
    eye(o);if(inApp)o.querySelector('#lback').onclick=()=>{o.remove();done(false)};
    o.querySelector('form').onsubmit=async e=>{e.preventDefault();const pw=o.querySelector('#lpw').value,b=o.querySelector('.pri'),er=o.querySelector('.err');
      if(pw.length<6){er.textContent='הסיסמה צריכה להיות לפחות 6 תווים.';return}b.disabled=true;let x;try{x=(await sb.auth.updateUser({password:pw})).error}catch(y){x=y}
      if(x){b.disabled=false;er.textContent=/different|same/i.test(x.message||'')?'זו הסיסמה הקודמת. צריך לבחור אחרת.':'השמירה לא הצליחה. אפשר לנסות שוב.';return}
      if(inApp){o.innerHTML='<div class="box"><h1>הסיסמה הוחלפה</h1><p role="status">מעכשיו נכנסים עם הסיסמה החדשה.</p><button class="pri" type="button">חזרה לאפליקציה</button></div>';o.querySelector('.pri').onclick=()=>{o.remove();done(true)};return}o.remove();done(true)}})}
  // no connection while opening: say so and go on by itself when it is back, instead of asking for a password
  const netErr=e=>!!e&&(e.name==='AuthRetryableFetchError'||!e.code&&/fetch|network|load failed|abort|time/i.test(e.message||''));
  function noNet(){css();const o=overlay('<div class="box"><h1>אין חיבור כרגע</h1><p>האפליקציה תמשיך לבד כשהחיבור יחזור.</p><button class="pri" type="button" id="retry">לנסות שוב</button></div>');
    const go=()=>fetch('config.js?p='+Date.now(),{cache:'no-store'}).then(r=>{if(r.ok)location.reload()}).catch(()=>{}); // start again only once the site answers
    addEventListener('online',go);setInterval(go,10000);o.querySelector('#retry').onclick=go;return new Promise(()=>{})}
  async function session(){
    if(!sb&&(!window.APP_CONFIG||!window.supabase))return noNet(); // a file didn't arrive
    if(!sb){overlay('<div class="box"><h1>האתר עוד לא מחובר</h1><p>צריך למלא את הכתובת והמפתח בקובץ config.js.</p></div>');return new Promise(()=>{})}
    let data,error;for(;;){({data,error}=await sb.auth.getSession());if(data?.session||!netErr(error))break;await noNet()}let s=data?.session;if(s&&RESET)await newPasswordScreen();if(!s)s=await signInScreen();
    // a client's personal link connects this login to their data, once
    const k=pendingKey();if(k){try{let r=await sb.rpc('claim_client',{k});for(let i=0;i<3&&netErr(r.error);i++){await new Promise(z=>setTimeout(z,1500));r=await sb.rpc('claim_client',{k})}if(r.data)try{localStorage.removeItem('pkey')}catch{}}catch{}}
    askAhead('is_owner',askOwner);askAhead('team',()=>readCol('team'));askAhead('clients',()=>readCol('clients'));askAhead('config/app',()=>readDoc('config/app'));
    try{const e=await sb.rpc('ended');window.APP_ENDED=!!e.data}catch{}
    addLogout();return s;
  }
  function addLogout(){if(document.getElementById('logout'))return;const h=document.querySelector('header');if(!h)return;const b=document.createElement('button');b.id='logout';b.type='button';b.textContent='יציאה';
    b.onclick=async()=>{if(!confirmLogout())return;b.disabled=true;
      try{await Promise.race([window.APP_PUSH?.forget?.(),new Promise(r=>setTimeout(r,2500))])}catch{} // no more notifications here for this account
      let r;try{r=await sb.auth.signOut({scope:'local'})}catch(e){r={error:e}} // only this phone, as the question says; other devices stay signed in
      try{if(r?.error)Object.keys(localStorage).filter(k=>/^sb-.*-auth-token/.test(k)).forEach(k=>localStorage.removeItem(k)); // no connection: sign out here all the same
        localStorage.removeItem('pkey')}catch{}location.hash='';location.reload()};
    css();const c=document.createElement('button');c.id='chpw';c.type='button';c.textContent='החלפת סיסמה';c.onclick=()=>newPasswordScreen(true);h.appendChild(c);h.appendChild(b)}
  function confirmLogout(){try{return window.confirm('לצאת מהחשבון בטלפון הזה?')}catch{return true}}

  // ---------- data: documents addressed by path, like before ----------
  const docL=new Map(),colL=new Map(); // path -> Set(listener), col -> {rows:Map,subs:Set}
  const snapDoc=(p,d)=>({id:idOf(p),exists:d!==undefined&&d!==null,data:()=>d==null?undefined:JSON.parse(JSON.stringify(d)),metadata:{fromCache:false,hasPendingWrites:false}});
  const snapCol=rows=>{const docs=[...rows.entries()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(([p,d])=>snapDoc(p,d));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}}};
  function emitPath(p,d){ // d undefined = removed
    const ds=docL.get(p);if(ds)ds.last=JSON.stringify(d),ds.forEach(l=>{try{l(snapDoc(p,d))}catch(e){console.error(e)}});
    const c=colL.get(parent(p));if(c&&c.over)c.over.set(p,d);if(c&&c.loaded){if(d===undefined)c.rows.delete(p);else c.rows.set(p,d);c.subs.forEach(l=>{try{l(snapCol(c.rows))}catch(e){console.error(e)}})}}
  // opening: the first questions to the database go out together, instead of each waiting for the one before it.
  // Every answer is used once, by whoever asks for it within 10 seconds; after that (or after an error) it is asked again as usual.
  const ahead=new Map(),askAhead=(k,f)=>{const r=f();r.catch(()=>{});ahead.set(k,{r,t:Date.now()})},take=(k,f)=>{const a=ahead.get(k);ahead.delete(k);return a&&Date.now()-a.t<10000?a.r:f()};
  const fetchCol=col=>take(col,()=>readCol(col)),fetchDoc=p=>take(p,()=>readDoc(p));
  async function askOwner(){const {data,error}=await sb.rpc('is_owner');if(error)throw error;return!!data}
  async function readCol(col){const rows=new Map();for(let from=0;;from+=1000){const {data,error}=await sb.from('docs').select('path,data').eq('col',col).order('path').range(from,from+999);if(error)throw error;data.forEach(r=>rows.set(r.path,r.data));if(data.length<1000)break}return rows}
  async function readDoc(p){const {data,error}=await sb.from('docs').select('data').eq('path',p).maybeSingle();if(error)throw error;return data?data.data:undefined}
  // This phone's own writes: one at a time per document, in the order they were made. Until they are through, and after, an older
  // answer that arrives late (a slow read, or the live channel repeating an earlier save) must not bring back the previous state.
  const W=new Map();let seq=0;
  const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort((a,b)=>a[0]<b[0]?-1:1)):v);
  const mine=p=>{let w=W.get(p);if(!w)W.set(p,w={q:Promise.resolve(),n:0,s:0,t:0,c:null,v:undefined,old:[]});return w};
  function wrote(p,d){const w=mine(p);if(w.c!=null)w.old=[...w.old.slice(-19),w.c];w.v=d;w.c=d===undefined?'':canon(d);w.s=++seq;w.t=Date.now()}
  function write(p,f){const w=mine(p);w.n++;const r=w.q.then(f);w.q=r.then(()=>{},()=>{});
    return r.then(async d=>{w.n--;wrote(p,d);if(!w.n)emitPath(p,d)},async e=>{w.n--;const c=colL.get(parent(p));if(c)c.off=true;if(!w.n&&w.s)after(p);throw e})}
  const lateEcho=(p,d)=>{const w=W.get(p);if(!w)return false;if(w.n)return true;const c=d===undefined?'':canon(d);return c!==w.c&&Date.now()-w.t<30000&&w.old.includes(c)};
  // what the server sends is told to the screens only when it differs from what they already have: coming back to the app, or the echo of
  // this phone's own save, used to redraw everything again for nothing. After a save that failed the screen may show more than was saved, so then it is told anyway (off).
  const same=(a,b)=>{if(a===b)return true;if(a==null||b==null)return false;return JSON.stringify(a)===JSON.stringify(b)||canon(a)===canon(b)};
  const known=(p,d)=>{const c=colL.get(parent(p));return!!c&&c.loaded&&!c.over&&!c.off&&!docL.has(p)&&same(c.rows.get(p),d)};
  async function loadCol(col){const c=colL.get(col);if(!c)return;const s0=seq,k=c.k=(c.k||0)+1;c.over=new Map();try{const rows=await fetchCol(col);if(c.k!==k)return; // a newer read is on its way
    c.over.forEach((d,p)=>{if(d===undefined)rows.delete(p);else rows.set(p,d)});
    W.forEach((w,p)=>{if(parent(p)===col&&(w.n||w.s>s0)&&w.c!=null){if(w.v===undefined)rows.delete(p);else rows.set(p,w.v)}});c.over=null;const old=c.loaded&&!c.off?c.rows:null,news=!old||old.size!==rows.size||[...rows].some(([p,d])=>!same(old.get(p),d));c.rows=rows;c.loaded=true;c.off=false;c.wait=0;if(news)c.subs.forEach(l=>l(snapCol(c.rows)));return true}catch(e){c.errs.forEach(f=>f(e));
    if(!c.loaded){c.wait=Math.min(15000,(c.wait||1000)*2);clearTimeout(c.re);c.re=setTimeout(()=>{if(colL.get(col)===c&&!c.loaded)loadCol(col)},c.wait)}}} // the first read failed: try again by itself
  async function loadDoc(p){const ds=docL.get(p);if(!ds)return;const s0=seq;try{const d=await fetchDoc(p),w=W.get(p);if(w&&(w.n||w.s>s0))return true;const j=JSON.stringify(d);if(ds.last!==j){ds.last=j;ds.forEach(l=>l(snapDoc(p,d)))}return true}catch(e){}}
  const clean=d=>JSON.parse(JSON.stringify(d??{}));
  async function after(p){try{emitPath(p,await fetchDoc(p))}catch{}} // show our own write at once, without waiting for the live channel
  function doc(p){return{id:idOf(p),path:p,
    get:async()=>snapDoc(p,await fetchDoc(p)),
    set:d=>{const v=clean(d);return write(p,async()=>{const {error}=await sb.from('docs').upsert({path:p,data:v});if(error)throw error;return v})},
    // a new document only: when another phone made it first the answer is 'exists' and nothing is overwritten (two phones saving the same new day)
    create:d=>{const v=clean(d);return write(p,async()=>{const {error}=await sb.from('docs').insert({path:p,data:v});if(error){if(error.code==='23505'){const e=new Error('exists');e.code='exists';throw e}throw error}return v})},
    // write the whole document only if nobody changed it since it was read (its 'at' is still the one read); else 'changed', nothing written
    swap:(d,at)=>{const v=clean(d);return write(p,async()=>{let q=sb.from('docs').update({data:v}).eq('path',p);q=at==null?q.is('data->>at',null):q.eq('data->>at',String(at));
      const {data,error}=await q.select('path');if(error)throw error;if(!data||!data.length){const e=new Error('changed');e.code='changed';throw e}return v})},
    update:d=>{const v=clean(d);return write(p,async()=>{const {data,error}=await sb.rpc('merge_doc',{p,patch:v});if(error)throw error;if(!data)throw new Error('not-found');
      try{return await fetchDoc(p)}catch{const c=colL.get(parent(p));return{...(c?.rows.get(p)||{}),...v}}})},
    delete:()=>write(p,async()=>{const {error}=await sb.from('docs').delete().eq('path',p);if(error)throw error;return undefined}),
    onSnapshot:(cb,err)=>{let s=docL.get(p);if(!s)docL.set(p,s=new Set());s.add(cb);s.last=null;loadDoc(p);return()=>s.delete(cb)}}}
  function collection(col){return{path:col,doc:id=>doc(col+'/'+id),
    get:async()=>snapCol(await fetchCol(col)),
    onSnapshot:(cb,err)=>{let c=colL.get(col);if(!c)colL.set(col,c={rows:new Map(),subs:new Set(),errs:new Set(),loaded:false});c.subs.add(cb);if(err)c.errs.add(err);
      if(c.loaded)setTimeout(()=>cb(snapCol(c.rows)),0);else if(c.subs.size===1)loadCol(col);return()=>{c.subs.delete(cb);if(err)c.errs.delete(err);if(!c.subs.size)colL.delete(col)}}}}
  let live=null;
  function goLive(){if(live)return;live=sb.channel('docs-live').on('postgres_changes',{event:'*',schema:'public',table:'docs'},m=>{
      if(m.eventType==='DELETE'){const p=m.old?.path;if(p&&!lateEcho(p,undefined))emitPath(p,undefined)}else if(m.new?.path&&!lateEcho(m.new.path,m.new.data)&&!known(m.new.path,m.new.data))emitPath(m.new.path,m.new.data)}).subscribe()}
  // when the phone comes back to the app, read again whatever is on screen, in case a live update was missed
  function refreshAll(){Promise.all([...[...colL.keys()].map(loadCol),...[...docL.keys()].map(loadDoc)]).then(a=>{if(a.some(Boolean))dispatchEvent(new Event('refreshed'))})}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAll()});addEventListener('online',refreshAll);

  // ---------- photos and videos: a private folder per client; the saved link opens for the app's users ----------
  const assets={upload:async(file,cid)=>{const ext=((file.name||'').match(/\.([a-z0-9]{1,5})$/i)||[,file.type.split('/')[1]||'bin'])[1].toLowerCase();
    const r=new Uint8Array(12);crypto.getRandomValues(r);const path=(cid||'misc')+'/'+Date.now().toString(36)+[...r].map(x=>x.toString(16).padStart(2,'0')).join('')+'.'+ext;
    const up=await sb.storage.from('media').upload(path,file,{contentType:file.type||undefined,upsert:false});if(up.error)throw up.error;
    const sg=await sb.storage.from('media').createSignedUrl(path,60*60*24*365*10);if(sg.error)throw sg.error;return{id:path,url:sg.data.signedUrl}}};

  // ---------- photos and videos in the coach's Google Drive, when config.js names his Drive script ----------
  // Each client has a folder with "תמונות צ'ק-אין" (one folder per week) and "סרטוני טכניקה". Files stay private in his Drive.
  const DRIVE=C.drive||'';const CH=2*1024*1024; // 2 MB pieces (Google's upload needs multiples of 256 KB): the percentage moves often, and a dropped piece costs little
  const tok=async()=>{const {data}=await sb.auth.getSession();return data?.session?.access_token||''};
  // one dropped piece doesn't lose the whole upload: each piece is tried up to 4 times
  const again=async f=>{for(let i=0;;i++){try{return await f()}catch(e){if(i>=3||e.fin)throw e;await new Promise(r=>setTimeout(r,[1000,3000,7000][i]))}}};
  let starts=Promise.resolve(); // folders are made one upload at a time: two photos sent together could make the same folder twice
  // only questions that change nothing in Drive get a time limit: showing a photo, a video's details, and where an upload stands. Whatever saves or deletes waits as long as it takes
  const LIMIT={get:120000,vinfo:60000,status:60000};
  const call=async q=>{let r,j;const a=LIMIT[q.a]?new AbortController():null,t=a&&setTimeout(()=>a.abort(),LIMIT[q.a]);
    try{r=await fetch(DRIVE,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(q),signal:a?a.signal:undefined});j=await r.json()}catch(e){throw new Error('החיבור נותק. אפשר לנסות שוב כשהקליטה טובה יותר')}finally{clearTimeout(t)}
    if(j.error){const m={size:'הקובץ גדול מדי (עד 300MB)',denied:'אין הרשאה',login:'צריך להתחבר מחדש'}[j.error],e=new Error(m||'שמירה בדרייב נכשלה');e.fin=!!m;e.code=String(j.error);throw e}return j};
  const readBuf=bl=>bl.arrayBuffer?bl.arrayBuffer():new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsArrayBuffer(bl)});
  const b64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
  const shrink=f=>new Promise(res=>{ // a phone photo is 3-8 MB; 1600 px is plenty to compare check-ins and saves Drive space
    if(!/^image\/(jpeg|png|heic|heif|webp)/.test(f.type||''))return res(f);const im=new Image(),u=URL.createObjectURL(f);
    im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b?new File([b],'photo.jpg',{type:'image/jpeg'}):f),'image/jpeg',.85)};
    im.onerror=()=>{URL.revokeObjectURL(u);res(f)};setTimeout(()=>res(f),8000);im.src=u});
  const driveUp=async(file,ctx)=>{const f=ctx.type==='checkin'?await shrink(file):file;
    const st=await(starts=starts.catch(()=>{}).then(()=>again(async()=>call({a:'start',t:await tok(),cid:ctx.cid,type:ctx.type,week:ctx.week,label:ctx.label,ex:ctx.ex,day:ctx.day,size:f.size,mime:f.type||'',fname:f.name||''}))));
    let s0=0,id=null;while(!id){const part=await readBuf(f.slice(s0,Math.min(s0+CH,f.size)));const r=await again(()=>call({a:'chunk',u:st.u,s:s0,n:f.size,d:b64(part)}));
      if(r.id)id=r.id;else if(r.next>s0)s0=r.next;else throw new Error('שמירה בדרייב נכשלה')}
    return{id,url:'drive:'+id}};
  window.APP_DRIVE=DRIVE?{folders:async cid=>call({a:'folders',t:await tok(),cid}),trash:async cid=>call({a:'trash',t:await tok(),cid}),
    trashPhoto:async id=>call({a:'trashck',t:await tok(),id}),
    bugCopy:async(cid,id)=>call({a:'bug',t:await tok(),cid,id})}:null; // a copy of a bug report as a text file in the coach's Drive; the script reads the report itself from the database // a replaced check-in photo; the script itself checks it is a photo of this login's client that no sent check-in shows
  // showing them: a photo is fetched through the script; a video opens in Drive for the head coach
  const seen=new Map();let ownerP=null;
  const show=async el=>{const id=el.getAttribute('src').slice(6);el.removeAttribute('src');
    if(el.tagName==='VIDEO'){const own=await(ownerP||(ownerP=user.isOwner().catch(()=>false)));const d=document.createElement('div');d.className='small muted';d.style.margin='6px 0';
      if(!own){d.textContent='הסרטון נשמר אצל המאמן ✓';el.replaceWith(d);return}
      // head coach: open in Drive, and a star that keeps the video for content (moves it to מתאמנים / לתוכן)
      const draw=v=>{const note=!v?'':v.first?'הסרטון הראשון בתרגיל הזה: נשמר תמיד':v.star?'נשמר בתיקייה לתוכן':v.goes?'יימחק אוטומטית ב-'+v.goes.split('-').reverse().slice(0,2).join('.'):'';
        d.innerHTML='<div class="hrow" style="justify-content:flex-start;gap:8px;flex-wrap:wrap"><a class="btn sm" target="_blank" rel="noopener" href="https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view">צפייה בסרטון בדרייב</a>'+
          (v&&!v.first?'<button class="btn sm" data-vstar="1" aria-pressed="'+!!v.star+'">'+(v.star?'★ בתוכן':'☆ לשמור לתוכן')+'</button>':'')+'</div>'+(note?'<div style="margin-top:4px">'+note+'</div>':'');
        const b=d.querySelector('[data-vstar]');if(b)b.onclick=async ev=>{ev.stopPropagation();b.disabled=true;try{draw(await call({a:'star',t:await tok(),id,on:!v.star}))}catch(e){b.disabled=false;b.textContent='לא נשמר, אפשר לנסות שוב'}}};
      draw(null);el.replaceWith(d);try{draw(await call({a:'vinfo',t:await tok(),id}))}catch(e){}return}
    try{if(!seen.has(id))seen.set(id,call({a:'get',t:await tok(),id}).then(j=>'data:'+j.mime+';base64,'+j.b64));el.src=await seen.get(id)}catch(e){seen.delete(id);el.alt='התמונה לא נטענה'}};
  if(DRIVE)new MutationObserver(()=>document.querySelectorAll('img[src^="drive:"],video[src^="drive:"]').forEach(show)).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
  const upload0=assets.upload;assets.upload=async(file,ctx)=>{ctx=typeof ctx==='object'&&ctx?ctx:{cid:ctx,type:/^video/.test(file.type||'')?'video':'checkin'};return DRIVE?driveUp(file,ctx):upload0(file,ctx.cid)};

  let sess=null;
  const user={isOwner:()=>take('is_owner',askOwner),id:async()=>sess?.user?.id||null,email:()=>sess?.user?.email||''};
  const removeFiles=async cid=>{ // a client's photos and videos, before a permanent delete
    if(window.APP_DRIVE)await window.APP_DRIVE.trash(cid);
    const st=sb.storage.from('media');for(;;){const {data,error}=await st.list(cid,{limit:1000});if(error)throw error;if(!data||!data.length)return;
      const {error:e2}=await st.remove(data.map(f=>cid+'/'+f.name));if(e2)throw e2;if(data.length<1000)return}};
  const dbApi={doc,collection,removeFiles,refresh:refreshAll,rpc:async(n,a)=>{const {data,error}=await sb.rpc(n,a);if(error)throw error;return data}};
  let boot=null;
  const start=()=>boot||(boot=session().then(s=>{sess=s;goLive();sb.auth.onAuthStateChange((ev,ns)=>{sess=ns;if(ev==='SIGNED_OUT')location.reload()});return true}));
  window.claude={use:async n=>{if(!['db','assets','user'].includes(n))return null;await start();return n==='db'?dbApi:n==='assets'?assets:user}};
  // ---------- phone notifications: end of a rest, and reminders the client turns on (sw.js shows them) ----------
  // iPhone: only from the Home Screen icon (iOS 16.4 or later), and only after the person allows it with a tap.
  (()=>{
    const FN=C.url+'/functions/v1/rest-push';
    const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const home=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
    const can=ready&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&window.isSecureContext!==false;
    let reg=null,key=null,on=false,busy=false;
    try{key=localStorage.getItem('vapid')}catch{}
    // until the server side of the notifications is set up, the app doesn't offer them: a button that can only fail is worse than none
    let srv=!!key;const ask=()=>{if(!srv)getKey().then(k=>{if(k&&!srv){srv=true;fire()}})};
    const fire=()=>{try{dispatchEvent(new Event('apppush'))}catch{}};
    const u8=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
    const getKey=()=>key?Promise.resolve(key):fetch(FN+'?key').then(r=>r.json()).then(j=>{if(j&&j.key){key=j.key;try{localStorage.setItem('vapid',key)}catch{}}return key}).catch(()=>null);
    const tell=async sub=>{const j=sub.toJSON();await start();const {data,error}=await sb.rpc('push_subscribe',{ep:j.endpoint,pk:j.keys.p256dh,au:j.keys.auth});if(error)throw error;return!!data};
    // on every opening: if this phone already allowed it, make sure the server still knows it
    const sync=async()=>{if(!can||!reg)return;try{const sub=await reg.pushManager.getSubscription();on=!!(sub&&Notification.permission==='granted'&&await tell(sub))}catch{on=false}fire()};
    if(can){navigator.serviceWorker.register('sw.js').then(r=>{reg=r;ask();return start().then(sync)}).catch(()=>{});}else ask();
    addEventListener('online',ask);
    const state=()=>!srv?'unsupported':!can?(ios&&!home?'home':'unsupported'):busy?'busy':Notification.permission==='denied'?'denied':on?'on':'off';
    const enable=()=>{ // call straight from the tap
      if(!can)return Promise.resolve(state());busy=true;fire();
      const opts=k=>({userVisibleOnly:true,applicationServerKey:u8(k)});
      const slow=()=>Notification.requestPermission().then(async perm=>{if(perm!=='granted')throw new Error(perm);const r=reg||await navigator.serviceWorker.ready;reg=r;const k=await getKey();if(!k)throw new Error('nokey');return r.pushManager.subscribe(opts(k))});
      const p=reg&&key?reg.pushManager.subscribe(opts(key)).catch(e=>Notification.permission==='denied'?Promise.reject(e):slow()) // iPhone wants the subscribe call right in the tap
        :slow();
      return p.then(tell).then(ok=>{on=ok}).catch(()=>{on=false}).then(()=>{busy=false;fire();return state()});
    };
    // the end-of-rest calls go out one after another, in the order they were made (a cancel can't overtake the schedule before it),
    // and with keepalive, so a call made just as the screen turns off still leaves the phone
    let pq=Promise.resolve();
    const keep=async(name,args)=>{await start();const {data:{session:se}}=await sb.auth.getSession();if(!se)return false;
      const r=await fetch(C.url+'/rest/v1/rpc/'+name,{method:'POST',keepalive:true,headers:{apikey:C.key,Authorization:'Bearer '+se.access_token,'Content-Type':'application/json'},body:JSON.stringify(args||{})});
      if(!r.ok)return false;const t=await r.text().catch(()=>'');return t===''||t==='null'||t==='true'};
    const inOrder=f=>(pq=pq.then(f,f).catch(()=>false));
    const schedule=(sec,label)=>on?inOrder(()=>keep('rest_schedule',{sec:Math.round(sec*10)/10,msg:label?'הזמן לסט הבא: '+label:'הזמן לסט הבא'})):Promise.resolve(false);
    const cancel=()=>on?inOrder(()=>keep('rest_cancel',{})):Promise.resolve(false);
    const tz=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Jerusalem'}catch{return'Asia/Jerusalem'}};
    const reminders={get:async()=>{await start();const {data,error}=await sb.rpc('reminder_get');if(error)throw error;const o={};(data||[]).forEach(r=>o[r.kind]=r.hours||[]);return o},
      set:async(kind,hours)=>{await start();const {data,error}=await sb.rpc('reminder_set',{k:kind,hrs:hours,z:tz()});if(error)throw error;return!!data}};
    const forget=async()=>{if(!reg)return;const sub=await reg.pushManager.getSubscription();if(sub)await sb.rpc('push_unsubscribe',{ep:sub.endpoint})}; // signing out: the server forgets this phone; signing in again brings it back
    window.APP_PUSH={state,enable,schedule,cancel,reminders,forget};
  })();
  // ---------- upload queue: a photo or video is kept on the phone and goes up by itself, piece by piece ----------
  // The workout doesn't wait: the app gets a "queue:<id>" placeholder at once, and the real Drive address when the upload ends.
  // It goes on from the last piece after the screen locks, the connection drops or the app is closed, as soon as the app is open again.
  (()=>{
    if(!DRIVE||!window.indexedDB)return;
    let dbp=null;const idb=()=>dbp||(dbp=new Promise((ok,no)=>{const q=indexedDB.open('upq',1);q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'qid'});if(!d.objectStoreNames.contains('blob'))d.createObjectStore('blob')};q.onsuccess=()=>ok(q.result);q.onerror=()=>{dbp=null;no(q.error)}}));
    const tx=(st,mode,fn)=>idb().then(d=>new Promise((ok,no)=>{const t=d.transaction(st,mode),o=t.objectStore(st);let out;const rq=fn(o);if(rq)rq.onsuccess=()=>{out=rq.result};t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||new Error('abort'))}));
    const gone=new Set(); // removed while a piece was on its way: writing its state back would bring it to life, and it would still reach Drive
  const putMeta=m=>gone.has(m.qid)?Promise.resolve():tx('meta','readwrite',o=>o.put(m)),allMeta=()=>tx('meta','readonly',o=>o.getAll()).then(a=>(a||[]).sort((x,y)=>x.at-y.at));
    const getMeta=q=>tx('meta','readonly',o=>o.get(q)),putBlob=(q,b)=>tx('blob','readwrite',o=>o.put(b,q)),getBlob=q=>tx('blob','readonly',o=>o.get(q));
    const drop=async q=>{try{await tx('meta','readwrite',o=>o.delete(q))}catch{}try{await tx('blob','readwrite',o=>o.delete(q))}catch{}};
    const live={};let items=[],running=false,wakeL=null,kickT=null;
    const DONE='upq_done',doneMap=()=>{try{return JSON.parse(localStorage.getItem(DONE)||'{}')}catch{return{}}};
    const saveDone=(q,v)=>{const m=doneMap(),t=Date.now();m[q]=v;for(const k in m)if(t-(m[k].at||0)>45*864e5)delete m[k];try{localStorage.setItem(DONE,JSON.stringify(m))}catch{}};
    const emit=()=>{try{dispatchEvent(new Event('uploadq'))}catch{}};
    // the speed of the last uploads on this phone (bytes per millisecond), so the first piece already moves; until one is known, a careful guess
    const SPK='upspeed',spd0=()=>{const v=+(localStorage.getItem(SPK)||0);return v>0?v:40}; // 40 bytes a millisecond = 40 KB a second, a slow mobile line
    const pctOf=m=>{const l=live[m.qid];if(m.state==='prep')return l?.prep||0;if(!m.size)return 0;let b=m.next||0;
      if(l&&l.dir){b+=Math.min(l.piece*0.99,l.sent||0)}
      else if(l&&l.t0){b+=Math.min(l.piece*0.9,(Date.now()-l.t0)*(l.speed||spd0()))} // inside a piece: moves by the speed measured so far, never past 90% of the piece
      const p=Math.max(0,Math.min(99,Math.floor(b/m.size*100)));if(l){l.shown=Math.max(l.shown||0,p);return l.shown}return p}; // never goes back
    const left=m=>{const l=live[m.qid];if(!l||!l.speed||!m.size)return null;return Math.round((m.size-(m.next||0))/l.speed/1000)};
    const list=()=>items.filter(m=>m.state!=='done').map(m=>({qid:m.qid,kind:m.ctx.type,ex:m.ctx.ex||'',label:m.ctx.label||'',cid:m.cid,name:m.name,size:m.size,state:m.state,err:m.err||'',pct:pctOf(m),left:left(m)}));
    const wake=async()=>{const busy=items.some(m=>m.state!=='done'&&m.state!=='err');
      if(busy&&!document.hidden&&!wakeL){try{wakeL=await navigator.wakeLock?.request('screen');wakeL?.addEventListener?.('release',()=>{wakeL=null})}catch{wakeL=null}}
      if(!busy&&wakeL){try{await wakeL.release()}catch{}wakeL=null}};
    const later=ms=>{clearTimeout(kickT);kickT=setTimeout(kick,ms)};
    const visible=()=>document.hidden?new Promise(r=>{const f=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',f);r()}};document.addEventListener('visibilitychange',f)}):Promise.resolve();
    // the finished file replaces its placeholder: first the app's own copy (it saves it as usual), and if nothing on this phone held it, the stored record
    const finish=async(m,id)=>{const url='drive:'+id,ph='queue:'+m.qid;saveDone(m.qid,{id,url,at:Date.now()});
      const ev=new CustomEvent('uploaddone',{detail:{qid:m.qid,id,url,handled:false}});try{dispatchEvent(ev)}catch{}
      if(!ev.detail.handled&&m.path){try{const d=await fetchDoc(m.path);if(d){const patch={};for(const k in d){const t=JSON.stringify(d[k]);if(t&&t.includes('"'+ph+'"'))patch[k]=JSON.parse(t.split('"'+ph+'"').join('"'+url+'"'))}
        if(Object.keys(patch).length)await doc(m.path).update(patch)}}catch{}}};
    // the upload address is Google's own and covers this one file only; the phone keeps it just until the file is complete
    const directOk=u=>/^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?/.test(u||'')||(!!DRIVE&&/^http:\/\/(127\.0\.0\.1|localhost):\d+\/gup\//.test(u||'')&&/^http:\/\/127\.0\.0\.1:\d+\/drive$/.test(DRIVE)); // the second form: the test server only, never on the site
    const DCH=8*1024*1024; // Google's advice: pieces of 8 MB (multiples of 256 KB); the percentage follows every byte, so a big piece doesn't hold it back
    // one piece straight to Google; resolves {next} or {id}, rejects with .blocked when the browser may not talk to Google here (an older Drive script), .net on a dropped line
    const flying=new Map(); // the request on its way for each file: removing the file stops it, so its last piece doesn't complete a file nobody wants
    const putDirect=(m,blob,s0,e0,onp)=>new Promise((ok,no)=>{const x=new XMLHttpRequest();flying.set(m.qid,x);x.onabort=()=>no(new Error('removed'));x.onloadend=()=>{if(flying.get(m.qid)===x)flying.delete(m.qid)};x.open('PUT',m.u);x.setRequestHeader('Content-Range','bytes '+s0+'-'+(e0-1)+'/'+m.size);
      let sent=0;x.upload.onprogress=e=>{sent=e.loaded;onp(e.loaded)};x.timeout=10*60*1000;
      // Google answers 308 with "Range: bytes=0-N"; if the browser can't read that header, the whole piece counts only if every byte left the phone, otherwise the script is asked
      x.onload=()=>{const c=x.status;if(c===308){const g=String(/^range:/im.test(x.getAllResponseHeaders())?x.getResponseHeader('Range'):'').match(/bytes=0-(\d+)/);ok(g?{next:+g[1]+1}:{next:e0,unsure:sent<e0-s0||e0>=m.size});return}
        if(c===200||c===201){let id=null;try{id=JSON.parse(x.responseText).id}catch{}ok(id?{id}:{next:e0,unsure:true});return}
        const er=new Error('drive '+c);er.code='drive '+c;no(er)};
      x.onerror=()=>{const er=new Error('direct');er.blocked=true;no(er)};x.ontimeout=()=>{const er=new Error('timeout');er.net=true;no(er)};
      x.send(blob.slice(s0,e0))});
    const status=async m=>{try{const r=await call({a:'status',u:m.u,n:m.size});if(r.id)return{id:r.id};if(typeof r.next==='number')return{next:r.next}}catch(e){if(/drive (404|410)/.test(e.code||''))return{gone:true};if(e.fin)throw e;return e.code==='unknown'?null:{lost:true}}return null};
    // no answer about where the upload stands: the file may already be whole in Drive, so ask again later. Opening a new upload here would leave the same video there twice
    const sure=s=>{if(s&&s.lost)throw new Error('status');return s}; // an older Drive script has no "status": go on from the last piece it confirmed
    let finP=Promise.resolve();const fin=id=>{finP=Promise.race([call({a:'fin',id}).catch(()=>{}),new Promise(r=>setTimeout(r,8000))])}; // the next upload waits for it, otherwise two videos of one exercise are both noted as the first
    async function one(m){
      let blob=await getBlob(m.qid);
      if(!blob){m.state='err';m.err='הקובץ לא נשמר בטלפון. אפשר לבחור אותו שוב.';await putMeta(m);return}
      if(!m.prepared){await visible();m.state='prep';live[m.qid]={prep:0};emit();
        let f=blob;try{f=m.ctx.type==='checkin'?await shrink(blob):(window.APP_QUEUE.prepare?await window.APP_QUEUE.prepare(blob,n=>{live[m.qid]={prep:n};emit()}):blob)}catch{f=blob}
        if(!(await getMeta(m.qid)))return; // removed while it was being prepared
        if(f!==blob){await putBlob(m.qid,f);blob=f}m.prepared=true;m.size=blob.size;m.mime=blob.type||m.mime;m.name=blob.name||m.name;m.state='wait';await putMeta(m)}
      let resumed=!!m.u;
      for(let restarts=0;;){
        if(!(await getMeta(m.qid)))return; // removed (replaced or deleted) while waiting: it must not come back
        if(!m.u){const ctx=m.ctx;const st=await(starts=starts.catch(()=>{}).then(()=>finP).then(()=>again(async()=>call({a:'start',t:await tok(),origin:location.origin,cid:m.cid,type:ctx.type,week:ctx.week,label:ctx.label,ex:ctx.ex,vn:ctx.vn,day:ctx.day,size:m.size,mime:m.mime||'',fname:m.name||''}))));
          m.u=st.u;m.next=0;resumed=false;await putMeta(m)}
        if(resumed){const s=sure(await status(m));resumed=false;if(s&&s.id){if(directOk(m.u))fin(s.id);await finish(m,s.id);return}if(s&&s.gone){m.u=null;m.next=0;await putMeta(m);continue}if(s&&typeof s.next==='number'){m.next=s.next;await putMeta(m)}}
        m.state='up';emit();
        while(true){
          if(!(await getMeta(m.qid)))return;
          if(m.direct!==false&&directOk(m.u)){
            if((m.next||0)>=m.size){const st=sure(await status(m));if(st&&st.id){fin(st.id);await finish(m,st.id);return}if(st&&typeof st.next==='number'&&st.next<m.size){m.next=st.next;await putMeta(m);continue}
              if(restarts<2){restarts++;m.u=null;m.next=0;await putMeta(m);break}throw new Error('שמירה בדרייב נכשלה')} // every byte went, but Google has no file: ask where it stands
            const s0=m.next||0,e0=Math.min(s0+DCH,m.size),t0=Date.now();live[m.qid]={...(live[m.qid]||{}),t0:0,sent:0,dir:1,piece:e0-s0};emit();
            let r;try{r=await putDirect(m,blob,s0,e0,n=>{const l=live[m.qid];if(l){l.sent=n;const dt=Math.max(1,Date.now()-t0);if(n>0)l.speed=n/dt;emit()}})}
            catch(e){const l=live[m.qid];if(l){l.sent=0;l.dir=0}if(!(await getMeta(m.qid)))return;
              if(/drive (404|410)/.test(e.code||'')){if(restarts<2){restarts++;m.u=null;m.next=0;await putMeta(m);break}throw e}
              // the first piece never got through: this upload goes the old way, through the script (Google may still hold part of it, so ask)
              // the first piece never got through: once more straight (it may have been the line), then this upload goes the old way, through the script.
              // Google may still hold part of it either way, so the script says where it stands
              if(e.blocked&&!m.dok&&navigator.onLine!==false){m.dfail=(m.dfail||0)+1;if(m.dfail>=2)m.direct=false;await putMeta(m);const st=await status(m);if(st&&st.id){fin(st.id);await finish(m,st.id);return}if(st&&typeof st.next==='number'){m.next=st.next;await putMeta(m)}continue}
              throw e} // a dropped line mid-upload: the queue tries again, and the status check finds where it stands
            if(!(await getMeta(m.qid)))return; // removed (replaced or deleted) while the piece was on its way: it must not come back
            const l=live[m.qid];if(l){l.sent=0;try{if(l.speed)localStorage.setItem(SPK,String(l.speed))}catch{}}
            if(!m.dok){m.dok=true}
            if(r.id){fin(r.id);await finish(m,r.id);return} // fin: the script notes a first video of an exercise (an older script ignores it)
            if(r.unsure||!(r.next>s0)){const st=sure(await status(m));if(st&&st.id){fin(st.id);await finish(m,st.id);return}if(st&&st.next>s0){m.next=st.next;await putMeta(m);emit();continue}
              if(restarts<2){restarts++;m.u=null;m.next=0;await putMeta(m);break}throw new Error('שמירה בדרייב נכשלה')}
            m.next=r.next;await putMeta(m);emit();continue}
          // piece size: about 4 seconds of upload at the speed seen so far, in steps of 256 KB, from 256 KB up to 2 MB (the first piece is small, so the percentage moves at once)
          const sp=live[m.qid]?.speed,Q=256*1024,ch=sp?Math.max(Q,Math.min(CH,Math.floor(sp*4000/Q)*Q)):Q;
          const s0=m.next||0,e0=Math.min(s0+ch,m.size),part=await readBuf(blob.slice(s0,e0)),t0=Date.now();
          live[m.qid]={...(live[m.qid]||{}),t0,piece:e0-s0};emit();
          let r;try{r=await again(()=>call({a:'chunk',u:m.u,s:s0,n:m.size,d:b64(part)}))}
          catch(e){live[m.qid].t0=0;if(/drive (404|410)|address/.test(e.code||'')&&restarts<2){restarts++;m.u=null;m.next=0;await putMeta(m);break}throw e}
          const dt=Math.max(1,Date.now()-t0),l=live[m.qid];l.speed=l.speed?l.speed*0.5+(e0-s0)/dt*0.5:(e0-s0)/dt;l.t0=0;try{localStorage.setItem(SPK,String(l.speed))}catch{}
          if(r.id){await finish(m,r.id);return}
          if(r.next>s0){m.next=r.next;await putMeta(m);emit();continue}
          const st=sure(await status(m));if(st&&st.id){await finish(m,st.id);return}
          if(st&&st.next>s0){m.next=st.next;await putMeta(m);continue}
          if(restarts<2){restarts++;m.u=null;m.next=0;await putMeta(m);break}throw new Error('שמירה בדרייב נכשלה')}
      }
    }
    async function run(){if(running)return;running=true;let wait=0;
      // the app open twice on one phone (a browser tab and the home-screen icon): only one of them sends; the other waits its turn
      let free=()=>{};if(navigator.locks){const got=await new Promise(ok=>{navigator.locks.request('upq',{ifAvailable:true},l=>{if(!l){ok(false);return}return new Promise(r=>{free=r;ok(true)})}).catch(()=>ok(true))});
        if(!got){running=false;items=await allMeta().catch(()=>items);emit();if(items.some(m=>m.state!=='err'&&m.state!=='done'))later(5000);return}}
      try{for(;;){items=await allMeta();emit();wake();
        const m=items.find(x=>x.state!=='err'&&x.state!=='done');if(!m)break;
        if(navigator.onLine===false){wait=15000;break}
        try{await one(m);if(!(await getMeta(m.qid))||m.state==='err'){}else{await drop(m.qid)}delete live[m.qid];items=await allMeta();emit()}
        catch(e){delete live[m.qid];if(e.fin&&!/להתחבר/.test(e.message)){m.state='err';m.err=e.message;await putMeta(m)}else{m.state='wait';m.err='';m.tries=m.at0===(m.next||0)?(m.tries||0)+1:1;m.at0=m.next||0; // counted from the last piece that went through: three short drops along a long video are not a reason to begin again
          if(m.tries%3===0&&m.next>0&&navigator.onLine!==false&&e.message!=='status'){const s=await status(m).catch(()=>null);if(!s||s.gone||typeof s.next==='number'&&s.next<=m.next){m.u=null;m.next=0}} // the same piece keeps failing, and Google says the file isn't whole: start this file over
          await putMeta(m);wait=Math.min(60000,m.tries*15000);break}}}}
      catch{wait=30000}finally{running=false;free();items=await allMeta().catch(()=>items);emit();wake();if(wait)later(wait)}}
    const kick=()=>{clearTimeout(kickT);if(!running)start().then(run).catch(()=>later(30000))};
    const qline=q=>{const m=list().find(x=>x.qid===q),d=doneMap()[q];
      if(d)return null;if(!m)return'הקובץ עוד עולה מהטלפון של המתאמן';
      if(m.state==='err')return'ההעלאה נעצרה: '+m.err;if(m.state==='prep')return'מכין את הקובץ להעלאה… '+m.pct+'%';
      const t=m.left!=null&&m.state==='up'?(m.left<60?' · עוד פחות מדקה':' · עוד כ-'+Math.ceil(m.left/60)+' דק׳'):'';
      return(m.state==='up'?'מעלה… ':'בתור להעלאה · ')+m.pct+'%'+t};
    const paint=()=>document.querySelectorAll('[data-qwait]').forEach(el=>{const q=el.dataset.qwait,t=qline(q);if(t==null){const d=doneMap()[q];const v=document.createElement(el.dataset.tag||'video');if(v.tagName==='VIDEO'){v.controls=true;v.playsInline=true}v.setAttribute('src',d.url);el.replaceWith(v);return}if(el.textContent!==t)el.textContent=t});
    const swap=el=>{const q=el.getAttribute('src').slice(6),d=doneMap()[q];if(d){el.setAttribute('src',d.url);return}
      const w=document.createElement('div');w.className='small muted qwait';w.dataset.qwait=q;w.dataset.tag=el.tagName.toLowerCase();w.setAttribute('role','status');w.style.margin='6px 0';el.replaceWith(w);paint()};
    new MutationObserver(()=>document.querySelectorAll('img[src^="queue:"],video[src^="queue:"]').forEach(swap)).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
    addEventListener('uploadq',paint);
    window.APP_QUEUE={
      // keep the file on the phone and hand back a placeholder at once; null if the phone can't keep it (then upload directly)
      add:async(file,ctx,path)=>{const qid='q'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
        const m={qid,cid:ctx.cid,ctx:{type:ctx.type,week:ctx.week||'',label:ctx.label||'',ex:ctx.ex||'',day:ctx.day||'',vn:+ctx.vn||0},name:file.name||'',mime:file.type||'',size:file.size,u:null,next:0,state:'wait',err:'',at:Date.now(),path:path||'',prepared:!!ctx.prepared};
        try{await putBlob(qid,file);await putMeta(m)}catch(e){await drop(qid);return null}
        items.push(m);emit();setTimeout(kick,0);return{id:'queue:'+qid,url:'queue:'+qid,qid}},
      remove:async qid=>{gone.add(String(qid).replace(/^queue:/,''));try{flying.get(String(qid).replace(/^queue:/,''))?.abort()}catch{}await drop(String(qid).replace(/^queue:/,''));items=items.filter(m=>m.qid!==String(qid).replace(/^queue:/,''));emit();wake()},
      retry:async qid=>{const m=await getMeta(qid);if(m){m.state='wait';m.err='';m.tries=0;await putMeta(m)}kick()},
      list,done:q=>doneMap()[String(q).replace(/^queue:/,'')]||null,kick,prepare:null};
    addEventListener('online',kick);document.addEventListener('visibilitychange',()=>{wake();if(!document.hidden)kick()});
    setInterval(()=>{if(items.some(m=>m.state==='up'||m.state==='prep'))emit()},1000); // the percentage moves between pieces too
    allMeta().then(a=>{items=a;emit();if(a.some(m=>m.state!=='done'))kick()}).catch(()=>{});
  })();
  window.APP_STANDALONE=true;
})();
