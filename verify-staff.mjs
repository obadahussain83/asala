import assert from 'node:assert/strict';
import {randomUUID,randomInt,randomBytes} from 'node:crypto';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
const base='http://127.0.0.1:3035',url=base+'/api/loyalty';let owner='',staff='',sid,id;const email='test-'+randomUUID()+'@example.invalid',password=randomBytes(18).toString('hex'),phone='995'+randomInt(1000000,9999999),key=randomUUID();
async function post(action,body={},cookie=''){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({action,...body})});return {r,x:await r.json()}}
try{assert.equal((await fetch(url)).status,401);assert.equal((await fetch(url,{headers:{Cookie:'asala_admin=invalid'}})).status,401);
const login=await post('login',{email:process.env.ADMIN_EMAIL||'admin',password:process.env.ADMIN_PASSWORD});assert.equal(login.r.status,200);owner=login.r.headers.get('set-cookie').split(';')[0];
assert.equal((await post('staffCreate',{name:'Test staff',email,password},owner)).r.status,200);sid=(await query('SELECT id FROM asala.staff WHERE email=$1',[email]))[0].id;
const sl=await post('login',{email,password});assert.equal(sl.r.status,200);staff=sl.r.headers.get('set-cookie').split(';')[0];
assert.equal((await post('staffCreate',{name:'No',email:'no@example.invalid',password},staff)).r.status,403);assert.equal((await post('offer',{title:'No',body:'No'},staff)).r.status,403);
const c=await post('create',{name:'Test customer',phone},staff);assert.equal(c.r.status,200);const m=c.x.customers.find(c=>c.phone===phone);id=m.id;assert.equal((await post('memberLogin',{phone,token:m.token})).r.status,200);assert.equal((await post('memberLogin',{phone:'0000000',token:m.token})).r.status,401);
assert.equal((await post('visit',{id,operationKey:key},staff)).r.status,200);assert.equal((await query('SELECT actor_name FROM asala.transactions WHERE customer_id=$1',[id]))[0].actor_name,'Test staff');
assert.equal((await post('staffDisable',{id:sid},owner)).r.status,200);assert.equal((await fetch(url,{headers:{Cookie:staff}})).status,401);assert.equal((await post('logout',{},owner)).r.status,200);assert.equal((await fetch(url,{headers:{Cookie:owner}})).status,401);
const page=await(await fetch(base)).text();assert(!page.includes('دخول إدارة الصالون'));assert.equal((await fetch(base+'/admin/login')).status,200);
console.log('PASS: staff roles, password verification, member private credential, audit name, revoked sessions, separated pages');
}catch(e){console.error('FAIL',e.message);process.exitCode=1}finally{if(id){await query('DELETE FROM asala.transactions WHERE customer_id=$1',[id]);await query('DELETE FROM asala.customers WHERE id=$1',[id])}await query('DELETE FROM asala.operation_keys WHERE key=$1',[key]);if(sid){await query('DELETE FROM asala.staff_sessions WHERE staff_id=$1',[sid]);await query('DELETE FROM asala.staff WHERE id=$1',[sid])}await database().end()}
