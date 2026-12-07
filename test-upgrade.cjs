const assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto');
process.loadEnvFile('.env.local');const db=new DatabaseSync('data/loyalty.sqlite'),before=db.prepare('SELECT * FROM settings WHERE id=1').get();let cookie='',id;const keys=[];const url='http://127.0.0.1:3035/api/loyalty';
async function post(action,body={},auth=true){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Cookie:cookie}:{})},body:JSON.stringify({action,...body})});return {r,x:await r.json()}}
(async()=>{try{assert.equal((await post('settings',{visit_target:5},false)).r.status,401);
let {r}=await post('login',{password:process.env.ADMIN_PASSWORD},false);assert.equal(r.status,200);cookie=r.headers.get('set-cookie').split(';')[0];const phone='997'+String(crypto.randomInt(1000000,9999999));let res=await post('create',{name:'Upgrade test',phone});assert.equal(res.r.status,200);let c=res.x.customers.find(x=>x.phone===phone);id=c.id;
assert.equal((await post('settings',{visit_target:5,point_rate:2,min_spend:15,reward_name:'Test reward'})).r.status,200);
assert.equal((await post('visit',{id,amount:10})).r.status,400);
const key=crypto.randomUUID();keys.push(key);assert.equal((await post('visit',{id,amount:20,operationKey:key})).r.status,200);
assert.equal((await post('visit',{id,amount:20,operationKey:key})).x.duplicate,true);
let card=await(await fetch(url+'?card='+c.token)).json();assert.equal(card.card.visits,1);assert.equal(card.card.points,40);assert.equal(card.card.settings.visit_target,5);
assert.equal((await post('redeem',{id})).r.status,400);
for(let i=0;i<4;i++)assert.equal((await post('visit',{id,amount:20})).r.status,200);
assert.equal((await post('redeem',{id})).r.status,200);card=await(await fetch(url+'?card='+c.token)).json();assert.equal(card.card.visits,0);assert.equal(card.card.points,200);console.log('PASS: dynamic settings, minimum spend, point multiplier, duplicate prevention, reward redemption');}
finally{if(id){db.prepare('DELETE FROM transactions WHERE customer_id=?').run(id);db.prepare('DELETE FROM customers WHERE id=?').run(id)}for(const k of keys)db.prepare('DELETE FROM operation_keys WHERE key=?').run(k);db.prepare('UPDATE settings SET visit_target=?,point_rate=?,reward_name=?,min_spend=? WHERE id=1').run(before.visit_target,before.point_rate,before.reward_name,before.min_spend);db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
