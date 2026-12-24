// Shows the phone notifications the server sends (end of a rest, reminders). No caching: the site itself always loads fresh.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch{d={}}
  // iPhone requires a visible notification for every message, so always show one
  e.waitUntil(self.registration.showNotification(d.title||'המנוחה נגמרה',{body:d.body||'',tag:d.tag||'rest',renotify:true,icon:'icon.png',badge:'icon.png',lang:'he',dir:'rtl',data:{url:'./'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const c of list){if('focus' in c)return c.focus()}
    return self.clients.openWindow?self.clients.openWindow('./'):null}));
});
