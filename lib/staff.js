import {randomBytes,createHash,scryptSync,timingSafeEqual} from 'node:crypto';
import {query} from './postgres.js';
export const digest=s=>createHash('sha256').update(s).digest('hex');
export function hashPassword(p){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex')}
export function verifyPassword(p,h){try{if(typeof p!=='string'||p.length>256)return false;const [salt,key]=h.split(':');const actual=scryptSync(p,salt,64),expected=Buffer.from(key,'hex');return actual.length===expected.length&&timingSafeEqual(actual,expected)}catch{return false}}
export async function staffSession(req){const token=req.cookies.get('enas_staff')?.value;if(!token||!/^[a-f0-9]{64}$/.test(token))return null;const row=(await query("SELECT s.staff_id,st.name,st.email,st.active FROM asala.staff_sessions s LEFT JOIN asala.staff st ON st.id=s.staff_id WHERE s.token_hash=$1 AND s.expires>now()",[digest(token)]))[0];if(!row)return null;if(row.staff_id==='owner')return {id:'owner',name:'المديرة',role:'owner'};return row.active?{id:row.staff_id,name:row.name,role:'staff'}:null}
