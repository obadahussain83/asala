import {readFileSync} from 'node:fs';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
try{const u=new URL(process.env.DATABASE_URL);if(!u.username.includes('xsrqxigpnbylnoodvcsy')&&!u.hostname.includes('xsrqxigpnbylnoodvcsy'))throw Error('Unexpected project');await database().query(readFileSync('schema.sql','utf8'));const rows=await query("SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='asala' ORDER BY tablename");console.log(rows);console.log('Verified table count:',rows.length);if(rows.length!==7||rows.some(x=>!x.rowsecurity))throw Error('Schema check failed');}catch(e){console.log('Schema error:',e.code||e.name);process.exitCode=1}finally{await database().end()}
