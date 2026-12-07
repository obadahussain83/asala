self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let p={};try{p=e.data?.json()||{}}catch{};e.waitUntil(self.registration.showNotification(p.title||'صالون أصالة',{body:p.body||'لديك تحديث جديد',icon:'/icon-192.png',badge:'/icon-192.png',data:{url:p.url||'/'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL(e.notification.data?.url||'/',self.location.origin);e.waitUntil(self.clients.openWindow(u.origin===self.location.origin?u.href:self.location.origin))});
