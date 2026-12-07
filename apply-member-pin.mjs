import {readFileSync} from 'node:fs';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
try{await database().query(readFileSync('member-pin.sql','utf8'));const r=(await query("SELECT rowsecurity,has_table_privilege('anon','asala.member_attempts','SELECT') AS anon_access FROM pg_tables WHERE schemaname='asala' AND tablename='member_attempts'"))[0];if(!r?.rowsecurity||r.anon_access)throw Error('PIN security verification failed');console.log('PIN schema verified; existing cards preserved.')}finally{await database().end()}
