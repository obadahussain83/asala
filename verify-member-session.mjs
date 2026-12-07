import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import {query,database} from './lib/postgres.js';
process.loadEnvFile('.env.local');
const url='http://127.0.0.1:3035/api/loyalty';
let staff='',id;
async function post(action,data={},cookie=''){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify({action,...data})});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')||''}}
async function get(cookie=''){return fetch(url+'?member=1',{headers:cookie?{Cookie:cookie}:{}})}
try{
const login=await post('login',{email:process.env.ADMIN_EMAIL||'admin',password:process.env.ADMIN_PASSWORD});assert.equal(login.status,200);staff=login.cookie.split(';')[0];
const phone='995'+randomInt(1000000,9999999);
const c=await post('create',{name:'Session integration test',phone},staff);assert.equal(c.status,200);id=c.data.createdId;
const member=c.data.customers.find(x=>x.id===id);
const pin=(await post('memberPin',{id},staff)).data.pin;
const l=await post('pinLogin',{phone,pin});assert.equal(l.status,200);assert.match(l.cookie,/enas_member=/);assert.match(l.cookie,/Max-Age=31536000/i);assert.match(l.cookie,/HttpOnly/i);assert.match(l.cookie,/SameSite=lax/i);
const cookie=l.cookie.split(';')[0];const restored=await get(cookie);assert.equal(restored.status,200);assert.equal((await restored.json()).card.id,id);
assert.equal((await get()).status,401);
const exchange=await post('memberRemember',{token:member.token});assert.equal(exchange.status,200);assert.match(exchange.cookie,/HttpOnly/i);
const logout=await post('memberLogout',{},cookie);assert.equal(logout.status,200);assert.match(logout.cookie,/Max-Age=0/i);
await post('customerStatus',{id,active:false},staff);assert.equal((await get(cookie)).status,404);
console.log('PASS: real PIN login, persistent HttpOnly cookie, session restoration, migration from existing card link, logout, suspended card rejection');
}catch(e){console.log('FAIL:',e.message);process.exitCode=1}finally{if(id)await query("DELETE FROM asala.customers WHERE id=$1 AND name='Session integration test'",[id]);if(staff)await post('logout',{},staff);await database().end()}
