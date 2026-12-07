import assert from 'node:assert/strict';
import {randomInt,createHmac,createHash} from 'node:crypto';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
const url=(process.env.TEST_BASE||'http://127.0.0.1:3035')+'/api/loyalty',phone='995'+randomInt(1000000,9999999);
const b=createHmac('sha256',createHash('sha256').update('enas-pin-v1:'+process.env.SESSION_SECRET).digest()).update(phone).digest('hex');
let cookie='',id;
async function post(action,body={},auth=false){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Cookie:cookie}:{})},body:JSON.stringify({action,...body})});return {r,x:await r.json()}}
try{
const login=await post('login',{email:process.env.ADMIN_EMAIL||'admin',password:process.env.ADMIN_PASSWORD});assert.equal(login.r.status,200);cookie=login.r.headers.get('set-cookie').split(';')[0];
const c=await post('create',{name:'PIN integration test',phone},true);assert.equal(c.r.status,200);const member=c.x.customers.find(c=>c.phone===phone);id=member.id;
assert.equal(member.pin_cipher,undefined);assert.equal((await post('memberPin',{id})).r.status,401);
const a=await post('memberPin',{id},true);assert.equal(a.r.status,200);const pin=a.x.pin;assert.match(pin,/^[0-9]{6}$/);assert.equal((await post('memberPin',{id},true)).x.pin,pin);
const stored=(await query('SELECT pin_cipher FROM asala.customers WHERE id=$1',[id]))[0].pin_cipher;assert.notEqual(stored,pin);assert(stored.length>30);
assert.equal((await post('pinLogin',{phone,pin})).x.token,member.token);
const wrong=pin==='000000'?'111111':'000000';
for(let i=0;i<5;i++)assert.equal((await post('pinLogin',{phone,pin:wrong})).r.status,401);
assert.equal((await post('pinLogin',{phone,pin})).r.status,429);
const reset=await post('resetMemberPin',{id},true);assert.equal(reset.r.status,200);assert.match(reset.x.pin,/^[0-9]{6}$/);assert.notEqual(reset.x.pin,pin);assert.equal((await post('pinLogin',{phone,pin})).r.status,401);assert.equal((await post('pinLogin',{phone,pin:reset.x.pin})).x.token,member.token);
assert.equal((await fetch(url+'?card='+member.token)).status,200);
await query('UPDATE asala.customers SET pin_cipher=NULL WHERE id=$1',[id]);assert.match((await post('memberPin',{id},true)).x.pin,/^[0-9]{6}$/);
console.log('PASS: six-digit PIN, encrypted storage, staff-only copy, stable PIN, login, five-attempt lockout, reset, legacy cards and links');
}catch(e){console.log('TEST FAILED:',e.message);process.exitCode=1}finally{if(id)await query('DELETE FROM asala.customers WHERE id=$1',[id]);await query('DELETE FROM asala.member_attempts WHERE bucket=$1',[b]);if(cookie){await post('logout',{},true)}await database().end()}
