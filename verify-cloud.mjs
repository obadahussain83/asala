import assert from 'node:assert/strict';
import {randomUUID,randomInt} from 'node:crypto';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
const base=process.env.TEST_BASE||'http://127.0.0.1:3035',url=base+'/api/loyalty';let cookie='',id;const keys=[];let before;
async function post(action,body={},auth=true){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Cookie:cookie}:{})},body:JSON.stringify({action,...body})});return {r,x:await r.json()}}
try{
const security=await query("SELECT tablename,rowsecurity,has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE') AS anon_access,has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE') AS auth_access FROM pg_tables WHERE schemaname='asala'");
assert.equal(security.length,7);assert(security.every(x=>x.rowsecurity&&!x.anon_access&&!x.auth_access));console.log('PASS: all seven tables protected');
assert.equal((await fetch(url)).status,401);assert.equal((await post('create',{name:'unauthorized',phone:'123456789'},false)).r.status,401);
const login=await post('login',{password:process.env.ADMIN_PASSWORD},false);assert.equal(login.r.status,200);cookie=login.r.headers.get('set-cookie').split(';')[0];
before=(await query('SELECT * FROM asala.settings WHERE id=1'))[0];const phone='995'+randomInt(1000000,9999999);const c=await post('create',{name:'Cloud integration test',phone});assert.equal(c.r.status,200);const member=c.x.customers.find(x=>x.phone===phone);id=member.id;
assert.equal((await query('SELECT count(*)::integer n FROM asala.customers WHERE id=$1',[id]))[0].n,1);
assert.equal((await post('create',{name:'Duplicate test',phone})).r.status,400);
assert.equal((await post('settings',{visit_target:3,point_rate:2,min_spend:10,reward_name:'Cloud test reward'})).r.status,200);
assert.equal((await post('visit',{id,amount:5})).r.status,400);
assert.equal((await post('redeem',{id})).r.status,400);
const key=randomUUID();keys.push(key);const pair=await Promise.all([post('visit',{id,amount:20,operationKey:key}),post('visit',{id,amount:20,operationKey:key})]);assert(pair.every(p=>p.r.status===200));assert.equal(pair.filter(p=>p.x.duplicate).length,1);assert.equal(pair.find(p=>!p.x.duplicate).x.notification?.failed,0);
for(let i=0;i<2;i++){const k=randomUUID();keys.push(k);assert.equal((await post('visit',{id,amount:20,operationKey:k})).r.status,200)}
let card=await(await fetch(url+'?card='+member.token)).json();assert.equal(card.card.visits,3);assert.equal(card.card.points,120);assert.equal(card.card.phone,undefined);
const notify=await post('notify',{id,title:'Test',body:'Test'});assert.equal(notify.r.status,200);assert.equal(notify.x.push.failed,0);const redeem=await Promise.all([post('redeem',{id}),post('redeem',{id})]);assert.equal(redeem.filter(p=>p.r.status===200).length,1);assert.equal(redeem.filter(p=>p.r.status===400).length,1);card=await(await fetch(url+'?card='+member.token)).json();assert.equal(card.card.visits,0);assert.equal(card.card.points,120);console.log('PASS: PostgreSQL-backed API, admin login, customer, unique phone, settings, min spend, atomic points, duplicate request, concurrent redemption and private card');
}catch(e){console.error('TEST FAILED:',e.message);process.exitCode=1}finally{if(id){await query('DELETE FROM asala.transactions WHERE customer_id=$1',[id]);await query('DELETE FROM asala.customers WHERE id=$1',[id])}for(const k of keys)await query('DELETE FROM asala.operation_keys WHERE key=$1',[k]);if(before)await query('UPDATE asala.settings SET visit_target=$1,point_rate=$2,reward_name=$3,min_spend=$4 WHERE id=1',[before.visit_target,before.point_rate,before.reward_name,before.min_spend]);await database().end()}
