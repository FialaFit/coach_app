// Connects the app to its own database (Supabase): sign-in, data, live updates between phones, photos and videos.
// The app talks to window.claude.use('db' | 'assets' | 'user'), the same interface it had before, so the app code barely changes.
(function(){
  const C=window.APP_CONFIG||{};
  const ready=C.url&&C.key&&!/YOUR_/.test(C.url+C.key);
  // read before the client below clears it: a password-reset link brings the person back with type=recovery, an old one with an error code
  const RESET=/(^|[#&?])type=recovery(&|$)/.test(location.hash),RESET_BAD=/error_code=otp_expired|error=access_denied/.test(location.hash);
  const sb=ready&&window.supabase?window.supabase.createClient(C.url,C.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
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
  function signInScreen(){
    css();
    return new Promise(done=>{
      let mode=pendingKey()?'up':'in';
      const draw=(msg)=>{const up=mode==='up';const o=overlay('<form class="box" novalidate><h1>'+(up?'הרשמה':'כניסה')+'</h1><p>'+(up?'פעם אחת בלבד. אחר כך האפליקציה זוכרת אותך בטלפון הזה.':'עם האימייל והסיסמה שבחרת בהרשמה.')+'</p>'+
        '<label for="lem">אימייל</label><input id="lem" type="email" autocomplete="email" inputmode="email" dir="ltr" required>'+
        '<label for="lpw">סיסמה'+(up?' (לפחות 6 תווים)':'')+'</label><input id="lpw" type="password" autocomplete="'+(up?'new-password':'current-password')+'" dir="ltr" autocapitalize="none" autocorrect="off" spellcheck="false" required>'+
        '<button class="lnk eye" type="button" id="leye" aria-pressed="false">הצגת הסיסמה</button>'+
        '<div class="err" role="alert">'+esc(msg||'')+'</div><button class="pri" type="submit">'+(up?'הרשמה וכניסה':'כניסה')+'</button>'+
        '<button class="lnk" type="button" id="lsw">'+(up?'כבר נרשמתי, לכניסה':'עוד לא נרשמתי, להרשמה')+'</button>'+
        (up?'':'<button class="lnk" type="button" id="lforgot" style="margin-top:0">שכחתי סיסמה</button>')+'</form>');
        eye(o);
        const fg=o.querySelector('#lforgot');if(fg)fg.onclick=async()=>{const em=o.querySelector('#lem').value.trim(),er=o.querySelector('.err');
          if(!em){er.textContent='קודם כותבים את האימייל, ואז לוחצים שוב על "שכחתי סיסמה".';o.querySelector('#lem').focus();return}
          fg.disabled=true;er.textContent='';let e;try{e=(await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname})).error}catch(x){e=x}fg.disabled=false;
          er.textContent=!e?'אם האימייל הזה רשום, נשלח אליו קישור לבחירת סיסמה חדשה.':/rate|seconds|limit/i.test(e.message||'')||e.status===429?'נשלחו יותר מדי בקשות. אפשר לנסות שוב מאוחר יותר.':'השליחה לא הצליחה. אפשר לפנות למאמן.'};
        o.querySelector('#lsw').onclick=()=>{mode=up?'in':'up';draw()};
        o.querySelector('form').onsubmit=async e=>{e.preventDefault();const em=o.querySelector('#lem').value.trim(),pw=o.querySelector('#lpw').value,b=o.querySelector('.pri'),er=o.querySelector('.err');
          if(!em||!pw){er.textContent='צריך למלא אימייל וסיסמה';return}b.disabled=true;b.textContent='רגע…';
          const r=up?await sb.auth.signUp({email:em,password:pw}):await sb.auth.signInWithPassword({email:em,password:pw});
          if(r.error||!r.data?.session){b.disabled=false;b.textContent=up?'הרשמה וכניסה':'כניסה';
            const m=(r.error?.message||'').toLowerCase();
            er.textContent=!r.error&&up?'ההרשמה התקבלה, אבל צריך לאשר אותה במייל. אפשר לבקש מהמאמן לבדוק את ההגדרות.':
              /already|registered|exists/.test(m)?'האימייל הזה כבר רשום. אפשר לעבור לכניסה.':/invalid login|credentials/.test(m)?'האימייל או הסיסמה לא נכונים.':/password/.test(m)?'הסיסמה צריכה להיות לפחות 6 תווים.':/email/.test(m)?'האימייל לא נראה תקין.':'משהו לא הצליח. אפשר לנסות שוב.';return}
          o.remove();done(r.data.session)}};
      draw(RESET_BAD?'הקישור לאיפוס כבר לא תקף. אפשר לבקש קישור חדש ב"שכחתי סיסמה".':'');
    });
  }
  function eye(o){o.querySelector('#leye').onclick=()=>{const i=o.querySelector('#lpw'),b=o.querySelector('#leye'),show=i.type==='password';i.type=show?'text':'password';b.textContent=show?'הסתרת הסיסמה':'הצגת הסיסמה';b.setAttribute('aria-pressed',show)}}
  // after a reset link: choose a new password, then go on into the app
  function newPasswordScreen(inApp){css();return new Promise(done=>{
    const o=overlay('<form class="box" novalidate><h1>סיסמה חדשה</h1><p>'+(inApp?'מהיום נכנסים עם הסיסמה הזו בכל מכשיר.':'בוחרים סיסמה חדשה וממשיכים לאפליקציה.')+'</p><label for="lpw">סיסמה (לפחות 6 תווים)</label><input id="lpw" type="password" autocomplete="new-password" dir="ltr" autocapitalize="none" autocorrect="off" spellcheck="false" required>'+
      '<button class="lnk eye" type="button" id="leye" aria-pressed="false">הצגת הסיסמה</button><div class="err" role="alert"></div><button class="pri" type="submit">'+(inApp?'שמירת הסיסמה':'שמירה וכניסה')+'</button>'+(inApp?'<button class="lnk" type="button" id="lback">ביטול</button>':'')+'</form>');
    eye(o);if(inApp)o.querySelector('#lback').onclick=()=>{o.remove();done(false)};
    o.querySelector('form').onsubmit=async e=>{e.preventDefault();const pw=o.querySelector('#lpw').value,b=o.querySelector('.pri'),er=o.querySelector('.err');
      if(pw.length<6){er.textContent='הסיסמה צריכה להיות לפחות 6 תווים.';return}b.disabled=true;let x;try{x=(await sb.auth.updateUser({password:pw})).error}catch(y){x=y}
      if(x){b.disabled=false;er.textContent=/different|same/i.test(x.message||'')?'זו הסיסמה הקודמת. צריך לבחור אחרת.':'השמירה לא הצליחה. אפשר לנסות שוב.';return}
      if(inApp){o.innerHTML='<div class="box"><h1>הסיסמה הוחלפה</h1><p role="status">מעכשיו נכנסים עם הסיסמה החדשה.</p><button class="pri" type="button">חזרה לאפליקציה</button></div>';o.querySelector('.pri').onclick=()=>{o.remove();done(true)};return}o.remove();done(true)}})}
  async function session(){
    if(!sb){overlay('<div class="box"><h1>האתר עוד לא מחובר</h1><p>צריך למלא את הכתובת והמפתח בקובץ config.js.</p></div>');return new Promise(()=>{})}
    const {data}=await sb.auth.getSession();let s=data.session;if(s&&RESET)await newPasswordScreen();if(!s)s=await signInScreen();
    // a client's personal link connects this login to their data, once
    const k=pendingKey();if(k){try{const r=await sb.rpc('claim_client',{k});if(r.data)try{localStorage.removeItem('pkey')}catch{}}catch{}}
    try{const e=await sb.rpc('ended');window.APP_ENDED=!!e.data}catch{}
    addLogout();return s;
  }
  function addLogout(){if(document.getElementById('logout'))return;const h=document.querySelector('header');if(!h)return;const b=document.createElement('button');b.id='logout';b.type='button';b.textContent='יציאה';
    b.onclick=async()=>{if(!confirmLogout())return;await sb.auth.signOut();try{localStorage.removeItem('pkey')}catch{}location.hash='';location.reload()};
    css();const c=document.createElement('button');c.id='chpw';c.type='button';c.textContent='החלפת סיסמה';c.onclick=()=>newPasswordScreen(true);h.appendChild(c);h.appendChild(b)}
  function confirmLogout(){try{return window.confirm('לצאת מהחשבון בטלפון הזה?')}catch{return true}}

  // ---------- data: documents addressed by path, like before ----------
  const docL=new Map(),colL=new Map(); // path -> Set(listener), col -> {rows:Map,subs:Set}
  const snapDoc=(p,d)=>({id:idOf(p),exists:d!==undefined&&d!==null,data:()=>d==null?undefined:JSON.parse(JSON.stringify(d)),metadata:{fromCache:false,hasPendingWrites:false}});
  const snapCol=rows=>{const docs=[...rows.entries()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(([p,d])=>snapDoc(p,d));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}}};
  function emitPath(p,d){ // d undefined = removed
    const ds=docL.get(p);if(ds)ds.forEach(l=>{try{l(snapDoc(p,d))}catch(e){console.error(e)}});
    const c=colL.get(parent(p));if(c&&c.loaded){if(d===undefined)c.rows.delete(p);else c.rows.set(p,d);c.subs.forEach(l=>{try{l(snapCol(c.rows))}catch(e){console.error(e)}})}}
  async function fetchCol(col){const rows=new Map();for(let from=0;;from+=1000){const {data,error}=await sb.from('docs').select('path,data').eq('col',col).order('path').range(from,from+999);if(error)throw error;data.forEach(r=>rows.set(r.path,r.data));if(data.length<1000)break}return rows}
  async function fetchDoc(p){const {data,error}=await sb.from('docs').select('data').eq('path',p).maybeSingle();if(error)throw error;return data?data.data:undefined}
  async function loadCol(col){const c=colL.get(col);if(!c)return;try{c.rows=await fetchCol(col);c.loaded=true;c.subs.forEach(l=>l(snapCol(c.rows)))}catch(e){c.errs.forEach(f=>f(e))}}
  async function loadDoc(p){const ds=docL.get(p);if(!ds)return;try{const d=await fetchDoc(p);ds.forEach(l=>l(snapDoc(p,d)))}catch(e){}}
  const clean=d=>JSON.parse(JSON.stringify(d??{}));
  async function after(p){try{emitPath(p,await fetchDoc(p))}catch{}} // show our own write at once, without waiting for the live channel
  function doc(p){return{id:idOf(p),path:p,
    get:async()=>snapDoc(p,await fetchDoc(p)),
    set:async d=>{const {error}=await sb.from('docs').upsert({path:p,data:clean(d)});if(error)throw error;emitPath(p,clean(d))},
    update:async d=>{const {data,error}=await sb.rpc('merge_doc',{p,patch:clean(d)});if(error)throw error;if(!data)throw new Error('not-found');await after(p)},
    delete:async()=>{const {error}=await sb.from('docs').delete().eq('path',p);if(error)throw error;emitPath(p,undefined)},
    onSnapshot:(cb,err)=>{let s=docL.get(p);if(!s)docL.set(p,s=new Set());s.add(cb);loadDoc(p);return()=>s.delete(cb)}}}
  function collection(col){return{path:col,doc:id=>doc(col+'/'+id),
    get:async()=>snapCol(await fetchCol(col)),
    onSnapshot:(cb,err)=>{let c=colL.get(col);if(!c)colL.set(col,c={rows:new Map(),subs:new Set(),errs:new Set(),loaded:false});c.subs.add(cb);if(err)c.errs.add(err);
      if(c.loaded)setTimeout(()=>cb(snapCol(c.rows)),0);else if(c.subs.size===1)loadCol(col);return()=>{c.subs.delete(cb);if(err)c.errs.delete(err);if(!c.subs.size)colL.delete(col)}}}}
  let live=null;
  function goLive(){if(live)return;live=sb.channel('docs-live').on('postgres_changes',{event:'*',schema:'public',table:'docs'},m=>{
      if(m.eventType==='DELETE'){const p=m.old?.path;if(p)emitPath(p,undefined)}else if(m.new?.path)emitPath(m.new.path,m.new.data)}).subscribe()}
  // when the phone comes back to the app, read again whatever is on screen, in case a live update was missed
  function refreshAll(){colL.forEach((c,col)=>loadCol(col));docL.forEach((s,p)=>loadDoc(p))}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAll()});addEventListener('online',refreshAll);

  // ---------- photos and videos: a private folder per client; the saved link opens for the app's users ----------
  const assets={upload:async(file,cid)=>{const ext=((file.name||'').match(/\.([a-z0-9]{1,5})$/i)||[,file.type.split('/')[1]||'bin'])[1].toLowerCase();
    const r=new Uint8Array(12);crypto.getRandomValues(r);const path=(cid||'misc')+'/'+Date.now().toString(36)+[...r].map(x=>x.toString(16).padStart(2,'0')).join('')+'.'+ext;
    const up=await sb.storage.from('media').upload(path,file,{contentType:file.type||undefined,upsert:false});if(up.error)throw up.error;
    const sg=await sb.storage.from('media').createSignedUrl(path,60*60*24*365*10);if(sg.error)throw sg.error;return{id:path,url:sg.data.signedUrl}}};

  // ---------- photos and videos in the coach's Google Drive, when config.js names his Drive script ----------
  // Each client has a folder with "תמונות צ'ק-אין" (one folder per week) and "סרטוני טכניקה". Files stay private in his Drive.
  const DRIVE=C.drive||'';const CH=8*1024*1024; // 8 MB pieces: Google's upload needs multiples of 256 KB, the script takes up to about 50 MB a call
  const tok=async()=>{const {data}=await sb.auth.getSession();return data?.session?.access_token||''};
  const call=async q=>{const r=await fetch(DRIVE,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(q)});const j=await r.json();
    if(j.error)throw new Error({size:'הקובץ גדול מדי (עד 300MB)',denied:'אין הרשאה',login:'צריך להתחבר מחדש'}[j.error]||'שמירה בדרייב נכשלה');return j};
  const readBuf=bl=>bl.arrayBuffer?bl.arrayBuffer():new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsArrayBuffer(bl)});
  const b64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
  const shrink=f=>new Promise(res=>{ // a phone photo is 3-8 MB; 1600 px is plenty to compare check-ins and saves Drive space
    if(!/^image\/(jpeg|png|heic|heif|webp)/.test(f.type||''))return res(f);const im=new Image(),u=URL.createObjectURL(f);
    im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b?new File([b],'photo.jpg',{type:'image/jpeg'}):f),'image/jpeg',.85)};
    im.onerror=()=>{URL.revokeObjectURL(u);res(f)};setTimeout(()=>res(f),8000);im.src=u});
  const driveUp=async(file,ctx)=>{const f=ctx.type==='checkin'?await shrink(file):file;
    const st=await call({a:'start',t:await tok(),cid:ctx.cid,type:ctx.type,week:ctx.week,label:ctx.label,ex:ctx.ex,day:ctx.day,size:f.size,mime:f.type||'',fname:f.name||''});
    let s0=0,id=null;while(!id){const part=await readBuf(f.slice(s0,Math.min(s0+CH,f.size)));const r=await call({a:'chunk',u:st.u,s:s0,n:f.size,d:b64(part)});
      if(r.id)id=r.id;else if(r.next>s0)s0=r.next;else throw new Error('שמירה בדרייב נכשלה')}
    return{id,url:'drive:'+id}};
  window.APP_DRIVE=DRIVE?{folders:async cid=>call({a:'folders',t:await tok(),cid}),trash:async cid=>call({a:'trash',t:await tok(),cid})}:null;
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
  const user={isOwner:async()=>{const {data}=await sb.rpc('is_owner');return!!data},id:async()=>sess?.user?.id||null,email:()=>sess?.user?.email||''};
  const removeFiles=async cid=>{ // a client's photos and videos, before a permanent delete
    if(window.APP_DRIVE)await window.APP_DRIVE.trash(cid);
    const st=sb.storage.from('media');for(;;){const {data,error}=await st.list(cid,{limit:1000});if(error)throw error;if(!data||!data.length)return;
      const {error:e2}=await st.remove(data.map(f=>cid+'/'+f.name));if(e2)throw e2;if(data.length<1000)return}};
  const dbApi={doc,collection,removeFiles,rpc:async(n,a)=>{const {data,error}=await sb.rpc(n,a);if(error)throw error;return data}};
  let boot=null;
  const start=()=>boot||(boot=session().then(s=>{sess=s;goLive();sb.auth.onAuthStateChange((ev,ns)=>{sess=ns;if(ev==='SIGNED_OUT')location.reload()});return true}));
  window.claude={use:async n=>{if(!['db','assets','user'].includes(n))return null;await start();return n==='db'?dbApi:n==='assets'?assets:user}};
  window.APP_STANDALONE=true;
})();
