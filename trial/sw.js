// Shows the phone notifications the server sends (end of a rest, reminders). No caching: the site itself always loads fresh.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch{d={}}
  // iPhone requires a visible notification for every message, so one is always shown. At the end of a rest, if the app is open on the screen
  // (it beeps by itself), the notification is taken away again right after.
  e.waitUntil((async()=>{const tag=d.tag||'rest';
    let seen=false;if(tag==='rest'){try{seen=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).some(c=>c.visibilityState==='visible')}catch{}}
    await self.registration.showNotification(d.title||'המנוחה נגמרה',{body:d.body||'',tag,renotify:true,icon:'icon.png',badge:'icons/badge-96.png',lang:'he',dir:'rtl',data:{url:d.url==='./#attn'?d.url:'./'}});
    if(seen){try{(await self.registration.getNotifications({tag})).forEach(n=>n.close())}catch{}}})());
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    const u=e.notification.data&&e.notification.data.url||'./';
    for(const c of list){if('focus' in c){if(u!=='./')c.postMessage({attn:1});return c.focus()}}
    return self.clients.openWindow?self.clients.openWindow(u):null}));
});
