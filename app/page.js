'use client';
import {useEffect,useState,useRef} from 'react';
import QRCode from 'qrcode';
import SalonLocation from './salon-location';
const api='/api/loyalty';
async function request(action,body={}){const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body})});const data=await res.json();if(!res.ok)throw Error(data.error);return data}
function Brand(){return <div className="brand"><img className="brand-icon" src="/icon-192.png" alt="" width="46" height="46"/><div><strong>Enas Nails</strong><small>NAIL STUDIO</small></div></div>}
function Button({children,...props}){return <button {...props}>{children}</button>}
function Field({label,...props}){return <label>{label}<input {...props}/></label>}
function Card({data,preview=false}){
 const target=Math.max(1,Number(data.settings?.visit_target)||6),n=Math.max(0,Math.min(target,Number(data.visits)||0)),ready=n===target,remaining=target-n;
 const reward=data.settings?.reward_name||'خصم 30%';
 return <section className="loyalty loyalty-premium loyalty-signature prive-card">
 <div className="signature-hero">
 <div className="prive-photo" aria-hidden="true"/>
 <svg className="prive-ribbon" viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ribbon-foil"><stop stopColor="#a46e63"/><stop offset=".5" stopColor="#f5d4b3"/><stop offset="1" stopColor="#81535a"/></linearGradient></defs><path d="M-20 180 C125 255 205 290 620 282 L620 330 H-20Z" fill="#28141f" fillOpacity=".22"/><path d="M-20 180 C125 255 205 290 620 282" fill="none" stroke="url(#ribbon-foil)" strokeWidth="1.5"/></svg>
 <div className="signature-heading"><div className="signature-wordmark"><strong>ENAS NAILS</strong><small>— PRIVÉ CLUB —</small></div><div className="prive-monogram" aria-hidden="true"><span>E</span><i>N</i></div></div>
 <div className="prive-member"><span className="signature-badge"><i/> {preview?'بطاقة تجريبية':'عضوية الولاء'}</span><div className="loyalty-identity"><small>عضوية خاصة باسم</small><div className="cardname">{data.name}</div></div><div className="prive-member-label">SIGNATURE MEMBER</div></div>
 </div>
 <div className="signature-body">
 <div className="signature-progress-head"><div><small>كل زيارة، خطوة نحو مكافأتكِ</small><h3>رحلة جمالكِ</h3></div><div className="signature-count"><b dir="ltr">{n}<span> / {target}</span></b><small>الأختام</small></div></div>
 <div className="loyalty-progress" role="progressbar" aria-label="تقدم الأختام" aria-valuenow={n} aria-valuemin={0} aria-valuemax={target}><i style={{width:(n/target*100)+'%'}}/></div>
 <div className="stamps premium-stamps" style={{gridTemplateColumns:'repeat('+Math.min(target,6)+',minmax(0,1fr))'}}>{Array.from({length:target},(_,i)=><div key={i} className={i<n?'filled':''} aria-label={i<n?'ختم مكتسب':'ختم متبقٍ'}><span aria-hidden="true">{i<n?<svg viewBox="0 0 32 32" fill="none"><path d="M16 3.5c1 7.8 4.7 11.5 12.5 12.5C20.7 17 17 20.7 16 28.5 15 20.7 11.3 17 3.5 16 11.3 15 15 11.3 16 3.5Z" fill="currentColor"/><path d="M25 2v6M22 5h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>:<span className="prive-empty-star" aria-hidden="true">✧</span>}</span></div>)}</div>
 <p className={'loyalty-message'+(ready?' ready':'')}>{ready?'مبروك! مكافأتكِ جاهزة للاستخدام.':remaining===1?'ختم واحد يفصلكِ عن مكافأتكِ القادمة':remaining+' أختام تفصلكِ عن مكافأتكِ القادمة'}</p>
 {data.visits>target&&<small className="loyalty-extra">أختام محفوظة للبطاقة التالية: {data.visits-target}</small>}
 </div><div className="prive-reward" id="rewards"><div className="prive-gift" aria-hidden="true"><PriveIcon name="gift"/></div><div><small>{ready?'مكافأتكِ جاهزة':'مكافأتكِ القادمة'}</small><strong>{reward}</strong></div><span className="prive-reward-star" aria-hidden="true">✦</span></div></section>
}
function MemberQR({qr,onOpen}){return <section id="member-qr" className="member-qr" aria-label="رمز بطاقة الولاء"><div className="member-qr-caption"><span className="member-qr-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><path d="M15 15h3v3h3v3h-6v-3m6-3v-3m-9 0H3m9-9v6"/></svg></span><div><h3>رمز بطاقتكِ</h3><p>أظهري الرمز للموظفة عند زيارتكِ لإضافة ختمكِ.</p></div></div>{qr&&<div className="member-qr-code"><img src={qr} alt="QR Code لبطاقة الولاء" width="160" height="160"/></div>}<button type="button" className="qr-expand" onClick={onOpen} disabled={!qr}><PriveIcon name="qr"/> عرض الباركود بوضوح</button><small>خاص بعضويتكِ · امسحي الرمز داخل الصالون</small></section>}
function SalonPhoto(){const [loaded,setLoaded]=useState(false);return <figure className={'salon-photo '+(loaded?'ready':'')}><img src='/nails-preview.webp' width='1170' height='658' alt='أظافر وردية لامعة من Enas Nails' onLoad={()=>setLoaded(true)} onError={()=>setLoaded(false)}/><figcaption>Enas Nails · تفاصيل تصنع الفرق</figcaption></figure>}
function NailStudioPromo(){return <a className="nail-promo" href="/try-on" aria-label="جربي أظافرك افتراضياً — افتحي الكاميرا أو اختاري صورة"><div className="nail-promo-content"><span className="nail-promo-label"><i/> جديد · تجربة افتراضية</span><h2>جربي أظافرك قبل زيارتكِ</h2><p>اختاري اللون والشكل وشوفي النتيجة على إيدكِ بالكاميرا أو بصورة.</p><span className="nail-promo-cta">جربي الآن <span aria-hidden="true">←</span></span></div><div className="nail-promo-visual" aria-hidden="true"><img src="/nails-preview.webp" alt="" loading="lazy"/><span className="nail-promo-camera"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 7h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg></span></div></a>}
function PriveIcon({name}){
 const paths={history:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,wallet:<><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 9h18M15 14h3"/></>,chat:<><path d="M20 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 14-4Z"/></>,shield:<><path d="M12 3 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6Z"/><path d="m9 12 2 2 4-4"/></>,qr:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v4h-3v3h3M14 21h1"/></>,home:<><path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/></>,camera:<><path d="M3 7h5l2-3h4l2 3h5v13H3Z"/><circle cx="12" cy="13" r="4"/></>,gift:<><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8C3 8 6-1 12 8c6-9 9 0 0 0Z"/></>,pin:<><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,user:<><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,invite:<><circle cx="9" cy="7" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M19 6v6m-3-3h6"/></>,bell:<><path d="M5 17h14l-2-3V9A5 5 0 0 0 7 9v5ZM10 21h4"/></>};
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
function PriveShortcuts(){return <nav className="prive-shortcuts" aria-label="خدمات نادي الجمال">{[['gift','العروض والمكافآت','#offers'],['invite','ادعي صديقتكِ','/account#referrals'],['pin','موقع الصالون','#salon-location'],['bell','الإشعارات','/account#notifications']].map(([icon,title,href])=><a key={href} href={href}><PriveIcon name={icon}/><span>{title}</span></a>)}</nav>}
function QRDialog({qr,name,onClose}){
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close()}},[]);
 return <dialog ref={ref} className="prive-qr-dialog" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}} aria-labelledby="qr-dialog-title"><div className="prive-qr-inner"><button type="button" className="qr-close" aria-label="إغلاق" onClick={onClose}>×</button><span className="eyebrow">ENAS NAILS · PRIVÉ</span><h2 id="qr-dialog-title">باركود بطاقتي</h2><p>{name}</p><div className="qr-large">{qr&&<img src={qr} alt="رمز QR لبطاقة الولاء" width="280" height="280"/>}</div><p>أظهري الرمز للموظفة لإضافة ختم زيارتكِ.</p><small>رمز خاص بعضويتكِ، لا تشاركيه علناً.</small><button type="button" onClick={onClose}>تم</button></div></dialog>
}
function PriveNav({member,qr,onQR,accountView,qrOpen}){
 const [section,setSection]=useState('');
 useEffect(()=>{const update=()=>setSection(window.location.hash);update();window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update)},[]);
 const current=qrOpen&&member?'qr':section==='#salon-location'?'location':accountView?'account':'home';
 return <nav className="prive-bottom" aria-label="التنقل الرئيسي">
 <a href="/" className={current==='home'?'current':''} aria-current={current==='home'?'page':undefined}><PriveIcon name="home"/><span>الرئيسية</span></a>
 {member&&<a href="/try-on"><PriveIcon name="camera"/><span>جربي أظافرك</span></a>}
 <button type="button" className={current==='qr'?'prive-qr-tab current':'prive-qr-tab'} aria-haspopup="dialog" aria-expanded={Boolean(qrOpen)} disabled={!member||!qr} onClick={onQR}><PriveIcon name="qr"/><span>باركودي</span></button>
 <a href="#salon-location" className={current==='location'?'current':''} aria-current={current==='location'?'location':undefined} onClick={()=>setSection('#salon-location')}><PriveIcon name="pin"/><span>الموقع</span></a>
 <a href={member?"/account":"#login"} className={current==='account'?'current':''} aria-current={current==='account'?'page':undefined}><PriveIcon name="user"/><span>حسابي</span></a>
 </nav>
}
function RewardCelebration({name,reward,onClose}){
 const ref=useRef(null);
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal();return()=>{if(dialog?.open)dialog.close()}},[]);
 return <dialog ref={ref} className="reward-celebration" aria-labelledby="reward-celebration-title" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
 <div className="reward-celebration-inner">
 <div className="reward-confetti" aria-hidden="true">{Array.from({length:36},(_,i)=><i key={i} style={{'--x':(i*37%101)+'%','--delay':(i%9)*.12+'s','--spin':(i%2?540:-540)+'deg','--drift':((i%7)-3)*17+'px','--color':['#c7a05e','#f4d4b0','#d49ba5','#fff2d4','#a86e81'][i%5]}}/>)}</div>
 <button type="button" className="reward-celebration-close" aria-label="إغلاق" onClick={onClose}>×</button>
 <span className="reward-celebration-mark" aria-hidden="true">✧</span>
 <span className="eyebrow">ENAS NAILS • PRIVÉ CLUB</span>
 <h2 id="reward-celebration-title">مبروك {name}!</h2>
 <p>أكملتِ جميع الأختام الستة ومكافأتك جاهزة.</p>
 <div className="reward-celebration-stamps" aria-hidden="true">{Array.from({length:6},(_,i)=><span key={i} style={{animationDelay:i*.09+'s'}}>✦</span>)}</div>
 <div className="reward-celebration-value"><small>مكافأتك الخاصة</small><strong>{reward}</strong></div>
 <p>أبرزي بطاقتك للموظفة عند الزيارة لاستخدام المكافأة.</p>
 <button type="button" className="reward-celebration-ok" onClick={onClose}>رائع! العودة لبطاقتي</button>
 </div></dialog>
}
function NotificationSettings({state,onEnable,busy}){
 const active=state==='enabled';
 const denied=state==='denied';
 return <section className="panel notification-info permission-panel" id="notifications">
 <div className="permission-heading"><div><strong>{'\u0625\u0634\u0639\u0627\u0631\u0627\u062a Enas Nails'}</strong><p>{'\u0627\u0633\u062a\u0644\u0645\u064a \u062a\u062d\u062f\u064a\u062b\u0627\u062a \u0627\u0644\u0623\u062e\u062a\u0627\u0645 \u0648\u0627\u0644\u0645\u0643\u0627\u0641\u0622\u062a \u0648\u0627\u0644\u0639\u0631\u0648\u0636.'}</p></div><span className={'permission-badge'+(active?' granted':'')}>{active?'\u0645\u0641\u0639\u0651\u0644\u0629':denied?'\u0645\u0631\u0641\u0648\u0636\u0629':state==='unsupported'?'\u063a\u064a\u0631 \u0645\u062f\u0639\u0648\u0645\u0629':state==='checking'?'\u062c\u0627\u0631\u064a \u0627\u0644\u0641\u062d\u0635':'\u063a\u064a\u0631 \u0645\u0641\u0639\u0651\u0644\u0629'}</span></div>
 {active?<p className="permission-success">{'\u2713 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0645\u0641\u0639\u0651\u0644\u0629\u060c \u0644\u0627 \u062d\u0627\u062c\u0629 \u0644\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0633\u0645\u0627\u062d.'}</p>:denied?<p>{'\u062a\u0645 \u0631\u0641\u0636 \u0627\u0644\u0635\u0644\u0627\u062d\u064a\u0629. \u064a\u0645\u0643\u0646\u0643\u0650 \u062a\u0641\u0639\u064a\u0644\u0647\u0627 \u0645\u0646 \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u062c\u0647\u0627\u0632 \u0623\u0648 \u0627\u0644\u0645\u062a\u0635\u0641\u062d.'}</p>:state==='unsupported'?<p>{'\u0639\u0644\u0649 \u0627\u0644\u0622\u064a\u0641\u0648\u0646\u060c \u0623\u0636\u064a\u0641\u064a \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0625\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629 \u0623\u0648\u0644\u0627\u064b \u062b\u0645 \u0627\u0641\u062a\u062d\u064a\u0647\u0627.'}</p>:<Button className="secondary" disabled={busy||state==='checking'} onClick={onEnable}>{'\u062a\u0641\u0639\u064a\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a'}</Button>}
 <small>{'\u062a\u0645\u0643\u0646\u0643\u0650 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0633\u0645\u0627\u062d \u0645\u0646 \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u062c\u0647\u0627\u0632.'}</small></section>
}
function pushSupported(){return 'Notification'in window&&'serviceWorker'in navigator&&'PushManager'in window;}
function Home({accountView=false}){const [mode,setMode]=useState('loading'),[token,setToken]=useState(''),[customer,setCustomer]=useState(null),[vapid,setVapid]=useState(''),[qr,setQr]=useState(''),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[install,setInstall]=useState(null),[phone,setPhone]=useState(''),[code,setCode]=useState(''),[whatsapp,setWhatsapp]=useState(''),[wallet,setWallet]=useState(false);
const [qrOpen,setQrOpen]=useState(false),[celebration,setCelebration]=useState(null);
 const celebrated=useRef(new Set());
 const qrCache=useRef({id:'',image:''});
 const [notificationState,setNotificationState]=useState('checking');
 const syncedPush=useRef(''),pushInFlight=useRef(null);
const restoring=useRef(false),closing=useRef(false);
function legacyToken(){try{return localStorage.getItem('asala-card')}catch{return null}}
function clearLegacy(){try{localStorage.removeItem('asala-card')}catch{}}
function cleanLink(){const u=new URL(location.href);if(u.searchParams.has('card')){u.searchParams.delete('card');history.replaceState(null,'',u.pathname+u.search+u.hash)}}
async function applyCard(x){if(closing.current)return;const t=x.card.id;const image=qrCache.current.id===t?qrCache.current.image:await QRCode.toDataURL('enas-wallet:'+t,{margin:4,width:280,color:{dark:'#513541',light:'#ffffff'}});qrCache.current={id:t,image};if(closing.current)return;setCustomer(x.card);setVapid(x.vapid);setWallet(Boolean(x.wallet));setToken(t);setQr(image);setMode('card')}
async function refreshCard(t){const res=await fetch(api+'?member=1&refresh=1',{cache:'no-store'});const x=await res.json();if(closing.current)return;if(!res.ok){if(res.status===404||res.status===401){clearLegacy();setMode('home');setCustomer(null);setToken('');setQr('');setQrOpen(false);setMsg(x.error)}else throw Error(x.error||'تعذر تحديث البطاقة');return}await applyCard(x)}
async function restoreMember(){if(restoring.current)return;restoring.current=true;closing.current=false;setMode('loading');setMsg('');try{
 clearLegacy();cleanLink();const res=await fetch(api+'?member=1',{cache:'no-store'}),x=await res.json();
 if(res.ok){await applyCard(x);return}if(![401,404].includes(res.status))throw Error(x.error);setMode('home');
 }catch{setMode('restoreError');setMsg('\u062a\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u062d\u0627\u0644\u064a\u0627\u064b.')}finally{restoring.current=false}}
async function logoutMember(){closing.current=true;try{
 await pushInFlight.current?.catch(()=>{});
 let sub=null;try{const reg=await navigator.serviceWorker?.getRegistration('/');sub=await reg?.pushManager?.getSubscription()}catch{}
 await request('memberLogout',{endpoint:sub?.endpoint||syncedPush.current.split(':').slice(1).join(':')||''});
 try{await sub?.unsubscribe()}catch{}
 syncedPush.current='';clearLegacy();cleanLink();try{localStorage.setItem('enas-member-logout',String(Date.now()))}catch{};location.replace('/');
 }catch(e){closing.current=false;throw e}}
useEffect(()=>{fetch(api+'?public=1').then(r=>r.json()).then(x=>setWhatsapp(x.whatsapp||'')).catch(()=>{});restoreMember();if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});const handler=e=>{e.preventDefault();setInstall(e)};window.addEventListener('beforeinstallprompt',handler);return()=>window.removeEventListener('beforeinstallprompt',handler)},[]);
useEffect(()=>{const logout=e=>{if(e.key==='enas-member-logout'){closing.current=true;setCustomer(null);setToken('');setQr('');setQrOpen(false);location.replace('/')}};const page=e=>{if(e.persisted)restoreMember()};window.addEventListener('storage',logout);window.addEventListener('pageshow',page);return()=>{window.removeEventListener('storage',logout);window.removeEventListener('pageshow',page)}},[]);
useEffect(()=>{if(mode!=='card'||!token)return;let pending=false,last=0;const update=async()=>{if(closing.current||pending||document.visibilityState!=='visible'||Date.now()-last<1500)return;pending=true;last=Date.now();try{await refreshCard()}catch{}finally{pending=false}};const timer=setInterval(update,20000);window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);navigator.serviceWorker?.addEventListener('message',update);return()=>{clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);navigator.serviceWorker?.removeEventListener('message',update)}},[mode,token]);
useEffect(()=>{
  if(mode!=='card'||!customer||customer.visits<(customer.settings?.visit_target||6)){setCelebration(null);return}
  const key='enas-reward-celebrated:'+customer.id+':'+(customer.reward_cycle||'0');
  if(celebrated.current.has(key))return;
  try{if(localStorage.getItem(key)==='1'){celebrated.current.add(key);return}localStorage.setItem(key,'1')}catch{}
  celebrated.current.add(key);
  setCelebration({name:customer.name,reward:customer.settings?.reward_name||'خصم 30%'});
 },[mode,customer]);
 useEffect(()=>{if(mode!=='card'&&mode!=='home')return;const id=location.hash.slice(1);if(id)requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}))},[mode,accountView]);
