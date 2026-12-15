'use client';
import {useEffect,useRef,useState} from 'react';
export default function MemberGuard({children}){
 const [status,setStatus]=useState('checking'), retry=useRef(()=>{});
 useEffect(()=>{
  let active=true,pending=false,authorized=false,timer,attempt=0;
  let controller;
  function leave(){if(!active)return;authorized=false;setStatus('checking');location.replace('/?login=1#login');}
  function clear(){clearTimeout(timer);controller?.abort();}
  async function verify(initial=false){
   if(pending||!active||(!initial&&document.visibilityState==='hidden'))return;
   clearTimeout(timer);pending=true;
   const ctrl=new AbortController();controller=ctrl;
   const timeout=setTimeout(()=>ctrl.abort(),12000);
   try{
    const r=await fetch('/api/loyalty?member=1&check=1'+(authorized?'&refresh=1':''),{cache:'no-store',credentials:'same-origin',signal:ctrl.signal});
    if(!active)return;
    if(r.status===401||r.status===404){leave();return;}
    if(!r.ok)throw Error('verification temporarily unavailable');
    const data=await r.json();if(data.ok!==true)throw Error('invalid verification response');
    authorized=true;attempt=0;setStatus('ready');
   }catch{
    if(!active)return;
    if(!authorized){
     attempt++;
     if(attempt<=2){setStatus('checking');timer=setTimeout(()=>verify(true),attempt*900);}
     else setStatus('error');
    }else{timer=setTimeout(()=>verify(false),3000);}
   }finally{clearTimeout(timeout);pending=false;}
  }
  retry.current=()=>{if(pending)return;attempt=0;setStatus('checking');verify(true);};
  const focus=()=>verify(false);
  function storage(e){if(e.key==='enas-member-logout'){active=false;clear();setStatus('checking');location.replace('/?login=1#login');}}
  function page(e){if(e.persisted){setStatus('checking');location.reload();}else focus();}
  window.addEventListener('storage',storage);window.addEventListener('focus',focus);window.addEventListener('pageshow',page);document.addEventListener('visibilitychange',focus);
  verify(true);
  return()=>{active=false;clear();retry.current=()=>{};window.removeEventListener('storage',storage);window.removeEventListener('focus',focus);window.removeEventListener('pageshow',page);document.removeEventListener('visibilitychange',focus)};
 },[]);
 if(status==='ready')return children;
 return <div className="prive-shell" style={{minHeight:'100dvh'}}><main style={{maxWidth:440,margin:'0 auto',padding:'48px 18px'}}><section className="panel login" role="status" aria-live="polite" style={{textAlign:'center'}}><img src="/icon-192.png" width="76" height="76" alt="Enas Nails" style={{borderRadius:22,margin:'0 auto 12px'}}/><h2>{status==='error'?'تعذر الاتصال مؤقتاً':'جاري فتح عضويتكِ…'}</h2><p>{status==='error'?'عضويتكِ ما زالت محفوظة. تحققي من الإنترنت وحاولي مرة أخرى.':'نتحقق من عضويتكِ بأمان.'}</p>{status==='error'&&<><button onClick={()=>retry.current()}>إعادة المحاولة</button><a className="secondary" href="/">العودة إلى الرئيسية</a></>}</section></main></div>;
}
