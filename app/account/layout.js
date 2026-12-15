import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {activeMember} from '../../lib/member-session';
import MemberGuard from '../member-guard';
export const dynamic='force-dynamic';
export default async function ProtectedLayout({children}){
 let allowed;
 try{allowed=await activeMember(await cookies());}catch{return <main role="status" style={{padding:24,textAlign:'center'}}>تعذر التحقق من العضوية حالياً. <a href="/">إعادة المحاولة</a></main>;}
 if(!allowed)redirect('/?login=1#login');
 return <MemberGuard>{children}</MemberGuard>;
}