async function run(fn){setBusy(true);setMsg('');try{await fn()}catch(e){setMsg(e.message||'حدث خطأ')}finally{setBusy(false)}}
async function syncPush({prompt=false}={}){
 if(closing.current)return;
 if(!pushSupported()){setNotificationState('unsupported');if(prompt)throw Error('\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u063a\u064a\u0631 \u0645\u062f\u0639\u0648\u0645\u0629 \u0641\u064a \u0647\u0630\u0627 \u0627\u0644\u0645\u062a\u0635\u0641\u062d');return}
 let permission=Notification.permission;
 if(permission==='default'&&prompt)permission=await Notification.requestPermission();
 if(closing.current)return;
 if(permission!=='granted'){setNotificationState(permission==='denied'?'denied':'off');return}
 if(!token||!vapid){setNotificationState('off');if(prompt)throw Error('\u062e\u062f\u0645\u0629 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u063a\u064a\u0631 \u062c\u0627\u0647\u0632\u0629');return}
 if(pushInFlight.current){await pushInFlight.current;if(!prompt)return;}
 const task=(async()=>{
  const reg=await navigator.serviceWorker.getRegistration('/')||await navigator.serviceWorker.register('/sw.js');
  const ready=reg.active?reg:await navigator.serviceWorker.ready;
  let sub=await ready.pushManager.getSubscription();
  if(!sub&&!prompt){setNotificationState('off');return}
  if(!sub){const raw=atob(vapid.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-vapid.length%4)%4));sub=await ready.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))})}
  if(closing.current){try{await sub.unsubscribe()}catch{}return}
  const identity=token+':'+sub.endpoint;
  if(syncedPush.current!==identity){await request('subscribe',{subscription:sub.toJSON()});syncedPush.current=identity}
  setNotificationState('enabled');
 })();
 pushInFlight.current=task;
 try{await task}catch(e){setNotificationState('off');if(prompt)throw e}finally{if(pushInFlight.current===task)pushInFlight.current=null}
}
async function subscribe(){await syncPush({prompt:true})}
useEffect(()=>{
 if(mode!=='card'||!token)return;
 const update=()=>{if(document.visibilityState==='visible')void syncPush().catch(()=>setNotificationState('off'))};
 update();window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);
 let permission,disposed=false;try{navigator.permissions?.query({name:'notifications'}).then(p=>{if(!disposed){permission=p;p.addEventListener('change',update)}}).catch(()=>{})}catch{}
 return()=>{disposed=true;permission?.removeEventListener('change',update);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update)};
},[mode,token,vapid]);

