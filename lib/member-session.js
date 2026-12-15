import {createHmac,timingSafeEqual} from 'node:crypto';
import {query} from './postgres';
export const memberCookie='enas_member_v2';
export const memberCookieOptions={httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:365*86400};
export function sessionSignature(token,expires){const secret=process.env.SESSION_SECRET;if(!secret||secret.length<32)throw Error('Session secret missing');return createHmac('sha256',secret).update('enas-member-v2:'+token+':'+expires).digest('hex')}
export function sessionToken(req){const value=req.cookies.get(memberCookie)?.value||'';const [token,expires,sig,...extra]=value.split('.');if(extra.length||!(/^[a-f0-9]{64}$/).test(token||'')||!(/^\d{10}$/).test(expires||'')||Number(expires)<=Math.floor(Date.now()/1000)||!eq(sig,sessionSignature(token,expires)))return '';return token}

function eq(a,b){if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
export async function activeMember(cookies){const token=sessionToken({cookies});if(!token)return false;return Boolean((await query('SELECT 1 FROM asala.customers WHERE token=$1 AND active LIMIT 1',[token]))[0]);}
