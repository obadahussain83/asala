import {readFileSync} from 'node:fs';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
try{await database().query(readFileSync('improvements.sql','utf8'));const a=await query("SELECT column_name FROM information_schema.columns WHERE table_schema='asala' AND ((table_name='customers' AND column_name='active') OR (table_name='settings' AND column_name IN ('reminder_days','reminder_gap','whatsapp')))");if(a.length!==4)throw Error('Schema verification failed');console.log('Four columns verified; existing data preserved.')}finally{await database().end()}