return <div className="prive-shell prive-mobile-layout" id="top"><div className="prive-scroll"><header><div className="headerinner"><div className="prive-header-mark"><div className="prive-monogram" aria-hidden="true"><span>E</span><i>N</i></div><div><strong>ENAS NAILS</strong><small>THE BEAUTY CLUB</small></div></div><nav><a href="/">نادي الولاء</a>{mode==="card"&&<a className="prive-desktop-account" href="/account">حسابي</a>}{mode==="card"&&<a className="nail-nav" href="/try-on"><span aria-hidden="true">✦</span> جربي أظافرك</a>}</nav></div></header><main>
{msg&&<div role="status" className="message">{msg}</div>}
{mode==='loading'&&<section className="wallet-opening" role="status" aria-live="polite"><div className="opening-orbit"><img src="/icon-192.png" alt="" width="76" height="76"/></div><span className="opening-brand">ENAS NAILS · BEAUTY CLUB</span><div className="opening-card" aria-hidden="true"><span>ENAS NAILS</span><div className="opening-stamps">{Array.from({length:6},(_,i)=><i key={i} style={{animationDelay:i*0.14+'s'}}>✦</i>)}</div></div><h2>لحظات ويكتمل جمالكِ</h2><p>جاري تجهيز بطاقة الولاء الخاصة بكِ…</p><div className="opening-progress" aria-hidden="true"><i/></div></section>}
{mode==='restoreError'&&<section className="panel login"><h3>تعذر فتح البطاقة حالياً</h3><Button onClick={restoreMember}>إعادة المحاولة</Button></section>}
{mode==='home'&&<div className="welcome"><section className="intro"><span className="eyebrow">نادي Enas Nails للجمال · ENAS NAILS CLUB</span><h1>كل زيارة،<br/><em>جمالٌ ومكافأة.</em></h1><p>تجربة ولاء صُممت خصيصاً لكِ. اجمعي ٦ أختام لتحصلي على خصم ٣٠٪ واستمتعي بمكافآت حصرية في Enas Nails.</p><SalonLocation/><div className="panel"><h3>بطاقتكِ جاهزة؟</h3>{typeof window!=='undefined'&&new URLSearchParams(location.search).get('ref')&&<div className="item"><strong>وصلتكِ دعوة من صديقة!</strong><p>أظهري رمز الدعوة للموظفة عند إنشاء بطاقتكِ.</p><small style={{overflowWrap:'anywhere'}}>{new URLSearchParams(location.search).get('ref')}</small></div>}<p>اطلبي رابط البطاقة من موظفات الصالون، واحتفظي بها على شاشة جوالك.</p></div><form className="panel" id="login" onSubmit={e=>{e.preventDefault();run(async()=>{const x=await request('pinLogin',{phone,pin:code});await refreshCard();clearLegacy();cleanLink();setCode('')})}}><h3>الدخول إلى بطاقتي</h3><Field label="رقم الجوال" type="tel" required value={phone} onChange={e=>setPhone(e.target.value)}/><Field label="رمز البطاقة (6 أرقام)" required type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" dir="ltr" value={code} onChange={e=>setCode(e.target.value.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632))).replace(/[^0-9]/g,"").slice(0,6))}/><Button disabled={busy}>فتح بطاقتي</Button><p>ما معكِ الرمز؟ اطلبيه من موظفة الصالون. لا تشاركيه مع الآخرين.</p></form></section><section className="preview"><SalonPhoto/><div className="benefits"><span>✦ مكافآت حصرية</span><span>♡ عروض خاصة</span><span>✓ بدون تطبيق</span></div></section></div>}
{mode==='card'&&customer&&!accountView&&<div className="member"><div className="sectionhead"><div><span className="eyebrow">عضويتكِ في نادي Enas Nails</span><h1>أهلاً {customer.name} ♡</h1></div><Button className="secondary" onClick={()=>run(()=>refreshCard(token))}>↻ تحديث</Button></div><div className="member-wallet"><Card data={customer}/><MemberQR qr={qr} onOpen={()=>setQrOpen(true)}/></div><NailStudioPromo/><PriveShortcuts/><NotificationSettings state={notificationState} busy={busy} onEnable={()=>run(subscribe)}/><SalonLocation key={customer.id} member memberId={customer.id}/><section className="panel" id="offers"><h3>عروض Enas Nails</h3>{customer.offers.length?customer.offers.map((o,i)=><article key={i} className="item"><strong>{o.title}</strong><p>{o.body}</p></article>):<p>تابعينا، عروض جديدة قريباً.</p>}</section></div>}
{mode==='card'&&customer&&accountView&&<div className="member prive-account">
<div className="account-title"><a href="/" aria-label="العودة إلى الرئيسية">‹</a><div><span className="eyebrow">ENAS NAILS · PRIVÉ</span><h1>حسابي</h1></div></div>
<section className="account-profile"><div className="account-avatar"><PriveIcon name="user"/></div><div><small>عضوة نادي الجمال</small><h2>{customer.name}</h2><span>PRIVÉ CLUB MEMBER</span></div><span className="account-profile-sparkle" aria-hidden="true">✦</span></section>
<section className="panel account-menu" aria-label="خيارات الحساب">
<button type="button" className="account-menu-row" onClick={()=>setQrOpen(true)} disabled={!qr}><PriveIcon name="qr"/><span>باركود بطاقتي</span><b>‹</b></button>
{[['user','معلوماتي الشخصية','#profile'],['history','سجل زياراتي','#visits'],['wallet','إضافة البطاقة للمحفظة','#account'],['invite','دعوة صديقاتي','#referrals'],['bell','إعدادات الإشعارات','#notifications'],['pin','موقع الصالون','#salon-location'],['chat','تواصلي معنا',whatsapp?'https://wa.me/'+whatsapp:'/support'],['shield','الخصوصية','/privacy']].map(([icon,title,href])=><a key={icon} className="account-menu-row" href={href} {...(href.startsWith('https:')?{target:'_blank',rel:'noreferrer'}:{})}><PriveIcon name={icon}/><span>{title}</span><b>‹</b></a>)}
</section>
<section id="profile" className="panel account-personal"><h3>معلوماتي الشخصية</h3><div><small>الاسم</small><strong>{customer.name}</strong></div><div><small>العضوية</small><strong>PRIVÉ CLUB</strong></div><p>لتحديث بيانات عضويتكِ، تواصلي مع موظفة الصالون.</p></section>
<section className="panel" id="visits"><h3>سجل الزيارات</h3>{customer.transactions.length?customer.transactions.map((t,i)=><div className="item" key={i}><strong>{t.note}</strong><small>{t.created} · {t.kind==="reset"?"تصفير الأختام":t.kind==="referral"?"ختم دعوة":t.visits>0?"ختم جديد":"استخدام الخصم"}</small></div>):<p>لا توجد زيارات بعد.</p>}</section><div className="panel" id="account"><h3>حسابي وبطاقتي</h3><button type="button" className="account-qr-link" disabled={!qr} onClick={()=>setQrOpen(true)}><PriveIcon name="qr"/><span>عرض باركود بطاقتي</span><span aria-hidden="true">←</span></button>{wallet&&<Button disabled={busy} onClick={()=>run(async()=>{const x=await request("walletSave");location.href=x.url})}>إضافة إلى Google Wallet</Button>}<p>على الآيفون: افتحي مشاركة Safari ثم إضافة إلى الشاشة الرئيسية. على أندرويد استخدمي قائمة Chrome.</p>{install&&<Button onClick={()=>run(async()=>{await install.prompt();setInstall(null)})}>تثبيت البطاقة</Button>}<NotificationSettings state={notificationState} busy={busy} onEnable={()=>run(subscribe)}/></div><section className="panel referral-panel" id="referrals"><span className="eyebrow">REFER & EARN</span><h3>جمالك أحلى مع صديقاتكِ ✦</h3><p>ادعي صديقتكِ واحصلي على ختم إضافي عند زيارتها الأولى. قدّمي رمز الدعوة للموظفة عند إنشاء عضويتها.</p><p>الدعوات: {customer.referrals?.total||0} · الأختام المكتسبة: {customer.referrals?.rewarded||0}</p><Button onClick={()=>run(async()=>{await navigator.clipboard.writeText(location.origin+'/?ref='+customer.id);setMsg('تم نسخ رابط الدعوة')})}>نسخ رابط الدعوة</Button><a className="secondary" target="_blank" rel="noreferrer" href={'https://wa.me/?text='+encodeURIComponent('دعوة من Enas Nails: '+(typeof window!=='undefined'?location.origin:'https://enas-nails.vercel.app')+'/?ref='+customer.id)}>مشاركة عبر واتساب</a></section><SalonLocation key={customer.id} member memberId={customer.id}/><button type="button" className="account-logout" disabled={busy} onClick={()=>run(logoutMember)}>تسجيل الخروج</button></div>}
</main>{whatsapp&&<a className="whatsapp-float" href={"https://wa.me/"+whatsapp} target="_blank" rel="noreferrer">واتساب الصالون</a>}<footer>Enas Nails · نادي الجمال والولاء · <a href="/support">الدعم</a> · <a href="/privacy">الخصوصية</a></footer></div>{celebration&&mode==="card"&&<RewardCelebration {...celebration} onClose={()=>setCelebration(null)}/>}<PriveNav member={mode==="card"} accountView={accountView&&mode==="card"} qr={qr} qrOpen={qrOpen} onQR={()=>setQrOpen(true)}/>{qrOpen&&mode==="card"&&customer&&<QRDialog qr={qr} name={customer.name} onClose={()=>setQrOpen(false)}/>}</div>}
export default Home;
