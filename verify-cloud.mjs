import assert from 'node:assert/strict';
import {randomUUID,randomInt} from 'node:crypto';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
const base=process.env.TEST_BASE||'http://127.0.0.1:3035',url=base+'/api/loyalty';let cookie='',id;const keys=[];
async function post(action,body={},auth=true){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Cookie:cookie}:{})},body:JSON.stringify({action,...body})});return {r,x:await r.json()}}
try{
const security=await query("SELECT tablename,rowsecurity,has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE') AS anon_access,has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE') AS auth_access FROM pg_tables WHERE schemaname='asala'");
assert.equal(security.length,10);assert(security.every(x=>x.rowsecurity&&!x.anon_access&&!x.auth_access));
assert.equal((await fetch(url)).status,401);assert.equal((await fetch(url+'?reminders=1')).status,401);assert.equal((await post('visit',{id:'x'},false)).r.status,401);
const login=await post('login',{email:process.env.ADMIN_EMAIL||'admin',password:process.env.ADMIN_PASSWORD},false);assert.equal(login.r.status,200);cookie=login.r.headers.get('set-cookie').split(';')[0];
const phone='995'+randomInt(1000000,9999999);const c=await post('create',{name:'ENAS test',phone});assert.equal(c.r.status,200);const member=c.x.customers.find(x=>x.phone===phone);id=member.id;
assert.equal((await post('create',{name:'Duplicate',phone})).r.status,400);assert.equal((await post('redeem',{id})).r.status,400);
const key=randomUUID();keys.push(key);const pair=await Promise.all([post('visit',{id,operationKey:key}),post('visit',{id,operationKey:key})]);assert(pair.every(p=>p.r.status===200));assert.equal(pair.filter(p=>p.x.duplicate).length,1);
for(let i=0;i<5;i++){const k=randomUUID();keys.push(k);assert.equal((await post('visit',{id,operationKey:k})).r.status,200)}
let card=(await(await fetch(url+'?card='+member.token)).json()).card;assert.equal(card.visits,6);assert.equal(card.points,0);assert.equal(card.settings.visit_target,6);assert.equal(card.settings.reward_name,'خصم 30%');assert.equal(card.phone,undefined);assert.equal((await post('visit',{id})).r.status,400);
const redeem=await Promise.all([post('redeem',{id}),post('redeem',{id})]);assert.equal(redeem.filter(p=>p.r.status===200).length,1);assert.equal(redeem.filter(p=>p.r.status===400).length,1);
card=(await(await fetch(url+'?card='+member.token)).json()).card;assert.equal(card.visits,0);const k=randomUUID();keys.push(k);assert.equal((await post('visit',{id,operationKey:k})).r.status,200);
console.log('PASS: protected schema, unauthorized stamp and cron blocked, duplicate scan blocked, six stamps, 30% reward, seventh stamp blocked, atomic redemption, fresh card');
}catch(e){console.error('TEST FAILED:',e.message);process.exitCode=1}finally{if(id){await query('DELETE FROM asala.transactions WHERE customer_id=$1',[id]);await query('DELETE FROM asala.customers WHERE id=$1',[id])}for(const k of keys)await query('DELETE FROM asala.operation_keys WHERE key=$1',[k]);await database().end()}
