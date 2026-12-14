'use client';
import {useEffect,useRef,useState} from 'react';
export const SALON={lat:32.224342,lng:35.256207,radius:500};
const maps='https://www.google.com/maps/dir/?api=1&destination=32.224342%2C35.256207';
const keyBase='enas-nearby-enabled-v2:',lastKeyBase='enas-nearby-last-v2:';
const day=86400000;
export function distanceMeters(lat,lng){
 const rad=x=>x*Math.PI/180;
 const a=Math.sin(rad(lat-SALON.lat)/2)**2+Math.cos(rad(SALON.lat))*Math.cos(rad(lat))*Math.sin(rad(lng-SALON.lng)/2)**2;
 return 6371000*2*Math.asin(Math.sqrt(Math.min(1,a)));
}
function stored(k){try{return localStorage.getItem(k)}catch{return null}}
function store(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}}
export default function SalonLocation({member=false,memberId=''}){
 const key=keyBase+memberId,lastKey=lastKeyBase+memberId;
 const [enabled,setEnabled]=useState(false),[status,setStatus]=useState(''),[near,setNear]=useState(false),[pending,setPending]=useState(false),[permission,setPermission]=useState('checking');
 const watch=useRef(null),last=useRef(0),active=useRef(false),sending=useRef(false),requesting=useRef(false);
 function stop(){if(watch.current!==null){navigator.geolocation?.clearWatch(watch.current);watch.current=null;}}
 function disable(message='تم إيقاف تنبيهات القرب.'){active.current=false;requesting.current=false;setPending(false);stop();store(key,null);setEnabled(false);setNear(false);setStatus(message);}
 async function notify(){
  const previous=Math.max(last.current,Number(stored(lastKey))||0);
  if(sending.current||Date.now()-previous<day)return;
  if(!('Notification'in window)||Notification.permission!=='granted'||!('serviceWorker'in navigator))return;
  sending.current=true;
  try{
   const reg=await navigator.serviceWorker.getRegistration('/');
   if(active.current&&reg?.active&&document.visibilityState==='visible'){
    await reg.showNotification('Enas Nails \u2728',{body:'\u0623\u0646\u062a\u0650 \u0642\u0631\u064a\u0628\u0629 \u0645\u0646\u0627\u060c \u0646\u0648\u0631\u064a\u0646\u0627 \u0628\u0632\u064a\u0627\u0631\u062a\u0643\u0650 \u0627\u0644\u064a\u0648\u0645!',icon:'/icon-192.png',badge:'/notification-badge.png',tag:'enas-nearby',data:{url:'/'},dir:'rtl',lang:'ar'});
    last.current=Date.now();store(lastKey,String(last.current));
   }
  }catch{}finally{sending.current=false}
 }

 function start(){
  if(!active.current||watch.current!==null||document.visibilityState!=='visible')return;
  if(!navigator.geolocation){disable('متصفحك لا يدعم تحديد الموقع.');return;}
  setStatus('جاري التحقق من قربكِ من الصالون…');
  watch.current=navigator.geolocation.watchPosition(p=>{
   if(!active.current)return;
   requesting.current=false;setPermission("granted");setPending(false);
   const accuracy=p.coords.accuracy;
   if(!Number.isFinite(accuracy)||accuracy>200){setStatus('دقة الموقع منخفضة؛ بانتظار تحديد أدق.');return;}
   const distance=distanceMeters(p.coords.latitude,p.coords.longitude);
   if(distance+accuracy<=SALON.radius){setNear(true);setStatus('أنتِ بالقرب من Enas Nails ♡');void notify();}
   else if(distance-accuracy>SALON.radius){setNear(false);setStatus('تنبيهات القرب مفعّلة أثناء فتح الموقع.');}
   else{setStatus('جاري التأكد من قربكِ…');}
  },e=>{if(!active.current)return;requesting.current=false;setPending(false);if(e.code===1){setPermission('denied');disable('\u062a\u0645 \u0631\u0641\u0636 \u0635\u0644\u0627\u062d\u064a\u0629 \u0627\u0644\u0645\u0648\u0642\u0639. \u064a\u0645\u0643\u0646\u0643\u0650 \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0633\u0645\u0627\u062d \u0645\u0646 \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u0627\u062a.')}else setStatus('\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u062f\u064a\u062f \u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0622\u0646\u060c \u0633\u0646\u062d\u0627\u0648\u0644 \u0645\u062c\u062f\u062f\u0627\u064b.');},{enableHighAccuracy:true,maximumAge:15000,timeout:20000});

 }
 useEffect(()=>{
  if(!member||!memberId)return;
  if(!navigator.geolocation){setPermission('unsupported');return}
  let disposed=false,permissionStatus;
  last.current=Number(stored(lastKey))||0;setEnabled(false);setNear(false);
  const check=async()=>{
   if(disposed||document.visibilityState!=='visible')return;
   let state='unknown';
   try{permissionStatus=await navigator.permissions?.query({name:'geolocation'});state=permissionStatus?.state||'unknown'}catch{}
   if(disposed)return;
   setPermission(state);
   if(state==='denied'){disable('\u0635\u0644\u0627\u062d\u064a\u0629 \u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0631\u0641\u0648\u0636\u0629.');return}
   if(stored(key)==='1'&&(state==='granted'||state==='unknown'||requesting.current)){active.current=true;setEnabled(true);start();}
   else if(state==='prompt'||stored(key)!=='1'){active.current=false;stop();setEnabled(false);setNear(false);setPending(false);}
  };
  const visibility=()=>{if(document.visibilityState==='visible')void check();else stop();};
  void check();
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('focus',visibility);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',visibility);
  return()=>{disposed=true;active.current=false;stop();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('focus',visibility);window.removeEventListener('pagehide',stop);window.removeEventListener('pageshow',visibility);};
 },[member,memberId]);
 useEffect(()=>{if(member&&enabled&&near)void notify();},[member,enabled,near]);
 function enable(){
  if(pending)return;
  if(!navigator.geolocation){setPermission('unsupported');return;}
  setPending(true);requesting.current=true;active.current=true;store(key,'1');setEnabled(true);start();
 }
 return <section className="salon-location panel" id="salon-location">
  <div className="location-heading"><span className="location-pin" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span><div><span className="eyebrow">VISIT ENAS NAILS</span><h3>زورينا في الصالون</h3><p>نابلس · فلسطين</p></div></div>
  <a className="location-directions" href={maps} target="_blank" rel="noopener noreferrer">افتحي الموقع على Google Maps <span aria-hidden="true">↗</span></a>
  {member&&<div className="location-optin permission-panel"><div className="permission-heading"><div><strong>{'\u062a\u0646\u0628\u064a\u0647 \u0627\u0644\u0642\u0631\u0628 \u0645\u0646 \u0627\u0644\u0635\u0627\u0644\u0648\u0646'}</strong><p>{'\u0633\u064a\u0635\u0644\u0643\u0650 \u062a\u0646\u0628\u064a\u0647 \u0639\u0646\u062f \u0627\u0644\u0627\u0642\u062a\u0631\u0627\u0628 \u0645\u0646 \u0627\u0644\u0635\u0627\u0644\u0648\u0646 \u0636\u0645\u0646 500 \u0645\u062a\u0631\u060c \u0628\u062d\u062f \u0623\u0642\u0635\u0649 \u0645\u0631\u0629 \u064a\u0648\u0645\u064a\u0627\u064b.'}</p></div><span className={'permission-badge'+(enabled&&permission==='granted'?' granted':'')}>{enabled&&permission==='granted'?'\u0645\u0641\u0639\u0651\u0644':permission==='denied'?'\u0645\u0631\u0641\u0648\u0636':pending?'\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u0641\u0639\u064a\u0644':'\u063a\u064a\u0631 \u0645\u0641\u0639\u0651\u0644'}</span></div>
  {enabled&&permission==='granted'&&<p className="permission-success">{'\u2713 \u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0641\u0639\u0651\u0644\u060c \u0644\u0627 \u062d\u0627\u062c\u0629 \u0644\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0633\u0645\u0627\u062d.'}</p>}
  {permission==='denied'?<p>{'\u064a\u0645\u0643\u0646\u0643\u0650 \u062a\u063a\u064a\u064a\u0631 \u0635\u0644\u0627\u062d\u064a\u0629 \u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0646 \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u062c\u0647\u0627\u0632 \u0623\u0648 \u0627\u0644\u0645\u062a\u0635\u0641\u062d.'}</p>:<button type="button" className={enabled?'secondary':''} disabled={pending||permission==='checking'||permission==='unsupported'} onClick={enabled?()=>disable():enable}>{pending?'\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u0641\u0639\u064a\u0644...':enabled?'\u0625\u064a\u0642\u0627\u0641 \u062a\u0646\u0628\u064a\u0647 \u0627\u0644\u0642\u0631\u0628':'\u0627\u0644\u0633\u0645\u0627\u062d \u0628\u0627\u0644\u0645\u0648\u0642\u0639'}</button>}
  {status&&<p className="location-status" role="status">{status}</p>}
  {near&&enabled&&<div className="location-near" role="status"><strong>يا أهلاً وسهلاً!</strong><p>إنتِ قريبة من الصالون، منسعد بزيارتكِ اليوم.</p><a href={maps} target="_blank" rel="noopener noreferrer">الاتجاهات إلى الصالون ←</a></div>}
  <small>{'\u064a\u062c\u0628 \u062a\u0641\u0639\u064a\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0623\u064a\u0636\u0627\u064b. \u064a\u0639\u0645\u0644 \u062a\u0646\u0628\u064a\u0647 \u0627\u0644\u0642\u0631\u0628 \u0623\u062b\u0646\u0627\u0621 \u0641\u062a\u062d \u0627\u0644\u0628\u0637\u0627\u0642\u0629\u060c \u0648\u0644\u0627 \u0646\u0631\u0633\u0644 \u0645\u0648\u0642\u0639\u0643\u0650 \u0625\u0644\u0649 \u0627\u0644\u062e\u0627\u062f\u0645.'}</small></div>}
 </section>;
}
