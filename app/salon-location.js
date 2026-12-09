'use client';
import {useEffect,useRef,useState} from 'react';
export const SALON={lat:32.224342,lng:35.256207,radius:500};
const maps='https://www.google.com/maps/dir/?api=1&destination=32.224342%2C35.256207';
const key='enas-nearby-enabled-v1',lastKey='enas-nearby-last-v1';
const day=86400000;
export function distanceMeters(lat,lng){
 const rad=x=>x*Math.PI/180;
 const a=Math.sin(rad(lat-SALON.lat)/2)**2+Math.cos(rad(SALON.lat))*Math.cos(rad(lat))*Math.sin(rad(lng-SALON.lng)/2)**2;
 return 6371000*2*Math.asin(Math.sqrt(Math.min(1,a)));
}
function stored(k){try{return localStorage.getItem(k)}catch{return null}}
function store(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}}
export default function SalonLocation({member=false}){
 const [enabled,setEnabled]=useState(false),[status,setStatus]=useState(''),[near,setNear]=useState(false),[pending,setPending]=useState(false);
 const watch=useRef(null),last=useRef(0),active=useRef(false),sending=useRef(false);
 function stop(){if(watch.current!==null){navigator.geolocation?.clearWatch(watch.current);watch.current=null;}}
 function disable(message='تم إيقاف تنبيهات القرب.'){active.current=false;stop();store(key,null);setEnabled(false);setNear(false);setStatus(message);}
 async function notify(){
  if(sending.current||Date.now()-last.current<day)return;
  sending.current=true;last.current=Date.now();store(lastKey,String(last.current));
  try{
   if('Notification'in window&&Notification.permission==='granted'&&'serviceWorker'in navigator){
    const reg=await navigator.serviceWorker.getRegistration('/');
    if(active.current&&reg?.active)await reg.showNotification('Enas Nails ♡',{body:'قريبة منّا؟ منسعد بزيارتكِ اليوم!',icon:'/icon-192.png',badge:'/notification-badge.png',tag:'enas-nearby',data:{url:'/'},dir:'rtl',lang:'ar'});
   }
  }catch{}finally{sending.current=false}
 }
 function start(){
  if(!active.current||watch.current!==null||document.visibilityState!=='visible')return;
  if(!navigator.geolocation){disable('متصفحك لا يدعم تحديد الموقع.');return;}
  setStatus('جاري التحقق من قربكِ من الصالون…');
  watch.current=navigator.geolocation.watchPosition(p=>{
   if(!active.current)return;
   const accuracy=p.coords.accuracy;
   if(!Number.isFinite(accuracy)||accuracy>200){setStatus('دقة الموقع منخفضة؛ بانتظار تحديد أدق.');return;}
   const distance=distanceMeters(p.coords.latitude,p.coords.longitude);
   if(distance+accuracy<=SALON.radius){setNear(true);setStatus('أنتِ بالقرب من Enas Nails ♡');void notify();}
   else if(distance-accuracy>SALON.radius){setNear(false);setStatus('تنبيهات القرب مفعّلة أثناء فتح الموقع.');}
   else{setStatus('جاري التأكد من قربكِ…');}
  },e=>{if(!active.current)return;if(e.code===1)disable('لم يتم السماح بالموقع. يمكنكِ تفعيله من إعدادات المتصفح.');else setStatus('تعذر تحديد الموقع مؤقتاً؛ حاولي فتح الموقع مجدداً.');},{enableHighAccuracy:true,maximumAge:15000,timeout:20000});
 }
 useEffect(()=>{
  if(!member)return;
  last.current=Number(stored(lastKey))||0;
  if(stored(key)==='1'){active.current=true;setEnabled(true);start();}
  const visibility=()=>{if(document.visibilityState==='visible')start();else stop();};
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',visibility);
  return()=>{active.current=false;stop();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',stop);window.removeEventListener('pageshow',visibility);};
 },[member]);
 async function enable(){
  if(pending)return;
  if(!navigator.geolocation){setStatus('متصفحك لا يدعم تحديد الموقع.');return;}
  setPending(true);
  try{if('Notification'in window&&Notification.permission==='default')await Notification.requestPermission();}catch{}
  finally{setPending(false);}
  active.current=true;store(key,'1');setEnabled(true);start();
 }
 return <section className="salon-location panel" id="salon-location">
  <div className="location-heading"><span className="location-pin" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span><div><span className="eyebrow">VISIT ENAS NAILS</span><h3>زورينا في الصالون</h3><p>نابلس · فلسطين</p></div></div>
  <a className="location-directions" href={maps} target="_blank" rel="noopener noreferrer">افتحي الموقع على Google Maps <span aria-hidden="true">↗</span></a>
  {member&&<div className="location-optin"><strong>خليكي قريبة منّا ♡</strong><p>فعّلي تنبيه القرب لتصلكِ دعوة للزيارة عند اقترابكِ من الصالون (500 متر) أثناء فتح الموقع. موقعكِ يُعالَج على جهازكِ فقط.</p>
  <button type="button" className={enabled?'secondary':''} disabled={pending} onClick={enabled?()=>disable():enable}>{pending?'جاري طلب الإذن…':enabled?'إيقاف تنبيهات القرب':'تفعيل تنبيهات القرب'}</button>
  {status&&<p className="location-status" role="status">{status}</p>}
  {near&&enabled&&<div className="location-near" role="status"><strong>يا أهلاً وسهلاً!</strong><p>إنتِ قريبة من الصالون، منسعد بزيارتكِ اليوم.</p><a href={maps} target="_blank" rel="noopener noreferrer">الاتجاهات إلى الصالون ←</a></div>}
  <small>قد تحتاجين إضافة الموقع للشاشة الرئيسية لتفعيل إشعارات الآيفون. التنبيه لا يتتبعكِ عند إغلاق الموقع.</small></div>}
 </section>;
}
