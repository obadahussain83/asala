import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {sessionToken} from '../../lib/member-session';
import MemberGuard from '../member-guard';
export const dynamic='force-dynamic';
export default async function ProtectedLayout({children}){
 let allowed;
 try{allowed=Boolean(sessionToken({cookies:await cookies()}));}catch(e){console.error('member layout verification',e.name);return <MemberGuard>{children}</MemberGuard>;}
 if(!allowed)redirect('/?login=1#login');
 return <MemberGuard>{children}</MemberGuard>;
}
