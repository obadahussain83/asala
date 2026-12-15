'use client';
import {useEffect,useState} from 'react';
export default function MemberGuard({children}){
 const [allowed,setAllowed]=useState(true);
 useEffect(()=>{
  let active=true,pending=false;
  function leave(){if(!active)return;setAllowed(false);location.replace('/?login=1#login');}
  async function verify(){if(pending||!active||document.visibilityState==='hidden')return;pending=true;try{const r=await fetch('/api/loyalty?member=1&refresh=1',{cache:'no-store'});if(r.status===401||r.status===404)leave();}catch{}finally{pending=false}}
  function storage(e){if(e.key==='enas-member-logout')leave();}
  function page(e){if(e.persisted){setAllowed(false);location.reload();}else verify();}
  window.addEventListener('storage',storage);window.addEventListener('focus',verify);window.addEventListener('pageshow',page);document.addEventListener('visibilitychange',verify);
  return()=>{active=false;window.removeEventListener('storage',storage);window.removeEventListener('focus',verify);window.removeEventListener('pageshow',page);document.removeEventListener('visibilitychange',verify)};
 },[]);
 return allowed?children:null;
}
