const fs=require('node:fs');
const readline=require('node:readline');
const {Writable}=require('node:stream');
const {Client}=require('pg');
const file='.env.local';
const host='aws-1-eu-central-1.pooler.supabase.com';
const user='postgres.xsrqxigpnbylnoodvcsy';
const ssl={ca:fs.readFileSync('certs/supabase-ca.crt','utf8'),rejectUnauthorized:true};
async function test(config){const c=new Client({...config,ssl,connectionTimeoutMillis:10000});try{await c.connect();await c.query('SELECT 1')}finally{await c.end().catch(()=>{})}}
async function main(){
if(!process.stdin.isTTY){console.log('Run this command in the VS Code terminal.');return}
const silent=new Writable({write(chunk,encoding,callback){callback()}});
const rl=readline.createInterface({input:process.stdin,output:silent,terminal:true,historySize:0});
process.stdout.write('Enter the current Supabase database password (hidden): ');
const pwd=await new Promise(resolve=>rl.question('',resolve));rl.close();process.stdout.write('\n');
if(!pwd){console.log('No password entered. No changes made.');return}
try{await test({host,port:5432,user,database:'postgres',password:pwd});console.log('Secure authentication successful.')}catch(e){console.log('Authentication or connection failed:',e.code||e.name);process.exitCode=1;return}
const encoded=encodeURIComponent(pwd).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
const url='postgresql://'+user+':'+encoded+'@'+host+':5432/postgres';
try{await test({connectionString:url})}catch(e){console.log('Connection URL verification failed:',e.code||e.name);process.exitCode=1;return}
const lines=fs.readFileSync(file,'utf8').split(/\r?\n/).filter(s=>!/^\s*DATABASE_URL\b/.test(s));
while(lines.length&&!lines.at(-1))lines.pop();
lines.push('DATABASE_URL="'+url+'"','');
fs.writeFileSync(file,lines.join('\n'));
console.log('SUCCESS: .env.local updated. SSL certificate verified. Password not printed.');
}
main().catch(e=>{console.log('Setup failed:',e.code||e.name);process.exitCode=1});
